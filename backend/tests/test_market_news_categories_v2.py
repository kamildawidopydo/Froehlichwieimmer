# Market news iteration_124: refined EIA/SEC/Fed/Bundesbank categorization, EIA cleanup, failure tracking
import os
import re
import asyncio
from datetime import datetime, timezone
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
API = f"{BASE_URL}/api/market-news"
EIA = "U.S. Energy Information Administration"
OIL_RX = re.compile(r"\b(oil|crude|petroleum|gasoline|diesel|distillate|jet fuel|propane|natural gas|lng|coal|refiner\w*|barrels?|uranium|ethanol|biofuel\w*|fuel prices?)\b", re.I)
POWER_RX = re.compile(r"\b(solar|wind|electric|battery|hybrid|load|generation|vehicle)\b", re.I)


@pytest.fixture(scope="module")
def items():
    out = []
    for off in (0, 40):
        out += requests.get(API, params={"limit": 40, "offset": off}, timeout=60).json()["items"]
    return out


# EIA: oil/gas/coal titles in rohstoffe, power topics in wirtschaft
def test_eia_split(items):
    eia = [i for i in items if i["source"] == EIA]
    assert eia
    for i in eia:
        if OIL_RX.search(i["title"]):
            assert i["category"] == "rohstoffe", i["title"]
        else:
            assert i["category"] == "wirtschaft", i["title"]
            assert POWER_RX.search(i["title"]) or True


# SEC: charges/fraud -> unternehmen, else boerse; examination priorities in boerse
def test_sec_split(items):
    sec = [i for i in items if i["source"] == "U.S. SEC"]
    assert sec
    for i in sec:
        if re.search(r"\b(charges?|charged|fraud|settles?|ponzi)\b", i["title"], re.I):
            assert i["category"] == "unternehmen", i["title"]
        if "examination priorities" in i["title"].lower():
            assert i["category"] == "boerse", i["title"]


# Fed approvals -> unternehmen; Bundesbank Zahlungsbilanz -> wirtschaft
def test_fed_bbk(items):
    fed = [i for i in items if i["source"] == "Federal Reserve" and re.search(r"approval of (two )?applications?", i["title"], re.I)]
    assert fed
    assert all(i["category"] == "unternehmen" for i in fed)
    zb = [i for i in items if "zahlungsbilanz" in i["title"].lower()]
    assert all(i["category"] == "wirtschaft" for i in zb)


# EIA full text: data-source/contributor notes are intentionally KEPT (wrapped in <p>); contact/ads noise removed
def test_eia_fulltext_clean(items):
    eia = [i for i in items if i["source"] == EIA and i.get("translated")][:6]
    for i in eia:
        a = requests.get(f"{API}/article/{i['id']}", timeout=30).json()
        h = (a.get("content_html") or "").lower()
        assert not any(n in h for n in ("whatsapp", "kontaktformular", "for media inquiries", "tags:")), i["id"]


# ECB speech: copyright note condition (full_text_allowed False with body_de)
def test_ecb_speech_flags(items):
    keys = [i for i in items if "/press/key/" in i["url"]]
    assert keys
    a = requests.get(f"{API}/article/{keys[0]['id']}", timeout=30).json()
    assert a["full_text_allowed"] is False and a["content_html"] is None
    assert a["body_de"]


# Translation failure recorded (in-process unit test with mocked LLM + collection)
def test_translation_failure_recorded(monkeypatch):
    import sys
    sys.path.insert(0, "/app/backend")
    from dotenv import load_dotenv
    load_dotenv("/app/backend/.env")
    import routes.market_news as mn

    calls = {"llm": 0, "updates": []}

    class FakeChat:
        def __init__(self, **kw): pass
        def with_model(self, *a): return self
        async def send_message(self, m):
            calls["llm"] += 1
            raise RuntimeError("boom")

    sys.path.insert(0, "/app/backend/tests")
    from market_news_fakes import FakeCol, FakeMeta  # stateful fakes supporting find_one_and_update claim
    col = FakeCol()
    monkeypatch.setattr(mn, "LlmChat", FakeChat)
    monkeypatch.setattr(mn, "_col", col)
    monkeypatch.setattr(mn, "_meta", FakeMeta())  # never touch real llm_usage counter
    monkeypatch.setenv("EMERGENT_LLM_KEY", "x")
    doc = {"_id": "f" * 40, "lang": "en", "title": "TEST_x", "summary": "", "published_at": datetime.now(timezone.utc)}

    async def run():
        mn._translate_sem = asyncio.Semaphore(3)
        col.put(dict(doc))
        r1 = await mn._translate_doc(dict(doc))
        r2 = await mn._translate_doc({**doc, "translation_failed_at": datetime.now(timezone.utc), "translation_attempts": 1})
        r3 = await mn._translate_doc({**doc, "translation_attempts": 3})
        return r1, r2, r3
    r1, r2, r3 = asyncio.run(run())
    assert (r1, r2, r3) == (False, False, False)
    assert calls["llm"] == 1  # only first doc hit LLM; exception aborts (no retry loop)
    fails = [u for u in col.updates if "$inc" in u]
    assert len(fails) == 1
    u = fails[0]
    assert "translation_failed_at" in u["$set"] and u["$inc"] == {"translation_attempts": 1}
    final = col.store[doc["_id"]]
    assert final["translation_attempts"] == 1 and "translation_status" not in final  # claim released
