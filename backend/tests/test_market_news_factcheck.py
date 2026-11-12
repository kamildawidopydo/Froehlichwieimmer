# Market news: source-note preservation (_sanitize), verified-only publishing, fact-check LLM logic (mocked, no real LLM calls)
import asyncio
import os
import re
import sys
from datetime import datetime, timedelta, timezone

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


# ---------- fakes (stateful, support atomic claim flow) ----------
sys.path.insert(0, os.path.dirname(__file__))
from market_news_fakes import FakeCol, FakeMeta  # noqa: E402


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

    def tr(doc):  # store doc in fake DB, then run the real _translate_doc (claim -> _translate_claimed -> release)
        col.put(doc)
        return run(mn._translate_doc(doc))
    col.tr = tr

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
    assert col.tr(doc) is False
    assert len(calls) == 4  # 2x summary + 2x verify
    last = col.updates[-1]
    assert last["$set"]["translation_status"] == "rejected"
    assert {"title_de", "teaser_de", "body_de", "translating_at"} <= set(last["$unset"])
    final = col.store[doc["_id"]]
    assert final["translation_status"] == "rejected" and "title_de" not in final and "translating_at" not in final
    assert "Zinssatz falsch" in last["$set"]["translation_issues"]
    # retry on rejected doc: no LLM calls
    n = len(calls)
    assert col.tr(make_doc(translation_status="rejected")) is False
    assert len(calls) == n
    # feedback was passed into 2nd prompt
    assert not any("verified" == u.get("$set", {}).get("translation_status") for u in col.updates)


# ok=true but issues present -> still not verified
def test_ok_with_issues_not_accepted(env):
    col, calls, set_llm = env
    set_llm(lambda s, t, sess: {"ok": True, "issues": ["Datum falsch"]} if s is mn._VERIFY_SYSTEM else GOOD)
    assert col.tr(make_doc()) is False
    assert col.updates[-1]["$set"]["translation_status"] == "rejected"


# Cap reached -> deferred without rejection or attempt increment
def test_cap_reached_defers(env, monkeypatch):
    col, calls, set_llm = env

    def boom(s, t, sess):
        raise mn._LlmCapReached()
    set_llm(boom)
    doc = make_doc()
    assert col.tr(doc) is False
    final = col.store[doc["_id"]]
    # claim released (status/lease unset), no rejection, no attempt increment
    assert "translation_status" not in final and "translating_at" not in final
    assert "translation_attempts" not in final and "translation_failed_at" not in final
    assert not any("$inc" in u or u.get("$set", {}).get("translation_status") == "rejected" for u in col.updates)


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
    assert col.tr(make_doc(translation_status=status, title_de="x", body_de=["y"])) is False
    assert calls == [] and col.updates == []


# Successful path: summary + verify -> verified with all fields
def test_success_verified(env):
    col, calls, set_llm = env
    set_llm(lambda s, t, sess: {"ok": True, "issues": []} if s is mn._VERIFY_SYSTEM else GOOD)
    doc = make_doc()
    assert col.tr(doc) is True
    assert len(calls) == 2
    flt, upd, matched = [w for w in col.writes if w[1].get("$set", {}).get("translation_status") == "verified"][-1]
    assert matched and flt.get("translation_status") == "translating"  # conditional final write
    st = upd["$set"]
    assert st["translation_status"] == "verified" and st["body_de"] == GOOD["paragraphs_de"]
    final = col.store[doc["_id"]]
    assert final["translation_status"] == "verified" and final["title_de"] == GOOD["title_de"]
    assert "translating_at" not in final


# Legacy unverified summary -> verify only (1 call, no re-translation)
def test_legacy_verify_only(env):
    col, calls, set_llm = env
    set_llm(lambda s, t, sess: {"ok": True, "issues": []})
    doc = make_doc(title_de="Alt", teaser_de="T", body_de=["Absatz"])
    assert col.tr(doc) is True
    assert len(calls) == 1 and calls[0][0] is True
    flt, upd, matched = [w for w in col.writes if w[1].get("$set", {}).get("translation_status") == "verified"][-1]
    assert flt.get("translation_status") == "translating"
    # legacy-verify $set must carry DE fields (fix for verified-without-title_de bug)
    assert upd["$set"]["title_de"] == "Alt" and upd["$set"]["teaser_de"] == "T" and upd["$set"]["body_de"] == ["Absatz"]
    final = col.store[doc["_id"]]
    assert final["translation_status"] == "verified" and final["title_de"] == "Alt"


# Invented numbers -> not verified (verify never reached), rejected
def test_extra_digits_rejected(env):
    col, calls, set_llm = env
    bad = {**GOOD, "paragraphs_de": ["Zins auf 7,25 Prozent im Jahr 2031."]}
    set_llm(lambda s, t, sess: {"ok": True, "issues": []} if s is mn._VERIFY_SYSTEM else bad)
    assert col.tr(make_doc()) is False
    assert all(not c[0] for c in calls)
    assert col.updates[-1]["$set"]["translation_status"] == "rejected"


# Claim: doc already being translated by another worker (fresh lease) -> no LLM calls, no writes
def test_claim_blocked_by_fresh_lease(env):
    col, calls, set_llm = env
    set_llm(lambda s, t, sess: {"ok": True, "issues": []} if s is mn._VERIFY_SYSTEM else GOOD)
    doc = make_doc()
    col.put({**doc, "translation_status": "translating", "translating_at": datetime.now(timezone.utc)})
    assert run(mn._translate_doc(doc)) is False  # caller holds a stale copy without status
    assert calls == [] and col.writes == []
    assert col.store[doc["_id"]]["translation_status"] == "translating"


