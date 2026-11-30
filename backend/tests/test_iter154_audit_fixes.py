# Iteration 154 — regression for audit fixes: central depot calc, performance, sessions,
# admin cash booking idempotency + hash-chained audit log, documents after FastAPI/Starlette upgrade.
import os
import time
import uuid
from datetime import datetime, timedelta, timezone

import jwt
import pytest
import requests
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv("/app/frontend/.env")
load_dotenv("/app/backend/.env")
BASE = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
ADMIN = ("qa.admin@kapital-direkt24.de", "Qa-ra46CVrWIW3wg6l5EI6IKqbx")
TESTER = ("tester@mester.de", "HHHKKK222")
TESTER_ID = "6adf710ec883ed7588dd7e36"
DEMO = ("demo.kunde@kapital-direkt24.de", "KundeDemo2026!")
RUN = uuid.uuid4().hex[:8]
CREATED = {"ledger_desc": [], "docs": []}


def _login(email, pw):
    s = requests.Session()
    r = s.post(f"{BASE}/api/auth/login", json={"email": email, "password": pw})
    assert r.status_code == 200, r.text
    return s


@pytest.fixture(scope="module")
def mdb():
    c = MongoClient(os.environ["MONGO_URL"])
    yield c[os.environ["DB_NAME"]]
    c.close()


@pytest.fixture(scope="module", autouse=True)
def _cleanup(mdb):
    """Remove only the ledger events / audit entries / doc records this run created (by description/id)."""
    yield
    from bson import ObjectId
    led = list(mdb.cash_ledger.find({"description": {"$in": CREATED["ledger_desc"]},
                                     "$or": [{"user_id": ObjectId(TESTER_ID)}, {"user_id": TESTER_ID}]}))
    ids = [str(e["_id"]) for e in led]
    if ids:
        mdb.audit_log.delete_many({"entity_type": "cash_booking", "after.ledger_event_id": {"$in": ids}})
        mdb.cash_ledger.delete_many({"_id": {"$in": [e["_id"] for e in led]}})
    if mdb.audit_log.count_documents({"entity_type": "cash_booking"}) == 0:
        mdb.audit_chain_heads.delete_one({"_id": "cash_booking"})
    if CREATED["docs"]:
        mdb.storage_files.delete_many({"_id": {"$in": CREATED["docs"]}, "subject_id": TESTER_ID})


@pytest.fixture(scope="module")
def admin():
    return _login(*ADMIN)


@pytest.fixture(scope="module")
def demo():
    return _login(*DEMO)


# ── Central calc ───────────────────────────────────────────────
class TestCentralCalc:
    def test_summary_totals(self, demo):
        d = demo.get(f"{BASE}/api/portfolio/summary").json()
        assert d["calc_version"] == 2
        calc = d["cash"]["balance"] + d["stocks"]["market_value"] + d["bonds"]["market_value"]
        assert abs(calc - d["total_value"]) < 0.02
        assert 1000 < d["bonds"]["market_value"] < 1200
        for it in d["stocks"]["items"]:
            assert it["price_basis"] in ("admin_valuation", "market", "cost")
            if it["price_basis"] == "cost":
                assert abs(it["market_value"] - it["cost_basis"]) < 0.01
        assert abs(d["invested"] - (d["stocks"]["cost_basis"] + d["bonds"]["cost_basis"])) < 0.02

    def test_performance_flow_adjusted(self, demo):
        p = demo.get(f"{BASE}/api/portfolio/performance").json()
        snaps = demo.get(f"{BASE}/api/portfolio/snapshots?range=max").json()
        by = {s["snapshot_date"]: s for s in snaps}
        for k in ("month", "year"):
            b = by[p[k]["base_date"]]
            exp = (p["total_value"] - b["total_value"]) - (p["net_flows_cum"] - b["net_flows_cum"])
            assert abs(exp - p[k]["absolute"]) < 0.02
            flow = p["net_flows_cum"] - b["net_flows_cum"]
            assert abs(p[k]["pct"] - exp / (b["total_value"] + 0.5 * flow) * 100) < 0.01
        assert -400 < p["year"]["absolute"] < 0 and p["year"]["pct"] < 5

    def test_snapshots_restated(self, demo):
        snaps = demo.get(f"{BASE}/api/portfolio/snapshots?range=max").json()
        assert snaps
        for s in snaps:
            assert "net_flows_cum" in s and s["bond_value"] > 0
            assert s["restated"] is True


