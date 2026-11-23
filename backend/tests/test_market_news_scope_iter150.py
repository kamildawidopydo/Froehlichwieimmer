# Market news: current (24h) / archive scope, cron refresh trigger (iteration 150)
import os
import random
import time
from datetime import datetime, timedelta, timezone

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api/market-news"


def _secret():
    with open("/app/backend/.env") as f:
        for line in f:
            if line.startswith("WEBHOOK_CRON_SECRET="):
                return line.split("=", 1)[1].strip().strip('"')
    return None


def get(**params):
    params["_r"] = str(random.random())
    r = requests.get(API, params=params, timeout=30)
    return r


def ts(s):
    return datetime.fromisoformat(s.replace("Z", "+00:00"))


# --- scope=current ---
class TestCurrent:
    def test_current_window(self):
        r = get(scope="current", limit=40)
        assert r.status_code == 200
        d = r.json()
        assert d["scope"] == "current"
        assert d["window_hours"] == 24
        assert isinstance(d["unavailable_sources"], list)
        assert "updated_at" in d and d["updated_at"]
        now = datetime.now(timezone.utc)
        items = d["items"]
        ids = [i["id"] for i in items]
        assert len(ids) == len(set(ids))
        for i in items:
            assert ts(i["published_at"]) >= now - timedelta(hours=24, minutes=2), i
        pubs = [ts(i["published_at"]) for i in items]
        assert pubs == sorted(pubs, reverse=True)
        assert d["total"] == len(items) or d["total"] > 40
        print("current total", d["total"], "unavailable", d["unavailable_sources"])


# --- scope=archive ---
class TestArchive:
    def test_archive_window_sorted(self):
        r = get(scope="archive", limit=40)
        assert r.status_code == 200
        d = r.json()
        now = datetime.now(timezone.utc)
        assert d["total"] > 0
        pubs = [ts(i["published_at"]) for i in d["items"]]
        for p in pubs:
            assert p < now - timedelta(hours=23, minutes=58)
            assert p >= now - timedelta(days=60, minutes=5)
        assert pubs == sorted(pubs, reverse=True)
        print("archive total", d["total"])

    def test_archive_paging_no_overlap(self):
        a = get(scope="archive", limit=10, offset=0).json()["items"]
        b = get(scope="archive", limit=10, offset=10).json()["items"]
        c = get(scope="archive", limit=10, offset=20).json()["items"]
        ids = [i["id"] for i in a + b + c]
        assert len(ids) == len(set(ids))
        if b:
            assert ts(a[-1]["published_at"]) >= ts(b[0]["published_at"])

    def test_current_archive_disjoint_and_all(self):
        c = get(scope="current", limit=40).json()
        a = get(scope="archive", limit=40).json()
        al = get(scope="all", limit=40).json()
        assert not ({i["id"] for i in c["items"]} & {i["id"] for i in a["items"]})
        assert al["scope"] == "all"
        # total all == current + archive
        assert al["total"] == c["total"] + a["total"]
        # all starts with current items
        n = min(len(c["items"]), 40)
        assert [i["id"] for i in al["items"][:n]] == [i["id"] for i in c["items"][:n]]

    def test_invalid_scope(self):
        assert get(scope="foo").status_code == 422


# --- category filter ---
@pytest.mark.parametrize("cat", ["etfs", "anleihen", "inflation", "krypto", "boerse"])
def test_category_filter(cat):
    for scope in ("current", "archive"):
        r = get(scope=scope, category=cat, limit=40)
        assert r.status_code == 200
        for i in r.json()["items"]:
            assert i["category"] == cat, (scope, i["category"])


def test_search_filter():
    a = get(scope="archive", limit=5).json()["items"]
    word = a[0]["title"].split()[0]
    r = get(scope="archive", q=word, limit=40).json()
    assert r["total"] >= 1


# --- cron trigger ---
class TestCron:
    def test_cron_unauth(self):
        r = requests.post(f"{BASE_URL}/api/cron/news-fetch-feeds", timeout=15)
        assert r.status_code == 401

    def test_cron_wrong_bearer(self):
        r = requests.post(f"{BASE_URL}/api/cron/news-fetch-feeds",
                          headers={"Authorization": "Bearer wrong"}, timeout=15)
        assert r.status_code == 401

    def test_cron_accepted_fast(self):
        t = time.time()
        r = requests.post(f"{BASE_URL}/api/cron/news-fetch-feeds",
                          headers={"Authorization": f"Bearer {_secret()}"}, timeout=15)
        el = time.time() - t
        assert r.status_code == 200
        d = r.json()
        assert d["accepted"] is True and d["run_id"]
        assert el < 5, el
        print("run_id", d["run_id"], "elapsed", el)
