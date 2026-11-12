# Market news: source-note preservation (_sanitize), verified-only publishing, fact-check LLM logic (mocked, no real LLM calls)
import asyncio
import os
import re
import sys
from datetime import datetime, timezone

import pytest
import requests
from dotenv import load_dotenv

sys.path.insert(0, "/app/backend")
load_dotenv("/app/backend/.env")
load_dotenv("/app/frontend/.env")
BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api/market-news"

import routes.market_news as mn  # noqa: E402
from bs4 import BeautifulSoup  # noqa: E402

EIA = "U.S. Energy Information Administration"
NOISE = ("whatsapp", "kontaktformular", "telefon:", "for media inquiries", "tags:")


def run(coro):
    return asyncio.get_event_loop().run_until_complete(coro) if False else asyncio.run(coro)


# ---------- fakes ----------
class FakeCol:
    def __init__(self):
        self.updates = []

    async def update_one(self, flt, upd, **kw):
        self.updates.append(upd)


class FakeMeta:
    def __init__(self, calls=0):
        self.doc = {"_id": "llm_usage", "day": datetime.now(timezone.utc).strftime("%Y-%m-%d"), "calls": calls}
        self.updates = []

    async def find_one(self, flt):
        return dict(self.doc)

    async def update_one(self, flt, upd, **kw):
        self.updates.append(upd)


SRC_TITLE = "Federal Reserve issues FOMC statement"
SRC_SUM = "The Committee decided to lower the target range for the federal funds rate by 1/4 percentage point to 4 to 4-1/4 percent."


def make_doc(**kw):
    d = {"_id": "a" * 40, "lang": "en", "title": SRC_TITLE, "summary": SRC_SUM,
         "content_html": f"<p>{SRC_SUM} Decision of September 17, 2025.</p>",
         "published_at": datetime(2025, 9, 17, tzinfo=timezone.utc)}
    d.update(kw)
    return d


GOOD = {"title_de": "Fed senkt Leitzins", "teaser_de": "Zielspanne 4 bis 4 1/4 Prozent.",
        "paragraphs_de": ["Der Ausschuss senkte die Zielspanne um 1/4 Prozentpunkt auf 4 bis 4 1/4 Prozent (17. September 2025)."]}


@pytest.fixture
def env(monkeypatch):
    col = FakeCol()
    calls = []
    monkeypatch.setattr(mn, "_col", col)
    monkeypatch.setattr(mn, "_meta", FakeMeta())
    monkeypatch.setenv("EMERGENT_LLM_KEY", "x")

    class Chat:  # must never be used — guard against real calls
        def __init__(self, **kw):
            raise AssertionError("real LlmChat constructed")

    monkeypatch.setattr(mn, "LlmChat", Chat)
    mn._translate_sem = asyncio.Semaphore(3)

    def set_llm(fn):
        async def fake(system, text, session):
            calls.append((system is mn._VERIFY_SYSTEM, session))
            return fn(system, text, session)
        monkeypatch.setattr(mn, "_llm", fake)

    return col, calls, set_llm


# Failing verification (both attempts) -> rejected, DE fields unset, then no further LLM calls
def test_failed_verification_rejects(env):
    col, calls, set_llm = env
    set_llm(lambda s, t, sess: {"ok": False, "issues": ["Zinssatz falsch"]} if s is mn._VERIFY_SYSTEM else GOOD)
    doc = make_doc()
    assert run(mn._translate_doc(doc)) is False
    assert len(calls) == 4  # 2x summary + 2x verify
    last = col.updates[-1]
    assert last["$set"]["translation_status"] == "rejected"
    assert set(last["$unset"]) == {"title_de", "teaser_de", "body_de"}
    assert "Zinssatz falsch" in last["$set"]["translation_issues"]
    # retry on rejected doc: no LLM calls
    n = len(calls)
    assert run(mn._translate_doc(make_doc(translation_status="rejected"))) is False
    assert len(calls) == n
    # feedback was passed into 2nd prompt
    assert not any("verified" == u.get("$set", {}).get("translation_status") for u in col.updates)


# ok=true but issues present -> still not verified
def test_ok_with_issues_not_accepted(env):
    col, calls, set_llm = env
    set_llm(lambda s, t, sess: {"ok": True, "issues": ["Datum falsch"]} if s is mn._VERIFY_SYSTEM else GOOD)
    assert run(mn._translate_doc(make_doc())) is False
    assert col.updates[-1]["$set"]["translation_status"] == "rejected"


# Cap reached -> deferred without rejection or attempt increment
def test_cap_reached_defers(env, monkeypatch):
    col, calls, set_llm = env

    def boom(s, t, sess):
        raise mn._LlmCapReached()
    set_llm(boom)
    assert run(mn._translate_doc(make_doc())) is False
    assert col.updates == []


# _llm itself raises cap exception at 100 calls/day before constructing LlmChat
def test_llm_cap_check(monkeypatch):
    meta = FakeMeta(calls=mn.LLM_DAILY_CAP)
    monkeypatch.setattr(mn, "_meta", meta)

    class Chat:
        def __init__(self, **kw):
            raise AssertionError("LLM called despite cap")
    monkeypatch.setattr(mn, "LlmChat", Chat)
    with pytest.raises(mn._LlmCapReached):
        run(mn._llm("s", "t", "sess"))
    assert meta.updates == []


# Verified docs are never re-translated
@pytest.mark.parametrize("status", ["verified", "rejected"])
def test_no_retranslate(env, status):
    col, calls, set_llm = env
    set_llm(lambda s, t, sess: GOOD)
    assert run(mn._translate_doc(make_doc(translation_status=status, title_de="x", body_de=["y"]))) is False
    assert calls == [] and col.updates == []


