# Iteration 157: final release QA — password migration, sessions, mail log, scheduler lease, finance with known values, admin guards
import asyncio
import json
import os
import secrets
import sys
import time
import uuid
from datetime import datetime, timedelta, timezone

import bcrypt
import pytest
import requests
from bson import ObjectId
from dotenv import dotenv_values
from pymongo import MongoClient

sys.path.insert(0, "/app/backend")
BASE_URL = (os.environ.get("REACT_APP_BACKEND_URL") or dotenv_values("/app/frontend/.env")["REACT_APP_BACKEND_URL"]).rstrip("/")
CREDS = json.load(open("/root/.qa_credentials.json"))
ADMIN, TESTER, DEMO = "qa.admin@kapital-direkt24.de", "tester@mester.de", "demo.kunde@kapital-direkt24.de"
DEMO_ID = "6a9a8ff9b7e467c362ff91c8"
_env = dotenv_values("/app/backend/.env")
DB = MongoClient(_env["MONGO_URL"])[_env["DB_NAME"]]
H = {"Origin": BASE_URL}
CREATED = {"users": [], "ledger_keys": [], "docs": []}
RESULTS = {}


def login(email, pw):
    s = requests.Session()
    s.headers.update(H)
    r = s.post(f"{BASE_URL}/api/auth/login", json={"email": email, "password": pw}, timeout=30)
    return s, r


@pytest.fixture(scope="module")
def admin():
    s, r = login(ADMIN, CREDS[ADMIN])
    if r.status_code != 200:
        pytest.skip(f"admin login failed {r.status_code}")
    return s


def _ev_since(t, subject_part):
    return list(DB.email_events.find({"at": {"$gte": t}, "subject": {"$regex": subject_part}}))


def _wait_ev(t, subject_part, n=1, timeout=25):
    for _ in range(timeout):
        evs = _ev_since(t, subject_part)
        if len(evs) >= n:
            return evs
        time.sleep(1)
    return _ev_since(t, subject_part)