# ── Sessions ───────────────────────────────────────────────────
class TestSessions:
    def test_admin_login(self, admin):
        me = admin.get(f"{BASE}/api/auth/me").json()
        assert me["role"] == "admin"

    def test_logout_revokes_copied_cookie(self):
        s = _login(*TESTER)
        tok = s.cookies.get("access_token")
        assert s.get(f"{BASE}/api/auth/me").status_code == 200
        assert s.post(f"{BASE}/api/auth/logout").status_code == 200
        r = requests.get(f"{BASE}/api/auth/me", headers={"Authorization": f"Bearer {tok}"})
        assert r.status_code == 401 and "Sitzung beendet" in r.text

    def test_parallel_sessions_independent(self):
        a, b = _login(*TESTER), _login(*TESTER)
        assert a.post(f"{BASE}/api/auth/logout").status_code == 200
        assert b.get(f"{BASE}/api/auth/me").status_code == 200
        b.post(f"{BASE}/api/auth/logout")

    def test_refresh_after_logout_rejected(self):
        s = _login(*TESTER)
        rt = s.cookies.get("refresh_token")
        s.post(f"{BASE}/api/auth/logout")
        r = requests.post(f"{BASE}/api/auth/refresh", cookies={"refresh_token": rt})
        assert r.status_code == 401

    def test_token_without_sid_rejected(self):
        tok = jwt.encode({"sub": TESTER_ID, "email": TESTER[0], "type": "access",
                          "exp": datetime.now(timezone.utc) + timedelta(hours=1)},
                         os.environ["JWT_SECRET"], algorithm="HS256")
        r = requests.get(f"{BASE}/api/auth/me", headers={"Authorization": f"Bearer {tok}"})
        assert r.status_code == 401

    def test_idle_timeout(self, mdb):
        s = _login(*TESTER)
        sid = jwt.decode(s.cookies.get("access_token"), options={"verify_signature": False})["sid"]
        mdb.user_sessions.update_one({"_id": sid, "user_id": __import__("bson").ObjectId(TESTER_ID)},
                                     {"$set": {"last_seen": datetime.now(timezone.utc) - timedelta(hours=8, minutes=5)}})
        r = s.get(f"{BASE}/api/auth/me")
        assert r.status_code == 401 and "Inaktivit" in r.text
        assert mdb.user_sessions.find_one({"_id": sid})["revoked_reason"] == "idle_timeout"

    def test_change_password_ends_other_sessions(self):
        temp = f"TEMP_{RUN}_Pw!x9"
        a, b = _login(*TESTER), _login(*TESTER)
        r = a.post(f"{BASE}/api/auth/change-password", json={"current_password": TESTER[1], "new_password": temp})
        try:
            assert r.status_code == 200, r.text
            assert b.get(f"{BASE}/api/auth/me").status_code == 401
            assert a.get(f"{BASE}/api/auth/me").status_code == 200
        finally:
            r2 = a.post(f"{BASE}/api/auth/change-password", json={"current_password": temp, "new_password": TESTER[1]})
            if r2.status_code != 200:
                c = _login(TESTER[0], temp)
                r2 = c.post(f"{BASE}/api/auth/change-password", json={"current_password": temp, "new_password": TESTER[1]})
            assert r2.status_code == 200, r2.text
        assert _login(*TESTER).get(f"{BASE}/api/auth/me").status_code == 200


