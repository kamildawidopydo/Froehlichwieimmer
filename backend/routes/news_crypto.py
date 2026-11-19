"""Krypto-Nachrichten: gefilterte Sicht auf die bestehende Kollektion `news_articles` (nur echte, veröffentlichte Meldungen)."""

from __future__ import annotations

import re
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

from fastapi import APIRouter, HTTPException, Query, Response

from news_images import ensure_image, image_states
from routes.news_sustainable import _balanced, _db, _iso, _is_dup, _tokens

router = APIRouter(prefix="/api/content", tags=["news-crypto"])
_IMG = _db.crypto_news_images

MAX_AGE_DAYS = 30
BASE = r"bitcoin|krypto|crypto|ethereum|\bether\b|blockchain|stablecoin|\bbtc\b|solana|\bxrp\b|ripple|tokenisier|tokeniz|\bweb3\b|\bdefi\b|coinbase|binance|\bmica\b"
TOPICS: Dict[str, str] = {
    "regulierung": r"regulier|regulat|\bmica\b|aufsicht|bafin|\bsec\b|gesetz|verbot|\bbill\b|\blaw\b|lizenz|steuer",
    "etf": r"\betfs?\b|\betps?\b|institution|fonds|blackrock|vermögensverwalt|treasury|bank|fund",
    "ethereum": r"ethereum|\bether\b|\beth\b",
    "bitcoin": r"bitcoin|\bbtc\b",
    "blockchain": r"blockchain|tokenisier|tokeniz|stablecoin|\bweb3\b|\bdefi\b|solana|\bxrp\b|ripple|netzwerk|protokoll|upgrade",
    "markt": BASE,
}
TOPIC_LABELS = {"regulierung": "Regulierung", "etf": "ETFs & Institutionelle", "ethereum": "Ethereum",
                "bitcoin": "Bitcoin", "blockchain": "Blockchain & Technologie", "markt": "Kryptomarkt"}
_BASE = re.compile(BASE, re.I)
_ENTITY = re.compile(r"binance|coinbase|kraken|\bftx\b|trump|blackrock|tether|microstrategy|\bstrategy\b|\bokx\b|bybit|\bsec\b|\bezb\b", re.I)
_COMPILED = {k: re.compile(v, re.I) for k, v in TOPICS.items()}


def _topic_of(title: str) -> str | None:
    if not _BASE.search(title):
        return None
    return next(k for k, rx in _COMPILED.items() if rx.search(title))


async def _matching_docs() -> List[tuple]:
    since = datetime.now(timezone.utc) - timedelta(days=MAX_AGE_DAYS)
    q = {"is_published": True, "status": "published", "published_at": {"$gte": since},
         "title": {"$regex": BASE, "$options": "i"}}
    proj = {"title": 1, "subtitle": 1, "summary": 1, "slug": 1, "source_names": 1, "source_urls": 1, "published_at": 1}
    docs = await _db.news_articles.find(q, proj).sort("published_at", -1).limit(400).to_list(400)
    out, seen, seen_ents = [], [], []
    for d in docs:
        title = d.get("title") or ""
        key = _topic_of(title)
        if not key or not d.get("source_urls") or not d.get("slug"):
            continue
        toks, day = _tokens(title), (_iso(d.get("published_at")) or "")[:10]
        ents = {e.lower() for e in _ENTITY.findall(title)}
        if _is_dup(toks, day, seen) or any(dy == day and ents & es for dy, es in seen_ents):
            continue
        seen.append((toks, day))
        seen_ents.append((day, ents))
        out.append((d, key))
    return out


def _image_url(aid: str, state: Dict[str, Any] | None) -> str | None:
    return f"/api/content/crypto-news/image/{aid}" if state and state.get("status") == "ok" else None


@router.get("/crypto-news")
async def crypto_news(limit: int = Query(default=10, ge=1, le=30), offset: int = Query(default=0, ge=0, le=200)) -> Dict[str, Any]:
    matches = _balanced(await _matching_docs(), 10)
    page = matches[offset:offset + limit]
    states = await image_states(_IMG, [str(d["_id"]) for d, _ in page])
    items = []
    for d, key in page:
        aid = str(d["_id"])
        ensure_image(_IMG, d, f"krypto_{key}", states.get(aid))
        names = d.get("source_names") or []
        items.append({
            "id": aid, "slug": d["slug"], "title": d.get("title") or "",
            "summary": (d.get("subtitle") or d.get("summary") or "").strip()[:220],
            "image": _image_url(aid, states.get(aid)), "topic": key, "topic_label": TOPIC_LABELS[key],
            "source_name": names[0] if names else None, "source_url": d["source_urls"][0],
            "published_at": _iso(d.get("published_at")),
        })
    return {"items": items, "has_more": len(matches) > offset + limit}


@router.get("/crypto-news/item/{slug}")
async def crypto_news_item(slug: str) -> Dict[str, Any]:
    d = await _db.news_articles.find_one({"slug": slug, "is_published": True, "status": "published"})
    key = _topic_of((d or {}).get("title") or "") if d else None
    if not d or not key:
        raise HTTPException(404, detail="Nachricht nicht gefunden")
    aid = str(d["_id"])
    state = (await image_states(_IMG, [aid])).get(aid)
    ensure_image(_IMG, d, f"krypto_{key}", state)
    names, urls = d.get("source_names") or [], d.get("source_urls") or []
    return {
        "id": aid, "slug": slug, "title": d.get("title") or "", "subtitle": d.get("subtitle") or "",
        "content": d.get("content") or d.get("summary") or "", "published_at": _iso(d.get("published_at")),
        "topic": key, "topic_label": TOPIC_LABELS[key], "image": _image_url(aid, state),
        "sources": [{"name": names[i] if i < len(names) else "Originalquelle", "url": u} for i, u in enumerate(urls)],
    }


@router.get("/crypto-news/image/{aid}")
async def crypto_news_image(aid: str) -> Response:
    doc = await _IMG.find_one({"_id": aid, "status": "ok"}, {"data": 1})
    if not doc:
        raise HTTPException(404, detail="Bild nicht verfügbar")
    return Response(content=bytes(doc["data"]), media_type="image/webp", headers={"Cache-Control": "public, max-age=604800"})
