"""Unternehmensnachrichten für „Deutschland im Fokus“ und „Aktuelle Entwicklungen an den Aktienmärkten“.

Nur offizielle Presse-Feeds der Unternehmen selbst (Überschrift, kurzer Anriss, Link
zum Original). Zuordnung ausschließlich über das Börsenkürzel des Feeds — keine
Stichwortsuche, damit keine fremden Meldungen einem Unternehmen zugeordnet werden.
"""
from __future__ import annotations

import asyncio
import hashlib
import html
import json
import logging
import os
import re
from datetime import datetime, timedelta, timezone
from typing import List, Optional

import feedparser
import httpx
from fastapi import APIRouter, Query, Response
from motor.motor_asyncio import AsyncIOMotorClient

logger = logging.getLogger(__name__)

_client = AsyncIOMotorClient(os.environ["MONGO_URL"], tz_aware=True)
_db = _client[os.environ["DB_NAME"]]
_col = _db.company_news
_meta = _db.company_news_meta

router = APIRouter(prefix="/api/company-news", tags=["company-news"])

REFRESH_INTERVAL = timedelta(minutes=15)
CURRENT_WINDOW = timedelta(hours=24)
RETENTION = timedelta(days=90)
UA = "Mozilla/5.0 (compatible; HXFM-News/1.0; +https://essenceinvest.com)"

# Börsenkürzel → offizielle Presse-Feeds (ISIN als eindeutige Kennung). Alle Titel sind DAX-Mitglieder.
COMPANY_FEEDS = {
    "SAP": {"name": "SAP", "isin": "DE0007164600", "sector": "technologie", "feeds": [
        {"url": "https://news.sap.com/germany/feed/", "source": "SAP News Center", "lang": "de"},
        {"url": "https://news.sap.com/feed/", "source": "SAP News Center (global)", "lang": "en"},
    ]},
    "SIE": {"name": "Siemens", "isin": "DE0007236101", "sector": "industrie", "feeds": [
        {"url": "https://press.siemens.com/global/de/rss.xml", "source": "Siemens Press", "lang": "de"},
    ]},
    "DBK": {"name": "Deutsche Bank", "isin": "DE0005140008", "sector": "banken", "feeds": [
        {"url": "https://www.db.com/api/sitemap/www.db.com/rss/1?newscount=30", "source": "Deutsche Bank Newsroom", "lang": "en"},
    ]},
    "VOW3": {"name": "Volkswagen", "isin": "DE0007664039", "sector": "automobil", "feeds": [
        {"url": "https://www.volkswagen-group.com/de/feeds/pressemitteilungen", "source": "Volkswagen Group Presse", "lang": "de"},
    ]},
    "DTE": {"name": "Deutsche Telekom", "isin": "DE0005557508", "sector": "technologie", "feeds": [
        {"url": "https://www.telekom.com/de/newsroom/aktuelles/medieninformationen.rss.feed.391798.xml", "source": "Deutsche Telekom Medieninformationen", "lang": "de"},
    ]},
    "HEN3": {"name": "Henkel", "isin": "DE0006048432", "sector": "industrie", "feeds": [
        {"url": "https://www.henkel.de/service/de/197842/asFeed/index.xml", "source": "Henkel Presse", "lang": "de"},
    ]},
    "NVDA": {"name": "NVIDIA", "isin": "US67066G1040", "sector": "technologie", "region": "us", "feeds": [
        {"url": "https://nvidianews.nvidia.com/releases.xml", "source": "NVIDIA Newsroom", "lang": "en"},
    ]},
    "AAPL": {"name": "Apple", "isin": "US0378331005", "sector": "technologie", "region": "us", "feeds": [
        {"url": "https://www.apple.com/newsroom/rss-feed.rss", "source": "Apple Newsroom", "lang": "en"},
    ]},
    "MSFT": {"name": "Microsoft", "isin": "US5949181045", "sector": "technologie", "region": "us", "feeds": [
        {"url": "https://news.microsoft.com/source/feed/", "source": "Microsoft Source", "lang": "en"},
    ]},
    "AMZN": {"name": "Amazon", "isin": "US0231351067", "sector": "technologie", "region": "us", "feeds": [
        {"url": "https://www.aboutamazon.com/news/rss", "source": "About Amazon", "lang": "en"},
    ]},
    "GOOGL": {"name": "Alphabet (Google)", "isin": "US02079K3059", "sector": "technologie", "region": "us", "feeds": [
        {"url": "https://blog.google/rss/", "source": "Google Blog", "lang": "en"},
    ]},
}

