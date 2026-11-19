# Potenzial-Liste news column API (read-only): list, filter, pagination, item detail, image
import os
import re
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
API = f"{BASE_URL}/api/content/potenzial-news"
SYMS = {"RHM", "IFX", "DBK", "ALV", "SIE", "SAP", "AMZN", "GOOGL", "MSFT", "AAPL", "NVDA"}
NAME_RX = {
    "RHM": r"rheinmetall", "IFX": r"infineon", "DBK": r"deutsche[n]? bank", "ALV": r"allianz",
    "SIE": r"siemens", "SAP": r"\bSAP\b", "AMZN": r"amazon|aws", "GOOGL": r"alphabet|google",
    "MSFT": r"microsoft", "AAPL": r"\bApple\b", "NVDA": r"nvidia",
}


@pytest.fixture(scope="module")
def first_page():
    r = requests.get(API, params={"limit": 5, "offset": 0}, timeout=30)
    assert r.status_code == 200
    return r.json()


# List
class TestList:
    def test_structure(self, first_page):
        d = first_page
        assert isinstance(d["items"], list) and len(d["items"]) == 5
        assert isinstance(d["has_more"], bool)
        assert {c["symbol"] for c in d["companies"]} == SYMS
        for it in d["items"]:
            for k in ("id", "slug", "title", "summary", "symbol", "company", "published_at"):
                assert k in it
            assert "_id" not in it
            assert it["symbol"] in SYMS

    def test_title_mentions_company(self, first_page):
        for it in first_page["items"]:
            flags = 0 if it["symbol"] in ("SAP", "AAPL") else re.I
            assert re.search(NAME_RX[it["symbol"]], it["title"], flags), it["title"]

    def test_sorted_desc(self, first_page):
        dates = [i["published_at"] for i in first_page["items"]]
        assert dates == sorted(dates, reverse=True)

    def test_pagination_no_overlap(self, first_page):
        r = requests.get(API, params={"limit": 5, "offset": 5}, timeout=30)
        assert r.status_code == 200
        ids2 = {i["id"] for i in r.json()["items"]}
        ids1 = {i["id"] for i in first_page["items"]}
        assert not ids1 & ids2
        assert len(ids2) > 0

    def test_symbol_filter(self):
        r = requests.get(API, params={"symbol": "RHM", "limit": 20}, timeout=30)
        assert r.status_code == 200
        items = r.json()["items"]
        assert all(i["symbol"] == "RHM" and i["company"] == "Rheinmetall" for i in items)

    def test_symbol_lowercase(self):
        r = requests.get(API, params={"symbol": "nvda"}, timeout=30)
        assert r.status_code == 200
        assert all(i["symbol"] == "NVDA" for i in r.json()["items"])

    def test_invalid_symbol(self):
        r = requests.get(API, params={"symbol": "XXX"}, timeout=30)
        assert r.status_code == 400

    def test_limit_bounds(self):
        assert requests.get(API, params={"limit": 0}, timeout=30).status_code == 422
        assert requests.get(API, params={"limit": 21}, timeout=30).status_code == 422


# Item detail + image
class TestItem:
    def test_item_detail(self, first_page):
        it = first_page["items"][0]
        r = requests.get(f"{API}/item/{it['slug']}", timeout=30)
        assert r.status_code == 200
        d = r.json()
        assert d["slug"] == it["slug"] and d["title"] == it["title"]
        assert d["symbol"] == it["symbol"] and d["company"] == it["company"]
        assert isinstance(d["sources"], list) and d["sources"] and d["sources"][0]["url"].startswith("http")
        assert d["content"]
        assert d["analysis"] is None or ("bedeutung" in d["analysis"] and "branche" in d["analysis"])

    def test_item_unknown(self):
        r = requests.get(f"{API}/item/does-not-exist-xyz-123", timeout=30)
        assert r.status_code == 404

    def test_image(self, first_page):
        with_img = [i for i in first_page["items"] if i.get("image")]
        if not with_img:
            pytest.skip("no images ready yet")
        r = requests.get(f"{BASE_URL}{with_img[0]['image']}", timeout=30)
        assert r.status_code == 200
        assert r.headers["content-type"] == "image/webp"
        assert len(r.content) > 1000

    def test_image_unknown(self):
        assert requests.get(f"{API}/image/nonexistent123", timeout=30).status_code == 404
