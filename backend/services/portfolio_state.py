"""
Portfolio-State-Service — zentrale, serverseitige Depot-Berechnung (calc_version 2).

Wird von /api/portfolio/summary, /api/portfolio/performance, dem Snapshot-Service
und der Snapshot-Ausgabe genutzt. Das Frontend (DashboardDataContext) spiegelt
exakt dieselben Regeln:

  Aktienkurs je Position:  1. Admin-Bewertung (IPO, listing_price_per_share)
                           2. Live-Kurs in EUR
                           3. Einstandskurs (als "zum Einstand bewertet" markiert, G/V 0)
  Anleihen:                Nominal × (aktueller_kurs | Kaufkurs %) / 100
  Gesamtwert:              Cash (gebuchter Saldo) + Aktien + Anleihen
  Externe Geldflüsse:      Einzahlungen, Auszahlungen, Admin-Korrekturen (settled) —
                           zählen NIE als Gewinn/Verlust.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from bson import ObjectId
from bson.decimal128 import Decimal128

from services.cash_service import get_cash_summary  # noqa: E402
from services.stock_price_service import get_quotes as get_stock_quotes  # noqa: E402

CALC_VERSION = 2
EXTERNAL_FLOW_TYPES = ("deposit", "withdrawal", "adjustment")


def _num(v, default: float = 0.0) -> float:
    if v is None:
        return default
    if isinstance(v, Decimal128):
        try:
            f = float(v.to_decimal())
        except Exception:
            return default
    else:
        try:
            f = float(v)
        except (TypeError, ValueError):
            return default
    if f != f:  # NaN
        return default
    return f


def _opt(v) -> Optional[float]:
    f = _num(v, default=float("nan"))
    return None if f != f else f


def _user_ownership(uid: ObjectId) -> dict:
    """Ownership-Filter kompatibel zu Legacy-Rows mit user_id als String."""
    return {"$or": [{"user_id": uid}, {"user_id": str(uid)}]}


def _day(v) -> str:
    if isinstance(v, datetime):
        return v.date().isoformat()
    return str(v or "")[:10]


async def ipo_valuation_map(db, ownership: dict) -> dict:
    """Admin-Bewertungen (wie lib/ipoValuation.js#buildIpoValuationMap)."""
    rows = await db.ipo_requests.find(
        {**ownership, "status": {"$in": ["approved", "allocated"]}, "use_admin_valuation": {"$ne": False}}
    ).to_list(500)
    rows.sort(key=lambda r: str(r.get("valuation_set_at") or r.get("approved_at") or r.get("created_at") or ""))
    out: dict = {}
    for r in rows:
        listing = _opt(r.get("listing_price_per_share"))
        if not listing or listing <= 0:
            continue
        for key in (r.get("position_symbol"), r.get("ticker")):
            if key:
                out[str(key).strip().upper()] = listing
    return out


def bond_values(doc: dict) -> tuple[float, float]:
    """(Marktwert, Einstand) einer Anleihe-Position."""
    nominal = _num(doc.get("nominal_betrag") if doc.get("nominal_betrag") is not None else doc.get("nominal_amount"))
    buy_pct = _opt(doc.get("kaufkurs")) or _opt(doc.get("average_purchase_price_pct")) or 100.0
    cur_pct = _opt(doc.get("aktueller_kurs")) or buy_pct
    cost = _opt(doc.get("cost_basis"))
    if cost is None:
        cost = nominal * buy_pct / 100
    return nominal * cur_pct / 100, cost


def value_stock(doc: dict, quote: Optional[dict], admin_val: Optional[float]) -> dict:
    qty = _num(doc.get("quantity"))
    avg = _num(doc.get("avg_cost"))
    cost = qty * avg
    change = None
    if admin_val:
        price, basis = admin_val, "admin_valuation"
    elif quote and quote.get("price") is not None:
        price, basis = float(quote["price"]), "market"
        if quote.get("change_abs") is not None:
            change = qty * float(quote["change_abs"])
    else:
        price, basis = avg, "cost"
    return {"symbol": doc.get("symbol"), "quantity": qty, "avg_cost": avg, "price": price,
            "price_basis": basis, "cost_basis": cost, "market_value": qty * price, "day_change": change}


async def net_external_flows(db, ownership: dict, until_day: Optional[str] = None) -> list[tuple[str, float]]:
    """Chronologische Liste (Tag, Betrag) externer Geldflüsse (+ Einzahlung, − Auszahlung)."""
    rows = await db.cash_ledger.find(
        {**ownership, "status": "settled", "type": {"$in": list(EXTERNAL_FLOW_TYPES)}},
        {"amount": 1, "direction": 1, "effective_at": 1, "created_at": 1},
    ).to_list(10000)
    out = []
    for r in rows:
        d = _day(r.get("effective_at") or r.get("created_at"))
        if until_day and d > until_day:
            continue
        amt = _num(r.get("amount"))
        out.append((d, amt if r.get("direction") == "credit" else -amt))
    out.sort()
    return out


def cum_flows(flows: list[tuple[str, float]], day: str) -> float:
    return round(sum(a for d, a in flows if d <= day), 2)


async def income_flows(db, ownership: dict) -> list[tuple[str, float]]:
    """(Tag, Betrag) aller Erträge/Aufwände (Zinsen, Kupons, Dividenden, Gebühren, Steuern)."""
    out = []
    async for r in db.cash_ledger.find({**ownership, "status": "settled", "type": {"$in": ["interest", "coupon", "dividend", "fee", "tax"]}},
                                       {"amount": 1, "direction": 1, "effective_at": 1, "created_at": 1}):
        amt = _num(r.get("amount"))
        out.append((_day(r.get("effective_at") or r.get("created_at")), amt if r.get("direction") == "credit" else -amt))
    out.sort()
    return out


def twr(points: list[dict]) -> Optional[float]:
    """Zeitgewichtete Rendite: Verkettung der Teilperioden zwischen Bewertungstagen (Flüsse je Teilperiode herausgerechnet)."""
    if len(points) < 2:
        return None
    growth = 1.0
    for a, b in zip(points, points[1:]):
        r = period_change(a["total"], a["flows"], b["total"], b["flows"])["pct"]
        if r is None:
            continue
        growth *= 1 + r / 100
    return round((growth - 1) * 100, 4)


def xirr(cashflows: list[tuple[str, float]]) -> Optional[float]:
    """Geldgewichtete Rendite p. a. (XIRR); Anleger-Sicht: Einzahlung negativ, Endwert positiv."""
    from datetime import date as _date
    cfs = [(_date.fromisoformat(d), a) for d, a in cashflows if a]
    if len(cfs) < 2 or not (any(a < 0 for _, a in cfs) and any(a > 0 for _, a in cfs)):
        return None
    t0 = min(d for d, _ in cfs)
    span = (max(d for d, _ in cfs) - t0).days
    if span < 30:
        return None  # zu kurzer Zeitraum für eine aussagekräftige Jahresrendite

    def npv(rate: float) -> float:
        return sum(a / (1 + rate) ** ((d - t0).days / 365.0) for d, a in cfs)

    lo, hi = -0.9999, 10.0
    if npv(lo) * npv(hi) > 0:
        return None
    for _ in range(200):
        mid = (lo + hi) / 2
        if npv(lo) * npv(mid) <= 0:
            hi = mid
        else:
            lo = mid
    return round(mid * 100, 4)


async def income_breakdown(db, ownership: dict) -> dict:
    """Erträge/Aufwände aus dem Ledger (je Buchung genau einmal) + realisierte Kursgewinne aus Verkäufen."""
    sums = {"interest": 0.0, "coupon": 0.0, "dividend": 0.0, "fee": 0.0, "tax": 0.0}
    async for r in db.cash_ledger.find({**ownership, "status": "settled", "type": {"$in": list(sums)}},
                                       {"type": 1, "amount": 1, "direction": 1}):
        amt = _num(r.get("amount"))
        sums[r["type"]] += amt if r.get("direction") == "credit" else -amt
    realized = 0.0
    async for e in db.order_executions.find({**ownership, "side": "sell", "status": "completed"}, {"realized_profit_loss": 1}):
        realized += _num(e.get("realized_profit_loss"))
    income = sums["interest"] + sums["coupon"] + sums["dividend"]
    return {
        "interest": round(sums["interest"], 2), "coupon": round(sums["coupon"], 2),
        "dividends": round(sums["dividend"], 2), "fees": round(sums["fee"], 2), "taxes": round(sums["tax"], 2),
        "income_total": round(income, 2), "realized_pl": round(realized, 2),
        "realized_total": round(income + sums["fee"] + sums["tax"] + realized, 2),
    }


async def compute_portfolio_state(db, user_oid: ObjectId) -> dict:
    ownership = _user_ownership(user_oid)

    cash_summary = await get_cash_summary(db, {"id": str(user_oid)})
    cash_balance = float(cash_summary["balance"])

    stock_docs = await db.stock_positions.find({**ownership, "is_active": {"$ne": False}}).to_list(500)
    symbols = list({d.get("symbol") for d in stock_docs if d.get("symbol")})
    quotes = await get_stock_quotes(db, symbols) if symbols else {}
    admin_vals = await ipo_valuation_map(db, ownership) if stock_docs else {}
    positions = [value_stock(d, quotes.get(d.get("symbol")), admin_vals.get(str(d.get("symbol") or "").upper()))
                 for d in stock_docs]

    stock_mv = sum(p["market_value"] for p in positions)
    stock_cost = sum(p["cost_basis"] for p in positions)
    at_cost = [p["symbol"] for p in positions if p["price_basis"] == "cost"]
    day_change = sum(p["day_change"] or 0 for p in positions)

    bond_docs = await db.bond_positions.find({**ownership, "is_active": {"$ne": False}}).to_list(500)
    bond_mv = bond_cost = 0.0
    for b in bond_docs:
        mv, cost = bond_values(b)
        bond_mv += mv
        bond_cost += cost

    invested = stock_cost + bond_cost
    profit_loss = (stock_mv - stock_cost) + (bond_mv - bond_cost)
    total_value = cash_balance + stock_mv + bond_mv
    prev_total = total_value - day_change
    flows = await net_external_flows(db, ownership)
    realized = await income_breakdown(db, ownership)

    return {
        "calc_version": CALC_VERSION,
        "as_of": datetime.now(timezone.utc).isoformat(),
        "total_value": round(total_value, 2),
        "invested": round(invested, 2),
        "cash": {
            "balance": cash_balance,
            "available": float(cash_summary["available"]),
            "unsettled": float(cash_summary["unsettled"]),
        },
        "stocks": {
            "market_value": round(stock_mv, 2),
            "cost_basis": round(stock_cost, 2),
            "profit_loss": round(stock_mv - stock_cost, 2),
            "positions": len(positions),
            "valuation_complete": not at_cost,
            "unpriced_symbols": at_cost,
            "items": [{**p, "market_value": round(p["market_value"], 2), "cost_basis": round(p["cost_basis"], 2),
                       "day_change": round(p["day_change"], 2) if p["day_change"] is not None else None}
                      for p in positions],
        },
        "bonds": {
            "market_value": round(bond_mv, 2),
            "cost_basis": round(bond_cost, 2),
            "profit_loss": round(bond_mv - bond_cost, 2),
            "positions": len(bond_docs),
            "valuation_complete": False,  # kein Live-Kursfeed für Anleihen
        },
        "profit_loss": round(profit_loss, 2),
        "profit_loss_pct": round(profit_loss / invested * 100, 4) if invested > 0 else 0.0,
        "day_change": round(day_change, 2),
        "day_change_pct": round(day_change / prev_total * 100, 4) if prev_total > 0 else 0.0,
        "net_flows_cum": cum_flows(flows, datetime.now(timezone.utc).date().isoformat()),
        # Erträge stecken bereits im Cash-Saldo — hier nur ausgewiesen, nie zusätzlich addiert.
        "realized": realized,
        "unrealized_pl": round(profit_loss, 2),
    }


async def restate_snapshot(db, ownership: dict, snap: dict, ctx: dict) -> dict:
    """Alt-Snapshots (calc_version < 2) auf die aktuelle Berechnungsbasis heben —
    nur bei der Ausgabe, ohne den gespeicherten Datensatz zu verändern."""
    if (snap.get("calc_version") or 1) >= CALC_VERSION:
        return snap
    day = snap.get("snapshot_date") or ""
    add_stock = add_stock_cost = add_bond = add_bond_cost = 0.0
    unpriced = set(snap.get("unpriced_symbols") or [])
    for p in ctx["stocks"]:
        if p["symbol"] in unpriced and _day(p["created_at"]) <= day:
            v = value_stock(p, None, ctx["admin_vals"].get(str(p["symbol"]).upper()))
            add_stock += v["market_value"]
            add_stock_cost += v["cost_basis"]
    if not _num(snap.get("bond_value")):
        for b in ctx["bonds"]:
            if _day(b.get("created_at")) <= day:
                mv, cost = bond_values(b)
                add_bond += mv
                add_bond_cost += cost
    out = dict(snap)
    out["stock_value"] = round(_num(snap.get("stock_value")) + add_stock, 2)
    out["bond_value"] = round(_num(snap.get("bond_value")) + add_bond, 2)
    out["total_value"] = round(_num(snap.get("total_value")) + add_stock + add_bond, 2)
    out["invested"] = round(_num(snap.get("invested")) + add_stock_cost + add_bond_cost, 2)
    out["profit_loss"] = round(_num(snap.get("profit_loss")) + (add_stock - add_stock_cost) + (add_bond - add_bond_cost), 2)
    out["profit_loss_pct"] = round(out["profit_loss"] / out["invested"] * 100, 4) if out["invested"] > 0 else 0.0
    out["restated"] = True
    return out


async def restate_context(db, ownership: dict) -> dict:
    return {
        "stocks": await db.stock_positions.find({**ownership, "is_active": {"$ne": False}}).to_list(500),
        "bonds": await db.bond_positions.find({**ownership, "is_active": {"$ne": False}}).to_list(500),
        "admin_vals": await ipo_valuation_map(db, ownership),
    }


def period_change(v0: float, f0: float, v1: float, f1: float) -> dict:
    """Wertänderung ohne externe Geldflüsse; Rendite nach einfacher Dietz-Methode."""
    flow = f1 - f0
    abs_ = (v1 - v0) - flow
    denom = v0 + 0.5 * flow
    return {"absolute": round(abs_, 2), "pct": round(abs_ / denom * 100, 4) if denom > 0 else None}
