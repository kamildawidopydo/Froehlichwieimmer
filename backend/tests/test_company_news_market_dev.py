# Company news API: balanced panel feed, category filters, translation/archive tags
import os
from collections import Counter

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
URL = f"{BASE_URL}/api/company-news"


def get(**p):
    r = requests.get(URL, params=p, timeout=30)
    return r


def test_balanced_per_company():
    d = get(scope="all", per_company=4, limit=20).json()
    items = d["items"]
    assert 15 <= len(items) <= 20
    c = Counter(i["symbol"] for i in items)
    assert max(c.values()) <= 4 and len(c) >= 4
    ds = [i["published_at"] for i in items]
    assert ds == sorted(ds, reverse=True)
    for k in ["image_url", "is_archive", "translated", "original_title", "topics", "sector"]:
        assert k in items[0]


@pytest.mark.parametrize("cat,allowed", [("technologie", {"SAP", "DTE"}), ("automobil", {"VOW3"}),
                                         ("banken", {"DBK"}), ("industrie", {"SIE", "HEN3"})])
def test_sector_categories(cat, allowed):
    d = get(scope="all", category=cat, limit=30).json()
    assert {i["symbol"] for i in d["items"]} <= allowed


def test_quartalszahlen_topics():
    d = get(scope="all", category="quartalszahlen", limit=30).json()
    assert all("quartalszahlen" in i["topics"] for i in d["items"])


def test_invalid_category():
    assert get(category="foo").status_code == 422


def test_english_sources_translated():
    for s in ["SAP", "DBK"]:
        d = get(scope="all", symbols=s, limit=30).json()
        for i in d["items"]:
            if i["lang"] == "en":
                assert i["translated"] and i["original_title"]


def test_balanced_then_offset_pagination_skips_items():
    """Known bug: first page balanced (per_company) but 'more' uses chronological offset -> skips/dups."""
    first = {i["id"] for i in get(scope="all", per_company=4, limit=20).json()["items"]}
    more = get(scope="all", offset=20, limit=10).json()["items"]
    dups = [i for i in more if i["id"] in first]
    assert not dups, f"{len(dups)} duplicates returned by 'more' page (items get skipped)"
