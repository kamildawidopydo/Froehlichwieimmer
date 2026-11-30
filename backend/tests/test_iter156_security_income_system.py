# Iteration 156: Argon2id/rehash, invite & reset links, delete guard, income booking types, system status/scheduler, regression
import hashlib
import json
import os
import secrets
import time
import uuid
from datetime import datetime, timedelta, timezone

import bcrypt
import pytest
import requests
from bson import ObjectId
from dotenv import dotenv_values
from pymongo import MongoClient

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL") or dotenv_values("/app/frontend/.env")["REACT_APP_BACKEND_URL"]
BASE_URL = BASE_URL.rstrip("/")
CREDS = json.load(open("/root/.qa_credentials.json"))
ADMIN, TESTER, DEMO = "qa.admin@kapital-direkt24.de", "tester@mester.de", "demo.kunde@kapital-direkt24.de"
TESTER_ID, DEMO_ID = "6adf710ec883ed7588dd7e36", "6a9a8ff9b7e467c362ff91c8"
_env = dotenv_values("/app/backend/.env")
DB = MongoClient(_env["MONGO_URL"])[_env["DB_NAME"]]
STRONG = "Tst-" + secrets.token_urlsafe(12) + "9!a"


def login(email, pw):
    s = requests.Session()
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": pw}, timeout=30)
    return s, r


@pytest.fixture(scope="module")
def admin():
    s, r = login(ADMIN, CREDS[ADMIN])
    if r.status_code != 200:
        pytest.skip(f"admin login failed {r.status_code}")
    return s


@pytest.fixture(scope="module")
def tester():
    s, r = login(TESTER, CREDS[TESTER])
    assert r.status_code == 200
    return s


def _mk_test_user(pw_hash):
    email = f"test_r2_{uuid.uuid4().hex[:8]}@example.com"
    oid = DB.users.insert_one({"email": email, "name": "TEST_R2 User", "role": "user", "password_hash": pw_hash,
                               "onboarding_completed": True, "created_at": datetime.now(timezone.utc)}).inserted_id
    return oid, email


def _rm_user(oid):
    DB.users.delete_one({"_id": oid})
    DB.password_reset_tokens.delete_many({"user_id": oid})
    DB.user_sessions.delete_many({"user_id": {"$in": [oid, str(oid)]}})


# --- Login / Argon2id ---
class TestLoginArgon:
    @pytest.mark.parametrize("email", [ADMIN, TESTER, DEMO])
    def test_qa_login_argon(self, email):
        s, r = login(email, CREDS[email])
        assert r.status_code == 200, r.text
        assert r.json()["email"] == email
        assert "password_hash" not in r.json()
        assert DB.users.find_one({"email": email})["password_hash"].startswith("$argon2id")
        time.sleep(1)

    def test_bcrypt_rehash(self):
        pw = "TEST_bcrypt-" + secrets.token_hex(6)
        oid, email = _mk_test_user(bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode())
        try:
            s, r = login(email, pw)
            assert r.status_code == 200, r.text
            assert DB.users.find_one({"_id": oid})["password_hash"].startswith("$argon2id")
            s2, r2 = login(email, pw)
            assert r2.status_code == 200
        finally:
            _rm_user(oid)


