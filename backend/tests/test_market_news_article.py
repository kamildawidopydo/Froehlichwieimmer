# Market news internal article endpoint tests — iteration_122
import os
import re
import time
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
API = f"{BASE_URL}/api/market-news"
BAD = re.compile(r"<\s*(script|img|iframe|style|svg|form|object|embed|video)\b|\son\w+\s*=|javascript:", re.I)


@pytest.fixture(scope="module")
def items():
    r = requests.get(API, params={"limit": 40}, timeout=60)
    assert r.status_code == 200
    return r.json()["items"]


def _one_per_source(items):
    seen = {}
    for i in items:
        seen.setdefault(i["source"], i)
    return list(seen.values())


# Article for each source: structure, sanitization, related
def test_article_per_source(items):
    report = []
    for it in _one_per_source(items):
        t0 = time.time()
        r = requests.get(f"{API}/article/{it['id']}", timeout=40)
        dt = time.time() - t0
        assert r.status_code == 200, (it, r.text)
        d = r.json()
        assert d["id"] == it["id"] and d["title"] == it["title"] and d["url"] == it["url"]
        assert d["license"] and d["source"] == it["source"]
        assert d["content_status"] in ("full", "summary")
        assert "_id" not in d and "content_fetched_at" not in d
        if d["content_status"] == "full":
            assert d["content_html"] and not BAD.search(d["content_html"]), d["content_html"][:500]
        else:
            assert d["content_html"] is None
        assert isinstance(d["related"], list) and len(d["related"]) <= 3
        for rel in d["related"]:
            assert rel["id"] != d["id"] and rel["category"] == d["category"]
        report.append((it["source"], d["content_status"], len(d["content_html"] or ""), round(dt, 2)))
    print("\nARTICLES:", report)


# Second call is cached (fast)
def test_article_cached_fast(items):
    iid = items[0]["id"]
    requests.get(f"{API}/article/{iid}", timeout=40)
    t0 = time.time()
    r = requests.get(f"{API}/article/{iid}", timeout=40)
    assert r.status_code == 200
    assert time.time() - t0 < 3


# Invalid/unknown ids → 404
@pytest.mark.parametrize("bad", ["abc", "0" * 40, "Z" * 40, "a" * 41, "%24ne"])
def test_article_404(bad):
    r = requests.get(f"{API}/article/{bad}", timeout=30)
    assert r.status_code == 404
    assert "detail" in r.json()