SECTOR_BY_SYMBOL = {
    "SAP": "technologie", "IFX": "technologie", "DTE": "technologie",
    "MBG": "automobil", "BMW": "automobil", "VOW3": "automobil",
    "ALV": "banken", "DBK": "banken", "MUV2": "banken", "CBK": "banken",
    "RWE": "energie", "EOAN": "energie", "ENR": "energie",
    "SIE": "industrie", "BAS": "industrie", "RHM": "industrie", "DHL": "industrie", "HEN3": "industrie",
}

TOPIC_KEYWORDS = {
    "quartalszahlen": ["quartal", "quarter", "q1 ", "q2 ", "q3 ", "q4 ", "halbjahr", "neunmonat", "geschäftsjahr", "jahreszahlen",
                       "jahresergebnis", "financial results", "earnings", "prognose", "guidance"],
    "dividenden": ["dividend", "ausschüttung", "aktienrückkauf", "share buyback"],
    "dividendenerhoehung": ["dividendenerhöhung", "erhöht die dividende", "höhere dividende", "dividend increase", "raises dividend", "raises quarterly dividend", "increases dividend", "increases quarterly dividend"],
    "dividendenkuerzung": ["dividendenkürzung", "kürzt die dividende", "dividende ausgesetzt", "keine dividende", "dividend cut", "cuts dividend", "suspends dividend", "reduces dividend"],
    "sonderdividende": ["sonderdividende", "special dividend"],
    "hauptversammlung": ["hauptversammlung", "annual general meeting", "annual meeting of shareholders", "shareholder meeting", " agm "],
    "rueckkauf": ["aktienrückkauf", "rückkaufprogramm", "buyback", "share repurchase", "repurchase program"],
}
DIVIDEND_TOPICS = ["dividenden", "dividendenerhoehung", "dividendenkuerzung", "sonderdividende",
                   "hauptversammlung", "rueckkauf", "quartalszahlen"]

SECTOR_IMAGES = {
    "technologie": ["branche_technologie", "boerse_screens"],
    "automobil": ["branche_automobil", "wirtschaft_industrie"],
    "banken": ["branche_banken", "unternehmen_buerotuerme"],
    "energie": ["wirtschaft_energie", "wirtschaft_energie_2", "wirtschaft_energie_3"],
    "industrie": ["wirtschaft_industrie", "wirtschaft_hafen", "unternehmen_konferenz", "wirtschaft_statistik", "unternehmen_buerotuerme"],
}

CATEGORIES = ["alle", "dax", "unternehmen", "quartalszahlen", "dividenden",
              "technologie", "automobil", "banken", "energie", "industrie",
              "dividendenerhoehung", "dividendenkuerzung", "sonderdividende", "hauptversammlung",
              "rueckkauf", "deutschland", "usa"]

_lock = asyncio.Lock()
_task: Optional[asyncio.Task] = None


def _clean(text: str) -> str:
    text = re.sub(r"<[^>]+>", " ", text or "")
    text = re.sub(r"\S+@\S+", " ", html.unescape(text))
    return re.sub(r"\s+", " ", text).strip()


def _published(entry) -> Optional[datetime]:
    t = entry.get("published_parsed") or entry.get("updated_parsed")
    if not t:
        return None
    return datetime(*t[:6], tzinfo=timezone.utc)


def _teaser(entry, title: str) -> str:
    text = _clean(entry.get("summary", ""))
    if text.startswith(title):
        text = text[len(title):].strip()
    text = re.sub(r"^\d{4}-\d{2}-\d{2}T\S+\s*", "", text)
    if "Please use another Browser" in text:
        return ""
    return (text[:237].rsplit(" ", 1)[0] + " …") if len(text) > 240 else text


def _topics(text: str) -> List[str]:
    low = f" {text.lower()} "
    topics = [t for t, kws in TOPIC_KEYWORDS.items() if any(k in low for k in kws)]
    if "quartalszahlen" in topics and re.search(r"auslieferung|liefert\b.*\baus\b|deliveries|delivered", low) \
            and not re.search(r"ergebnis|umsatz|gewinn|results|earnings|revenue", low):
        topics.remove("quartalszahlen")
    return topics


_EN = {"the", "and", "for", "with", "to", "of", "in", "on", "its", "launches", "brings", "new", "from", "at", "world's"}
_DE = {"der", "die", "das", "und", "für", "mit", "von", "im", "auf", "zu", "den", "ein", "eine", "neue", "bei"}


