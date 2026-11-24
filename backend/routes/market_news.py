"""Finanznachrichten (Original-Meldungen aus RSS-Feeds) — Startseiten-Nachrichtenbereich.

Zeigt ausschließlich echte Meldungen (Titel, Vorspann, Bild, Quelle, Zeit, Link zum
Original). Keine KI-Umschreibung. Aktualisierung: stale-while-revalidate alle 15 Min.
"""
from __future__ import annotations

import asyncio
import hashlib
import html
import json
import uuid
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
CURRENT_WINDOW = timedelta(hours=24)
_feed_ok: dict = {}
RETENTION = timedelta(days=60)
CAT_VERSION = 4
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
     "license": "Quelle: Europäische Zentralbank", "lang": "en"},
    {"source": "Federal Reserve", "url": "https://www.federalreserve.gov/feeds/press_all.xml", "default": "zinsen",
     "license": "Quelle: Federal Reserve Board (gemeinfrei)", "lang": "en", "rules_title_only": True,
     "rules": [(r"approv\w* (of )?(the )?applications?|announces? (its )?approval|enforcement action", "unternehmen")]},
    {"source": "U.S. Energy Information Administration", "url": "https://www.eia.gov/rss/todayinenergy.xml",
     "default": "wirtschaft", "allowed": ["rohstoffe", "wirtschaft"], "rules_title_only": True,
     "rules": [(r"\b(oil|crude|petroleum|gasoline|diesel|distillate|jet fuel|propane|natural gas|lng|coal|refiner\w*|barrels?|uranium|ethanol|biofuel\w*|fuel prices?)\b", "rohstoffe")],
     "license": "Quelle: U.S. Energy Information Administration (gemeinfrei)", "lang": "en"},
    {"source": "U.S. SEC", "url": "https://www.sec.gov/news/pressreleases.rss", "default": "boerse",
     "allowed": ["boerse", "unternehmen"],
     "rules_title_only": True,
     "rules": [(r"\b(charges?|charged|fraud|settles?|agrees? to pay|obtains? (final )?judgment|ponzi)\b", "unternehmen")],
     "license": "Quelle: U.S. Securities and Exchange Commission (gemeinfrei)", "lang": "en"},
    {"source": "Bundesministerium der Finanzen", "url": "https://www.bundesfinanzministerium.de/SiteGlobals/Functions/RSSFeed/DE/Pressemitteilungen/RSSPressemitteilungen.xml",
     "default": "wirtschaft", "strict": True, "license": "Quelle: Bundesministerium der Finanzen"},
    {"source": "Deutsche Bundesbank (Aufsätze)", "url": "https://www.bundesbank.de/service/rss/de/633288/feed.rss", "default": "wirtschaft",
     "license": "Quelle: Deutsche Bundesbank", "german_only": True},
    {"source": "EZB Blog", "url": "https://www.ecb.europa.eu/rss/blog.html", "default": "zinsen",
     "license": "Quelle: Europäische Zentralbank", "lang": "en"},
    {"source": "EZB Statistik", "url": "https://www.ecb.europa.eu/rss/statpress.html", "default": "wirtschaft",
     "license": "Quelle: Europäische Zentralbank", "lang": "en"},
    {"source": "U.S. SEC Stellungnahmen", "url": "https://www.sec.gov/news/statements.rss", "default": "boerse",
     "allowed": ["boerse", "unternehmen", "etfs", "krypto", "anleihen"],
     "license": "Quelle: U.S. Securities and Exchange Commission (gemeinfrei)", "lang": "en"},
    {"source": "BIZ", "url": "https://www.bis.org/doclist/all_pressrels.rss", "default": "zinsen",
     "license": "Quelle: Bank für Internationalen Zahlungsausgleich", "lang": "en"},
    {"source": "U.S. EIA Pressemitteilungen", "url": "https://www.eia.gov/rss/press_rss.xml", "default": "rohstoffe",
     "allowed": ["rohstoffe", "wirtschaft"], "license": "Quelle: U.S. Energy Information Administration (gemeinfrei)", "lang": "en"},
    {"source": "U.S. CFTC", "url": "https://www.cftc.gov/RSS/RSSGP/rssgp.xml", "default": "boerse",
     "allowed": ["boerse", "rohstoffe", "krypto", "unternehmen"],
     "license": "Quelle: U.S. Commodity Futures Trading Commission (gemeinfrei)", "lang": "en"},
]
_FEED_BY_SOURCE = {f["source"]: f for f in FEEDS}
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
    {"slug": "etfs", "label": "ETFs & Fonds"},
    {"slug": "anleihen", "label": "Anleihen"},
    {"slug": "inflation", "label": "Inflation"},
    {"slug": "krypto", "label": "Kryptowährungen"},
]
_CAT_SLUGS = {c["slug"] for c in CATEGORIES}

