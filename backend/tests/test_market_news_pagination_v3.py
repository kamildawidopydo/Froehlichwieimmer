# Market news iteration_148: 20 initial / +10 pagination, new categories (etfs, anleihen, inflation, krypto), filter, search
import os
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
API = f"{BASE_URL}/api/market-news"
NEW_CATS = ["etfs", "anleihen", "inflation", "krypto"]
ALL_CATS = ["boerse", "wirtschaft", "unternehmen", "zinsen", "immobilien", "rohstoffe"] + NEW_CATS


def _get(**params):
    r = requests.get(API, params=params, timeout=60)
    assert r.status_code == 200, r.text
    return r.json()


# Categories endpoint contains the new slugs and labels
def test_categories_include_new():
    r = requests.get(f"{API}/categories", timeout=30)
    assert r.status_code == 200
    cats = {c["slug"]: c["label"] for c in r.json()["categories"]}
    for s in NEW_CATS:
        assert s in cats
    assert cats["etfs"] == "ETFs & Fonds" and cats["krypto"] == "Kryptowährungen"


# First page: 20 items, newest first, unique ids, required fields
def test_first_page_20_sorted_unique():
    d = _get(limit=20, offset=0)
    items = d["items"]
    assert len(items) == 20, len(items)
    assert d["total"] >= 30
    ids = [i["id"] for i in items]
    assert len(set(ids)) == 20
    dates = [i["published_at"] for i in items]
    assert dates == sorted(dates, reverse=True)
    for i in items:
        for f in ("title", "url", "image_url", "source", "category", "published_at"):
            assert i.get(f), (f, i["id"])
        assert i["url"].startswith("http")
        assert i["category"] in ALL_CATS


# Next page offset=20 limit=10: no overlap, continues ordering
def test_load_more_no_overlap():
    p1 = _get(limit=20, offset=0)["items"]
    p2 = _get(limit=10, offset=20)["items"]
    assert len(p2) == 10
    assert not ({i["id"] for i in p1} & {i["id"] for i in p2})
    assert p1[-1]["published_at"] >= p2[0]["published_at"]
    titles = [i["title"] for i in p1 + p2]
    assert len(set(titles)) == len(titles), "duplicate titles across pages"


# Each category filter returns only that category
@pytest.mark.parametrize("cat", ALL_CATS)
def test_category_filter(cat):
    d = _get(category=cat, limit=40)
    assert all(i["category"] == cat for i in d["items"]), cat
    assert d["total"] == len(d["items"]) or len(d["items"]) == 40
    print(cat, d["total"])


# New categories each have at least one item (real data)
@pytest.mark.parametrize("cat", NEW_CATS)
def test_new_category_nonempty(cat):
    assert _get(category=cat, limit=5)["total"] >= 1


# Search matches title/summary (case-insensitive) across all categories
@pytest.mark.parametrize("q", ["EZB", "Inflation"])
def test_search(q):
    d = _get(q=q, limit=40)
    assert d["total"] >= 1
    for i in d["items"]:
        hay = " ".join(filter(None, [i["title"], i["summary"], i.get("title_de"), i.get("summary_de")])).lower()
        assert q.lower() in hay, i["title"]


# Article endpoint returns original link
def test_article_has_source_link():
    item = _get(limit=1)["items"][0]
    r = requests.get(f"{API}/article/{item['id']}", timeout=60)
    assert r.status_code == 200
    a = r.json()
    assert a["url"] == item["url"] and a["url"].startswith("http")


def test_invalid_limit():
    assert requests.get(API, params={"limit": 0}, timeout=30).status_code == 422
    assert requests.get(API, params={"limit": 41}, timeout=30).status_code == 422