# --- Admin invite, reset, delete guard, no password exposure ---
class TestAdminUsers:
    def test_invite_reset_delete(self, admin):
        email = f"test_r2_{uuid.uuid4().hex[:8]}@example.com"
        r = admin.post(f"{BASE_URL}/api/admin/users", json={"email": email, "name": "TEST_R2 Invite"})
        assert r.status_code == 201, r.text
        body = r.json()
        uid = body["id"]
        try:
            assert "temporary_password" not in body and "password" not in json.dumps(body).lower()
            assert body["invite"] == "sent"
            tok = DB.password_reset_tokens.find_one({"user_id": ObjectId(uid), "purpose": "invite"})
            assert tok and tok["used"] is False and "token" not in tok
            exp = tok["expires_at"].replace(tzinfo=timezone.utc) - tok["created_at"].replace(tzinfo=timezone.utc)
            assert abs(exp.total_seconds() - 72 * 3600) < 60
            g = admin.get(f"{BASE_URL}/api/admin/users/{uid}")
            assert g.status_code == 200 and g.json()["email"] == email
            assert "password_hash" not in g.text and "token_hash" not in g.text
            lst = admin.get(f"{BASE_URL}/api/admin/users", params={"limit": 500})
            assert "password_hash" not in lst.text and "token_hash" not in lst.text and "temporary_password" not in lst.text
            pr = admin.post(f"{BASE_URL}/api/admin/users/{uid}/password-reset")
            assert pr.status_code == 200 and pr.json()["status"] == "sent"
            old = DB.password_reset_tokens.find_one({"_id": tok["_id"]})
            assert old["used"] is True and old.get("superseded") is True
            new = DB.password_reset_tokens.find_one({"user_id": ObjectId(uid), "used": False})
            assert new["purpose"] == "reset"
            assert abs((new["expires_at"] - new["created_at"]).total_seconds() - 3600) < 60
        finally:
            d = admin.delete(f"{BASE_URL}/api/admin/users/{uid}")
            assert d.status_code == 200, d.text
            assert admin.get(f"{BASE_URL}/api/admin/users/{uid}").status_code == 404
            assert DB.password_reset_tokens.count_documents({"user_id": ObjectId(uid)}) == 0

    def test_delete_demo_blocked(self, admin):
        r = admin.delete(f"{BASE_URL}/api/admin/users/{DEMO_ID}")
        assert r.status_code == 409, r.text
        assert DB.users.find_one({"_id": ObjectId(DEMO_ID)})

    def test_recruiting_team_create_no_password(self, admin):
        email = f"test_r2_team_{uuid.uuid4().hex[:6]}@example.com"
        r = admin.post(f"{BASE_URL}/api/careers/admin/team", json={"email": email, "name": "TEST_R2 Team"})
        assert r.status_code == 201, r.text
        uid = r.json()["id"]
        try:
            assert "password" not in json.dumps(r.json()).lower() and r.json()["invite"] == "sent"
            assert DB.password_reset_tokens.find_one({"user_id": ObjectId(uid), "purpose": "invite"})
        finally:
            assert admin.delete(f"{BASE_URL}/api/careers/admin/team/{uid}").status_code == 200
            orphan = DB.password_reset_tokens.count_documents({"user_id": ObjectId(uid)})
            DB.password_reset_tokens.delete_many({"user_id": ObjectId(uid)})
            print(f"orphan invite tokens left after team delete: {orphan}")


# --- Reset flow ---
class TestResetFlow:
    def test_reset_single_use_expiry_sessions(self):
        from argon2 import PasswordHasher
        pw = "TEST_old-" + secrets.token_hex(6)
        oid, email = _mk_test_user(PasswordHasher().hash(pw))
        try:
            s, r = login(email, pw)
            assert r.status_code == 200
            assert s.get(f"{BASE_URL}/api/auth/me").status_code == 200
            raw = secrets.token_urlsafe(32)
            now = datetime.now(timezone.utc)
            DB.password_reset_tokens.insert_one({"token_hash": hashlib.sha256(raw.encode()).hexdigest(), "user_id": oid,
                                                 "used": False, "purpose": "reset", "expires_at": now + timedelta(hours=1), "created_at": now})
            ok = requests.post(f"{BASE_URL}/api/auth/reset-password", json={"token": raw, "password": STRONG})
            assert ok.status_code == 200 and ok.json()["status"] == "ok", ok.text
            assert s.get(f"{BASE_URL}/api/auth/me").status_code == 401
            again = requests.post(f"{BASE_URL}/api/auth/reset-password", json={"token": raw, "password": STRONG + "x"})
            assert again.status_code == 400 and "bereits verwendet" in again.text
            raw2 = secrets.token_urlsafe(32)
            DB.password_reset_tokens.insert_one({"token_hash": hashlib.sha256(raw2.encode()).hexdigest(), "user_id": oid,
                                                 "used": False, "purpose": "reset", "expires_at": now - timedelta(minutes=1), "created_at": now - timedelta(hours=2)})
            exp = requests.post(f"{BASE_URL}/api/auth/reset-password", json={"token": raw2, "password": STRONG + "y"})
            assert exp.status_code == 400 and "abgelaufen" in exp.text
            assert login(email, pw)[1].status_code == 401
            assert login(email, STRONG)[1].status_code == 200
            assert DB.users.find_one({"_id": oid})["password_hash"].startswith("$argon2id")
            fp = requests.post(f"{BASE_URL}/api/auth/forgot-password", json={"email": email})
            assert fp.status_code == 200
            time.sleep(4)
        finally:
            _rm_user(oid)
            DB.security_events.delete_many({"email": email}) if False else None

    def test_change_password_and_logout(self):
        from argon2 import PasswordHasher
        pw = "TEST_cp-" + secrets.token_hex(6)
        oid, email = _mk_test_user(PasswordHasher().hash(pw))
        try:
            s, r = login(email, pw)
            assert r.status_code == 200
            s_other, _ = login(email, pw)
            c = s.post(f"{BASE_URL}/api/auth/change-password", json={"current_password": pw, "new_password": STRONG})
            assert c.status_code == 200, c.text
            assert s_other.get(f"{BASE_URL}/api/auth/me").status_code == 401
            s3, r3 = login(email, STRONG)
            assert r3.status_code == 200
            assert s3.post(f"{BASE_URL}/api/auth/logout").status_code == 200
            assert s3.get(f"{BASE_URL}/api/auth/me").status_code == 401
        finally:
            _rm_user(oid)