# --- Password: bcrypt -> argon2id migration, sessions, reset, enumeration ---
class TestPassword:
    def test_bcrypt_migration_and_wrong_pw(self):
        pw = "TEST_bc-" + secrets.token_hex(6) + "A9!"
        email = f"test_157bc_{uuid.uuid4().hex[:6]}@example.com"
        oid = DB.users.insert_one({"email": email, "name": "TEST_157 bcrypt", "role": "user", "onboarding_completed": True,
                                   "password_hash": bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode(),
                                   "created_at": datetime.now(timezone.utc)}).inserted_id
        CREATED["users"].append(oid)
        _, bad = login(email, pw + "x")
        assert bad.status_code == 401
        assert DB.users.find_one({"_id": oid})["password_hash"].startswith("$2")
        s, r = login(email, pw)
        assert r.status_code == 200, r.text
        assert DB.users.find_one({"_id": oid})["password_hash"].startswith("$argon2id")
        assert s.get(f"{BASE_URL}/api/auth/me").json()["email"] == email
        s2, r2 = login(email, pw)
        assert r2.status_code == 200
        # logout revokes server-side: old cookie replay -> 401
        cookies = s2.cookies.copy()
        assert s2.post(f"{BASE_URL}/api/auth/logout").status_code == 200
        replay = requests.get(f"{BASE_URL}/api/auth/me", cookies=cookies, headers=H)
        assert replay.status_code == 401
        assert s.get(f"{BASE_URL}/api/auth/me").status_code == 200  # other session untouched

    def test_register_change_password_mail(self):
        t = datetime.now(timezone.utc) - timedelta(seconds=2)
        email = f"delivered+test_157reg{uuid.uuid4().hex[:5]}@resend.dev"
        pw = "TEST_Reg-" + secrets.token_hex(5) + "A9!"
        s = requests.Session(); s.headers.update(H)
        r = s.post(f"{BASE_URL}/api/auth/register", json={"email": email, "password": pw, "name": "TEST_157 Register"})
        assert r.status_code in (200, 201), r.text
        u = DB.users.find_one({"email": email})
        CREATED["users"].append(u["_id"])
        assert u["password_hash"].startswith("$argon2id") and "password" not in u
        s_other, _ = login(email, pw)
        new_pw = pw + "Z"
        c = s.post(f"{BASE_URL}/api/auth/change-password", json={"current_password": pw, "new_password": new_pw})
        assert c.status_code == 200, c.text
        assert s_other.get(f"{BASE_URL}/api/auth/me").status_code == 401
        assert login(email, pw)[1].status_code == 401
        assert login(email, new_pw)[1].status_code == 200
        changed = _wait_ev(t, "Passwort wurde geändert")
        RESULTS["mail_register"] = [(e["subject"], e["status"], e.get("http")) for e in _ev_since(t, ".")]
        print("mail events:", RESULTS["mail_register"])
        assert changed and changed[0]["status"] == "accepted" and changed[0].get("http") == 202

    def test_forgot_no_enumeration_and_reset_flow(self):
        t = datetime.now(timezone.utc) - timedelta(seconds=2)
        email = f"delivered+test_157fp{uuid.uuid4().hex[:5]}@resend.dev"
        pw = "TEST_Fp-" + secrets.token_hex(5) + "A9!"
        r = requests.post(f"{BASE_URL}/api/auth/register", json={"email": email, "password": pw, "name": "TEST_157 FP"}, headers=H)
        assert r.status_code in (200, 201)
        uid = DB.users.find_one({"email": email})["_id"]
        CREATED["users"].append(uid)
        a = requests.post(f"{BASE_URL}/api/auth/forgot-password", json={"email": email}, headers=H)
        b = requests.post(f"{BASE_URL}/api/auth/forgot-password", json={"email": f"nobody_{uuid.uuid4().hex[:6]}@example.com"}, headers=H)
        assert a.status_code == b.status_code == 200 and a.json() == b.json()
        evs = _wait_ev(t, "Passwort zurücksetzen")
        assert evs and evs[0]["status"] == "accepted", evs
        # single-use + newer link invalidates older: inject known tokens via the app's hashing
        from routes.auth import _hash_reset_token
        now = datetime.now(timezone.utc)
        tok_old, tok_new, tok_exp = secrets.token_urlsafe(16), secrets.token_urlsafe(16), secrets.token_urlsafe(16)
        DB.password_reset_tokens.insert_one({"token_hash": _hash_reset_token(tok_exp), "user_id": uid, "used": False, "purpose": "reset",
                                             "expires_at": now - timedelta(minutes=1), "created_at": now - timedelta(hours=2)})
        e = requests.post(f"{BASE_URL}/api/auth/reset-password", json={"token": tok_exp, "password": pw + "E"}, headers=H)
        assert e.status_code == 400, e.text
        # the real link issued above was superseded? issue a 2nd forgot -> first token marked superseded
        first = DB.password_reset_tokens.find_one({"user_id": uid, "used": False, "purpose": "reset", "expires_at": {"$gt": now}})
        time.sleep(1)
        requests.post(f"{BASE_URL}/api/auth/forgot-password", json={"email": email}, headers=H)
        time.sleep(1)
        assert DB.password_reset_tokens.find_one({"_id": first["_id"]})["used"] is True
        assert DB.password_reset_tokens.count_documents({"user_id": uid, "used": False}) == 1

    def test_admin_create_invite_and_reset(self, admin):
        t = datetime.now(timezone.utc) - timedelta(seconds=2)
        email = f"delivered+test_157inv{uuid.uuid4().hex[:5]}@resend.dev"
        r = admin.post(f"{BASE_URL}/api/admin/users", json={"email": email, "name": "TEST_157 Invite"})
        assert r.status_code == 201, r.text
        CREATED["users"].append(ObjectId(r.json()["id"]))
        assert "password" not in json.dumps(r.json()).lower()
        tok = DB.password_reset_tokens.find_one({"user_id": ObjectId(r.json()["id"]), "purpose": "invite"})
        assert abs((tok["expires_at"] - tok["created_at"]).total_seconds() - 72 * 3600) < 60
        evs = _wait_ev(t, "Passwort festlegen")
        assert evs and evs[0]["status"] == "accepted" and evs[0].get("http") == 202, evs
        pr = admin.post(f"{BASE_URL}/api/admin/users/{r.json()['id']}/password-reset")
        assert pr.status_code == 200 and pr.json()["status"] == "sent"
        assert _wait_ev(t, "Passwort zurücksetzen")

    def test_invite_html_text(self):
        import server  # noqa: F401 — avoid circular import
        from routes.auth import reset_email_html
        html = reset_email_html("TEST", "https://x.example/reset-password?token=abc", "invite")
        RESULTS["invite_html_has_72"] = "72" in html
        assert "72" in html and "festlegen" in html and "zurücksetzen" not in html.lower()

    def test_undeliverable_logged(self, admin):
        t = datetime.now(timezone.utc) - timedelta(seconds=2)
        email = f"test_157undeliv_{uuid.uuid4().hex[:5]}@example.com"
        r = admin.post(f"{BASE_URL}/api/admin/users", json={"email": email, "name": "TEST_157 Undeliverable"})
        assert r.status_code == 201, r.text
        CREATED["users"].append(ObjectId(r.json()["id"]))
        evs = _wait_ev(t, "Passwort festlegen")
        print("undeliverable events:", [(e["to"], e["status"], e.get("http"), e.get("code")) for e in evs])
        assert evs and evs[0]["status"] == "failed" and evs[0].get("code") == "undeliverable_recipient"


