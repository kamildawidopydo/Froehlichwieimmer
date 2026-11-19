"""Nachhaltigkeits-Nachrichten: gefilterte Sicht auf die bestehende Kollektion `news_articles`."""

from __future__ import annotations

import os
import re
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

from fastapi import APIRouter, HTTPException, Query, Response
from motor.motor_asyncio import AsyncIOMotorClient

from news_images import ensure_image, image_states

_db = AsyncIOMotorClient(os.environ["MONGO_URL"], tz_aware=True)[os.environ["DB_NAME"]]

router = APIRouter(prefix="/api/content", tags=["news-sustainable"])
_IMG = _db.sustainable_news_images
_STATUS = _db.news_update_status


async def record_news_run(kind: str, ok: bool) -> None:
    now = datetime.now(timezone.utc)
    if kind == "fetch":
        await _STATUS.update_one({"_id": "news"}, {"$set": {"fetch_ok": ok, "fetch_at": now}}, upsert=True)
        return
    st = await _STATUS.find_one({"_id": "news"}) or {}
    upd = {"synth_at": now, "synth_ok": ok}
    if ok and st.get("fetch_ok"):
        upd["last_success_at"] = now
    await _STATUS.update_one({"_id": "news"}, {"$set": upd}, upsert=True)


@router.get("/sustainable-news/status")
async def sustainable_news_status() -> Dict[str, Any]:
    st = await _STATUS.find_one({"_id": "news"}) or {}
    failed = st.get("fetch_ok") is False or st.get("synth_ok") is False
    return {"last_success_at": _iso(st.get("last_success_at")), "last_attempt_failed": failed, "interval_minutes": 15}

BRANDS = [
    (r"siemens energy", "ENR.DE", "Siemens Energy"), (r"vestas", "VWS.CO", "Vestas"), (r"first solar", "FSLR", "First Solar"),
    (r"schneider electric", "SU.PA", "Schneider Electric"), (r"lynas", "LYC.AX", "Lynas"), (r"mp materials", "MP", "MP Materials"),
    (r"albemarle", "ALB", "Albemarle"), (r"fluence", "FLNC", "Fluence"), (r"umicore", "UMI.BR", "Umicore"),
    (r"veolia", "VIE.PA", "Veolia"), (r"xylem", "XYL", "Xylem"), (r"iberdrola", "IBE.MC", "Iberdrola"),
    (r"nvidia", "NVDA", "NVIDIA"), (r"\basml\b", "ASML.AS", "ASML"), (r"infineon", "IFX.DE", "Infineon Technologies"),
    (r"siemens(?! energy| healthineers)", "SIE.DE", "Siemens"), (r"\babb\b", "ABBN.SW", "ABB"), (r"\bamd\b", "AMD", "AMD"),
    (r"\btsmc\b", "TSM", "TSMC"),
]
_BRANDS = [(re.compile(rx, re.I), s, n) for rx, s, n in BRANDS]


def _related(text: str) -> List[Dict[str, str]]:
    out, seen = [], set()
    for rx, sym, name in _BRANDS:
        if sym not in seen and rx.search(text):
            seen.add(sym)
            out.append({"symbol": sym, "name": name})
    return out[:4]


def _balanced(matches: List[tuple], n: int) -> List[tuple]:
    buckets: Dict[str, List[tuple]] = {}
    for m in matches:
        buckets.setdefault(m[1], []).append(m)
    picked: List[tuple] = []
    while len(picked) < n and any(buckets.values()):
        for key in list(buckets):
            if buckets[key] and len(picked) < n:
                picked.append(buckets[key].pop(0))
    ids = {id(m) for m in picked}
    head = sorted(picked, key=lambda m: _iso(m[0].get("published_at")) or "", reverse=True)
    return head + [m for m in matches if id(m) not in ids]

MAX_AGE_DAYS = 90

