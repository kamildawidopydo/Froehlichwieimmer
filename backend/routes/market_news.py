"""Finanznachrichten (Original-Meldungen aus RSS-Feeds) — Startseiten-Nachrichtenbereich.

Zeigt ausschließlich echte Meldungen (Titel, Vorspann, Bild, Quelle, Zeit, Link zum
Original). Keine KI-Umschreibung. Aktualisierung: stale-while-revalidate alle 15 Min.
"""
from __future__ import annotations

import asyncio
import hashlib
import html
import logging
import os
import re
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from typing import List, Optional

import feedparser
import httpx
from fastapi import APIRouter, Query
from motor.motor_asyncio import AsyncIOMotorClient

from news_synthesizer import _extract_rss_image, _norm_tokens, _title_similarity

logger = logging.getLogger(__name__)

_client = AsyncIOMotorClient(os.environ["MONGO_URL"], tz_aware=True)
_db = _client[os.environ["DB_NAME"]]
_col = _db.market_news
_meta = _db.market_news_meta

router = APIRouter(prefix="/api/market-news", tags=["market-news"])

REFRESH_INTERVAL = timedelta(minutes=15)
RETENTION = timedelta(days=7)
_refresh_lock = asyncio.Lock()

FEEDS = [
    {"source": "tagesschau.de", "url": "https://www.tagesschau.de/wirtschaft/finanzen/index~rss2.xml", "default": "boerse"},
    {"source": "tagesschau.de", "url": "https://www.tagesschau.de/wirtschaft/index~rss2.xml", "default": "wirtschaft"},
    {"source": "FAZ", "url": "https://www.faz.net/rss/aktuell/finanzen/", "default": "boerse"},
    {"source": "Handelsblatt", "url": "https://www.handelsblatt.com/contentexport/feed/finanzen", "default": "boerse"},
    {"source": "WirtschaftsWoche", "url": "https://www.wiwo.de/contentexport/feed/rss/finanzen", "default": "boerse"},
    {"source": "manager magazin", "url": "https://www.manager-magazin.de/finanzen/index.rss", "default": "boerse"},
    {"source": "SPIEGEL", "url": "https://www.spiegel.de/wirtschaft/index.rss", "default": "wirtschaft"},
    {"source": "ZEIT ONLINE", "url": "https://newsfeed.zeit.de/wirtschaft/index", "default": "wirtschaft"},
    {"source": "n-tv", "url": "https://www.n-tv.de/wirtschaft/rss", "default": "wirtschaft"},
    {"source": "Deutsche Welle", "url": "https://rss.dw.com/xml/rss-de-eco", "default": "wirtschaft"},
    {"source": "EZB", "url": "https://www.ecb.europa.eu/rss/press.html", "default": "zinsen"},
]

CATEGORIES = [
    {"slug": "alle", "label": "Alle Nachrichten"},
    {"slug": "boerse", "label": "Börse"},
    {"slug": "wirtschaft", "label": "Wirtschaft"},
    {"slug": "unternehmen", "label": "Unternehmen"},
    {"slug": "zinsen", "label": "Zinsen"},
    {"slug": "immobilien", "label": "Immobilien"},
    {"slug": "rohstoffe", "label": "Rohstoffe"},
]
_CAT_SLUGS = {c["slug"] for c in CATEGORIES}

# Reihenfolge = Priorität bei Gleichstand
CATEGORY_KEYWORDS = {
    "rohstoffe": ["gold", "silber", "ölpreis", "öl ", "brent", "wti", "opec", "rohstoff", "kupfer", "erdgas", "gaspreis", "lithium"],
    "immobilien": ["immobilie", "wohnung", "miete", "bauzins", "baufinanzierung", "hauspreis", "wohnungsbau", "vonovia", "gewerbeimmobilie"],
    "zinsen": ["ezb", "zins", "leitzins", "fed ", "federal reserve", "notenbank", "zentralbank", "inflation", "lagarde", "powell", "bundesbank", "anleihe", "rendite", "geldpolitik", "monetary"],
    "boerse": ["dax", "börse", "aktie", "s&p", "nasdaq", "dow jones", "mdax", "index", "kurs", "anleger", "marktbericht", "wall street", "euro stoxx", "etf", "dollar", "euro ", "devisen", "wechselkurs", "bitcoin"],
    "unternehmen": ["quartal", "umsatz", "gewinn", "konzern", "chef", "vorstand", "übernahme", "stellenabbau", "bilanz", "prognose", "ag ", "se ", "milliardenauftrag", "fusion"],
    "wirtschaft": ["konjunktur", "wirtschaft", "bip", "wachstum", "export", "zoll", "handel", "arbeitsmarkt", "ifo", "rezession", "haushalt", "steuer"],
}

