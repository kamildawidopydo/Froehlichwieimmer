# Crypto section (home page) API tests: quotes, charts, crypto news list/detail
import os
import re
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
T = 60
CRYPTO_RX = re.compile(r"bitcoin|krypto|crypto|ethereum|\bether\b|blockchain|stablecoin|\bbtc\b|solana|\bxrp\b|ripple|tokenisier|tokeniz|\bweb3\b|\bdefi\b|coinbase|binance|\bmica\b", re.I)


@pytest.fixture(scope="module")
def s():
    return requests.Session()


# Quotes
class TestQuotes:
    def test_quotes(self, s):
        r = s.get(f"{BASE_URL}/api/content/crypto/quotes", timeout=T)
        assert r.status_code == 200
        d = r.json()
        syms = [i["symbol"] for i in d["items"]]
        assert syms == ["BTC", "ETH", "SOL", "XRP", "ADA", "LTC", "LINK", "AVAX"]
        assert d["refresh_seconds"] == 60
        avail = [i for i in d["items"] if i["available"]]
        assert len(avail) >= 6, f"only {len(avail)} available"
        for i in avail:
            assert i["currency"] == "EUR"
            assert isinstance(i["price"], (int, float)) and i["price"] > 0
            assert i["change_24h_pct"] is None or isinstance(i["change_24h_pct"], (int, float))
            assert "as_of" in i and "fetched_at" in i
        btc = d["items"][0]
        assert btc["available"] and 10000 < btc["price"] < 500000


# Charts
class TestCharts:
    @pytest.mark.parametrize("rng", ["1d", "1w", "1mo", "3mo", "6mo", "1y"])
    def test_ranges(self, s, rng):
        r = s.get(f"{BASE_URL}/api/content/crypto/charts", params={"range": rng}, timeout=T)
        assert r.status_code == 200
        d = r.json()
        assert d["range"] == rng
        assert [i["symbol"] for i in d["items"]] == ["BTC", "ETH", "SOL", "XRP"]
        for i in d["items"]:
            assert i["available"], f"{i['symbol']} {rng} unavailable"
            assert len(i["series"]) >= 2
            assert i["currency"] == "EUR"

    def test_ranges_differ(self, s):
        a = s.get(f"{BASE_URL}/api/content/crypto/charts?range=1d", timeout=T).json()
        b = s.get(f"{BASE_URL}/api/content/crypto/charts?range=1y", timeout=T).json()
        assert a["items"][0]["change_pct"] != b["items"][0]["change_pct"]
        assert len(a["items"][0]["series"]) != len(b["items"][0]["series"])

    def test_invalid_range(self, s):
        r = s.get(f"{BASE_URL}/api/content/crypto/charts?range=5y", timeout=T)
        assert r.status_code == 400


# Crypto news
class TestCryptoNews:
    def test_list(self, s):
        r = s.get(f"{BASE_URL}/api/content/crypto-news?limit=10", timeout=T)
        assert r.status_code == 200
        items = r.json()["items"]
        assert 1 <= len(items) <= 10
        ids = [i["id"] for i in items]
        slugs = [i["slug"] for i in items]
        titles = [i["title"].lower() for i in items]
        assert len(set(ids)) == len(ids) and len(set(slugs)) == len(slugs) and len(set(titles)) == len(titles)
        for i in items:
            assert CRYPTO_RX.search(i["title"]), i["title"]
            assert i["source_url"].startswith("http")
            assert i["published_at"]

    def test_detail_and_404(self, s):
        items = s.get(f"{BASE_URL}/api/content/crypto-news?limit=10", timeout=T).json()["items"]
        it = items[0]
        r = s.get(f"{BASE_URL}/api/content/crypto-news/item/{it['slug']}", timeout=T)
        assert r.status_code == 200
        d = r.json()
        assert d["title"] == it["title"] and d["sources"] and d["sources"][0]["url"].startswith("http")
        assert d["content"]
        r2 = s.get(f"{BASE_URL}/api/content/crypto-news/item/TEST_unknown-slug-xyz", timeout=T)
        assert r2.status_code == 404

    def test_limit_validation(self, s):
        assert s.get(f"{BASE_URL}/api/content/crypto-news?limit=0", timeout=T).status_code == 422
        assert s.get(f"{BASE_URL}/api/content/crypto-news?limit=31", timeout=T).status_code == 422

    def test_image_404(self, s):
        assert s.get(f"{BASE_URL}/api/content/crypto-news/image/nonexistent", timeout=T).status_code == 404
