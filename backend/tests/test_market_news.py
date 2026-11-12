# Market news (official institutional RSS feeds) API tests — iteration_121
import os
import re
import time
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
API = f"{BASE_URL}/api/market-news"
CATS = ["boerse", "wirtschaft", "unternehmen", "zinsen", "immobilien", "rohstoffe"]
ALLOWED = {"Deutsche Bundesbank", "Statistisches Bundesamt", "Europäische Kommission", "EZB", "Federal Reserve",
           "U.S. Energy Information Administration", "U.S. SEC"}
BANNED = ["tagesschau", "spiegel", "faz", "handelsblatt", "zeit", "n-tv", "wiwo", "wirtschaftswoche", "manager magazin", "dw", "deutsche welle"]


@pytest.fixture(scope="module")
def s():
    return requests.Session()


@pytest.fixture(scope="module")
def full(s):
    r = s.get(API, params={"limit": 40}, timeout=60)
    assert r.status_code == 200
    return r.json()


# Categories endpoint
def test_categories(s):
    r = s.get(f"{API}/categories", timeout=30)
    assert r.status_code == 200
    assert [c["slug"] for c in r.json()["categories"]] == ["alle"] + CATS


# Default listing structure, sort order
def test_list_default(s):
    r = s.get(API, timeout=60)
    assert r.status_code == 200
    d = r.json()
    assert d["refresh_minutes"] == 15
    assert d["updated_at"]
    assert d["total"] >= 8
    assert len(d["items"]) == 8
    pubs = [i["published_at"] for i in d["items"]]
    assert pubs == sorted(pubs, reverse=True)
    for i in d["items"]:
        assert i["url"].startswith("http")
        assert i["title"] and i["source"]
        assert i["category"] in CATS
        assert "_id" not in i


# Licensing: only cleared sources, license string per item, sources list
def test_only_licensed_sources(full):
    srcs = {i["source"] for i in full["items"]}
    assert srcs <= ALLOWED, srcs
    for i in full["items"]:
        assert isinstance(i["license"], str) and i["license"]
        assert not any(b == i["source"].lower() for b in BANNED)
    names = {x["name"] for x in full["sources"]}
    assert names == ALLOWED
    assert all(x["license"] for x in full["sources"])


def test_no_press_urls(full):
    for i in full["items"]:
        host = re.sub(r"^https?://", "", i["url"]).split("/")[0].lower()
        assert not any(b in host for b in ["tagesschau", "spiegel", "faz.net", "handelsblatt", "zeit.de", "n-tv", "wiwo", "manager-magazin", "dw.com"]), host


# Paging without duplicates
def test_paging_no_duplicates(s):
    ids, urls = [], []
    for off in range(0, 48, 8):
        d = s.get(API, params={"offset": off, "limit": 8}, timeout=30).json()
        ids += [i["id"] for i in d["items"]]
        urls += [i["url"].split("#")[0].rstrip("/") for i in d["items"]]  # keep query: EIA uses ?id=
    assert len(ids) == len(set(ids))
    assert len(urls) == len(set(urls))


# Near-duplicate titles (token jaccard)
def test_no_near_duplicate_titles(full):
    def toks(t):
        return {w for w in re.findall(r"\w+", t.lower()) if len(w) > 3}
    items = full["items"]
    for a in range(len(items)):
        for b in range(a + 1, len(items)):
            ta, tb = toks(items[a]["title"]), toks(items[b]["title"])
            if ta and tb:
                assert len(ta & tb) / len(ta | tb) < 0.6, (items[a]["title"], items[b]["title"])


# Category filter
@pytest.mark.parametrize("cat", CATS)
def test_category_filter(s, cat):
    d = s.get(API, params={"category": cat, "limit": 40}, timeout=30).json()
    assert all(i["category"] == cat for i in d["items"])
    assert d["total"] == len(d["items"]) or d["total"] > 40


# Search
def test_search(s):
    d = s.get(API, params={"q": "Lagarde", "limit": 40}, timeout=30).json()
    for i in d["items"]:
        assert "lagarde" in " ".join(filter(None, [i["title"], i["summary"], i.get("title_de"), i.get("summary_de")])).lower()
    n = s.get(API, params={"q": "xqzvwnonsense123"}, timeout=30).json()
    assert n["total"] == 0 and n["items"] == []


def test_search_regex_special(s):
    assert s.get(API, params={"q": "(.*[S&P"}, timeout=30).status_code == 200


# Warm cache performance
def test_warm_cache_fast(s):
    s.get(API, timeout=60)
    t = time.time()
    r = s.get(API, timeout=30)
    assert r.status_code == 200
    assert time.time() - t < 1.0


# Validation
def test_validation(s):
    assert s.get(API, params={"limit": 0}, timeout=30).status_code == 422
    assert s.get(API, params={"limit": 41}, timeout=30).status_code == 422
    assert s.get(API, params={"offset": -1}, timeout=30).status_code == 422
    assert s.get(API, params={"q": "x" * 101}, timeout=30).status_code == 422
    assert s.get(API, params={"category": "bogus"}, timeout=30).status_code == 200