EXCLUDE = ["fußball", "bundesliga", "promi", "horoskop", "rezept", "tatort", "gewinnspiel"]

_TAG_RE = re.compile(r"<[^>]+>")


def _clean(text: str) -> str:
    t = html.unescape(_TAG_RE.sub(" ", text or ""))
    return re.sub(r"\s+", " ", t).strip()


_CAT_PATTERNS = {
    cat: [re.compile(r"(?<![\wäöüß])" + re.escape(k.strip()), re.IGNORECASE) for k in keys]
    for cat, keys in CATEGORY_KEYWORDS.items()
}
_CAT_WEIGHT = {"boerse": 1.5, "zinsen": 1.3, "rohstoffe": 1.3, "immobilien": 1.3}
_PREFIX_RE = re.compile(r"^[^:]{2,40}:\s+")
_NUM_RE = re.compile(r"\d[\d.,]{2,}")
_YEARS = {str(y) for y in range(1990, 2100)}


def _categorize(text: str, default: str) -> str:
    best, score = default, 0.0
    for cat, pats in _CAT_PATTERNS.items():
        n = sum(1 for p in pats if p.search(text)) * _CAT_WEIGHT.get(cat, 1.0)
        if n > score:
            best, score = cat, n
    return best


def _story_key(title: str) -> str:
    return _PREFIX_RE.sub("", title or "")


def _same_story(a: dict, b: dict) -> bool:
    ta, tb = _story_key(a["title"]), _story_key(b["title"])
    if max(_title_similarity(ta, tb), _title_similarity(a["title"], b["title"])) >= 0.45:
        return True
    ka = _norm_tokens(f"{a['title']} {(a.get('summary') or '')[:160]}")
    kb = _norm_tokens(f"{b['title']} {(b.get('summary') or '')[:160]}")
    if not ka or not kb:
        return False
    nums_a = {n.rstrip(".,") for n in _NUM_RE.findall(ta)} - _YEARS
    nums_b = {n.rstrip(".,") for n in _NUM_RE.findall(tb)} - _YEARS
    if nums_a & nums_b and len(ka & kb) >= 1:
        return True
    return len(ka & kb) / len(ka | kb) >= 0.3


def _published(entry) -> Optional[datetime]:
    for key in ("published", "updated"):
        raw = entry.get(key)
        if raw:
            try:
                dt = parsedate_to_datetime(raw)
                return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
            except Exception:  # noqa: BLE001
                pass
    for key in ("published_parsed", "updated_parsed"):
        st = entry.get(key)
        if st:
            return datetime(*st[:6], tzinfo=timezone.utc)
    return None


def _norm_url(u: str) -> str:
    return (u or "").split("?")[0].split("#")[0].rstrip("/")


async def _fetch_feed(client: httpx.AsyncClient, feed: dict) -> List[dict]:
    try:
        r = await client.get(feed["url"])
        r.raise_for_status()
    except Exception as exc:  # noqa: BLE001
        logger.warning("market_news feed failed %s: %s", feed["url"], exc)
        return []
    items = []
    for e in feedparser.parse(r.content).entries:
        title = _clean(e.get("title", ""))
        link = e.get("link") or ""
        if not title or not link.startswith("http"):
            continue
        summary = _clean(e.get("summary", ""))[:400]
        text = f"{title} {summary}"
        if any(x in text.lower() for x in EXCLUDE):
            continue
        pub = _published(e) or datetime.now(timezone.utc)
        img = _extract_rss_image(e)
        items.append({
            "title": title,
            "summary": summary,
            "url": link,
            "image_url": img if img and img.startswith("https") else None,
            "source": feed["source"],
            "category": _categorize(text, feed["default"]),
            "published_at": pub,
        })
    return items


