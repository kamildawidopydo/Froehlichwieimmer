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
from fastapi import APIRouter, Query, Response
from motor.motor_asyncio import AsyncIOMotorClient

from news_synthesizer import _extract_rss_image, _norm_tokens, _title_similarity

logger = logging.getLogger(__name__)

_client = AsyncIOMotorClient(os.environ["MONGO_URL"], tz_aware=True)
_db = _client[os.environ["DB_NAME"]]
_col = _db.market_news
_meta = _db.market_news_meta

router = APIRouter(prefix="/api/market-news", tags=["market-news"])

REFRESH_INTERVAL = timedelta(minutes=15)
RETENTION = timedelta(days=30)
RESPONSE_TTL = 60
_response_cache: dict = {}
_refresh_task: Optional[asyncio.Task] = None
_refresh_lock = asyncio.Lock()

# Nur Quellen mit geklärter gewerblicher Weiterverwendung (Stand 11/2026).
# Presse-Feeds (tagesschau, SPIEGEL, FAZ, Handelsblatt, ZEIT, n-tv, WiWo, manager magazin, DW)
# sind laut Anbieter nur privat/nicht-kommerziell nutzbar und deshalb deaktiviert.
FEEDS = [
    {"source": "Deutsche Bundesbank", "url": "https://www.bundesbank.de/service/rss/de/633290/feed.rss", "default": "zinsen",
     "license": "Quelle: Deutsche Bundesbank", "german_only": True},
    {"source": "Statistisches Bundesamt", "url": "https://www.destatis.de/SiteGlobals/Functions/RSSFeed/DE/RSSNewsfeed/Aktuell.xml", "default": "wirtschaft",
     "license": "Quelle: Statistisches Bundesamt (Destatis), Datenlizenz by-2-0", "strict": True},
    {"source": "Europäische Kommission", "url": "https://ec.europa.eu/commission/presscorner/api/rss?language=de", "default": "wirtschaft",
     "license": "Quelle: Europäische Union", "strict": True, "german_only": True},
    {"source": "EZB", "url": "https://www.ecb.europa.eu/rss/press.html", "default": "zinsen",
     "license": "Quelle: Europäische Zentralbank"},
    {"source": "Federal Reserve", "url": "https://www.federalreserve.gov/feeds/press_all.xml", "default": "zinsen",
     "license": "Source: Federal Reserve Board (public domain)"},
]
ACTIVE_SOURCES = sorted({f["source"] for f in FEEDS})
_LICENSE = {f["source"]: f["license"] for f in FEEDS}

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
    "zinsen": ["ezb", "zins", "leitzins", "fed ", "federal reserve", "notenbank", "zentralbank", "inflation", "lagarde", "powell", "bundesbank", "anleihe", "rendite", "geldpolitik", "finanzstabilität", "financial stability", "monetary", "interest rate", "fomc", "rate", "bond", "banking"],
    "boerse": ["dax", "börse", "aktie", "s&p", "nasdaq", "dow jones", "mdax", "index", "kurs", "anleger", "marktbericht", "wall street", "euro stoxx", "etf", "markets", "stock", "dollar", "devisen", "wechselkurs", "bitcoin"],
    "unternehmen": ["quartal", "umsatz", "gewinn", "konzern", "chef", "vorstand", "übernahme", "stellenabbau", "bilanz", "prognose", "ag ", "se ", "milliardenauftrag", "fusion", "insolvenz", "unternehmen", "merger", "acquisition"],
    "wirtschaft": ["konjunktur", "wirtschaft", "bip", "wachstum", "export", "zoll", "handel", "arbeitsmarkt", "ifo", "rezession", "haushalt", "steuer", "economy", "economic", "gdp", "preise", "verbraucherpreise", "industrie", "produktion", "auftragseingang"],
}

EXCLUDE = ["tenderergebnis", "daily news", "tenderverfahren", "announcement of auction", "ankündigung auktion", "auktionsergebnis", "results of auction", "fußball", "bundesliga", "promi", "horoskop", "rezept", "tatort", "gewinnspiel"]

_TAG_RE = re.compile(r"<[^>]+>")


def _clean(text: str) -> str:
    t = html.unescape(_TAG_RE.sub(" ", text or ""))
    return re.sub(r"\s+", " ", t).strip()