# Reihenfolge = Priorität bei Gleichstand
CATEGORY_KEYWORDS = {
    "krypto": ["bitcoin", "krypto", "crypto", "ethereum", "stablecoin", "blockchain", "digital asset", "tokeni", "mica", "kryptowert", "digitaler euro", "digital euro", "virtual currenc", "dlt", "distributed ledger"],
    "etfs": ["etf", "investmentfonds", "fonds", "fund", "ucits", "ogaw", "asset manag", "vermögensverwalter", "indexfonds", "money market fund", "geldmarktfonds"],
    "anleihen": ["anleihe", "bundesanleihe", "staatsanleihe", "rendite", "bond", "treasury", "rentenmarkt", "schuldverschreibung", "pfandbrief", "bubills", "bundeswertpapier", "yield", "emission"],
    "inflation": ["inflation", "verbraucherpreis", "teuerung", "preissteigerung", "hvpi", "consumer price", "price stability", "preisstabilität", "deflation", "kerninflation"],
    "rohstoffe": ["gold", "silber", "ölpreis", "öl ", "brent", "wti", "opec", "rohstoff", "kupfer", "erdgas", "gaspreis", "lithium", "rohöl", "erdöl", "heizöl", "kraftstoff", "energiepreis", "crude oil", "petroleum", "gasoline", "natural gas", "lng", "refiner", "coal", "diesel", "barrel"],
    "immobilien": ["immobilie", "wohnung", "miete", "bauzins", "baufinanzierung", "hauspreis", "häuserpreis", "wohnungsbau", "vonovia", "gewerbeimmobilie", "baugenehmigung", "grundsteuer", "grundvermögen", "wohnimmobilie", "housing", "mortgage", "real estate", "residential property"],
    "zinsen": ["ezb", "zins", "leitzins", "fed ", "federal reserve", "notenbank", "zentralbank", "inflation", "lagarde", "powell", "bundesbank", "geldpolitik", "finanzstabilität", "financial stability", "monetary", "interest rate", "fomc", "rate", "banking"],
    "boerse": ["dax", "börse", "aktie", "s&p", "nasdaq", "dow jones", "mdax", "index", "kurs", "anleger", "marktbericht", "wall street", "euro stoxx", "markets", "stock", "securities", "investor", "wertpapier", "kapitalmarkt", "börsengang", "exchange act", "broker", "dollar", "devisen", "wechselkurs", "futures", "derivat", "trading"],
    "unternehmen": ["quartal", "umsatz", "gewinn", "konzern", "chef", "vorstand", "übernahme", "stellenabbau", "bilanz", "prognose", "ag ", "se ", "milliardenauftrag", "fusion", "insolvenz", "unternehmen", "merger", "acquisition", "zusammenschluss", "fusionskontrolle", "kartell", "beihilfe", "company", "companies", "charged", "fraud", "holding company", "bancorp"],
    "wirtschaft": ["konjunktur", "wirtschaft", "bip", "wachstum", "export", "zoll", "handel", "arbeitsmarkt", "ifo", "rezession", "haushalt", "steuer", "economy", "economic", "gdp", "preise", "verbraucherpreise", "industrie", "produktion", "auftragseingang", "zahlungsbilanz", "leistungsbilanz", "handelsbilanz", "außenhandel"],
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
_CAT_WEIGHT = {"boerse": 1.5, "zinsen": 1.3, "rohstoffe": 1.3, "immobilien": 1.3,
               "krypto": 2.0, "etfs": 1.6, "anleihen": 1.6, "inflation": 1.7}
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


def _feed_category(feed: dict, text: str, title: str = "") -> str:
    if feed.get("fixed"):
        return feed["fixed"]
    for rx, rcat in feed.get("rules", []):
        if re.search(rx, title if feed.get("rules_title_only") and title else text, re.IGNORECASE):
            return rcat
    cat = _categorize(text, feed["default"])
    allowed = feed.get("allowed")
    return cat if not allowed or cat in allowed else feed["default"]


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
    return (u or "").split("#")[0].rstrip("/")


async def _fetch_feed(client: httpx.AsyncClient, feed: dict) -> List[dict]:
    try:
        r = await client.get(feed["url"])
        r.raise_for_status()
    except Exception as exc:  # noqa: BLE001
        logger.warning("market_news feed failed %s: %s", feed["url"], exc)
        _feed_ok[feed["source"]] = False
        return []
    _feed_ok[feed["source"]] = True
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
        pub = _published(e)
        if pub is None:
            continue
        img = _extract_rss_image(e)
        items.append({
            "title": title,
            "summary": summary,
            "url": link,
            "image_url": img if img and img.startswith("https") else None,
            "source": feed["source"],
            "category": _feed_category(feed, text, title),
            "lang": feed.get("lang", "de"),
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


async def _recategorize() -> None:
    """Bestehende Meldungen einmalig nach erweitertem Kategorienschema neu einordnen."""
    async for d in _col.find({"cat_version": {"$ne": CAT_VERSION}}, {"title": 1, "summary": 1, "source": 1, "image_key": 1}):
        feed = _FEED_BY_SOURCE.get(d.get("source"))
        upd = {"cat_version": CAT_VERSION}
        if feed:
            upd["category"] = _feed_category(feed, f"{d['title']} {d.get('summary') or ''}", d["title"])
        unset = {}
        if d.get("image_key") and d["image_key"] not in _image_candidates({**d, **upd}):
            unset["image_key"] = ""
        await _col.update_one({"_id": d["_id"]}, {"$set": upd, **({"$unset": unset} if unset else {})})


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
            await _col.insert_one({"_id": uid, **item, "fetched_at": now, "cat_version": CAT_VERSION})
            inserted += 1
        await _recategorize()
        await _mark_duplicates(now)
        meta_set = {"at": now, "inserted": inserted,
                    "feeds_ok": {s.replace(".", "_"): ok for s, ok in _feed_ok.items()}}
        meta_set.update({f"feeds_last_ok.{s.replace('.', '_')}": now for s, ok in _feed_ok.items() if ok})
        await _meta.update_one({"_id": "refresh"}, {"$set": meta_set}, upsert=True)
        await _assign_images()
        _response_cache.clear()
        asyncio.create_task(_warm_articles())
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


async def _watchdog_loop() -> None:
    """Server-interner Sicherheits-Takt: prüft alle 5 Min, ob der 15-Min-Abruf fällig ist."""
    while True:
        try:
            await _ensure_fresh()
        except Exception:  # noqa: BLE001
            logger.exception("market_news watchdog failed")
        try:
            from routes.company_news import ensure_fresh as _company_fresh
            await _company_fresh()
        except Exception:  # noqa: BLE001
            logger.exception("company_news watchdog failed")
        await asyncio.sleep(300)


def start_market_news_watchdog() -> None:
    asyncio.get_event_loop().create_task(_watchdog_loop())



@router.on_event("startup")
async def _warm_market_news():
    _start_refresh()
    asyncio.create_task(_warm_articles())


# ── Symbolbilder: eigene, KI-generierte Bildsammlung (frontend/public/news-images, WebP) ──
_IMAGE_RULES = [
    (r"\b(bitcoin|krypto\w*|crypto\w*|ethereum|stablecoins?|blockchain|digital assets?|tokeni\w*)\b", "krypto_coins"),
    (r"\b(etfs?|investmentfonds|fonds|funds?|ucits|ogaw|asset manag\w*)\b", "etfs_fonds"),
    (r"\b(gold|silber|silver|edelmetall\w*|precious metals?)\b", "rohstoffe_gold"),
    (r"\b(kupfer|copper|alumini?um|nickel|zink|zinc|metall?e?)\b", "rohstoffe_metalle"),
    (r"\b(lng|erdgas\w*|natural gas|gasreserve|gasspeicher|pipelines?)\b", "rohstoffe_gas"),
    (r"\b(oil|öl\w*|rohöl|erdöl|crude|petroleum|refiner\w*|gasoline|diesel|kraftstoff\w*|barrels?)\b", "rohstoffe_oel"),
    (r"\b(wind|solar\w*|renewables?|electricity|strom\w*|power|grid|batter\w*|elektro\w*)\b", "wirtschaft_energie"),
    (r"\b(wohn\w*|housing|mortgages?|miete\w*|residential|grundsteuer\w*|grundvermögen|immobilie\w*)\b", "immobilien_wohnen"),
    (r"\b(bau\w*|construction|building permits?)\b", "immobilien_neubau"),
    (r"\b(inflation\w*|verbraucherpreis\w*|consumer prices?|teuerung)\b", "zinsen_inflation"),
    (r"\b(anleihe\w*|bundesanleihe\w*|schatzanweisung\w*|bundeswertpapier\w*|tender\w*|bonds?|rentenmarkt|schuldverschreibung\w*|yields?|treasur\w*)\b", "zinsen_anleihen"),
    (r"\b(charges?|charged|fraud|enforcement|klagt|betrug\w*|court|judgment|sanktion\w*|penalt\w*)\b", "boerse_aufsicht"),
    (r"\b(exporte?|importe?|außenhandel|trade|zölle?|zoll|tariffs?|zahlungsbilanz|leistungsbilanz)\b", "wirtschaft_hafen"),
    (r"\b(industrie\w*|produktion|manufactur\w*|auftragseingang|factory|factories)\b", "wirtschaft_industrie"),
    (r"\b(banknoten?|bargeld|cash|währung\w*|currenc\w*|euro)\b", "zinsen_euro"),
]
_IMAGE_DEFAULTS = {
    "zinsen": ["zinsen_zentralbank", "zinsen_euro", "zinsen_anleihen"],
    "boerse": ["boerse_screens", "boerse_chart", "boerse_handelssaal"],
    "unternehmen": ["unternehmen_buerotuerme", "unternehmen_konferenz"],
    "wirtschaft": ["wirtschaft_statistik", "wirtschaft_industrie", "wirtschaft_hafen"],
    "immobilien": ["immobilien_wohnen", "immobilien_neubau"],
    "rohstoffe": ["rohstoffe_oel", "rohstoffe_gas", "rohstoffe_metalle"],
    "krypto": ["krypto_coins"],
    "etfs": ["etfs_fonds", "boerse_chart"],
    "anleihen": ["zinsen_anleihen", "zinsen_anleihen_2"],
    "inflation": ["zinsen_inflation", "zinsen_euro"],
}
_IMAGE_CREDIT = "Symbolbild: KI-generierte Illustration, HX Capital GmbH"


_IMAGE_VARIANTS = {
    "rohstoffe_oel": ["rohstoffe_oel", "rohstoffe_oel_2", "rohstoffe_oel_3"],
    "rohstoffe_gas": ["rohstoffe_gas", "rohstoffe_gas_2"],
    "wirtschaft_energie": ["wirtschaft_energie", "wirtschaft_energie_2", "wirtschaft_energie_3"],
    "zinsen_zentralbank": ["zinsen_zentralbank", "zinsen_zentralbank_2"],
    "zinsen_anleihen": ["zinsen_anleihen", "zinsen_anleihen_2"],
    "boerse_aufsicht": ["boerse_aufsicht", "boerse_aufsicht_2"],
}


def _image_candidates(doc: dict) -> List[str]:
    """Themenmotiv zuerst (inkl. Varianten). Nur ohne Themenbezug werden Kategorie-Standardmotive genutzt."""
    text = f"{doc['title']} {doc.get('summary', '')}"
    primary = next((key for rx, key in _IMAGE_RULES if re.search(rx, text, re.IGNORECASE)), None)
    if primary:
        return _IMAGE_VARIANTS.get(primary, [primary])
    defaults = _IMAGE_DEFAULTS.get(doc.get("category"), _IMAGE_DEFAULTS["wirtschaft"])
    return [v for k in defaults for v in _IMAGE_VARIANTS.get(k, [k])]


async def _assign_images() -> None:
    """Jeder Meldung einmalig ein Motiv zuordnen. Abwechslung nur innerhalb passender Motive — nie themenfremd."""
    recent: List[str] = []
    per_cat: dict = {}
    async for d in _col.find({"published_at": {"$gte": datetime.now(timezone.utc) - RETENTION},
                              "source": {"$in": ACTIVE_SOURCES},
                              "hidden": {"$ne": True}, "duplicate_of": {"$exists": False}},
                             {"title": 1, "summary": 1, "category": 1, "image_key": 1}).sort("published_at", 1):
        key = d.get("image_key")
        cat_recent = per_cat.setdefault(d.get("category"), [])
        if not key:
            cands = _image_candidates(d)
            avoid = set(recent[-2:]) | set(cat_recent[-2:])
            key = next((k for k in cands if k not in avoid), None) or next(
                (k for k in cands if k not in cat_recent[-1:]), cands[0])
            await _col.update_one({"_id": d["_id"]}, {"$set": {"image_key": key}})
        recent.append(key)
        cat_recent.append(key)


_IMAGE_ALLOWED_SOURCES: set = set()  # Originalbilder nur für Quellen mit geklärter Bildlizenz


def _image_fields(d: dict) -> dict:
    if d.get("image_url") and d.get("source") in _IMAGE_ALLOWED_SOURCES:
        return {"image_url": d["image_url"], "image_thumb": d["image_url"], "image_is_symbol": False, "image_credit": None}
    key = d.get("image_key") or _image_candidates(d)[0]
    return {"image_url": f"/news-images/{key}.webp", "image_thumb": f"/news-images/{key}-sm.webp",
            "image_is_symbol": True, "image_credit": _IMAGE_CREDIT}


def _serialize(d: dict) -> dict:
    return {
        "id": d["_id"],
        "title": d["title"],
        "summary": d.get("summary") or "",
        "url": d["url"],
        **_image_fields(d),
        "source": d["source"],
        "license": _LICENSE.get(d["source"], ""),
        "category": d["category"],
        "published_at": d["published_at"].isoformat(),
        "lang": d.get("lang", "de"),
        "title_de": d.get("title_de") if d.get("translation_status") == "verified" else None,
        "summary_de": d.get("teaser_de") if d.get("translation_status") == "verified" else None,
        "translated": d.get("translation_status") == "verified" and bool(d.get("title_de")),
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
    scope: str = Query("current", pattern="^(current|archive|all)$"),
    response: Response = None,
):
    response.headers["Cache-Control"] = "public, max-age=60, stale-while-revalidate=300"
    key = (category, q.strip().lower(), offset, limit, scope)
    hit = _response_cache.get(key)
    now_ts = datetime.now(timezone.utc).timestamp()
    if hit and now_ts - hit[0] < RESPONSE_TTL:
        _ensure_fresh_bg()
        return hit[1]
    last = await _ensure_fresh()
    now = datetime.now(timezone.utc)
    window = {"$gte": now - RETENTION}
    if scope == "current":
        window = {"$gte": now - CURRENT_WINDOW}
    elif scope == "archive":
        window = {"$gte": now - RETENTION, "$lt": now - CURRENT_WINDOW}
    query: dict = {
        "published_at": window,
        "duplicate_of": {"$exists": False},
        "hidden": {"$ne": True},
        "source": {"$in": ACTIVE_SOURCES},
    }
    if category in _CAT_SLUGS and category != "alle":
        query["category"] = category
    if q.strip():
        rx = re.escape(q.strip())
        query["$or"] = [{f: {"$regex": rx, "$options": "i"}} for f in ("title", "summary", "title_de", "teaser_de")]
    total = await _col.count_documents(query)
    docs = await _col.find(query).sort("published_at", -1).skip(offset).limit(limit).to_list(limit)
    meta = await _meta.find_one({"_id": "refresh"}) or {}
    ok_map, last_ok = meta.get("feeds_ok") or {}, meta.get("feeds_last_ok") or {}
    unavailable = []
    for f in FEEDS:
        k = f["source"].replace(".", "_")
        if f["source"] in ACTIVE_SOURCES and ok_map.get(k) is False:
            ts = last_ok.get(k)
            unavailable.append({"name": f["source"], "last_success_at": ts.isoformat() if ts else None})
    payload = {
        "items": [_serialize(d) for d in docs],
        "total": total,
        "offset": offset,
        "limit": limit,
        "scope": scope,
        "window_hours": int(CURRENT_WINDOW.total_seconds() // 3600),
        "updated_at": last.isoformat() if last else None,
        "unavailable_sources": unavailable,
        "refresh_minutes": int(REFRESH_INTERVAL.total_seconds() // 60),
        "sources": [{"name": src, "license": lic} for lic, src in {f["license"]: f["source"] for f in FEEDS}.items()],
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
    blocks = {"p", "h2", "h3", "h4", "ul", "ol", "blockquote", "table"}
    # Lose Inline-Knoten (z. B. EIA „Data source:“/„Note:“) in Absätze fassen statt verwerfen
    run = []
    for c in list(node.contents):
        if getattr(c, "name", None) in blocks:
            if run:
                _wrap_run(run)
                run = []
        else:
            run.append(c)
    if run:
        _wrap_run(run)
    for t in node.find_all(string=re.compile(r"^\s*Tags:")):
        parent = t.parent
        for sib in list(t.next_siblings):
            sib.extract()
        prev = t.previous_sibling
        t.extract()
        if getattr(prev, "name", None) == "br":
            prev.decompose()
        if parent is not None and parent.name in ("strong", "b") and not parent.get_text(strip=True):
            for sib in list(parent.next_siblings):
                sib.extract()
            parent.decompose()
    # Entfernt werden nur Navigation, Kontakt und Werbung — Autoren-, Lizenz- und Datenquellenvermerke bleiben
    for el in node.find_all(["p", "li", "h2", "h3", "h4"]):
        txt = el.get_text(" ", strip=True).lower()
        if (not txt or re.fullmatch(r"[\s,;.·|–-]*", txt) or txt in _NOISE or txt.startswith(("telefon:", "e-mail:", "tel.:", "+++", "tags:"))
                or "kontaktformular" in txt or "whatsapp" in txt or "for media inquiries" in txt
                or "media inquiries should" in txt):
            el.decompose()
    children = [c for c in node.contents if getattr(c, "name", None) in blocks]
    while children and children[-1].name in ("h2", "h3", "h4"):
        children.pop()
    return "".join(str(c) for c in children).strip()


def _wrap_run(nodes: list) -> None:
    text = "".join(str(n) for n in nodes).strip()
    if not BeautifulSoup(text, "lxml").get_text(strip=True):
        for n in nodes:
            n.extract()
        return
    p = nodes[0].wrap(BeautifulSoup("", "lxml").new_tag("p"))
    for n in nodes[1:]:
        p.append(n.extract())
    for br in p.find_all("br"):
        if br is p.contents[0] or br is p.contents[-1]:
            br.decompose()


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


_AUTHORED_ECB = ("/press/key/", "/press/inter/", "/press/blog/", "/pub/")


def _full_text_allowed(doc: dict) -> bool:
    # EZB: Dokumente mit Autorennamen (Reden, Interviews, Blogs, Papiere) nur mit schriftlicher Genehmigung
    return not (doc["source"] == "EZB" and any(x in doc["url"] for x in _AUTHORED_ECB))


async def _ensure_content(doc: dict) -> dict:
    now = datetime.now(timezone.utc)
    fetched = doc.get("content_fetched_at")
    if not fetched or now - fetched >= ARTICLE_TTL:
        content = await _fetch_article_html(doc["url"], doc["source"])
        update = {"content_fetched_at": now}
        if content or not doc.get("content_html"):
            update["content_html"] = content
            doc["content_html"] = content
        await _col.update_one({"_id": doc["_id"]}, {"$set": update})
        doc["content_fetched_at"] = now
    return doc


# ── Deutsche Zusammenfassungen englischer Meldungen (KI-gestützt, als solche gekennzeichnet) ──
from emergentintegrations.llm.chat import LlmChat, UserMessage  # noqa: E402

_DIGITS = re.compile(r"\d+")
_translate_sem = asyncio.Semaphore(3)
_SUMMARY_SYSTEM = (
    "Du bist Finanzredakteur. Du erhältst eine englische Originalmeldung einer Behörde oder Zentralbank. "
    "Erstelle eine sachliche, vollständige deutsche Zusammenfassung ausschließlich auf Basis des Textes. "
    "Regeln: Keine eigenen Fakten, Wertungen oder Prognosen ergänzen. Alle Zahlen, Prozentwerte, Daten, "
    "Namen und Institutionen exakt übernehmen (nur deutsche Schreibweise, z. B. 4,5 % statt 4.5%). "
    "Zitate sinngemäß in indirekter Rede. Antworte NUR mit JSON: "
    '{"title_de": "...", "teaser_de": "1-2 Sätze", "paragraphs_de": ["Absatz", "..."]} '
    "mit 3 bis 7 Absätzen."
)


def _digit_set(text: str) -> set:
    return set(_DIGITS.findall(text or ""))


_VERIFY_SYSTEM = (
    "Du bist Faktenprüfer einer Finanzredaktion. Vergleiche die deutsche Zusammenfassung Satz für Satz mit dem "
    "englischen Original. Prüfe streng: (1) Zinssätze und Prozentwerte inkl. Bezugsgröße, (2) Geldbeträge, "
    "Einheiten und Währungen, (3) Datumsangaben und Zeiträume, (4) Namen von Unternehmen, Personen und "
    "Institutionen, (5) Richtung von Veränderungen (steigt/fällt/unverändert), (6) Entscheidungen von "
    "Zentralbanken und Behörden (beschlossen vs. erwogen, Höhe, Zeitpunkt), (7) keine Aussagen, die nicht im "
    "Original stehen. Kleine stilistische Unterschiede sind kein Fehler. Antworte NUR mit JSON: "
    '{"ok": true|false, "issues": ["konkreter Fehler", "..."]}'
)
LLM_MODEL = ("anthropic", "claude-sonnet-5-5")
LLM_DAILY_CAP = 100


class _LlmCapReached(Exception):
    pass


def _parse_json(raw) -> Optional[dict]:
    raw = getattr(raw, "text", None) or str(raw)
    m = re.search(r"\{.*\}", raw, re.S)
    try:
        return json.loads(m.group(0)) if m else None
    except ValueError:
        return None


async def _llm(system: str, text: str, session: str) -> Optional[dict]:
    """Ein LLM-Aufruf mit Tageslimit und Verbrauchszähler (market_news_meta: llm_usage)."""
    day = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    await _meta.update_one({"_id": "llm_usage"}, {"$setOnInsert": {"day": day, "calls": 0}}, upsert=True)
    await _meta.update_one({"_id": "llm_usage", "day": {"$ne": day}}, {"$set": {"day": day, "calls": 0}})
    claimed = await _meta.update_one({"_id": "llm_usage", "day": day, "calls": {"$lt": LLM_DAILY_CAP}},
                                     {"$inc": {"calls": 1, "total_calls": 1}})
    if claimed.matched_count == 0:
        raise _LlmCapReached()
    inc = {"input_chars": len(system) + len(text)}
    chat = LlmChat(api_key=os.environ["EMERGENT_LLM_KEY"], session_id=session,
                   system_message=system).with_model(*LLM_MODEL)
    raw = await chat.send_message(UserMessage(text=text))
    inc["output_chars"] = len(getattr(raw, "text", None) or str(raw))
    await _meta.update_one({"_id": "llm_usage"}, {"$inc": inc}, upsert=True)
    return _parse_json(raw)


def _source_text(doc: dict) -> str:
    body = BeautifulSoup(doc.get("content_html") or "", "lxml").get_text(" ", strip=True)
    return f"Titel: {doc['title']}\n\nVorspann: {doc.get('summary', '')}\n\nText: {body[:10000]}"


async def _verify(doc: dict, source_text: str, title_de: str, teaser_de: str, paras: list, tag: str) -> tuple:
    summary = "\n".join([f"Titel: {title_de}", f"Vorspann: {teaser_de}", *paras])
    res = await _llm(_VERIFY_SYSTEM, f"ORIGINAL:\n{source_text}\n\nDEUTSCHE ZUSAMMENFASSUNG:\n{summary}",
                     f"mn-chk-{doc['_id'][:12]}-{tag}")
    if not res:
        return False, ["Prüfung nicht möglich"]
    return bool(res.get("ok")) and not res.get("issues"), [str(i) for i in res.get("issues") or []]


async def _reject(doc: dict, issues: list) -> None:
    await _col.update_one({"_id": doc["_id"], "translation_status": "translating", "claim": doc.get("claim")}, {
        "$set": {"translation_status": "rejected", "translation_issues": issues[:5],
                 "translation_failed_at": datetime.now(timezone.utc), "translation_attempts": 3},
        "$unset": {"title_de": "", "teaser_de": "", "body_de": "", "translating_at": "", "claim": ""}})
    _response_cache.clear()


async def _translate_doc(doc: dict) -> bool:
    """Übersetzen + unabhängige Faktenprüfung. Nur geprüfte Zusammenfassungen werden veröffentlicht."""
    if not os.environ.get("EMERGENT_LLM_KEY") or doc.get("lang") != "en":
        return False
    if doc.get("translation_status") in ("verified", "rejected"):
        return False
    failed_at = doc.get("translation_failed_at")
    if doc.get("translation_attempts", 0) >= 3 or (failed_at and datetime.now(timezone.utc) - failed_at < timedelta(hours=24)):
        return False
    now = datetime.now(timezone.utc)
    token = uuid.uuid4().hex
    claimed = await _col.find_one_and_update(
        {"_id": doc["_id"], "$or": [{"translation_status": {"$exists": False}},
                                    {"translation_status": "translating", "translating_at": {"$lt": now - timedelta(minutes=15)}}]},
        {"$set": {"translation_status": "translating", "translating_at": now, "claim": token}})
    if not claimed:
        return False
    doc = {**claimed, "claim": token}
    try:
        return await _translate_claimed(doc)
    finally:
        await _col.update_one({"_id": doc["_id"], "translation_status": "translating", "claim": token},
                              {"$unset": {"translation_status": "", "translating_at": "", "claim": ""}})


async def _translate_claimed(doc: dict) -> bool:
    source_text = _source_text(doc)
    allowed = _digit_set(source_text) | _digit_set(doc["published_at"].strftime("%d %m %Y"))
    allowed |= {str(int(x) + 12) for x in allowed if x.isdigit() and 1 <= int(x) <= 11} | {"00"}
    async with _translate_sem:
        try:
            # Bestehende, noch ungeprüfte Zusammenfassung zuerst nur prüfen (keine erneute Übersetzung)
            if doc.get("title_de") and doc.get("body_de"):
                ok, issues = await _verify(doc, source_text, doc["title_de"], doc.get("teaser_de") or "",
                                           doc["body_de"], "legacy")
                if ok:
                    await _col.update_one({"_id": doc["_id"], "translation_status": "translating", "claim": doc.get("claim")}, {"$set": {
                        "translation_status": "verified", "verified_at": datetime.now(timezone.utc),
                        "title_de": doc["title_de"], "teaser_de": doc.get("teaser_de") or "", "body_de": doc["body_de"]},
                        "$unset": {"translating_at": "", "claim": ""}})
                    _response_cache.clear()
                    return True
                feedback = issues
            else:
                feedback = []
            for attempt in range(2):
                prompt = source_text
                if feedback:
                    prompt += "\n\nVermeide unbedingt diese Fehler der vorherigen Fassung:\n- " + "\n- ".join(feedback)
                data = await _llm(_SUMMARY_SYSTEM, prompt, f"mn-de-{doc['_id'][:12]}-{attempt}")
                paras = [str(p).strip() for p in (data or {}).get("paragraphs_de", []) if str(p).strip()]
                if not data or not paras or not data.get("title_de"):
                    feedback = ["Antwort war kein gültiges JSON"]
                    continue
                title_de, teaser_de = data["title_de"].strip(), (data.get("teaser_de") or "").strip()
                extra = _digit_set(" ".join([title_de, teaser_de, *paras])) - allowed
                if extra:
                    feedback = [f"Zahlen ohne Grundlage im Original: {', '.join(sorted(extra))}"]
                    continue
                ok, issues = await _verify(doc, source_text, title_de, teaser_de, paras, str(attempt))
                if not ok:
                    feedback = issues
                    continue
                now = datetime.now(timezone.utc)
                await _col.update_one({"_id": doc["_id"], "translation_status": "translating", "claim": doc.get("claim")}, {"$set": {
                    "title_de": title_de, "teaser_de": teaser_de, "body_de": paras, "translated_at": now,
                    "verified_at": now, "translation_status": "verified", "translation_model": LLM_MODEL[1]},
                    "$unset": {"translation_issues": "", "translating_at": "", "claim": ""}})
                doc.update(title_de=title_de, teaser_de=teaser_de, body_de=paras, translation_status="verified")
                _response_cache.clear()
                return True
            await _reject(doc, feedback)
        except _LlmCapReached:
            logger.info("market_news LLM daily cap reached — deferred %s", doc["_id"])
        except Exception as exc:  # noqa: BLE001
            logger.warning("market_news translation failed %s: %s", doc["_id"], exc)
            await _col.update_one({"_id": doc["_id"]}, {"$set": {"translation_failed_at": datetime.now(timezone.utc)},
                                                        "$inc": {"translation_attempts": 1}})
    return False


_warm_lock = asyncio.Lock()


async def _warm_articles(limit: int = 60) -> None:
    """Volltexte vorab laden und englische Meldungen übersetzen, damit Artikelseiten sofort erscheinen."""
    if _warm_lock.locked():
        return
    async with _warm_lock:
        now = datetime.now(timezone.utc)
        docs = await _col.find({
            "source": {"$in": ACTIVE_SOURCES}, "hidden": {"$ne": True}, "duplicate_of": {"$exists": False},
            "published_at": {"$gte": now - RETENTION},
            "$or": [{"content_fetched_at": {"$exists": False}},
                    {"lang": "en", "translation_status": {"$nin": ["verified", "rejected", "translating"]}}],
        }).sort("published_at", -1).limit(limit).to_list(limit)

        async def one(d):
            if not d.get("content_fetched_at"):
                await _ensure_content(d)
            await _translate_doc(d)

        await asyncio.gather(*[one(d) for d in docs], return_exceptions=True)


@router.get("/article/{item_id}")
async def get_market_news_article(item_id: str):
    if not re.fullmatch(r"[0-9a-f]{40}", item_id):
        raise HTTPException(status_code=404, detail="Artikel nicht gefunden")
    doc = await _col.find_one({"_id": item_id, "source": {"$in": ACTIVE_SOURCES}, "hidden": {"$ne": True}})
    if not doc:
        raise HTTPException(status_code=404, detail="Artikel nicht gefunden")
    now = datetime.now(timezone.utc)
    if not doc.get("content_fetched_at"):
        await _ensure_content(doc)
    elif now - doc["content_fetched_at"] >= ARTICLE_TTL:
        asyncio.create_task(_ensure_content(dict(doc)))
    if doc.get("lang") == "en" and doc.get("translation_status") not in ("verified", "rejected", "translating"):
        asyncio.create_task(_translate_doc(dict(doc)))
    out = _serialize(doc)
    full_ok = _full_text_allowed(doc)
    out["content_html"] = doc.get("content_html") if full_ok else None
    out["content_status"] = "full" if out["content_html"] else "summary"
    out["full_text_allowed"] = full_ok
    out["body_de"] = doc.get("body_de") if doc.get("translation_status") == "verified" else None
    rel = await _col.find(
        {"_id": {"$ne": item_id}, "category": doc["category"], "source": {"$in": ACTIVE_SOURCES},
         "hidden": {"$ne": True}, "duplicate_of": {"$exists": False},
         "published_at": {"$gte": now - RETENTION}},
    ).sort("published_at", -1).limit(3).to_list(3)
    out["related"] = [_serialize(r) for r in rel]
    return out
