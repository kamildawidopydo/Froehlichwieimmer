"""Aktien-Nachrichten zur Potenzial-Liste: gefilterte Sicht auf `news_articles` (nur echte, veröffentlichte Meldungen)."""

from __future__ import annotations

import asyncio
import json
import logging
import os
import re
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException, Query, Response

from news_images import ensure_image, image_states
from routes.news_sustainable import _db, _iso, _is_dup, _tokens

router = APIRouter(prefix="/api/content", tags=["news-potenzial"])
logger = logging.getLogger(__name__)
_IMG = _db.potenzial_news_images
_ANA = _db.potenzial_news_analysis
MAX_AGE_DAYS = 21

COMPANIES: Dict[str, tuple] = {
    "RHM": ("Rheinmetall", r"\bRheinmetall"),
    "IFX": ("Infineon Technologies", r"\bInfineon"),
    "DBK": ("Deutsche Bank", r"\bDeutsche[n]? Bank\b"),
    "ALV": ("Allianz", r"\bAllianz(?:-| SE\b| Global| Trade| Versicher|-Chef|-Konzern|-Aktie)|\bAllianz\b(?= (?:steigert|meldet|erhöht|senkt|übernimmt|verdient|hebt|kauft))"),
    "SIE": ("Siemens", r"\bSiemens\b(?![- ](?:Energy|Healthineers|Gamesa))"),
    "SAP": ("SAP", r"\bSAP\b"),
    "AMZN": ("Amazon", r"\bAmazon\b|\bAWS\b"),
    "GOOGL": ("Alphabet", r"\bAlphabet\b|\bGoogle\b"),
    "MSFT": ("Microsoft", r"\bMicrosoft\b"),
    "AAPL": ("Apple", r"\bApple\b"),
    "NVDA": ("NVIDIA", r"\bNvidia\b|\bNVIDIA\b"),
}
_RX = {k: re.compile(v[1], re.I if k not in ("SAP", "AAPL") else 0) for k, v in COMPANIES.items()}
_ANY = "|".join(v[1] for v in COMPANIES.values())
_NOISE = re.compile(r"rabatt|aktionspreis|angebot|deal\b|schnäppchen|prime day|black friday|erhältlich|gutschein|healthineers|siemens energy", re.I)


_MARKET = re.compile(r"^(?:DAX|MDAX|Dow|Nasdaq|Wall Street|Börse|Asiens Börsen|Aktienmärkte|Märkte|KI-Branche)\b|\bDAX\b", re.I)


def _symbols_of(d: dict) -> List[str]:
    title = d.get("title") or ""
    if _NOISE.search(title) or _MARKET.search(title):
        return []
    return [s for s, rx in _RX.items() if rx.search(title)]


async def _matching(symbol: Optional[str]) -> List[tuple]:
    since = datetime.now(timezone.utc) - timedelta(days=MAX_AGE_DAYS)
    q = {"is_published": True, "status": "published", "published_at": {"$gte": since},
         "title": {"$regex": _ANY, "$options": "i"}}
    proj = {"title": 1, "subtitle": 1, "summary": 1, "slug": 1, "source_names": 1, "source_urls": 1, "published_at": 1}
    docs = await _db.news_articles.find(q, proj).sort("published_at", -1).limit(400).to_list(400)
    out, seen, seen_sym_day = [], [], set()
    for d in docs:
        syms = _symbols_of(d)
        if symbol:
            syms = [symbol] if symbol in syms else []
        if not syms or not d.get("source_urls") or not d.get("slug"):
            continue
        toks, day = _tokens(d.get("title") or ""), (_iso(d.get("published_at")) or "")[:10]
        if _is_dup(toks, day, seen) or (syms[0], day) in seen_sym_day:
            continue
        seen.append((toks, day))
        seen_sym_day.add((syms[0], day))
        out.append((d, syms[0]))
    return out


def _img(aid: str, state: Dict[str, Any] | None) -> str | None:
    return f"/api/content/potenzial-news/image/{aid}" if state and state.get("status") == "ok" else None