def _detect_lang(text: str, default: str) -> str:
    words = re.findall(r"[a-zäöüß']+", text.lower())
    en, de = sum(w in _EN for w in words), sum(w in _DE for w in words)
    if en > de:
        return "en"
    if de > en:
        return "de"
    return default


async def _fetch(client: httpx.AsyncClient, symbol: str, feed: dict) -> List[dict]:
    try:
        r = await client.get(feed["url"])
        r.raise_for_status()
    except Exception as exc:  # noqa: BLE001
        logger.warning("company_news feed failed %s: %s", feed["url"], exc)
        return []
    c = COMPANY_FEEDS[symbol]
    out = []
    for e in feedparser.parse(r.content).entries:
        title, link, pub = _clean(e.get("title", "")), (e.get("link") or "").strip(), _published(e)
        if not title or not link or not pub:
            continue
        summary = _teaser(e, title)
        out.append({"symbol": symbol, "company_name": c["name"], "isin": c["isin"], "sector": c["sector"],
                    "region": c.get("region", "de"),
                    "topics": _topics(f"{title} {summary}"), "lang": _detect_lang(f"{title} {summary}", feed["lang"]), "title": title,
                    "summary": summary, "link": link, "source": feed["source"], "published_at": pub})
    return out


async def _translate_pending() -> None:
    """Englische Überschriften/Anrisse ins Deutsche übertragen (gekennzeichnet)."""
    from routes.market_news import _llm  # Tageslimit + Verbrauchszähler gemeinsam nutzen
    docs = await _col.find({"lang": "en", "title_de": {"$exists": False}}).sort("published_at", -1).limit(10).to_list(10)
    if not docs:
        return
    payload = [{"i": i, "title": d["title"], "summary": d.get("summary") or ""} for i, d in enumerate(docs)]
    system = ("Du übersetzt Pressemeldungs-Überschriften und Anrisse sachlich und wortgetreu ins Deutsche. "
              "Nichts hinzufügen, Zahlen und Namen unverändert. Antworte nur als JSON: "
              '{"items":[{"i":0,"title":"...","summary":"..."}]}')
    try:
        res = await _llm(system, json.dumps(payload, ensure_ascii=False), "company-news-translate")
    except Exception:  # noqa: BLE001
        logger.exception("company_news translation failed")
        return
    for it in (res or {}).get("items", []):
        i = it.get("i")
        if isinstance(i, int) and 0 <= i < len(docs) and it.get("title"):
            await _col.update_one({"_id": docs[i]["_id"]},
                                  {"$set": {"title_de": it["title"].strip(), "summary_de": (it.get("summary") or "").strip()}})


async def refresh_company_news() -> dict:
    async with _lock:
        now = datetime.now(timezone.utc)
        async with httpx.AsyncClient(timeout=15, follow_redirects=True, headers={"User-Agent": UA}) as client:
            jobs = [_fetch(client, s, f) for s, c in COMPANY_FEEDS.items() for f in c["feeds"]]
            batches = await asyncio.gather(*jobs)
        inserted = 0
        for item in (i for b in batches for i in b):
            if now - item["published_at"] > RETENTION:
                continue
            uid = hashlib.sha1(item["link"].split("?")[0].rstrip("/").lower().encode()).hexdigest()[:20]
            dup = {"$or": [{"_id": uid}, {"symbol": item["symbol"], "title": item["title"]},
                           {"symbol": item["symbol"], "published_at": item["published_at"]}]}
            if await _col.count_documents(dup, limit=1):
                continue
            await _col.insert_one({"_id": uid, **item, "lang_v": 5, "fetched_at": now})
            inserted += 1
        async for d in _col.find({"lang_v": {"$ne": 5}}, {"symbol": 1, "title": 1, "summary": 1, "source": 1}):
            default = next((f["lang"] for f in COMPANY_FEEDS[d["symbol"]]["feeds"] if f["source"] == d["source"]), "de")
            text = f"{d['title']} {d.get('summary') or ''}"
            await _col.update_one({"_id": d["_id"]}, {"$set": {
                "sector": COMPANY_FEEDS[d["symbol"]]["sector"], "lang": _detect_lang(text, default), "lang_v": 5,
                "region": COMPANY_FEEDS[d["symbol"]].get("region", "de"), "topics": _topics(text)}})
        await _meta.update_one({"_id": "refresh"}, {"$set": {"at": now, "inserted": inserted}}, upsert=True)
        logger.info("company_news refresh inserted=%d", inserted)
    await _translate_pending()
    return {"inserted": inserted, "at": now.isoformat()}


