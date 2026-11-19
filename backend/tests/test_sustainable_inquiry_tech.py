# Nachhaltige Aktien - Technologie & Innovation: inquiry endpoint + tech sparklines
import os
import pytest
import requests
from pymongo import MongoClient
from bson import ObjectId

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
TECH = ["NVDA", "ASML.AS", "IFX.DE", "SIE.DE", "ABBN.SW", "AMD", "TSM", "SU.PA"]
ALL9 = ['Nachhaltige Einzelaktien', 'Erneuerbare Energien', 'Seltene Erden & strategische Rohstoffe', 'Lithium & Batterietechnologie',
        'Recycling & Kreislaufwirtschaft', 'Wasser & Infrastruktur', 'Nachhaltige ETFs & Fonds', 'Allgemeine Informationen', 'Technologie & Innovation']


def _db():
    env = dict(l.strip().split('=', 1) for l in open('/app/backend/.env') if '=' in l and not l.startswith('#'))
    return MongoClient(env['MONGO_URL'].strip('"'))[env['DB_NAME'].strip('"')]


# Sparklines for tech stocks (EUR converted)
def test_tech_sparklines():
    r = requests.get(f"{BASE_URL}/api/stocks/sparklines", params={"range": "1mo", "symbols": ",".join(TECH)}, timeout=60)
    assert r.status_code == 200
    d = r.json()
    assert d.get("currency") == "EUR"
    for s in TECH:
        assert len(d["items"][s]["closes"]) >= 2, s


# Validation: >9 interests rejected (no email sent)
def test_inquiry_too_many_interests():
    r = requests.post(f"{BASE_URL}/api/sustainable-inquiry", json={
        "first_name": "TEST_x", "last_name": "T", "email": "test@example.com", "interests": ALL9 + ["Allgemeine Beratung"],
        "privacy_consent": True}, timeout=30)
    assert r.status_code == 422


# Single real submission with 9 interests incl. Technologie & Innovation; cleanup by id
def test_inquiry_nine_interests_real_submission():
    r = requests.post(f"{BASE_URL}/api/sustainable-inquiry", json={
        "first_name": "TEST_Tech", "last_name": "Agent", "email": "test_tech_agent@example.com", "phone": None,
        "interests": ALL9, "message": "Ich interessiere mich für Informationen zur Aktie von ASML.",
        "privacy_consent": True, "website": None}, timeout=60)
    assert r.status_code == 200, r.text
    assert r.json().get("accepted") is True
    db = _db()
    doc = db.contact_messages.find_one({"email": "test_tech_agent@example.com", "name": "TEST_Tech Agent"}, sort=[("created_at", -1)])
    try:
        assert doc is not None
        assert "Technologie & Innovation" in doc["interests"]
        assert len(doc["interests"]) == 9
        assert "ASML" in doc["message"]
    finally:
        if doc:
            db.contact_messages.delete_one({"_id": ObjectId(doc["_id"])})
