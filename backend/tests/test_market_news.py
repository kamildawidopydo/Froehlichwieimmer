# Market news (RSS financial news section) API tests
import os
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
API = f"{BASE_URL}/api/market-news"
CATS = ["boerse", "wirtschaft", "unternehmen", "zinsen", "immobilien", "rohstoffe"]


@pytest.fixture(scope="module")
def s():
    return requests.Session()


# Categories endpoint
def test_categories(s):
    r = s.get(f"{API}/categories", timeout=30)
    assert r.status_code == 200
    slugs = [c["slug"] for c in r.json()["categories"]]
    assert slugs == ["alle"] + CATS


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


# Paging without duplicates
def test_paging_no_duplicates(s):
    ids, titles = [], []
    for off in range(0, 40, 8):
        d = s.get(API, params={"offset": off, "limit": 8}, timeout=30).json()
        ids += [i["id"] for i in d["items"]]
        titles += [i["title"] for i in d["items"]]
    assert len(ids) == len(set(ids))
    assert len(titles) == len(set(titles))


# Full-set duplicate check (url/title)
def test_full_set_no_dup_urls(s):
    d = s.get(API, params={"limit": 40}, timeout=30).json()
    urls = [i["url"].split("?")[0] for i in d["items"]]
    assert len(urls) == len(set(urls))


# Category filter
@pytest.mark.parametrize("cat", CATS)
def test_category_filter(s, cat):
    d = s.get(API, params={"category": cat, "limit": 40}, timeout=30).json()
    assert all(i["category"] == cat for i in d["items"])
    print(cat, d["total"])


# Search
def test_search(s):
    d = s.get(API, params={"q": "DAX", "limit": 40}, timeout=30).json()
    for i in d["items"]:
        assert "dax" in (i["title"] + i["summary"]).lower()
    n = s.get(API, params={"q": "xqzvwnonsense123"}, timeout=30).json()
    assert n["total"] == 0 and n["items"] == []


def test_search_regex_special(s):
    r = s.get(API, params={"q": "(.*[S&P"}, timeout=30)
    assert r.status_code == 200


# Validation
def test_validation(s):
    assert s.get(API, params={"limit": 0}, timeout=30).status_code == 422
    assert s.get(API, params={"limit": 41}, timeout=30).status_code == 422
    assert s.get(API, params={"offset": -1}, timeout=30).status_code == 422
    r = s.get(API, params={"category": "bogus"}, timeout=30)
    assert r.status_code == 200