# --- Admin guards, documents, audit ---
class TestAdminGuards:
    def test_customer_403_and_delete_guard(self, admin):
        t, _ = login(TESTER, CREDS[TESTER])
        for p in ["/api/admin/users", "/api/admin/system/status", "/api/admin/portfolio/cash/audit/verify"]:
            assert t.get(f"{BASE_URL}{p}").status_code == 403, p
        assert admin.delete(f"{BASE_URL}/api/admin/users/{DEMO_ID}").status_code == 409
        v = admin.get(f"{BASE_URL}/api/admin/portfolio/cash/audit/verify").json()
        assert v["valid"] is True, v

    def test_unauth_cron_401_not_logged(self):
        t = datetime.now(timezone.utc)
        r = requests.post(f"{BASE_URL}/api/cron/news-fetch-feeds")
        assert r.status_code == 401
        time.sleep(2)
        assert DB.job_runs.count_documents({"started_at": {"$gte": t}, "http_status": 401}) == 0

    def test_status_emails_section(self, admin):
        st = admin.get(f"{BASE_URL}/api/admin/system/status").json()
        RESULTS["status_keys"] = list(st.keys())
        assert "emails" in st, st.keys()
        assert "@" not in json.dumps(st["emails"]).replace("***@", "")  # recipients masked


# --- Scheduler lease concurrency / duplicates ---
class TestScheduler:
    def test_acquire_concurrent(self):
        from motor.motor_asyncio import AsyncIOMotorClient
        from services.job_scheduler import _acquire

        async def go():
            mdb = AsyncIOMotorClient(_env["MONGO_URL"])[_env["DB_NAME"]]
            job = f"TEST_157_lock_{uuid.uuid4().hex[:6]}"
            fire = datetime.now(timezone.utc).replace(microsecond=0)
            res = await asyncio.gather(*[_acquire(mdb, job, fire) for _ in range(6)])
            again = await _acquire(mdb, job, fire)
            await mdb.job_locks.delete_one({"_id": job})
            return res, again
        res, again = asyncio.run(go())
        assert sum(res) == 1 and again is False, res

    def test_no_duplicate_ok_runs(self):
        from services.job_scheduler import load_jobs, prev_fire
        now = datetime.now(timezone.utc)
        dups = {}
        for job in load_jobs():
            fires, cur = set(), now
            for _ in range(40):
                f = prev_fire(job, cur)
                if now - f > timedelta(hours=6):
                    break
                fires.add(f)
                cur = f - timedelta(seconds=1)
            for f in fires:
                n = DB.job_runs.count_documents({"job": job["name"], "status": "ok", "source": {"$in": ["internal", "platform"]},
                                                 "started_at": {"$gte": f - timedelta(seconds=30), "$lt": f + timedelta(minutes=13)}})
                if n > 1:
                    dups[f"{job['name']}@{f.isoformat()}"] = n
        print("duplicate ok runs:", dups)
        assert not dups


