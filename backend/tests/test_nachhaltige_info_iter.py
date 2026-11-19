# Nachhaltige Aktien info sections: sparklines for 12 companies + /api/sustainable-inquiry validation (no real submissions)
import os
import requests
import pytest

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
SYMS = ["ENR.DE", "VWS.CO", "FSLR", "SU.PA", "LYC.AX", "MP", "ALB", "FLNC", "UMI.BR", "VIE.PA", "XYL", "IBE.MC"]


# Sparklines feed the company cards
class TestSparklines:
    def test_all_companies_have_real_closes(self):
        r = requests.get(f"{BASE_URL}/api/stocks/sparklines", params={"range": "1mo", "symbols": ",".join(SYMS)}, timeout=60)
        assert r.status_code == 200
        d = r.json()
        assert d["currency"] == "EUR"
        for s in SYMS:
            item = d["items"].get(s)
            assert item, f"no data for {s}"
            assert len(item["closes"]) >= 2
            assert all(isinstance(c, (int, float)) and c > 0 for c in item["closes"])

    def test_invalid_range_symbol_returns_none(self):
        r = requests.get(f"{BASE_URL}/api/stocks/sparklines", params={"range": "xx", "symbols": "MP"}, timeout=30)
        assert r.status_code == 200
        assert r.json()["items"].get("MP") is None


# Inquiry validation only (no valid submission -> no email)
class TestInquiryValidation:
    base = {"first_name": "TEST_", "last_name": "Val", "email": "test@example.com", "interests": ["Nachhaltige Einzelaktien"], "privacy_consent": True}

    def test_invalid_email_422(self):
        r = requests.post(f"{BASE_URL}/api/sustainable-inquiry", json={**self.base, "email": "bad"}, timeout=20)
        assert r.status_code in (422, 429)

    def test_missing_name_422(self):
        r = requests.post(f"{BASE_URL}/api/sustainable-inquiry", json={**self.base, "first_name": ""}, timeout=20)
        assert r.status_code in (422, 429)

    def test_honeypot_ignored(self):
        r = requests.post(f"{BASE_URL}/api/sustainable-inquiry", json={**self.base, "website": "spam",
                          "interests": ["Lithium & Batterietechnologie", "Allgemeine Informationen"]}, timeout=20)
        if r.status_code == 429:
            pytest.skip("rate limited")
        assert r.status_code == 200
        assert r.json()["status"] == "ignored"
