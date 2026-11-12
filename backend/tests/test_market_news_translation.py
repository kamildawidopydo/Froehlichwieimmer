# Market news: German summaries of English items, ECB speech restrictions, sanitizer, search — iteration_123
import os
import re
import time
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
API = f"{BASE_URL}/api/market-news"
EN_SOURCES = {"EZB", "Federal Reserve", "U.S. Energy Information Administration", "U.S. SEC"}


@pytest.fixture(scope="module")
def s():
    return requests.Session()


@pytest.fixture(scope="module")
def items(s):
    out = []
    for off in (0, 40):
        out += s.get(API, params={"limit": 40, "offset": off}, timeout=60).json()["items"]
    return out


# Category fill: every category has items
@pytest.mark.parametrize("cat,minimum", [("boerse", 5), ("unternehmen", 3), ("rohstoffe", 3), ("zinsen", 15),
                                         ("wirtschaft", 3), ("immobilien", 1)])
def test_category_counts(s, cat, minimum):
    d = s.get(API, params={"category": cat, "limit": 40}, timeout=30).json()
    assert d["total"] >= minimum, (cat, d["total"])


# Source/category constraints
def test_source_category_constraints(items):
    for i in items:
        if i["source"] == "U.S. Energy Information Administration":
            assert i["category"] in ("rohstoffe", "wirtschaft")
        if i["source"] == "U.S. SEC":
            assert i["category"] in ("boerse", "unternehmen")


# English items translated with German fields
def test_english_items_translated(items):
    en = [i for i in items if i["source"] in EN_SOURCES]
    assert en
    assert all(i["lang"] == "en" for i in en)
    tr = [i for i in en if i["translated"]]
    assert len(tr) / len(en) >= 0.9, f"{len(tr)}/{len(en)} translated"
    for i in tr:
        assert i["title_de"] and isinstance(i["title_de"], str)
        assert i["summary_de"]
    for i in items:
        if i["source"] not in EN_SOURCES:
            assert i["translated"] is False and i["title_de"] is None


def _article(s, item_id):
    t = time.time()
    r = s.get(f"{API}/article/{item_id}", timeout=30)
    return r, time.time() - t


# Article page data for translated items; numbers subset of original
def test_translated_article_and_numbers(s, items):
    tr = [i for i in items if i["translated"] and "/press/key/" not in i["url"]][:6]
    for i in tr:
        r, dt = _article(s, i["id"])
        assert r.status_code == 200
        a = r.json()
        assert dt < 1.5, (i["id"], dt)
        assert a["body_de"] and len(a["body_de"]) >= 2
        assert a["title_de"]
        if a["content_html"]:
            orig = re.sub(r"<[^>]+>", " ", a["content_html"]) + a["title"] + a["summary"]
            de = " ".join(a["body_de"]) + a["title_de"]
            missing = set(re.findall(r"\d+", de)) - set(re.findall(r"\d+", orig + a["published_at"]))
            # Allow day/month/year digits from the date only
            assert not {m for m in missing if len(m) > 2}, (i["id"], missing)


# ECB speeches: no full text
def test_ecb_speech_no_fulltext(s, items):
    keys = [i for i in items if "/press/key/" in i["url"]]
    assert keys
    for i in keys[:4]:
        a = s.get(f"{API}/article/{i['id']}", timeout=30).json()
        assert a["full_text_allowed"] is False
        assert a["content_html"] is None
        assert a["content_status"] == "summary"


# German articles sanitized
def test_german_articles_clean(s, items):
    de = [i for i in items if i["source"] in ("Deutsche Bundesbank", "Statistisches Bundesamt")]
    assert de
    for i in de:
        a = s.get(f"{API}/article/{i['id']}", timeout=30).json()
        h = a.get("content_html") or ""
        txt = re.sub(r"<[^>]+>", " ", h)
        for bad in ("WhatsApp", "Kontaktformular", "Telefon:", "+++"):
            assert bad.lower() not in txt.lower(), (i["id"], bad)
        if h:
            assert not re.search(r"<h[234]>[^<]*</h[234]>\s*$", h), (i["id"], h[-200:])


# Search German and English
@pytest.mark.parametrize("q", ["Rohöl", "crude", "Leitzins", "SEC"])
def test_search(s, q):
    d = s.get(API, params={"q": q, "limit": 40}, timeout=30).json()
    assert d["total"] >= 1, q
    for i in d["items"]:
        blob = " ".join(filter(None, [i["title"], i["summary"], i["title_de"], i["summary_de"]])).lower()
        assert q.lower() in blob