_CAT_PATTERNS = {
    cat: [
        re.compile(
            r"(?<![\wäöüß])" + re.escape(k.strip()) + (r"(?![\wäöüß])" if len(k.strip()) <= 5 or k.endswith(" ") else ""),
            re.IGNORECASE,
        )
        for k in keys
    ]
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
    if a.get("source") and a.get("source") == b.get("source"):
        if abs((a["published_at"] - b["published_at"]).total_seconds()) <= 3600:
            la = {t[:14] for t in _norm_tokens(f"{a['title']} {(a.get('summary') or '')[:200]}") if len(t) >= 14}
            lb = {t[:14] for t in _norm_tokens(f"{b['title']} {(b.get('summary') or '')[:200]}") if len(t) >= 14}
            if la & lb:
                return True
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
        title = _clean(e.get("title", "")).split(" | ")[0].strip()
        link = re.sub(r"(?<!:)//+", "/", e.get("link") or "")
        if not title or not link.startswith("http"):
            continue
        if feed.get("german_only") and "/en/" in link:
            continue
        summary = _clean(e.get("summary", ""))
        if len(summary) > 400:
            summary = summary[:400].rsplit(" ", 1)[0] + " […]"
        text = f"{title} {summary}"
        if any(x in text.lower() for x in EXCLUDE):
            continue
        if feed.get("strict") and not any(p.search(text) for pats in _CAT_PATTERNS.values() for p in pats):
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
        {"published_at": {"$gte": now - RETENTION}},
        {"title": 1, "summary": 1, "published_at": 1, "image_url": 1, "duplicate_of": 1, "source": 1},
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
        async with httpx.AsyncClient(timeout=httpx.Timeout(6.0, connect=4.0), follow_redirects=True, headers=headers) as client:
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
        _response_cache.clear()
        logger.info("market_news refresh inserted=%s", inserted)
        return {"inserted": inserted, "at": now.isoformat()}


def _start_refresh() -> asyncio.Task:
    global _refresh_task
    if _refresh_task is None or _refresh_task.done():
        _refresh_task = asyncio.create_task(refresh_market_news())
    return _refresh_task


async def _ensure_fresh() -> Optional[datetime]:
    """Nie blockierend: veraltete Daten sofort liefern, Aktualisierung im Hintergrund."""
    meta = await _meta.find_one({"_id": "refresh"})
    last = meta.get("at") if meta else None
    if last is None:
        try:
            await asyncio.wait_for(asyncio.shield(_start_refresh()), timeout=8)
        except Exception:  # noqa: BLE001
            pass
        meta = await _meta.find_one({"_id": "refresh"})
        return meta.get("at") if meta else None
    if datetime.now(timezone.utc) - last >= REFRESH_INTERVAL:
        _start_refresh()
    return last


@router.on_event("startup")
async def _warm_market_news():
    _start_refresh()


def _serialize(d: dict) -> dict:
    return {
        "id": d["_id"],
        "title": d["title"],
        "summary": d.get("summary") or "",
        "url": d["url"],
        "image_url": d.get("image_url"),
        "source": d["source"],
        "license": _LICENSE.get(d["source"], ""),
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
    response: Response = None,
):
    response.headers["Cache-Control"] = "public, max-age=60, stale-while-revalidate=300"
    key = (category, q.strip().lower(), offset, limit)
    hit = _response_cache.get(key)
    now_ts = datetime.now(timezone.utc).timestamp()
    if hit and now_ts - hit[0] < RESPONSE_TTL:
        _ensure_fresh_bg()
        return hit[1]
    last = await _ensure_fresh()
    query: dict = {
        "published_at": {"$gte": datetime.now(timezone.utc) - RETENTION},
        "duplicate_of": {"$exists": False},
        "hidden": {"$ne": True},
        "source": {"$in": ACTIVE_SOURCES},
    }
    if category in _CAT_SLUGS and category != "alle":
        query["category"] = category
    if q.strip():
        rx = re.escape(q.strip())
        query["$or"] = [{"title": {"$regex": rx, "$options": "i"}}, {"summary": {"$regex": rx, "$options": "i"}}]
    total = await _col.count_documents(query)
    docs = await _col.find(query).sort("published_at", -1).skip(offset).limit(limit).to_list(limit)
    payload = {
        "items": [_serialize(d) for d in docs],
        "total": total,
        "offset": offset,
        "limit": limit,
        "updated_at": last.isoformat() if last else None,
        "refresh_minutes": int(REFRESH_INTERVAL.total_seconds() // 60),
        "sources": [{"name": f["source"], "license": f["license"]} for f in FEEDS],
    }
    if len(_response_cache) > 200:
        _response_cache.clear()
    _response_cache[key] = (now_ts, payload)
    return payload


def _ensure_fresh_bg() -> None:
    asyncio.create_task(_ensure_fresh())


# ── Interne Artikelansicht (Volltext offizieller Quellen, lizenzkonform mit Quellenangabe) ──
from urllib.parse import urljoin  # noqa: E402

from bs4 import BeautifulSoup  # noqa: E402
from fastapi import HTTPException  # noqa: E402

_ALLOWED_TAGS = {"p", "h2", "h3", "h4", "ul", "ol", "li", "strong", "b", "em", "i", "a", "blockquote", "br",
                 "table", "thead", "tbody", "tr", "th", "td"}
_DROP_TAGS = ["h1", "script", "style", "noscript", "img", "picture", "figure", "iframe", "svg", "form", "button", "nav",
              "aside", "footer", "header", "video", "audio", "source"]
_CONTENT_SELECTORS = {
    "Deutsche Bundesbank": ["div.richtext"],
    "Statistisches Bundesamt": ["div#content", "div.richtext"],
    "EZB": ["main div.section", "div.section"],
    "Federal Reserve": ["div#article div.col-xs-12.col-sm-8.col-md-8", "div#article"],
}
ARTICLE_TTL = timedelta(hours=12)
_TAIL_HEADINGS = {"kontakt", "zum thema", "ansprechpartner", "media contacts", "contact"}
_NOISE = {"seite teilen", "share this page", "drucken", "print", "zum seitenanfang", "nach oben", "back to top"}
MIN_ARTICLE_CHARS = 200


def _pick_container(soup: BeautifulSoup, source: str):
    for sel in _CONTENT_SELECTORS.get(source, []):
        nodes = soup.select(sel)
        if nodes:
            return max(nodes, key=lambda n: len(n.get_text(" ", strip=True)))
    best, score = None, 0
    for el in soup.find_all(["article", "main", "div", "section"]):
        s = sum(len(p.get_text()) for p in el.find_all("p", recursive=False))
        if s > score:
            best, score = el, s
    return best


def _sanitize(node, base_url: str) -> str:
    for t in node.find_all(_DROP_TAGS):
        t.decompose()
    for a in node.find_all("a"):
        if "email-protection" in (a.get("href") or "") or a.get("data-cfemail") or a.find(attrs={"data-cfemail": True}):
            a.decompose()
    for h in node.find_all(["h2", "h3"]):
        if h.decomposed:
            continue
        if h.get_text(" ", strip=True).lower().startswith(tuple(_TAIL_HEADINGS)):
            for sib in list(h.find_next_siblings()):
                sib.decompose()
            h.decompose()
    for el in node.find_all(True):
        if el.name not in _ALLOWED_TAGS:
            el.unwrap()
            continue
        href = el.get("href") if el.name == "a" else None
        el.attrs = {}
        if el.name == "a":
            if href and not href.startswith(("javascript:", "#", "mailto:")):
                el.attrs = {"href": urljoin(base_url, href), "target": "_blank", "rel": "noopener noreferrer nofollow"}
            else:
                el.unwrap()
    for el in node.find_all(["p", "li", "h2", "h3", "h4"]):
        txt = el.get_text(" ", strip=True).lower()
        if not txt or txt in _NOISE or txt.startswith(("telefon:", "e-mail:", "tel.:")) or "kontaktformular" in txt:
            el.decompose()
    return "".join(str(c) for c in node.contents if getattr(c, "name", None)).strip()


async def _fetch_article_html(url: str, source: str) -> Optional[str]:
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(8.0, connect=4.0), follow_redirects=True,
                                     headers={"User-Agent": "Mozilla/5.0 (FroehlichNews/1.0)"}) as client:
            r = await client.get(url)
            r.raise_for_status()
    except Exception as exc:  # noqa: BLE001
        logger.warning("market_news article fetch failed %s: %s", url, exc)
        return None
    soup = BeautifulSoup(r.text, "lxml")
    node = _pick_container(soup, source)
    if node is None:
        return None
    html_out = _sanitize(node, str(r.url))
    text_len = len(BeautifulSoup(html_out, "lxml").get_text(" ", strip=True))
    return html_out if text_len >= MIN_ARTICLE_CHARS else None


@router.get("/article/{item_id}")
async def get_market_news_article(item_id: str):
    if not re.fullmatch(r"[0-9a-f]{40}", item_id):
        raise HTTPException(status_code=404, detail="Artikel nicht gefunden")
    doc = await _col.find_one({"_id": item_id, "source": {"$in": ACTIVE_SOURCES}, "hidden": {"$ne": True}})
    if not doc:
        raise HTTPException(status_code=404, detail="Artikel nicht gefunden")
    now = datetime.now(timezone.utc)
    fetched = doc.get("content_fetched_at")
    if not fetched or now - fetched >= ARTICLE_TTL:
        content = await _fetch_article_html(doc["url"], doc["source"])
        update = {"content_fetched_at": now}
        if content or not doc.get("content_html"):
            update["content_html"] = content
            doc["content_html"] = content
        await _col.update_one({"_id": item_id}, {"$set": update})
    out = _serialize(doc)
    out["content_html"] = doc.get("content_html")
    out["content_status"] = "full" if doc.get("content_html") else "summary"
    rel = await _col.find(
        {"_id": {"$ne": item_id}, "category": doc["category"], "source": {"$in": ACTIVE_SOURCES},
         "hidden": {"$ne": True}, "duplicate_of": {"$exists": False},
         "published_at": {"$gte": now - RETENTION}},
    ).sort("published_at", -1).limit(3).to_list(3)
    out["related"] = [_serialize(r) for r in rel]
    return out
