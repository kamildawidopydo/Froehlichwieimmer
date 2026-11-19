"""Börsenüberblick für die 19 Nachhaltigkeits-Aktien – nutzt ausschließlich die bestehende Kurshistorie."""

from __future__ import annotations

import asyncio
from typing import Any, Dict, List

from fastapi import APIRouter, HTTPException, Query

from routes.stock_public import stock_history

router = APIRouter(prefix="/api/content", tags=["sustainable-market"])

SYMBOLS = ["ENR.DE", "VWS.CO", "FSLR", "SU.PA", "LYC.AX", "MP", "ALB", "FLNC", "UMI.BR", "VIE.PA", "XYL", "IBE.MC",
           "NVDA", "ASML.AS", "IFX.DE", "SIE.DE", "ABBN.SW", "AMD", "TSM"]
RANGES = {"1d": "1d", "1w": "5d", "1mo": "1mo", "1y": "1y"}
_SEM = asyncio.Semaphore(6)


def _closes(points: List[dict]) -> List[float] | None:
    vals = [p["close"] for p in points if isinstance(p.get("close"), (int, float))]
    return vals if len(vals) >= 2 else None


async def _one(sym: str, rk: str) -> Dict[str, Any]:
    try:
        async with _SEM:
            day, series = await asyncio.gather(stock_history(sym, "5d"), stock_history(sym, RANGES[rk]))
    except HTTPException:
        return {"symbol": sym, "available": False}
    pts = day.get("points") or []
    if day.get("currency") != "EUR" or len(pts) < 2:
        return {"symbol": sym, "available": False}
    last = pts[-1]
    last_day = str(last.get("timestamp", ""))[:10]
    prev = [p for p in pts if str(p.get("timestamp", ""))[:10] < last_day]
    native = day.get("native_currency") or "EUR"
    nat = lambda p: p.get("native_close", p.get("close"))  # noqa: E731
    out: Dict[str, Any] = {
        "symbol": sym, "available": True, "price_eur": last["close"], "native_currency": native,
        "price_native": nat(last), "as_of": last.get("timestamp"), "data_status": day.get("data_status"),
        "fx": day.get("fx"), "change_pct": None, "change_native": None, "series": _closes(series.get("points") or []),
    }
    if prev and nat(prev[-1]):
        out["change_native"] = round(nat(last) - nat(prev[-1]), 4)
        out["change_pct"] = round((nat(last) / nat(prev[-1]) - 1) * 100, 3)
    return out


@router.get("/sustainable-market")
async def sustainable_market(range: str = Query(default="1mo")) -> Dict[str, Any]:
    if range not in RANGES:
        raise HTTPException(400, detail="Ungültiger Zeitraum")
    items = await asyncio.gather(*(_one(s, range) for s in SYMBOLS))
    return {"range": range, "items": {i["symbol"]: i for i in items}}