# --- Income booking types ---
CREATED_LEDGER = []


class TestIncomeTypes:
    @pytest.fixture(scope="class", autouse=True)
    def cleanup(self):
        yield
        for eid in CREATED_LEDGER:
            DB.cash_ledger.delete_one({"_id": ObjectId(eid)})
            DB.audit_log.delete_many({"entity_type": "cash_booking", "after.ledger_event_id": eid})
        last = DB.audit_log.find_one({"entity_type": "cash_booking"}, sort=[("seq", -1)])
        if not last:
            DB.audit_chain_heads.delete_one({"_id": "cash_booking"})
        else:
            DB.audit_chain_heads.update_one({"_id": "cash_booking"}, {"$set": {"seq": last["seq"], "hash": last["chain_hash"]}})

    def test_income_types(self, admin, tester):
        before = tester.get(f"{BASE_URL}/api/portfolio/performance").json()
        for bt in ["interest", "coupon", "dividend", "special_dividend", "deposit"]:
            key = f"TEST_r2_{bt}_{uuid.uuid4().hex[:8]}"
            r = admin.post(f"{BASE_URL}/api/admin/portfolio/cash/deposit",
                           json={"user_id": TESTER_ID, "amount": "0.01", "idempotency_key": key, "booking_type": bt,
                                 "description": f"TEST_r2 {bt}"})
            assert r.status_code == 200, r.text
            assert r.json()["status"] == "inserted", r.json()
            CREATED_LEDGER.append(r.json()["event"]["id"])
            if bt == "interest":
                dup = admin.post(f"{BASE_URL}/api/admin/portfolio/cash/deposit",
                                 json={"user_id": TESTER_ID, "amount": "0.01", "idempotency_key": key, "booking_type": bt,
                                       "description": f"TEST_r2 {bt}"})
                assert dup.json()["status"] == "duplicate", dup.text
        after = tester.get(f"{BASE_URL}/api/portfolio/performance").json()
        print("before", before["realized"], before["net_flows_cum"], before["since_start"])
        print("after", after["realized"], after["net_flows_cum"], after["since_start"])
        assert round(after["realized"]["interest"] - before["realized"]["interest"], 2) == 0.01
        assert round(after["realized"]["coupon"] - before["realized"]["coupon"], 2) == 0.01
        assert round(after["realized"]["dividends"] - before["realized"]["dividends"], 2) == 0.02
        assert round(after["net_flows_cum"] - before["net_flows_cum"], 2) == 0.01
        assert round(after["total_value"] - before["total_value"], 2) == 0.05
        st = tester.get(f"{BASE_URL}/api/portfolio/statements").json()
        txt = json.dumps(st, ensure_ascii=False)
        print("statement snippet:", [l for l in txt.split('"') if "TEST_r2" in l or "Zins" in l or "Kupon" in l or "Dividende" in l][:20])
        v = admin.get(f"{BASE_URL}/api/admin/portfolio/cash/audit/verify").json()
        assert v["valid"] is True, v
        assert DB.audit_log.count_documents({"entity_type": "cash_booking", "after.ledger_event_id": {"$in": CREATED_LEDGER}}) == 5