async def _mark_duplicates(now: datetime) -> None:
    """Gleiche Meldung mehrerer Quellen: älteste/erste behalten, übrige als Dublette markieren."""
    docs = await _col.find(
        {"published_at": {"$gte": now - timedelta(days=3)}},
        {"title": 1, "summary": 1, "published_at": 1, "image_url": 1, "duplicate_of": 1},
    ).sort("published_at", -1).to_list(2000)
    kept: List[dict] = []
    for d in docs:
        window = [k for k in kept if abs((k["published_at"] - d["published_at"]).total_seconds()) <= 12 * 3600]
        match = next((k for k in window if _same_story(k, d)), None)
        if match:
            if d.get("duplicate_of") != match["_id"]:
                await _col.update_one({"_id": d["_id"]}, {"$set": {"duplicate_of": match["_id"]}})
        else:
            if d.get("duplicate_of"):
                await _col.update_one({"_id": d["_id"]}, {"$unset": {"duplicate_of": ""}})
            kept.append(d)


async def refresh_market_news() -> dict:
    async with _refresh_lock:
        await _col.create_index([("published_at", -1)])
        headers = {"User-Agent": "Mozilla/5.0 (FroehlichNews/1.0)"}
        async with httpx.AsyncClient(timeout=12, follow_redirects=True, headers=headers) as client:
            results = await asyncio.gather(*[_fetch_feed(client, f) for f in FEEDS])
        now = datetime.now(timezone.utc)
        cutoff = now - RETENTION
        inserted = 0
        for item in sorted((i for r in results for i in r), key=lambda x: x["published_at"], reverse=True):
            if item["published_at"] < cutoff or item["published_at"] > now + timedelta(hours=1):
                continue
            uid = hashlib.sha1(_norm_url(item["url"]).encode()).hexdigest()
            if await _col.find_one({"_id": uid}, {"_id": 1}):
                continue
            await _col.insert_one({"_id": uid, **item, "fetched_at": now})
            inserted += 1
        await _mark_duplicates(now)
        await _meta.update_one({"_id": "refresh"}, {"$set": {"at": now, "inserted": inserted}}, upsert=True)
        logger.info("market_news refresh inserted=%s", inserted)
        return {"inserted": inserted, "at": now.isoformat()}


async def _ensure_fresh() -> Optional[datetime]:
    meta = await _meta.find_one({"_id": "refresh"})
    last = meta.get("at") if meta else None
    if last is None:
        await refresh_market_news()
        meta = await _meta.find_one({"_id": "refresh"})
        return meta.get("at") if meta else None
    if datetime.now(timezone.utc) - last >= REFRESH_INTERVAL and not _refresh_lock.locked():
        asyncio.create_task(refresh_market_news())
    return last


def _serialize(d: dict) -> dict:
    return {
        "id": d["_id"],
        "title": d["title"],
        "summary": d.get("summary") or "",
        "url": d["url"],
        "image_url": d.get("image_url"),
        "source": d["source"],
        "category": d["category"],
        "published_at": d["published_at"].isoformat(),
    }


@router.get("/categories")
async def market_news_categories():
    return {"categories": CATEGORIES}


@router.get("")
async def list_market_news(
    category: str = Query("alle"),
    q: str = Query("", max_length=100),
    offset: int = Query(0, ge=0, le=500),
    limit: int = Query(8, ge=1, le=40),
):
    last = await _ensure_fresh()
    query: dict = {"published_at": {"$gte": datetime.now(timezone.utc) - RETENTION}, "duplicate_of": {"$exists": False}}
    if category in _CAT_SLUGS and category != "alle":
        query["category"] = category
    if q.strip():
        rx = re.escape(q.strip())
        query["$or"] = [{"title": {"$regex": rx, "$options": "i"}}, {"summary": {"$regex": rx, "$options": "i"}}]
    total = await _col.count_documents(query)
    docs = await _col.find(query).sort("published_at", -1).skip(offset).limit(limit).to_list(limit)
    return {
        "items": [_serialize(d) for d in docs],
        "total": total,
        "offset": offset,
        "limit": limit,
        "updated_at": last.isoformat() if last else None,
        "refresh_minutes": int(REFRESH_INTERVAL.total_seconds() // 60),
    }
