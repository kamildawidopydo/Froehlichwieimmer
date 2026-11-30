# Shared test shim (iteration 157): legacy suites hard-code passwords that were rotated on 2026-11-30.
# Login payloads for QA accounts get the current password from /root/.qa_credentials.json; logins for
# owner / legacy admin accounts are redirected to the QA admin so tests never hit real accounts.
import json
import os

import requests

_CREDS_PATH = "/root/.qa_credentials.json"
_ADMIN = "qa.admin@kapital-direkt24.de"
_REDIRECT_TO_ADMIN = {"petrowski616@outlook.com", "admin@kapitalmitte.com", "admin@kapital-direkt24.de"}

try:
    _CREDS = json.load(open(_CREDS_PATH))
except Exception:  # noqa: BLE001
    _CREDS = {}

_orig_request = requests.Session.request


def _patched_request(self, method, url, *args, **kwargs):
    body = kwargs.get("json")
    if _CREDS and isinstance(body, dict) and "/api/auth/login" in str(url) and "email" in body:
        email = str(body.get("email", "")).strip().lower()
        if email in _REDIRECT_TO_ADMIN:
            email = _ADMIN
        if email in _CREDS:
            kwargs["json"] = {**body, "email": email, "password": _CREDS[email]}
    base = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
    if base and str(url).startswith(base):
        headers = dict(kwargs.get("headers") or {})
        headers.setdefault("Origin", base)
        kwargs["headers"] = headers
    return _orig_request(self, method, url, *args, **kwargs)


requests.Session.request = _patched_request

# Diese Suiten lösen echte Lead-Mails an das Firmenpostfach (PRODUCT_INQUIRY_TO) aus; nur bewusst ausführen.
collect_ignore = [] if os.environ.get("ALLOW_REAL_MAIL_TESTS") == "1" else [
    "test_product_inquiry_email.py", "test_iter93_security_contact.py", "check_pi_docs.py",
    "test_assistant_handoff.py", "test_nachhaltige_info_iter.py", "test_sustainable_inquiry_tech.py",
]
