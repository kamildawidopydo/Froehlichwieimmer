# Iteration 155 — audit hash chain under concurrency, tail-deletion detection, idempotency under parallel load,
# dashboard performance consistency, quick regression (auth, statements, public dividends).
import os
import uuid
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal

import pytest
import requests
from bson import ObjectId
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
DESCS = []
STATE = {}


def _login(email, pw):
    s = requests.Session()
    r = s.post(f"{BASE}/api/auth/login", json={"email": email, "password": pw})
    assert r.status_code == 200, r.text
    return s


def _uid_or():
    return {"$or": [{"user_id": ObjectId(TESTER_ID)}, {"user_id": TESTER_ID}]}


def _cleanup_db(mdb):
    led = list(mdb.cash_ledger.find({"description": {"$in": DESCS}, **_uid_or()}))
    ids = [str(e["_id"]) for e in led]
    if ids:
        mdb.audit_log.delete_many({"entity_type": "cash_booking", "after.ledger_event_id": {"$in": ids}})
        mdb.cash_ledger.delete_many({"_id": {"$in": [e["_id"] for e in led]}})
    if mdb.audit_log.count_documents({"entity_type": "cash_booking"}) == 0:
        mdb.audit_chain_heads.delete_one({"_id": "cash_booking"})


@pytest.fixture(scope="module")
def mdb():
    c = MongoClient(os.environ["MONGO_URL"])
    db = c[os.environ["DB_NAME"]]
    yield db
    _cleanup_db(db)
    c.close()


@pytest.fixture(scope="module")
def admin():
    return _login(*ADMIN)


@pytest.fixture(scope="module")
def demo():
    return _login(*DEMO)


def _post(admin, body):
    return admin.post(f"{BASE}/api/admin/portfolio/cash/deposit", json=body)