TOPICS: Dict[str, str] = {
    "rohstoffe": r"seltene[n]? erden|lithium|kupfer|graphit|kobalt|strategische rohstoff|rohstoffversorgung|rohstoffsicherheit",
    "recycling": r"recycling|kreislaufwirtschaft|wiederverwert|rohstoffrückgewinn",
    "wasser": r"wasserversorg|wassertechn|wasseraufbereit|wasserwirtschaft|wasserknapp|wasserinfrastruktur|abwasser|trinkwasser|umwelttechn|ressourceneffizien",
    "batterien": r"batterie|akku|energiespeicher|zellfertigung|ladeinfrastruktur|ladesäule|ladestation",
    "energie": r"erneuerbar|windkraft|windpark|windenergie|offshore-wind|solar|photovoltaik|stromnetz|netzausbau|wasserstoff|energiewende|ökostrom",
    "technologie": r"halbleiter|chipfabrik|chipgeschäft|robotik|industrieroboter|energieeffizien|rechenzentr\w*.*(strom|energie|umwelt|ressourc|wasser)|(strom|energie|umwelt|ressourc|wasser)\w*.*rechenzentr",
    "aktien": r"nachhaltige[nr]? (investition|geldanlage|anlage|fonds|aktie|finanz|rohstoff)|\besg\b|klimaneutral|dekarbonis|grüne anleihe|green bond|nachhaltigkeitsbericht|nachhaltigkeitsstrateg",
}
TOPIC_LABELS = {
    "aktien": "Nachhaltige Aktien", "energie": "Erneuerbare Energien", "rohstoffe": "Rohstoffe", "batterien": "Batterien & Speicher",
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


async def _matching_docs(topic: str) -> List[tuple]:
    pattern = TOPICS[topic] if topic != "all" else "|".join(TOPICS.values())
    since = datetime.now(timezone.utc) - timedelta(days=MAX_AGE_DAYS)
    q = {
        "is_published": True, "status": "published", "published_at": {"$gte": since},
        "title": {"$regex": pattern, "$options": "i"},
    }
    proj = {"title": 1, "subtitle": 1, "summary": 1, "slug": 1, "source_names": 1, "source_urls": 1, "published_at": 1}
    docs = await _db.news_articles.find(q, proj).sort("published_at", -1).limit(800).to_list(800)
    out: List[tuple] = []
    seen: List[tuple] = []
    for d in docs:
        title = d.get("title") or ""
        if not d.get("source_urls") or not d.get("slug") or _EXCLUDE.search(title):
            continue
        key = _topic_of(title)
        if not key or (topic != "all" and key != topic):
            continue
        toks = _tokens(title)
        day = (_iso(d.get("published_at")) or "")[:10]
        if _is_dup(toks, day, seen):
            continue
        seen.append((toks, day))
        out.append((d, key))
    return out


def _image_url(aid: str, state: Dict[str, Any] | None) -> str | None:
    return f"/api/content/sustainable-news/image/{aid}" if state and state.get("status") == "ok" else None


@router.get("/sustainable-news")
async def sustainable_news(
    topic: str = Query(default="all"),
    limit: int = Query(default=6, ge=1, le=60),
    offset: int = Query(default=0, ge=0, le=500),
) -> Dict[str, Any]:
    if topic != "all" and topic not in TOPICS:
        raise HTTPException(400, detail="Unbekannte Kategorie")
    matches = await _matching_docs(topic)
    if topic == "all":
        matches = _balanced(matches, 12)
    page = matches[offset:offset + limit]
    texts = {x["_id"]: f"{x.get('title') or ''} {x.get('subtitle') or ''} {x.get('content') or ''}" for x in await _db.news_articles.find(
        {"_id": {"$in": [d["_id"] for d, _ in page]}}, {"title": 1, "subtitle": 1, "content": 1}).to_list(len(page) or 1)}
    states = await image_states(_IMG, [str(d["_id"]) for d, _ in page])
    items = []
    for d, key in page:
        aid = str(d["_id"])
        ensure_image(_IMG, d, key, states.get(aid))
        names = d.get("source_names") or []
        items.append({
            "id": aid, "slug": d["slug"], "title": d.get("title") or "",
            "summary": (d.get("subtitle") or d.get("summary") or "").strip()[:240],
            "image": _image_url(aid, states.get(aid)),
            "source_name": names[0] if names else None, "source_url": d["source_urls"][0],
            "published_at": _iso(d.get("published_at")), "topic": key, "topic_label": TOPIC_LABELS[key],
            "related": _related(texts.get(d["_id"], "")),
        })
    return {"items": items, "has_more": len(matches) > offset + limit}


@router.get("/sustainable-news/item/{slug}")
async def sustainable_news_item(slug: str) -> Dict[str, Any]:
    d = await _db.news_articles.find_one({"slug": slug, "is_published": True, "status": "published"})
    title = (d or {}).get("title") or ""
    key = _topic_of(title) if d else None
    if not d or not key or _EXCLUDE.search(title):
        raise HTTPException(404, detail="Nachricht nicht gefunden")
    aid = str(d["_id"])
    state = (await image_states(_IMG, [aid])).get(aid)
    ensure_image(_IMG, d, key, state)
    related = _related(f"{title} {d.get('subtitle') or ''} {d.get('content') or ''}")
    names = d.get("source_names") or []
    urls = d.get("source_urls") or []
    return {
        "id": aid, "slug": slug, "title": title, "subtitle": d.get("subtitle") or "",
        "content": d.get("content") or d.get("summary") or "",
        "published_at": _iso(d.get("published_at")), "topic": key, "topic_label": TOPIC_LABELS[key],
        "image": _image_url(aid, state),
        "sources": [{"name": names[i] if i < len(names) else "Originalquelle", "url": u} for i, u in enumerate(urls)],
        "related": related,
    }


@router.get("/sustainable-news/image/{aid}")
async def sustainable_news_image(aid: str) -> Response:
    doc = await _IMG.find_one({"_id": aid, "status": "ok"}, {"data": 1})
    if not doc:
        raise HTTPException(404, detail="Bild nicht verfügbar")
    return Response(content=bytes(doc["data"]), media_type="image/webp", headers={"Cache-Control": "public, max-age=604800"})
