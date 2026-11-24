"""Unternehmensnachrichten für „Deutschland im Fokus“.

Nur offizielle Presse-Feeds der Unternehmen selbst (Überschrift, kurzer Anriss, Link
zum Original). Zuordnung ausschließlich über das Börsenkürzel des Feeds — keine
Stichwortsuche, damit keine fremden Meldungen einem Unternehmen zugeordnet werden.
"""
from __future__ import annotations

import asyncio
import hashlib
import html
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

# Börsenkürzel → offizielle Presse-Feeds (ISIN zur eindeutigen Kennung).
COMPANY_FEEDS = {
    "SAP": {"name": "SAP", "isin": "DE0007164600", "feeds": [
        {"url": "https://news.sap.com/germany/feed/", "source": "SAP News Center"},
        {"url": "https://news.sap.com/feed/", "source": "SAP News Center (global)"},
    ]},
    "SIE": {"name": "Siemens", "isin": "DE0007236101", "feeds": [
        {"url": "https://press.siemens.com/global/de/rss.xml", "source": "Siemens Press"},
    ]},
}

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
    return (text[:217].rsplit(" ", 1)[0] + " …") if len(text) > 220 else text


async def _fetch(client: httpx.AsyncClient, symbol: str, feed: dict) -> List[dict]:
    try:
        r = await client.get(feed["url"])
        r.raise_for_status()
    except Exception as exc:  # noqa: BLE001
        logger.warning("company_news feed failed %s: %s", feed["url"], exc)
        return []
    out = []
    for e in feedparser.parse(r.content).entries:
        title, link, pub = _clean(e.get("title", "")), (e.get("link") or "").strip(), _published(e)
        if not title or not link or not pub:
            continue
        out.append({"symbol": symbol, "company_name": COMPANY_FEEDS[symbol]["name"],
                    "isin": COMPANY_FEEDS[symbol]["isin"], "title": title, "summary": _teaser(e, title),
                    "link": link, "source": feed["source"], "published_at": pub})
    return out


async def refresh_company_news() -> dict:
    async with _lock:
        now = datetime.now(timezone.utc)
        async with httpx.AsyncClient(timeout=15, follow_redirects=True, headers={"User-Agent": UA}) as client:
            jobs = [_fetch(client, s, f) for s, c in COMPANY_FEEDS.items() for f in c["feeds"]]
            batches = await asyncio.gather(*jobs)
        # Deutschsprachige Feeds zuerst, damit bei Doppelmeldungen die deutsche Fassung bleibt.
        inserted = 0
        for item in (i for b in batches for i in b):
            if now - item["published_at"] > RETENTION:
                continue
            uid = hashlib.sha1(item["link"].split("?")[0].rstrip("/").lower().encode()).hexdigest()[:20]
            dup = {"$or": [{"_id": uid}, {"symbol": item["symbol"], "title": item["title"]},
                            {"symbol": item["symbol"], "published_at": item["published_at"]}]}
            if await _col.count_documents(dup, limit=1):
                continue
            await _col.insert_one({"_id": uid, **item, "fetched_at": now})
            inserted += 1
        await _meta.update_one({"_id": "refresh"}, {"$set": {"at": now, "inserted": inserted}}, upsert=True)
        logger.info("company_news refresh inserted=%d", inserted)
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


def _serialize(d: dict) -> dict:
    return {"id": d["_id"], "symbol": d["symbol"], "company_name": d["company_name"], "isin": d.get("isin"),
            "title": d["title"], "summary": d.get("summary") or "", "link": d["link"], "source": d["source"],
            "published_at": d["published_at"].isoformat()}


@router.get("")
async def list_company_news(
    symbols: str = Query("", max_length=400),
    scope: str = Query("current", pattern="^(current|archive|all)$"),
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
    query = {"published_at": window}
    if wanted:
        query["symbol"] = {"$in": wanted}
    total = await _col.count_documents(query)
    docs = await _col.find(query).sort("published_at", -1).skip(offset).limit(limit).to_list(limit)
    return {
        "items": [_serialize(d) for d in docs], "total": total, "scope": scope, "offset": offset,
        "updated_at": last.isoformat() if last else None,
        "covered_symbols": list(COMPANY_FEEDS.keys()),
        "sources": sorted({f["source"] for c in COMPANY_FEEDS.values() for f in c["feeds"]}),
    }