# --- System status / scheduler ---
class TestSystemStatus:
    def test_customer_forbidden(self, tester):
        assert tester.get(f"{BASE_URL}/api/admin/system/status").status_code == 403
        assert tester.post(f"{BASE_URL}/api/admin/system/jobs/news-fetch-feeds/run").status_code == 403

    def test_status_and_security_log(self, admin):
        bad = f"test_r2_nouser_{uuid.uuid4().hex[:6]}@example.com"
        requests.post(f"{BASE_URL}/api/auth/login", json={"email": bad, "password": "wrong-pass-123"})
        r = admin.get(f"{BASE_URL}/api/admin/system/status")
        assert r.status_code == 200, r.text
        d = r.json()
        names = {j["name"] for j in d["jobs"]}
        assert "market-data-refresh" in names and "news-fetch-feeds" in names
        for j in d["jobs"]:
            print(j["name"], j["health"], j["last_source"], j["last_run"], j["next_run"], j["last_status"], j.get("last_detail"))
            assert j["next_run"]
        assert any(e["kind"] == "login_failed" and e["email"] == bad for e in d["security"]["recent"])
        assert "password_hash" not in r.text and "token_hash" not in r.text
        assert isinstance(d["freshness"], list) and len(d["freshness"]) >= 5
        print("overall", d["overall"], "backups", len(d["backups"]), "errors", len(d["errors"]), "bookings", len(d["bookings"]))
        print("freshness", [(f["label"], f["status"], f.get("age_min")) for f in d["freshness"]])

    def test_manual_run_409(self, admin):
        job = "market-data-refresh"
        if DB.job_runs.find_one({"job": job, "started_at": {"$gte": datetime.now(timezone.utc) - timedelta(seconds=60)}}):
            time.sleep(60)
        r = admin.post(f"{BASE_URL}/api/admin/system/jobs/{job}/run")
        assert r.status_code == 200 and r.json()["status"] == "started", r.text
        time.sleep(6)
        r2 = admin.post(f"{BASE_URL}/api/admin/system/jobs/{job}/run")
        assert r2.status_code == 409, r2.text
        last = DB.job_runs.find_one({"job": job}, sort=[("started_at", -1)])
        assert last["source"].startswith("manual:"), last
        assert admin.post(f"{BASE_URL}/api/admin/system/jobs/doesnotexist/run").status_code == 404

    def test_no_duplicate_slots(self):
        import sys
        sys.path.insert(0, "/app/backend")
        from services.job_scheduler import load_jobs, prev_fire
        jobs = {j["name"]: j for j in load_jobs()}
        seen, dups = {}, []
        for r in DB.job_runs.find({"source": {"$not": {"$regex": "^manual"}}}).sort("started_at", 1):
            j = jobs.get(r["job"])
            if not j:
                continue
            st = r["started_at"].replace(tzinfo=timezone.utc)
            slot = prev_fire(j, st + timedelta(seconds=31))
            k = (r["job"], slot)
            if k in seen:
                dups.append((r["job"], slot.isoformat(), r["source"], seen[k]))
            seen[k] = r["source"]
        print("scheduled slots:", len(seen), "by source:", {s: list(seen.values()).count(s) for s in set(seen.values())})
        assert not dups, dups[:10]


# --- Regression: statement PDF + customer documents ---
class TestRegressionDocs:
    def test_statement_pdf(self, tester):
        r = tester.get(f"{BASE_URL}/api/portfolio/statements", params={"format": "pdf"}, timeout=60)
        assert r.status_code == 200, r.text[:300]
        assert r.content[:4] == b"%PDF" and len(r.content) > 1000

    def test_document_upload_download(self, admin, tester):
        pdf = b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"
        r = admin.post(f"{BASE_URL}/api/admin/customers/{TESTER_ID}/documents", data={"title": "TEST_r2 Dokument"},
                       files={"file": ("test_r2.pdf", pdf, "application/pdf")})
        assert r.status_code == 201, r.text
        did = r.json()["id"]
        try:
            lst = tester.get(f"{BASE_URL}/api/portfolio/documents").json()
            assert any(d["id"] == did for d in lst)
            dl = tester.get(f"{BASE_URL}/api/portfolio/documents/{did}/download")
            assert dl.status_code == 200 and dl.content.startswith(b"%PDF")
            demo, _ = login(DEMO, CREDS[DEMO])
            assert demo.get(f"{BASE_URL}/api/portfolio/documents/{did}/download").status_code == 404
        finally:
            d = admin.delete(f"{BASE_URL}/api/admin/customer-documents/{did}")
            print("doc delete", d.status_code)
            assert d.status_code == 200
            DB.storage_files.delete_one({"_id": did})