# --- Finance with known expected values on fresh TEST_ customer ---
class TestFinance:
    def test_known_values(self, admin):
        from argon2 import PasswordHasher
        from services.cash_service import validate_cash_event
        email = f"delivered+test_157fin{uuid.uuid4().hex[:5]}@resend.dev"
        r = admin.post(f"{BASE_URL}/api/admin/users", json={"email": email, "name": "TEST_157 Finanz"})
        assert r.status_code == 201, r.text
        uid = r.json()["id"]
        CREATED["users"].append(ObjectId(uid))
        pw = "TEST_Fin-" + secrets.token_hex(5) + "A9!"
        DB.users.update_one({"_id": ObjectId(uid)}, {"$set": {"password_hash": PasswordHasher().hash(pw), "onboarding_completed": True}})
        cust, lr = login(email, pw)
        assert lr.status_code == 200
        for bt, amt in [("deposit", "10000.00"), ("interest", "12.50"), ("dividend", "30.00")]:
            key = f"TEST_157_{bt}_{uuid.uuid4().hex[:8]}"
            b = admin.post(f"{BASE_URL}/api/admin/portfolio/cash/deposit", json={"user_id": uid, "amount": amt, "idempotency_key": key,
                                                                               "booking_type": bt, "description": f"TEST_157 {bt}"})
            assert b.status_code == 200 and b.json()["status"] == "inserted", b.text
            if bt == "deposit":
                d = admin.post(f"{BASE_URL}/api/admin/portfolio/cash/deposit", json={"user_id": uid, "amount": amt, "idempotency_key": key,
                                                                                   "booking_type": bt, "description": f"TEST_157 {bt}"})
                assert d.json()["status"] == "duplicate"
        # fee/tax: no admin debit endpoint exists -> written through the app's own validator (test-only)
        for et, amt in [("fee", "5.00"), ("tax", "7.50")]:
            doc = validate_cash_event(user_id=uid, event_type=et, direction="debit", amount=amt, currency="EUR",
                                      idempotency_key=f"TEST_157_{et}_{uuid.uuid4().hex[:8]}", description=f"TEST_157 {et}", source="admin")
            DB.cash_ledger.insert_one(doc)
        p = cust.post(f"{BASE_URL}/api/portfolio/payout-requests", json={"amount": 1000.0, "account_holder": "TEST Finanz", "iban": "DE89370400440532013000"})
        assert p.status_code == 201, p.text
        ap = admin.post(f"{BASE_URL}/api/admin/payout-requests/{p.json()['id']}/approve", json={})
        assert ap.status_code == 200, ap.text
        cash = cust.get(f"{BASE_URL}/api/portfolio/cash").json()
        summ = cust.get(f"{BASE_URL}/api/portfolio/summary").json()
        perf = cust.get(f"{BASE_URL}/api/portfolio/performance").json()
        adm = admin.get(f"{BASE_URL}/api/admin/portfolio/cash/summary", params={"user_id": uid}).json()
        out = {"cash": cash, "summary_total": summ.get("total_value"), "net_flows": summ.get("net_flows_cum"), "realized": summ.get("realized"),
               "perf_since_start": perf.get("since_start"), "admin_cash": adm}
        print("FINANCE:", json.dumps(out, default=str)[:2500])
        RESULTS["finance_uid"] = uid
        with open("/tmp/fin157.json", "w") as f:
            json.dump({"uid": uid, "email": email, "pw": pw, **out}, f, default=str)
        bal = float(cash["cash_balance"])
        assert round(bal, 2) == 9030.00
        assert round(float(summ["net_flows_cum"]), 2) == 9000.00
        rz = summ["realized"]
        assert rz["interest"] == 12.5 and rz["dividends"] == 30.0 and rz["income_total"] == 42.5
        assert abs(rz["fees"]) == 5.0 and abs(rz["taxes"]) == 7.5
        assert round(float(summ["total_value"]), 2) == 9030.00
        assert round(float(adm.get("balance", adm.get("available", 0))), 2) == 9030.00

    def test_pdf_statement(self):
        s, _ = login(TESTER, CREDS[TESTER])
        r = s.get(f"{BASE_URL}/api/portfolio/statements", params={"format": "pdf"}, timeout=60)
        assert r.status_code == 200 and r.content[:4] == b"%PDF"

    def test_document_upload_mail(self, admin):
        fin = json.load(open("/tmp/fin157.json"))
        t = datetime.now(timezone.utc) - timedelta(seconds=2)
        pdf = b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"
        r = admin.post(f"{BASE_URL}/api/admin/customers/{fin['uid']}/documents", data={"title": "TEST_157 Dokument"},
                       files={"file": ("test_157.pdf", pdf, "application/pdf")})
        assert r.status_code == 201, r.text
        CREATED["docs"].append(r.json()["id"])
        evs = _wait_ev(t, "Neues Dokument")
        assert evs and evs[0]["status"] == "accepted", evs
        lst = admin.get(f"{BASE_URL}/api/admin/customers/{fin['uid']}/documents")
        print("admin doc list", lst.status_code)