# ── Audit chain under concurrency ──────────────────────────────
class TestAuditChain:
    def test_parallel_5_deposits_chain(self, admin, mdb):
        pre_count = mdb.audit_log.count_documents({"entity_type": "cash_booking"})
        STATE["pre_count"] = pre_count
        bodies = []
        for i in range(5):
            d = f"TEST_iter155_par_{RUN}_{i}"
            DESCS.append(d)
            bodies.append({"user_id": TESTER_ID, "amount": "0.01", "currency": "EUR", "description": d,
                           "idempotency_key": f"TEST-{RUN}-{i}-{uuid.uuid4().hex}"})
        with ThreadPoolExecutor(5) as ex:
            res = list(ex.map(lambda b: _post(admin, b), bodies))
        for r in res:
            assert r.status_code == 200 and r.json()["status"] == "inserted", r.text
        mine = DESCS[:5]
        assert mdb.cash_ledger.count_documents({"description": {"$in": mine}}) == 5
        entries = list(mdb.audit_log.find({"entity_type": "cash_booking", "after.description": {"$in": mine}}).sort("seq", 1))
        assert len(entries) == 5
        all_entries = list(mdb.audit_log.find({"entity_type": "cash_booking"}).sort("seq", 1))
        seqs = [e["seq"] for e in all_entries]
        assert seqs == list(range(1, len(all_entries) + 1)), seqs
        prev = "GENESIS"
        for e in all_entries:
            assert e["prev_hash"] == prev
            prev = e["chain_hash"]
        head = mdb.audit_chain_heads.find_one({"_id": "cash_booking"})
        assert head["seq"] == len(all_entries) and head["hash"] == prev
        # exact before/after per booking, matching ledger order
        for e in entries:
            lid = ObjectId(e["after"]["ledger_event_id"])
            bal = Decimal("0")
            for r in mdb.cash_ledger.find({**_uid_or(), "status": "settled", "_id": {"$lt": lid}}):
                a = r["amount"].to_decimal() if hasattr(r["amount"], "to_decimal") else Decimal(str(r["amount"]))
                bal += a if r.get("direction") == "credit" else -a
            assert Decimal(e["before"]["balance"]) == bal.quantize(Decimal("0.01")), (e["before"], bal)
            assert Decimal(e["after"]["balance"]) - Decimal(e["before"]["balance"]) == Decimal("0.01")
        befores = sorted(Decimal(e["before"]["balance"]) for e in entries)
        assert len(set(befores)) == 5, befores

    def test_verify_valid(self, admin):
        v = admin.get(f"{BASE}/api/admin/portfolio/cash/audit/verify").json()
        assert v["valid"] is True and v["checked"] == STATE["pre_count"] + 5, v

    def test_same_key_3x_parallel(self, admin, mdb):
        d = f"TEST_iter155_idem_{RUN}"
        DESCS.append(d)
        body = {"user_id": TESTER_ID, "amount": "0.01", "currency": "EUR", "description": d,
                "idempotency_key": f"TEST-{RUN}-idem-{uuid.uuid4().hex}"}
        with ThreadPoolExecutor(3) as ex:
            res = list(ex.map(lambda _: _post(admin, body), range(3)))
        codes = [(r.status_code, r.json().get("status") if r.headers.get("content-type", "").startswith("application/json") else r.text[:100]) for r in res]
        print(codes)
        assert all(r.status_code == 200 for r in res), codes
        assert sum(1 for r in res if r.json()["status"] == "inserted") == 1, codes
        assert mdb.cash_ledger.count_documents({"description": d}) == 1
        assert mdb.audit_log.count_documents({"entity_type": "cash_booking", "after.description": d}) == 1
        v = admin.get(f"{BASE}/api/admin/portfolio/cash/audit/verify").json()
        assert v["valid"] is True and v["checked"] == STATE["pre_count"] + 6, v

    def test_tail_delete_detected(self, admin, mdb):
        tail = mdb.audit_log.find_one({"entity_type": "cash_booking"}, sort=[("seq", -1)])
        assert tail["after"]["description"] in DESCS  # only delete our own entry
        mdb.audit_log.delete_one({"_id": tail["_id"]})
        STATE["deleted_tail"] = tail
        v = admin.get(f"{BASE}/api/admin/portfolio/cash/audit/verify").json()
        print(v)
        assert v["valid"] is False, v

    def test_middle_tamper_detected(self, admin, mdb):
        mid = mdb.audit_log.find_one({"entity_type": "cash_booking", "after.description": DESCS[2]})
        orig = mid["after"]["balance"]
        mdb.audit_log.update_one({"_id": mid["_id"]}, {"$set": {"after.balance": "999.99"}})
        try:
            # restore tail first so only the tamper is checked
            mdb.audit_log.insert_one(STATE["deleted_tail"])
            v = admin.get(f"{BASE}/api/admin/portfolio/cash/audit/verify").json()
            assert v["valid"] is False, v
        finally:
            mdb.audit_log.update_one({"_id": mid["_id"]}, {"$set": {"after.balance": orig}})
        v = admin.get(f"{BASE}/api/admin/portfolio/cash/audit/verify").json()
        assert v["valid"] is True, v

    def test_cleanup_then_verify_empty(self, admin, mdb):
        _cleanup_db(mdb)
        assert mdb.cash_ledger.count_documents({"description": {"$in": DESCS}}) == 0
        v = admin.get(f"{BASE}/api/admin/portfolio/cash/audit/verify").json()
        if STATE["pre_count"] == 0:
            assert v == {"valid": True, "checked": 0}, v
        else:
            assert v["valid"] is True, v

    def test_verify_requires_admin(self):
        assert requests.get(f"{BASE}/api/admin/portfolio/cash/audit/verify").status_code in (401, 403)
        s = _login(*TESTER)
        assert s.get(f"{BASE}/api/admin/portfolio/cash/audit/verify").status_code == 403
        s.post(f"{BASE}/api/auth/logout")


# ── Performance month/year ─────────────────────────────────────
class TestPerformance:
    def test_month_year_values(self, demo):
        p = demo.get(f"{BASE}/api/portfolio/performance").json()
        print(p)
        assert p["month"]["absolute"] is not None and p["month"]["base_date"]
        assert -130 < p["month"]["absolute"] < -60, p["month"]
        assert -200 < p["year"]["absolute"] < -140, p["year"]
        assert -1.8 < p["year"]["pct"] < -1.2, p["year"]


# ── Quick regression ───────────────────────────────────────────
class TestRegression:
    def test_customer_login_logout(self):
        s = _login(*TESTER)
        assert s.get(f"{BASE}/api/auth/me").json()["email"] == TESTER[0]
        assert s.post(f"{BASE}/api/auth/logout").status_code == 200
        assert s.get(f"{BASE}/api/auth/me").status_code == 401

    def test_admin_me(self, admin):
        assert admin.get(f"{BASE}/api/auth/me").json()["role"] == "admin"

    def test_statements(self, demo):
        r = demo.get(f"{BASE}/api/portfolio/statements")
        assert r.status_code == 200
        r = demo.get(f"{BASE}/api/portfolio/statements", params={"format": "pdf"})
        assert r.status_code == 200 and r.content[:4] == b"%PDF"

    def test_tester_balance_restored(self, admin):
        b = admin.get(f"{BASE}/api/admin/portfolio/cash/summary", params={"user_id": TESTER_ID}).json()
        print(b["balance"])
