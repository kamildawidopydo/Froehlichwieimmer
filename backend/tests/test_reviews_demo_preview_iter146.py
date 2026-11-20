"""Iter146 — demo preview (200 extra Musterkommentare) admin-only gating + hold-unverified audit. Read-only except idempotent seed."""
import os
import pytest
import requests
from dotenv import dotenv_values

BASE_URL = (os.environ.get("REACT_APP_BACKEND_URL") or dotenv_values("/app/frontend/.env").get("REACT_APP_BACKEND_URL")).rstrip("/")
API = f"{BASE_URL}/api"
ADMIN = {"email": "qa.admin@kapital-direkt24.de", "password": "Qa-ra46CVrWIW3wg6l5EI6IKqbx"}


@pytest.fixture(scope="module")
def anon():
    return requests.Session()


@pytest.fixture(scope="module")
def admin():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json=ADMIN, timeout=30)
    if r.status_code != 200:
        pytest.skip(f"admin login failed {r.status_code}")
    return s


# Anonymous gating: include_demo ignored
class TestAnonymousGating:
    def test_public_no_demo(self, anon):
        r = anon.get(f"{API}/reviews/public", params={"include_demo": "true", "limit": 200})
        assert r.status_code == 200
        d = r.json()
        assert d["total"] == 0
        assert not any(i.get("is_demo") for i in d["items"])

    def test_public_q_musterkommentar_anon(self, anon):
        r = anon.get(f"{API}/reviews/public", params={"include_demo": "true", "q": "Musterkommentar"})
        assert r.status_code == 200 and r.json()["total"] == 0

    def test_topics_no_demo(self, anon):
        r = anon.get(f"{API}/reviews/topics", params={"include_demo": "true"})
        assert r.status_code == 200
        d = r.json()
        assert d["total_approved"] == 0
        assert all(t["count"] == 0 for t in d["topics"])

    def test_stats_no_demo(self, anon):
        r = anon.get(f"{API}/reviews/stats", params={"include_demo": "true"})
        assert r.status_code == 200
        assert r.json()["total"] == 0

    def test_seed_requires_admin(self, anon):
        r = anon.post(f"{API}/reviews/admin/demo-preview/seed", params={"batch": "preview_200"})
        assert r.status_code in (401, 403)

    def test_hold_requires_admin(self, anon):
        r = anon.post(f"{API}/reviews/admin/hold-unverified")
        assert r.status_code in (401, 403)

    def test_admin_list_requires_admin(self, anon):
        r = anon.get(f"{API}/reviews/admin")
        assert r.status_code in (401, 403)


# Admin preview: 518 demo entries
class TestAdminPreview:
    def test_public_with_demo_total(self, admin):
        r = admin.get(f"{API}/reviews/public", params={"include_demo": "true", "limit": 200})
        assert r.status_code == 200
        d = r.json()
        assert d["total"] == 518, d["total"]
        assert len(d["items"]) == 200 and d["has_more"] is True
        assert all(i.get("is_demo") for i in d["items"])

    def test_pagination_offsets(self, admin):
        ids = set()
        for off in (0, 200, 400):
            r = admin.get(f"{API}/reviews/public", params={"include_demo": "true", "limit": 200, "offset": off})
            ids |= {i["id"] for i in r.json()["items"]}
        assert len(ids) == 518

    def test_search_musterkommentar(self, admin):
        r = admin.get(f"{API}/reviews/public", params={"include_demo": "true", "q": "Musterkommentar", "limit": 200})
        d = r.json()
        assert d["total"] == 300
        assert all(i["text"].startswith("[Musterkommentar]") for i in d["items"])
        assert all(i.get("display_name") == "Demo – nicht veröffentlicht" for i in d["items"])

    def test_demo_ratings_and_responses(self, admin):
        items = []
        for off in (0, 200):
            items += admin.get(f"{API}/reviews/public", params={"include_demo": "true", "q": "Musterkommentar", "limit": 200, "offset": off}).json()["items"]
        assert len(items) == 300
        assert all(3 <= i["rating"] <= 5 for i in items)
        resp = [i for i in items if i.get("admin_response")]
        assert resp and all(i["admin_response"].startswith("[Demo-Antwort]") for i in resp)

    def test_rating_filter(self, admin):
        r = admin.get(f"{API}/reviews/public", params={"include_demo": "true", "rating": 3, "limit": 200})
        d = r.json()
        assert d["total"] > 0 and all(i["rating"] == 3 for i in d["items"])

    def test_topic_filter(self, admin):
        r = admin.get(f"{API}/reviews/public", params={"include_demo": "true", "topic": "vertrauen", "limit": 200})
        d = r.json()
        assert d["total"] > 0 and all("vertrauen" in i.get("topics", []) for i in d["items"])

    def test_sort_best(self, admin):
        items = admin.get(f"{API}/reviews/public", params={"include_demo": "true", "sort": "best", "limit": 200}).json()["items"]
        rs = [i["rating"] for i in items]
        assert rs == sorted(rs, reverse=True)

    def test_topics_admin(self, admin):
        d = admin.get(f"{API}/reviews/topics", params={"include_demo": "true"}).json()
        assert d["total_approved"] == 518

    def test_stats_admin(self, admin):
        # informational: stats with include_demo for admin
        d = admin.get(f"{API}/reviews/stats", params={"include_demo": "true"}).json()
        print("admin stats include_demo total:", d["total"])
        d2 = admin.get(f"{API}/reviews/stats").json()
        assert d2["total"] == 0

    def test_seed_idempotent(self, admin):
        r = admin.post(f"{API}/reviews/admin/demo-preview/seed", params={"batch": "preview_200"})
        assert r.status_code == 200
        assert r.json() == {"inserted": 0, "existing": 200}

    def test_seed_unknown_batch(self, admin):
        r = admin.post(f"{API}/reviews/admin/demo-preview/seed", params={"batch": "nope"})
        assert r.status_code == 400

    def test_admin_pending_held(self, admin):
        r = admin.get(f"{API}/reviews/admin", params={"status": "pending", "limit": 300})
        assert r.status_code == 200
        d = r.json()
        items = d.get("items", d if isinstance(d, list) else [])
        held = [i for i in items if i.get("held_for_review")]
        print("pending items:", len(items), "held:", len(held), "keys:", list(d.keys()) if isinstance(d, dict) else None)
        assert len(held) >= 1


# Held reviews: 262 now pending, none approved/public
class TestHeld:
    def test_pending_count_262(self, admin):
        d = admin.get(f"{API}/reviews/admin", params={"status": "pending", "limit": 1}).json()
        assert d["total"] == 262 and d["pending_count"] >= 262

    def test_no_real_approved(self, admin):
        d = admin.get(f"{API}/reviews/admin", params={"status": "approved", "limit": 1}).json()
        assert d["total"] == 0