# Successful path: summary + verify -> verified with all fields
def test_success_verified(env):
    col, calls, set_llm = env
    set_llm(lambda s, t, sess: {"ok": True, "issues": []} if s is mn._VERIFY_SYSTEM else GOOD)
    doc = make_doc()
    assert run(mn._translate_doc(doc)) is True
    assert len(calls) == 2
    st = col.updates[-1]["$set"]
    assert st["translation_status"] == "verified" and st["body_de"] == GOOD["paragraphs_de"]


# Legacy unverified summary -> verify only (1 call, no re-translation)
def test_legacy_verify_only(env):
    col, calls, set_llm = env
    set_llm(lambda s, t, sess: {"ok": True, "issues": []})
    doc = make_doc(title_de="Alt", teaser_de="T", body_de=["Absatz"])
    assert run(mn._translate_doc(doc)) is True
    assert len(calls) == 1 and calls[0][0] is True


# Invented numbers -> not verified (verify never reached), rejected
def test_extra_digits_rejected(env):
    col, calls, set_llm = env
    bad = {**GOOD, "paragraphs_de": ["Zins auf 7,25 Prozent im Jahr 2031."]}
    set_llm(lambda s, t, sess: {"ok": True, "issues": []} if s is mn._VERIFY_SYSTEM else bad)
    assert run(mn._translate_doc(make_doc())) is False
    assert all(not c[0] for c in calls)
    assert col.updates[-1]["$set"]["translation_status"] == "rejected"


# _serialize exposes DE fields only when verified
def test_serialize_verified_only():
    base = {"_id": "b" * 40, "title": "T", "summary": "S", "url": "u", "source": "EZB", "category": "zentralbanken",
            "published_at": datetime.now(timezone.utc), "title_de": "DE", "teaser_de": "TDE", "lang": "en"}
    for st, exp in [(None, False), ("rejected", False), ("verified", True)]:
        out = mn._serialize({**base, "translation_status": st})
        assert out["translated"] is exp
        assert (out["title_de"] == "DE") is exp and (out["summary_de"] == "TDE") is exp


# _sanitize keeps EIA source/author notes, wraps loose inline runs in <p>, drops contact/ads
def test_sanitize_unit():
    html = ("<div><p>Main text about crude oil prices rising to $80 per barrel in 2025.</p>"
            "<strong>Data source:</strong> U.S. Energy Information Administration, <em>Short-Term Energy Outlook</em><br/>"
            "<p>Principal contributors: Jane Doe</p><br/>Note: Prices are monthly averages."
            "<p>Lizenz: CC BY 4.0, Autor: Max Muster</p>"
            "<p>Teilen per WhatsApp</p><p>Zum Kontaktformular</p><p>Telefon: 069 1234</p>"
            "<p>For media inquiries, contact press</p><p>Tags: oil, prices</p><nav>Menu</nav></div>")
    out = mn._sanitize(BeautifulSoup(html, "lxml").div, "https://www.eia.gov/x")
    paras = [BeautifulSoup(p, "lxml").get_text(" ", strip=True) for p in re.findall(r"<p>.*?</p>", out, re.S)]
    assert any(p.startswith("Data source:") for p in paras), paras
    assert any(p.startswith("Note:") for p in paras), paras
    assert any(p.startswith("Principal contributors") for p in paras)
    assert any("CC BY 4.0" in p for p in paras)
    low = out.lower()
    assert not any(n in low for n in NOISE) and "menu" not in low
    assert not re.search(r"</p>\s*[^<\s]", out), "loose text outside <p>"


# ---------- live API checks ----------
@pytest.fixture(scope="module")
def items():
    out, off = [], 0
    while True:
        r = requests.get(f"{API}", params={"limit": 40, "offset": off}, timeout=30)
        assert r.status_code == 200
        d = r.json()
        batch = d.get("items", d if isinstance(d, list) else [])
        out += batch
        if len(batch) < 40:
            return out
        off += 40


# Live: EIA articles keep data source / contributors notes inside <p>; no noise anywhere (only verified/de docs fetched)
def test_live_eia_notes_kept(items):
    eia = [i for i in items if i["source"] == EIA and i["translated"]][:8]
    assert eia
    found = 0
    for i in eia:
        a = requests.get(f"{API}/article/{i['id']}", timeout=30).json()
        h = a.get("content_html") or ""
        if re.search(r"<p>(<[^>]+>)*\s*(Data sources?:|Note:|Principal contributor)", h):
            found += 1
        assert not any(n in h.lower() for n in NOISE), i["id"]
    assert found >= 1


# Live: DE fields present only when DB status verified
def test_live_verified_only(items):
    from pymongo import MongoClient
    col = MongoClient(os.environ["MONGO_URL"])[os.environ["DB_NAME"]].market_news
    status = {d["_id"]: d.get("translation_status") for d in col.find({"_id": {"$in": [i["id"] for i in items]}},
                                                                       {"translation_status": 1})}
    for i in items:
        v = status.get(i["id"]) == "verified"
        assert i["translated"] is v and bool(i["title_de"]) is v and bool(i["summary_de"]) is v, i["id"]
    # article endpoint for verified ones has body_de; German articles have none
    ver = [i for i in items if i["translated"]][:3]
    de = [i for i in items if not i["translated"] and status.get(i["id"]) is None and i.get("lang") == "de"][:2]
    for i in ver:
        assert requests.get(f"{API}/article/{i['id']}", timeout=30).json()["body_de"]
    for i in de:
        assert requests.get(f"{API}/article/{i['id']}", timeout=30).json()["body_de"] is None
