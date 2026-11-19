"""Nachhaltigkeits-Nachrichten: gefilterte Sicht auf die bestehende Kollektion `news_articles`."""

from __future__ import annotations

import os
import re
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

from fastapi import APIRouter, HTTPException, Query
from motor.motor_asyncio import AsyncIOMotorClient

_db = AsyncIOMotorClient(os.environ["MONGO_URL"], tz_aware=True)[os.environ["DB_NAME"]]

router = APIRouter(prefix="/api/content", tags=["news-sustainable"])

MAX_AGE_DAYS = 90

TOPICS: Dict[str, str] = {
    "rohstoffe": r"seltene[n]? erden|lithium|kupfer|graphit|kobalt|strategische rohstoff|rohstoffversorgung|rohstoffsicherheit",
    "recycling": r"recycling|kreislaufwirtschaft|wiederverwert|rohstoffrückgewinn",
    "wasser": r"wasserversorg|wassertechn|wasseraufbereit|wasserwirtschaft|wasserknapp|wasserinfrastruktur|abwasser|trinkwasser|umwelttechn|ressourceneffizien",
    "energie": r"erneuerbar|windkraft|windpark|windenergie|offshore-wind|solar|photovoltaik|stromnetz|netzausbau|energiespeicher|batteriespeicher|wasserstoff|energiewende|ökostrom",
    "technologie": r"halbleiter|chipfabrik|chipgeschäft|robotik|industrieroboter|energieeffizien|rechenzentr\w*.*(strom|energie|umwelt|ressourc|wasser)|(strom|energie|umwelt|ressourc|wasser)\w*.*rechenzentr",
    "aktien": r"nachhaltige[nr]? (investition|geldanlage|anlage|fonds|aktie|finanz|rohstoff)|\besg\b|klimaneutral|dekarbonis|grüne anleihe|green bond|nachhaltigkeitsbericht|nachhaltigkeitsstrateg",
}
TOPIC_LABELS = {
    "aktien": "Nachhaltige Aktien", "energie": "Erneuerbare Energien", "rohstoffe": "Rohstoffe",
    "technologie": "Technologie & Innovation", "recycling": "Recycling", "wasser": "Wasser",
}
_COMPILED = {k: re.compile(v, re.I) for k, v in TOPICS.items()}
_EXCLUDE = re.compile(r"^keine wirtschafts|produktanzeige|drohnen|angriff", re.I)
_WORD = re.compile(r"[a-zäöüß0-9]{4,}", re.I)


def _topic_of(text: str) -> str | None:
    for key, rx in _COMPILED.items():
        if rx.search(text):
            return key
    return None


def _tokens(title: str) -> set:
    return {w.lower() for w in _WORD.findall(title or "")}


def _is_dup(tokens: set, day: str, seen: List[tuple]) -> bool:
    for s, d in seen:
        shared = len(tokens & s)
        if shared / max(1, len(tokens | s)) >= 0.45 or (d == day and shared >= 2):
            return True
    return False


def _iso(dt: Any) -> str | None:
    return dt.isoformat() if isinstance(dt, datetime) else (dt if isinstance(dt, str) else None)


@router.get("/sustainable-news")
async def sustainable_news(
    topic: str = Query(default="all"),
    limit: int = Query(default=6, ge=1, le=24),
    offset: int = Query(default=0, ge=0, le=500),
) -> Dict[str, Any]:
    if topic != "all" and topic not in TOPICS:
        raise HTTPException(400, detail="Unbekannte Kategorie")
    pattern = TOPICS[topic] if topic != "all" else "|".join(TOPICS.values())
    since = datetime.now(timezone.utc) - timedelta(days=MAX_AGE_DAYS)
    q = {
        "is_published": True, "status": "published", "published_at": {"$gte": since},
        "title": {"$regex": pattern, "$options": "i"},
    }
    proj = {"title": 1, "subtitle": 1, "summary": 1, "image_url": 1, "image_attribution": 1,
            "source_names": 1, "source_urls": 1, "published_at": 1}
    docs = await _db.news_articles.find(q, proj).sort("published_at", -1).limit(800).to_list(800)

    items: List[Dict[str, Any]] = []
    seen: List[tuple] = []
    for d in docs:
        urls = d.get("source_urls") or []
        if not urls:
            continue
        title = d.get("title") or ""
        if _EXCLUDE.search(title):
            continue
        key = _topic_of(title)
        if not key or (topic != "all" and key != topic):
            continue
        toks = _tokens(title)
        day = (_iso(d.get("published_at")) or "")[:10]
        if _is_dup(toks, day, seen):
            continue
        seen.append((toks, day))
        summary = (d.get("subtitle") or d.get("summary") or "").strip()
        names = d.get("source_names") or []
        items.append({
            "id": str(d["_id"]),
            "title": title,
            "summary": summary[:240],
            "image_url": d.get("image_url"),
            "image_attribution": d.get("image_attribution"),
            "source_name": names[0] if names else None,
            "source_url": urls[0],
            "published_at": _iso(d.get("published_at")),
            "topic": key,
            "topic_label": TOPIC_LABELS[key],
        })
    page = items[offset:offset + limit]
    return {"items": page, "has_more": len(items) > offset + limit}
