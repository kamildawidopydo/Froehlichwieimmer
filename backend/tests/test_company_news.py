# Company news API (Deutschland im Fokus panel) regression tests
import os
from datetime import datetime, timedelta, timezone

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
EP = f"{BASE_URL}/api/company-news"
FIELDS = {"id", "symbol", "company_name", "isin", "title", "link", "source", "published_at"}


def _get(**params):
    r = requests.get(EP, params=params, timeout=40)
    return r


def _ts(s):
    return datetime.fromisoformat(s.replace("Z", "+00:00"))


class TestCompanyNews:
    def test_all_sorted_fields_nodup(self):
        r = _get(scope="all", limit=10)
        assert r.status_code == 200
        d = r.json()
        items = d["items"]
        assert len(items) > 0
        for it in items:
            assert FIELDS <= set(it.keys())
            assert it["symbol"] in ("SAP", "SIE")
            assert it["link"].startswith("http")
        ts = [_ts(i["published_at"]) for i in items]
        assert ts == sorted(ts, reverse=True)
        assert len({i["id"] for i in items}) == len(items)
        assert set(d["covered_symbols"]) == {"SAP", "SIE"}
        assert d["updated_at"]

    def test_symbols_sie_only(self):
        d = _get(scope="all", symbols="SIE", limit=30).json()
        assert d["total"] > 0
        assert all(i["symbol"] == "SIE" and i["isin"] == "DE0007236101" for i in d["items"])
        assert all("siemens" in i["link"] for i in d["items"])

    def test_symbols_sap_only(self):
        d = _get(scope="all", symbols="sap", limit=30).json()
        assert d["total"] > 0
        assert all(i["symbol"] == "SAP" and "sap.com" in i["link"] for i in d["items"])

    def test_alv_empty(self):
        d = _get(scope="all", symbols="ALV").json()
        assert d["total"] == 0 and d["items"] == []

    def test_current_lt_24h(self):
        d = _get(scope="current", limit=30).json()
        now = datetime.now(timezone.utc)
        for i in d["items"]:
            assert now - _ts(i["published_at"]) < timedelta(hours=24, minutes=1)

    def test_archive_gt_24h(self):
        d = _get(scope="archive", limit=30).json()
        now = datetime.now(timezone.utc)
        assert d["total"] > 0
        for i in d["items"]:
            assert now - _ts(i["published_at"]) >= timedelta(hours=23, minutes=59)

    def test_invalid_scope_422(self):
        assert _get(scope="foo").status_code == 422

    def test_invalid_limit_422(self):
        assert _get(limit=0).status_code == 422
        assert _get(limit=31).status_code == 422

    def test_pagination_no_dup(self):
        a = _get(scope="archive", offset=0, limit=6).json()
        b = _get(scope="archive", offset=6, limit=6).json()
        ida = {i["id"] for i in a["items"]}
        idb = {i["id"] for i in b["items"]}
        assert not (ida & idb)
        if a["total"] > 6:
            assert len(idb) > 0

    def test_all_no_dup_titles(self):
        d = _get(scope="all", limit=30).json()
        keys = [(i["symbol"], i["title"]) for i in d["items"]]
        assert len(keys) == len(set(keys))

    def test_current_plus_archive_eq_all(self):
        c = _get(scope="current").json()["total"]
        a = _get(scope="archive").json()["total"]
        al = _get(scope="all").json()["total"]
        assert c + a == al