# Claim: stale lease (>15 min) can be taken over
def test_claim_stale_lease_taken_over(env):
    col, calls, set_llm = env
    set_llm(lambda s, t, sess: {"ok": True, "issues": []} if s is mn._VERIFY_SYSTEM else GOOD)
    doc = make_doc(translation_status="translating", translating_at=datetime.now(timezone.utc) - timedelta(minutes=16))
    assert col.tr(doc) is True
    assert col.store[doc["_id"]]["translation_status"] == "verified"


# Race: doc rejected by worker A after B claimed?  B's final writes are conditional -> cannot set verified without fields
def test_race_reject_then_late_verify(env):
    col, calls, set_llm = env
    doc = make_doc(title_de="Alt", teaser_de="T", body_de=["Absatz"])
    col.put(doc)

    def llm(s, t, sess):
        # simulate concurrent worker rejecting while this run is mid-flight
        col.store[doc["_id"]].update(translation_status="rejected")
        for k in ("title_de", "teaser_de", "body_de"):
            col.store[doc["_id"]].pop(k, None)
        return {"ok": True, "issues": []}
    set_llm(llm)
    run(mn._translate_doc(doc))
    final = col.store[doc["_id"]]
    assert final["translation_status"] == "rejected" and "title_de" not in final
    assert not any(w[2] and w[1].get("$set", {}).get("translation_status") == "verified" for w in col.writes)


# Concurrent _translate_doc on same doc -> exactly one run reaches the LLM
def test_concurrent_single_claim(env):
    col, calls, set_llm = env
    set_llm(lambda s, t, sess: {"ok": True, "issues": []} if s is mn._VERIFY_SYSTEM else GOOD)
    doc = make_doc()
    col.put(doc)

    async def both():
        return await asyncio.gather(mn._translate_doc(dict(doc)), mn._translate_doc(dict(doc)))
    res = run(both())
    assert sorted(res) == [False, True] and len(calls) == 2


# Exception path: attempt counter incremented and claim released
def test_exception_releases_claim(env):
    col, calls, set_llm = env

    def boom(s, t, sess):
        raise RuntimeError("x")
    set_llm(boom)
    doc = make_doc()
    assert col.tr(doc) is False
    final = col.store[doc["_id"]]
    assert final["translation_attempts"] == 1 and "translation_status" not in final and "translating_at" not in final


# Atomic cap: below cap increments calls, at cap no increment; day rollover resets
def test_llm_cap_atomic_increment(monkeypatch):
    class Chat:
        def __init__(self, **kw):
            pass

        def with_model(self, *a):
            return self

        async def send_message(self, m):
            return '{"ok": true, "issues": []}'
    monkeypatch.setattr(mn, "LlmChat", Chat)
    monkeypatch.setenv("EMERGENT_LLM_KEY", "x")
    meta = FakeMeta(calls=mn.LLM_DAILY_CAP - 1)
    monkeypatch.setattr(mn, "_meta", meta)
    assert run(mn._llm("s", "t", "sess")) == {"ok": True, "issues": []}
    assert meta.doc["calls"] == mn.LLM_DAILY_CAP and meta.doc["output_chars"] > 0
    with pytest.raises(mn._LlmCapReached):
        run(mn._llm("s", "t", "sess"))
    assert meta.doc["calls"] == mn.LLM_DAILY_CAP
    old = FakeMeta(calls=mn.LLM_DAILY_CAP, day="2000-01-01")
    monkeypatch.setattr(mn, "_meta", old)
    run(mn._llm("s", "t", "sess"))
    assert old.doc["calls"] == 1 and old.doc["day"] != "2000-01-01"


# _serialize: verified without title_de must NOT be marked translated
def test_serialize_verified_without_title():
    base = {"_id": "c" * 40, "title": "T", "summary": "S", "url": "u", "source": "EZB", "category": "zentralbanken",
            "published_at": datetime.now(timezone.utc), "lang": "en", "translation_status": "verified"}
    assert mn._serialize(base)["translated"] is False


# _sanitize: 'Tags:' inside combined EIA <p> removed, 'Principal contributors' kept
def test_sanitize_tags_in_combined_p():
    for html in ("<div><p>Main text about oil production rising strongly this year in Alaska region.</p>"
                 "<p>Principal contributors: Jane Doe<br/>Tags: oil, Alaska</p></div>",
                 "<div><p>Main text about oil production rising strongly this year in Alaska region.</p>"
                 "Principal contributors: Jane Doe<br/><strong>Tags:</strong> <a href='/t'>oil</a>, <a href='/u'>Alaska</a></div>"):
        out = mn._sanitize(BeautifulSoup(html, "lxml").div, "https://www.eia.gov/x")
        assert "Principal contributors: Jane Doe" in out, out
        assert "tags" not in out.lower() and "alaska</a>" not in out.lower(), out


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


# _sanitize: real EIA structure <div class=do-not-print><p><strong>Tags: </strong><a>..</a>, <a>..</a></p></div>
# must not leave a ", , ," paragraph behind (live regression seen on eia.gov id=68364)
def test_sanitize_eia_tags_no_comma_residue():
    html = ("<div><p>Main text about LNG imports growing strongly in Colombia this year and beyond.</p>"
            "<p><strong>Principal contributors: </strong>Eulalia Munoz Cortijo, Justine Barden</p>"
            "<div class='do-not-print'><p><strong>Tags: </strong>\n<a href='index.php?tg=Colombia'>Colombia</a>, "
            "<a href='index.php?tg=LNG'>LNG</a>, <a href='index.php?tg=gas'>natural gas</a>, <a href='x'>imports</a></p></div></div>")
    out = mn._sanitize(BeautifulSoup(html, "lxml").div, "https://www.eia.gov/x")
    assert "Principal contributors" in out
    assert not re.search(r"<p>[\s,]*</p>", out), repr(out[-120:])
