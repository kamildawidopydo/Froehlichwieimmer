# Audit: access control (anon / customer vs admin & foreign resources), login lockout, forgot-password, admin cash idempotency
import os, uuid, threading, pytest, requests
BASE = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
ADMIN = ("qa.admin@kapital-direkt24.de", "Qa-ra46CVrWIW3wg6l5EI6IKqbx")
DEMO = ("demo.kunde@kapital-direkt24.de", "KundeDemo2026!")
TESTER = ("tester@mester.de", "HHHKKK222")
ADMIN_GETS = ["/api/admin/activity/list", "/api/admin/users", "/api/admin/customers/overview", "/api/admin/dashboard/summary",
              "/api/admin/payout-requests", "/api/admin/portfolio/orders", "/api/admin/portfolio/cash/summary?user_id=6a9a8ff9b7e467c362ff91c8",
              "/api/admin/support/tickets", "/api/admin/exports", "/api/admin/savings/audit-log", "/api/admin/notifications/counts",
              "/api/admin/credit-leads", "/api/admin/depot-contracts/list", "/api/admin/portfolio/stock-positions"]
CUSTOMER_GETS = ["/api/portfolio/summary", "/api/portfolio/cash", "/api/portfolio/stock-positions", "/api/portfolio/orders",
                 "/api/portfolio/statements", "/api/portfolio/documents", "/api/portfolio/payout-requests", "/api/auth/me"]


def login(c):
    s = requests.Session()
    r = s.post(f"{BASE}/api/auth/login", json={"email": c[0], "password": c[1]})
    assert r.status_code == 200, r.text
    return s, r.json()


@pytest.fixture(scope="module")
def admin():
    return login(ADMIN)


@pytest.fixture(scope="module")
def demo():
    return login(DEMO)


@pytest.fixture(scope="module")
def tester():
    return login(TESTER)


@pytest.mark.parametrize("path", CUSTOMER_GETS)
def test_anon_customer_endpoints_401(path):
    assert requests.get(BASE + path).status_code == 401


@pytest.mark.parametrize("path", ADMIN_GETS)
def test_customer_cannot_read_admin(demo, path):
    r = demo[0].get(BASE + path)
    assert r.status_code in (401, 403), f"{path} -> {r.status_code}"


@pytest.mark.parametrize("path", ADMIN_GETS)
def test_admin_can_read_admin(admin, path):
    r = admin[0].get(BASE + path)
    assert r.status_code == 200, f"{path} -> {r.status_code} {r.text[:200]}"


def test_customer_cannot_write_admin(demo, tester):
    r = demo[0].post(f"{BASE}/api/admin/portfolio/cash/deposit", json={"user_id": tester[1]["id"], "amount": "1.00", "idempotency_key": "TEST_AUDIT_" + uuid.uuid4().hex})
    assert r.status_code in (401, 403)


def test_foreign_document_download_404(demo, admin, tester):
    # list tester docs as admin; try download them as demo via customer route
    docs = tester[0].get(f"{BASE}/api/portfolio/documents").json()
    for d in docs[:3]:
        r = demo[0].get(f"{BASE}/api/portfolio/documents/{d['id']}/download")
        assert r.status_code == 404
    r = demo[0].get(f"{BASE}/api/admin/customer-documents/xyz/download")
    assert r.status_code in (401, 403)


def test_foreign_order_cancel(demo, tester):
    orders = demo[0].get(f"{BASE}/api/portfolio/orders").json()
    pend = [o for o in orders if o["status"] == "pending"]
    if not pend:
        pytest.skip("no pending order")
    r = tester[0].post(f"{BASE}/api/portfolio/orders/{pend[0]['id']}/cancel")
    assert r.status_code in (403, 404), r.status_code
    after = demo[0].get(f"{BASE}/api/portfolio/orders").json()
    assert [o for o in after if o["id"] == pend[0]["id"]][0]["status"] == "pending"


def test_admin_user_param_ignored_for_customer(demo, tester):
    # customer summary should never accept another user's id via query
    a = demo[0].get(f"{BASE}/api/portfolio/summary", params={"user_id": tester[1]["id"]}).json()
    b = demo[0].get(f"{BASE}/api/portfolio/summary").json()
    assert a == b


def test_bruteforce_lockout_nonexistent_email():
    email = f"test_audit_{uuid.uuid4().hex[:8]}@kapital-direkt24.de"
    codes = [requests.post(f"{BASE}/api/auth/login", json={"email": email, "password": "wrong-pass"}).status_code for _ in range(7)]
    print("lockout codes", codes)
    assert codes[:5] == [401] * 5 and 429 in codes[5:]


def test_forgot_password_unknown_email_generic():
    r = requests.post(f"{BASE}/api/auth/forgot-password", json={"email": f"test_audit_{uuid.uuid4().hex[:6]}@kapital-direkt24.de"})
    print("forgot", r.status_code, r.text[:200])
    assert r.status_code in (200, 202)


def test_invalid_token_401():
    r = requests.get(f"{BASE}/api/auth/me", headers={"Authorization": "Bearer abc.def.ghi"})
    assert r.status_code == 401


def test_logout_then_me_401():
    s, _ = login(TESTER)
    assert s.post(f"{BASE}/api/auth/logout").status_code == 200
    assert s.get(f"{BASE}/api/auth/me").status_code == 401


def test_admin_debit_adjustment_blocked(admin, tester):
    r = admin[0].post(f"{BASE}/api/admin/portfolio/cash/adjustment", json={"user_id": tester[1]["id"], "direction": "debit", "amount": "0.01", "reason": "TEST_AUDIT reversal probe", "idempotency_key": "TEST_AUDIT_" + uuid.uuid4().hex})
    print("debit adjustment", r.status_code, r.text[:200])
    assert r.status_code == 403


def test_admin_deposit_idempotent_parallel(admin, tester):
    """ONE 0.01 EUR TEST_AUDIT deposit on test customer tester@mester.de, sent 4x in parallel with the same key."""
    before = tester[0].get(f"{BASE}/api/portfolio/cash").json()["cash_balance"]
    key = "TEST_AUDIT_" + uuid.uuid4().hex
    body = {"user_id": tester[1]["id"], "amount": "0.01", "currency": "EUR", "description": "TEST_AUDIT idempotency probe", "idempotency_key": key}
    res = []
    def go():
        res.append(admin[0].post(f"{BASE}/api/admin/portfolio/cash/deposit", json=body))
    ts = [threading.Thread(target=go) for _ in range(4)]
    [t.start() for t in ts]; [t.join() for t in ts]
    print("parallel deposit", [(r.status_code, r.text[:160]) for r in res])
    after = tester[0].get(f"{BASE}/api/portfolio/cash").json()
    hits = [h for h in after["history"] if h["description"] == "TEST_AUDIT idempotency probe"]
    print("created ledger ids", [h["id"] for h in hits], "before", before, "after", after["cash_balance"])
    assert round(after["cash_balance"] - before, 2) == 0.01
    act = admin[0].get(f"{BASE}/api/admin/activity/list").json()
    print("activity sample", str(act)[:600])
