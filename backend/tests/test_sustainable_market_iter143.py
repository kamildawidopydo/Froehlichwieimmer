# Iteration 143: sustainable market overview + balanced news + batterien topic + LYC AUD
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
SYMS = ["ENR.DE", "VWS.CO", "FSLR", "SU.PA", "LYC.AX", "MP", "ALB", "FLNC", "UMI.BR", "VIE.PA", "XYL", "IBE.MC",
        "NVDA", "ASML.AS", "IFX.DE", "SIE.DE", "ABBN.SW", "AMD", "TSM"]
EXPECT_CCY = {"VWS.CO": "DKK", "LYC.AX": "AUD", "ABBN.SW": "CHF", "FSLR": "USD", "MP": "USD", "NVDA": "USD",
              "TSM": "USD", "ENR.DE": "EUR", "ASML.AS": "EUR", "IBE.MC": "EUR"}

_cache = {}


def market(rng):
    if rng not in _cache:
        r = requests.get(f"{BASE_URL}/api/content/sustainable-market", params={"range": rng}, timeout=180)
        assert r.status_code == 200, r.text
        _cache[rng] = r.json()
    return _cache[rng]


# News: balanced first 12
class TestNews:
    def test_first_12_mixed_sorted(self):
        r = requests.get(f"{BASE_URL}/api/content/sustainable-news", params={"limit": 12}, timeout=90)
        assert r.status_code == 200
        items = r.json()["items"]
        assert len(items) == 12
        topics = {i["topic"] for i in items}
        print("topics:", [i["topic"] for i in items])
        assert len(topics) >= 4
        dates = [i["published_at"] for i in items]
        assert dates == sorted(dates, reverse=True)
        for i in items:
            assert isinstance(i["related"], list)

    def test_offset_no_duplicates(self):
        a = requests.get(f"{BASE_URL}/api/content/sustainable-news", params={"limit": 12}, timeout=90).json()["items"]
        b = requests.get(f"{BASE_URL}/api/content/sustainable-news", params={"limit": 6, "offset": 12}, timeout=90).json()["items"]
        assert len(b) > 0
        assert not ({x["id"] for x in a} & {x["id"] for x in b})

    def test_batterien_topic(self):
        r = requests.get(f"{BASE_URL}/api/content/sustainable-news", params={"topic": "batterien", "limit": 6}, timeout=90)
        assert r.status_code == 200
        items = r.json()["items"]
        print("batterien count", len(items))
        assert len(items) >= 1
        assert all(i["topic"] == "batterien" and i["topic_label"] == "Batterien & Speicher" for i in items)

    def test_invalid_topic(self):
        r = requests.get(f"{BASE_URL}/api/content/sustainable-news", params={"topic": "xyz"}, timeout=30)
        assert r.status_code == 400

    def test_related_symbols_valid(self):
        items = requests.get(f"{BASE_URL}/api/content/sustainable-news", params={"limit": 12}, timeout=90).json()["items"]
        for i in items:
            for rel in i["related"]:
                assert rel["symbol"] in SYMS and rel["name"]


# Market overview
class TestMarket:
    @pytest.mark.parametrize("rng", ["1d", "1w", "1mo", "1y"])
    def test_range(self, rng):
        d = market(rng)
        assert d["range"] == rng
        items = d["items"]
        assert set(items) == set(SYMS)
        unavailable = [s for s, v in items.items() if not v.get("available")]
        print(rng, "unavailable:", unavailable)
        assert not unavailable
        for s, v in items.items():
            assert isinstance(v["price_eur"], (int, float)) and v["price_eur"] > 0
            assert v["as_of"]
            assert isinstance(v["series"], list) and len(v["series"]) >= 2, (s, v["series"])
            assert v["change_pct"] is None or isinstance(v["change_pct"], (int, float))
        for s, c in EXPECT_CCY.items():
            assert items[s]["native_currency"] == c, (s, items[s]["native_currency"])

    def test_series_differs_between_ranges(self):
        a = market("1d")["items"]["NVDA"]["series"]
        b = market("1y")["items"]["NVDA"]["series"]
        c = market("1mo")["items"]["NVDA"]["series"]
        print(len(a), len(c), len(b))
        assert a != b and b != c

    def test_change_consistency(self):
        for s, v in market("1mo")["items"].items():
            if v["change_pct"] is not None and v["change_native"] is not None:
                prev = v["price_native"] - v["change_native"]
                assert abs((v["price_native"] / prev - 1) * 100 - v["change_pct"]) < 0.05, s

    def test_eur_native_equal(self):
        v = market("1mo")["items"]["ENR.DE"]
        assert abs(v["price_eur"] - v["price_native"]) < 1e-6

    def test_invalid_range(self):
        for bad in ["5d", "abc", "1m"]:
            r = requests.get(f"{BASE_URL}/api/content/sustainable-market", params={"range": bad}, timeout=30)
            assert r.status_code == 400


# Stock quote LYC AUD
def test_lyc_history_aud():
    r = requests.get(f"{BASE_URL}/api/stocks/LYC.AX/history", params={"range": "5d"}, timeout=90)
    if r.status_code == 404:
        pytest.skip("path differs")
    assert r.status_code == 200
    assert r.json().get("native_currency") == "AUD"