async def ensure_fresh() -> Optional[datetime]:
    global _task
    meta = await _meta.find_one({"_id": "refresh"})
    last = meta.get("at") if meta else None
    if (last is None or datetime.now(timezone.utc) - last >= REFRESH_INTERVAL) and not (_task and not _task.done()):
        _task = asyncio.create_task(refresh_company_news())
        if last is None:
            try:
                await asyncio.wait_for(asyncio.shield(_task), timeout=10)
            except Exception:  # noqa: BLE001
                pass
            meta = await _meta.find_one({"_id": "refresh"})
            last = meta.get("at") if meta else None
    return last


def _image(d: dict, avoid: str = "") -> str:
    pool = SECTOR_IMAGES.get(d.get("sector"), SECTOR_IMAGES["industrie"])
    start = int(hashlib.md5(d["_id"].encode()).hexdigest(), 16)
    for k in range(len(pool)):
        url = f"/news-images/{pool[(start + k) % len(pool)]}.webp"
        if url != avoid:
            return url
    return url


def _serialize(d: dict, now: datetime, avoid: str = "") -> dict:
    translated = bool(d.get("title_de"))
    return {"id": d["_id"], "symbol": d["symbol"], "company_name": d["company_name"], "isin": d.get("isin"),
            "sector": d.get("sector"), "topics": d.get("topics") or [],
            "title": d.get("title_de") or d["title"], "original_title": d["title"] if translated else None,
            "summary": (d.get("summary_de") if translated else d.get("summary")) or "",
            "translated": translated, "lang": d.get("lang", "de"),
            "link": d["link"], "source": d["source"], "published_at": d["published_at"].isoformat(),
            "is_archive": now - d["published_at"] > CURRENT_WINDOW, "image_url": _image(d, avoid)}


def _category_filter(category: str) -> dict:
    if category == "deutschland":
        return {"region": "de"}
    if category == "usa":
        return {"region": "us"}
    if category in TOPIC_KEYWORDS:
        return {"topics": category}
    if category in SECTOR_IMAGES:
        return {"sector": category}
    return {}


@router.get("")
async def list_company_news(
    symbols: str = Query("", max_length=400),
    scope: str = Query("current", pattern="^(current|archive|all)$"),
    category: str = Query("alle", pattern="^(" + "|".join(CATEGORIES) + ")$"),
    per_company: int = Query(0, ge=0, le=10),
    focus: str = Query("", pattern="^(|dividende)$"),
    offset: int = Query(0, ge=0, le=500),
    limit: int = Query(6, ge=1, le=30),
    response: Response = None,
):
    response.headers["Cache-Control"] = "public, max-age=60"
    last = await ensure_fresh()
    now = datetime.now(timezone.utc)
    window = {"$gte": now - RETENTION}
    if scope == "current":
        window = {"$gte": now - CURRENT_WINDOW}
    elif scope == "archive":
        window = {"$gte": now - RETENTION, "$lt": now - CURRENT_WINDOW}
    wanted = [s for s in symbols.upper().split(",") if s]
    query = {"published_at": window, **_category_filter(category)}
    if focus == "dividende" and "topics" not in query:
        query["topics"] = {"$in": DIVIDEND_TOPICS}
    if wanted:
        query["symbol"] = {"$in": wanted}
    total = await _col.count_documents(query)
    if per_company:
        # Ausgewogene Reihenfolge: zuerst je Unternehmen die neuesten N (chronologisch), danach alle übrigen.
        all_docs = await _col.find(query).sort("published_at", -1).to_list(2000)
        seen, head, tail = {}, [], []
        for d in all_docs:
            seen[d["symbol"]] = seen.get(d["symbol"], 0) + 1
            (head if seen[d["symbol"]] <= per_company else tail).append(d)
        docs = (head + tail)[offset:offset + limit]
    else:
        docs = await _col.find(query).sort("published_at", -1).skip(offset).limit(limit).to_list(limit)
    out, prev = [], ""
    for d in docs:
        out.append(_serialize(d, now, prev))
        prev = out[-1]["image_url"]
    return {
        "items": out, "total": total, "scope": scope, "offset": offset,
        "updated_at": last.isoformat() if last else None,
        "covered_symbols": list(COMPANY_FEEDS.keys()),
        "sources": sorted({f["source"] for c in COMPANY_FEEDS.values() for f in c["feeds"]}),
    }