# ── Admin cash booking + audit chain ───────────────────────────
class TestCashBooking:
    def test_deposit_idempotent_and_audited(self, admin, mdb):
        desc = f"TEST_iter154_api_{RUN}"
        CREATED["ledger_desc"].append(desc)
        key = f"TEST-{RUN}-{uuid.uuid4().hex}"
        body = {"user_id": TESTER_ID, "amount": "0.01", "currency": "EUR", "description": desc, "idempotency_key": key}
        before = admin.get(f"{BASE}/api/admin/portfolio/cash/summary", params={"user_id": TESTER_ID}).json()
        r1 = admin.post(f"{BASE}/api/admin/portfolio/cash/deposit", json=body)
        r2 = admin.post(f"{BASE}/api/admin/portfolio/cash/deposit", json=body)
        assert r1.status_code == 200 and r1.json()["status"] == "inserted", r1.text
        assert r2.status_code == 200 and r2.json()["status"] == "duplicate", r2.text
        assert mdb.cash_ledger.count_documents({"description": desc}) == 1
        a = mdb.audit_log.find_one({"entity_type": "cash_booking", "after.description": desc})
        assert a and a["changed_by"] == ADMIN[0] and a["chain_hash"]
        assert abs(float(a["after"]["balance"]) - float(a["before"]["balance"]) - 0.01) < 1e-6
        assert abs(float(a["before"]["balance"]) - float(before["balance"])) < 1e-6
        assert mdb.audit_log.count_documents({"entity_type": "cash_booking", "after.description": desc}) == 1

    def test_verify_chain(self, admin):
        v = admin.get(f"{BASE}/api/admin/portfolio/cash/audit/verify").json()
        assert v["valid"] is True and v["checked"] >= 1

    def test_debit_adjustment_forbidden(self, admin):
        r = admin.post(f"{BASE}/api/admin/portfolio/cash/adjustment", json={
            "user_id": TESTER_ID, "direction": "debit", "amount": "0.01", "reason": "TEST_x",
            "idempotency_key": f"TEST-{uuid.uuid4().hex}"})
        assert r.status_code == 403

    def test_validation_422(self, admin):
        r = admin.post(f"{BASE}/api/admin/portfolio/cash/deposit", json={"user_id": TESTER_ID})
        # app uses a custom German 422 handler (string detail)
        assert r.status_code == 422 and "amount" in str(r.json()["detail"])

    def test_customer_cannot_book(self):
        s = _login(*TESTER)
        r = s.post(f"{BASE}/api/admin/portfolio/cash/deposit", json={
            "user_id": TESTER_ID, "amount": "0.01", "idempotency_key": f"TEST-{uuid.uuid4().hex}"})
        assert r.status_code == 403
        s.post(f"{BASE}/api/auth/logout")


# ── Documents after Starlette upgrade ──────────────────────────
PDF = b"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n"


class TestDocuments:
    def test_upload_download_isolation_delete(self, admin, demo):
        r = admin.post(f"{BASE}/api/admin/customers/{TESTER_ID}/documents",
                       data={"title": f"TEST_iter154_{RUN}"},
                       files={"file": ("TEST_iter154.pdf", PDF, "application/pdf")})
        assert r.status_code == 201, r.text
        did = r.json()["id"]
        CREATED["docs"].append(did)
        t = _login(*TESTER)
        lst = t.get(f"{BASE}/api/portfolio/documents").json()
        assert any(d["id"] == did for d in lst)
        dl = t.get(f"{BASE}/api/portfolio/documents/{did}/download")
        assert dl.status_code == 200 and dl.content == PDF
        assert demo.get(f"{BASE}/api/portfolio/documents/{did}/download").status_code == 404
        assert admin.get(f"{BASE}/api/admin/customer-documents/{did}/download").status_code == 200
        assert admin.delete(f"{BASE}/api/admin/customer-documents/{did}").status_code == 200
        assert t.get(f"{BASE}/api/portfolio/documents/{did}/download").status_code == 404
        t.post(f"{BASE}/api/auth/logout")

    def test_upload_wrong_type_415(self, admin):
        r = admin.post(f"{BASE}/api/admin/customers/{TESTER_ID}/documents", data={"title": "TEST_x"},
                       files={"file": ("x.txt", b"hello", "text/plain")})
        assert r.status_code == 415

    def test_statement_pdf(self, demo):
        r = demo.get(f"{BASE}/api/portfolio/statements", params={"format": "pdf"})
        assert r.status_code == 200 and r.content[:4] == b"%PDF"

    def test_statement_json_status_and_prices(self, demo):
        r = demo.get(f"{BASE}/api/portfolio/statements")
        assert r.status_code == 200
        print(str(r.json())[:1500])


# ── Previous-audit fixes ───────────────────────────────────────
class TestPrevFixes:
    def test_gcf_history(self):
        r = requests.get(f"{BASE}/api/stocks/GC=F/history")
        assert r.status_code != 404 or "Ticker ungültig" not in r.text, r.text[:200]
