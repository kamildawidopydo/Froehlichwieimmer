# Dividend-focus company news (iteration 153): focus=dividende filter, region categories, validation
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
URL = f"{BASE_URL}/api/company-news"
DIV_TOPICS = {"dividenden", "dividendenerhoehung", "dividendenkuerzung", "sonderdividende",
              "hauptversammlung", "rueckkauf", "quartalszahlen"}
US = {"NVDA", "AAPL", "MSFT", "AMZN", "GOOGL"}
DE_SYMS = "SAP,SIE,ALV,DBK,IFX,RHM,DTE,MUV2,BAS,MBG,BMW,VOW3,EOAN,RWE,HEN3,BEI,ENR,DHL,VNA,CBK,ADS"


def get(**p):
    r = requests.get(URL, params=p, timeout=30)
    return r


class TestDividendFocus:
    def test_focus_all_only_dividend_topics(self):
        r = get(focus="dividende", scope="all", limit=30)
        assert r.status_code == 200
        d = r.json()
        print("total", d["total"], [(i["symbol"], i["topics"]) for i in d["items"]])
        assert d["total"] >= 1
        for it in d["items"]:
            assert set(it["topics"]) & DIV_TOPICS, it

    def test_focus_reduces_total(self):
        a = get(scope="all", limit=1).json()["total"]
        b = get(focus="dividende", scope="all", limit=1).json()["total"]
        assert b < a

    def test_usa_category(self):
        d = get(focus="dividende", scope="all", category="usa", limit=30).json()
        print("usa", d["total"], [i["symbol"] for i in d["items"]])
        assert all(i["symbol"] in US for i in d["items"])
        assert all(set(i["topics"]) & DIV_TOPICS for i in d["items"])

    def test_deutschland_category(self):
        d = get(focus="dividende", scope="all", category="deutschland", limit=30).json()
        print("de", d["total"], [i["symbol"] for i in d["items"]])
        assert d["total"] >= 1
        assert all(i["symbol"] not in US for i in d["items"])

    def test_region_totals_sum(self):
        t = get(focus="dividende", scope="all", limit=1).json()["total"]
        de = get(focus="dividende", scope="all", category="deutschland", limit=1).json()["total"]
        us = get(focus="dividende", scope="all", category="usa", limit=1).json()["total"]
        assert de + us == t

    def test_topic_category_with_focus(self):
        for cat in ["quartalszahlen", "dividenden", "sonderdividende", "hauptversammlung", "rueckkauf",
                    "dividendenerhoehung", "dividendenkuerzung"]:
            d = get(focus="dividende", scope="all", category=cat, limit=30).json()
            print(cat, d["total"])
            assert all(cat in i["topics"] for i in d["items"])

    def test_symbols_de_panel(self):
        d = get(focus="dividende", scope="all", symbols=DE_SYMS, limit=20, per_company=4).json()
        assert all(i["symbol"] not in US for i in d["items"])
        d2 = get(focus="dividende", scope="all", symbols="NVDA,AAPL,MSFT,GOOGL,AMZN", limit=20, per_company=4).json()
        print("US panel", [i["symbol"] for i in d2["items"]])
        assert all(i["symbol"] in US for i in d2["items"])

    def test_uncovered_symbol_empty(self):
        d = get(focus="dividende", scope="all", symbols="ALV", limit=20).json()
        assert d["items"] == [] and d["total"] == 0

    def test_invalid_focus_422(self):
        assert get(focus="foo", scope="all").status_code == 422

    def test_no_focus_still_works(self):
        d = get(scope="all", limit=20, per_company=4).json()
        assert len(d["items"]) == 20
        assert "_id" not in d["items"][0]

    def test_invalid_category_422(self):
        assert get(category="xyz").status_code == 422
