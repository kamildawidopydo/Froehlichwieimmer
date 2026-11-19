"""Krypto-Kurse und -Charts (EUR) über die bestehende yfinance-Anbindung – keine erfundenen Werte."""

from __future__ import annotations

import asyncio
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

from fastapi import APIRouter, HTTPException, Query

from routes.stock_public import _yf_history_sync

router = APIRouter(prefix="/api/content/crypto", tags=["crypto-market"])

COINS = [("BTC", "Bitcoin"), ("ETH", "Ethereum"), ("SOL", "Solana"), ("XRP", "XRP"),
         ("ADA", "Cardano"), ("LTC", "Litecoin"), ("LINK", "Chainlink"), ("AVAX", "Avalanche")]
CHART_COINS = ["BTC", "ETH", "SOL", "XRP"]
RANGES = {"1d": ("5d", "15m", 60), "1w": ("7d", "1h", 300), "1mo": ("1mo", "1d", 1800),
          "3mo": ("3mo", "1d", 3600), "6mo": ("6mo", "1d", 3600), "1y": ("1y", "1d", 7200)}
QUOTE_TTL = 60
_cache: Dict[str, Dict[str, Any]] = {}
_locks: Dict[str, asyncio.Lock] = {}


async def _series(code: str, period: str, interval: str, ttl: int) -> Dict[str, Any] | None:
    key = f"{code}:{period}:{interval}"
    hit = _cache.get(key)
    if hit and time.time() - hit["at"] < ttl:
        return hit
    async with _locks.setdefault(key, asyncio.Lock()):
        hit = _cache.get(key)
        if hit and time.time() - hit["at"] < ttl:
            return hit
        pts = await asyncio.to_thread(_yf_history_sync, f"{code}-EUR", period, interval)
        if pts:
            _cache[key] = {"at": time.time(), "fetched": time.time(), "points": pts, "stale": False}
        elif hit:
            hit.update(stale=True, at=time.time() - ttl + 30)
        return _cache.get(key)


def _fetched(s: Dict[str, Any]) -> str:
    return datetime.fromtimestamp(s.get("fetched", s["at"]), timezone.utc).isoformat()


def _ts(p: dict) -> datetime:
    t = p["t"]
    return t if isinstance(t, datetime) else datetime.fromisoformat(str(t).replace("Z", "+00:00"))


def _change_24h(pts: List[dict]) -> float | None:
    last = pts[-1]
    target = _ts(last) - timedelta(hours=24)
    older = [p for p in pts if _ts(p) <= target]
    if not older or not older[-1]["c"]:
        return None
    return round((last["c"] / older[-1]["c"] - 1) * 100, 3)


@router.get("/quotes")
async def crypto_quotes() -> Dict[str, Any]:
    res = await asyncio.gather(*(_series(c, "5d", "15m", QUOTE_TTL) for c, _ in COINS))
    items = []
    for (code, name), s in zip(COINS, res):
        if not s or not s.get("points"):
            items.append({"symbol": code, "name": name, "available": False})
            continue
        last = s["points"][-1]
        items.append({"symbol": code, "name": name, "available": True, "price": last["c"], "currency": "EUR",
                      "change_24h_pct": _change_24h(s["points"]), "as_of": _ts(last).isoformat(),
                      "fetched_at": _fetched(s), "stale": s.get("stale", False)})
    return {"items": items, "refresh_seconds": QUOTE_TTL}


@router.get("/charts")
async def crypto_charts(range: str = Query(default="1mo")) -> Dict[str, Any]:
    if range not in RANGES:
        raise HTTPException(400, detail="Ungültiger Zeitraum")
    period, interval, ttl = RANGES[range]
    res = await asyncio.gather(*(_series(c, period, interval, ttl) for c in CHART_COINS))
    names = dict(COINS)
    items = []
    for code, s in zip(CHART_COINS, res):
        pts = (s or {}).get("points") or []
        if range == "1d" and pts:
            cut = _ts(pts[-1]) - timedelta(hours=24)
            pts = [p for p in pts if _ts(p) >= cut]
        if len(pts) < 2:
            items.append({"symbol": code, "name": names[code], "available": False})
            continue
        first, last = pts[0]["c"], pts[-1]["c"]
        items.append({"symbol": code, "name": names[code], "available": True, "currency": "EUR",
                      "price": last, "change_pct": round((last / first - 1) * 100, 3) if first else None,
                      "as_of": _ts(pts[-1]).isoformat(), "fetched_at": _fetched(s), "stale": s.get("stale", False),
                      "series": [round(p["c"], 6) for p in pts]})
    return {"range": range, "items": items}