@router.get("/potenzial-news")
async def potenzial_news(limit: int = Query(default=5, ge=1, le=20), offset: int = Query(default=0, ge=0, le=200),
                         symbol: Optional[str] = Query(default=None)) -> Dict[str, Any]:
    sym = (symbol or "").upper() or None
    if sym and sym not in COMPANIES:
        raise HTTPException(400, detail="Unbekanntes Unternehmen")
    matches = await _matching(sym)
    page = matches[offset:offset + limit]
    states = await image_states(_IMG, [str(d["_id"]) for d, _ in page])
    items = []
    for d, s in page:
        aid = str(d["_id"])
        ensure_image(_IMG, d, f"potenzial_{s}", states.get(aid))
        names = d.get("source_names") or []
        items.append({
            "id": aid, "slug": d["slug"], "title": d.get("title") or "",
            "summary": (d.get("subtitle") or d.get("summary") or "").strip()[:200],
            "image": _img(aid, states.get(aid)), "symbol": s, "company": COMPANIES[s][0],
            "source_name": names[0] if names else None, "published_at": _iso(d.get("published_at")),
        })
    return {"items": items, "has_more": len(matches) > offset + limit,
            "companies": [{"symbol": k, "name": v[0]} for k, v in COMPANIES.items()]}


_inflight: set = set()


async def _analyse(aid: str, sym: str, d: dict) -> None:
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    try:
        chat = LlmChat(api_key=os.environ["EMERGENT_LLM_KEY"], session_id=f"pot-{uuid.uuid4()}",
                       system_message="Du bist Finanzredakteur. Antworte nur mit JSON. Nutze ausschließlich Fakten aus dem gegebenen Text, "
                                      "erfinde keine Zahlen, Zitate oder Ereignisse. Keine Anlageempfehlung, keine Kursprognose.")
        chat.with_model("anthropic", "claude-sonnet-5")
        prompt = (f"Unternehmen: {COMPANIES[sym][0]}\nTitel: {d.get('title')}\nText: {(d.get('content') or '')[:5000]}\n\n"
                  "Gib JSON {\"bedeutung\": \"2-3 Sätze: Bedeutung der Meldung für das Unternehmen\", "
                  "\"branche\": \"2-3 Sätze: mögliche Auswirkungen auf die Branche, vorsichtig formuliert\"} zurück. "
                  "Wenn der Text dazu nichts hergibt, schreibe das sachlich.")
        raw = await chat.send_message(UserMessage(text=prompt))
        m = re.search(r"\{.*\}", str(raw), re.S)
        data = json.loads(m.group(0)) if m else {}
        if data.get("bedeutung") and data.get("branche"):
            await _ANA.update_one({"_id": aid}, {"$set": {"bedeutung": str(data["bedeutung"]), "branche": str(data["branche"]),
                                                         "created_at": datetime.now(timezone.utc)}}, upsert=True)
    except Exception as exc:  # noqa: BLE001
        logger.warning("potenzial analysis failed %s: %s", aid, exc)
    finally:
        _inflight.discard(aid)


@router.get("/potenzial-news/item/{slug}")
async def potenzial_news_item(slug: str) -> Dict[str, Any]:
    d = await _db.news_articles.find_one({"slug": slug, "is_published": True, "status": "published"})
    syms = _symbols_of(d) if d else []
    if not d or not syms:
        raise HTTPException(404, detail="Nachricht nicht gefunden")
    sym, aid = syms[0], str(d["_id"])
    state = (await image_states(_IMG, [aid])).get(aid)
    ensure_image(_IMG, d, f"potenzial_{sym}", state)
    ana = await _ANA.find_one({"_id": aid})
    if not ana and aid not in _inflight:
        _inflight.add(aid)
        asyncio.create_task(_analyse(aid, sym, d))
    names, urls = d.get("source_names") or [], d.get("source_urls") or []
    return {
        "id": aid, "slug": slug, "title": d.get("title") or "", "subtitle": d.get("subtitle") or "",
        "content": d.get("content") or d.get("summary") or "", "published_at": _iso(d.get("published_at")),
        "symbol": sym, "company": COMPANIES[sym][0], "image": _img(aid, state),
        "analysis": {"bedeutung": ana["bedeutung"], "branche": ana["branche"]} if ana else None,
        "sources": [{"name": names[i] if i < len(names) else "Originalquelle", "url": u} for i, u in enumerate(urls)],
    }


@router.get("/potenzial-news/image/{aid}")
async def potenzial_news_image(aid: str) -> Response:
    doc = await _IMG.find_one({"_id": aid, "status": "ok"}, {"data": 1})
    if not doc:
        raise HTTPException(404, detail="Bild nicht verfügbar")
    return Response(content=bytes(doc["data"]), media_type="image/webp", headers={"Cache-Control": "public, max-age=604800"})
