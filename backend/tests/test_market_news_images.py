# Market news symbol images: API fields, static WebP files, topic mapping, persistence of image_key
import os
import re
import sys

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
sys.path.insert(0, "/app/backend")

KEY_RX = re.compile(r"^/news-images/([a-z0-9_]+)\.webp$")


@pytest.fixture(scope="module")
def items():
    r = requests.get(f"{BASE_URL}/api/market-news", params={"limit": 40}, timeout=30)
    assert r.status_code == 200
    data = r.json()["items"]
    assert len(data) > 0
    return data


# API image fields
def test_all_items_have_symbol_image_fields(items):
    for it in items:
        assert it["image_is_symbol"] is True, it["id"]
        m = KEY_RX.match(it["image_url"])
        assert m, it["image_url"]
        assert it["image_thumb"] == f"/news-images/{m.group(1)}-sm.webp"
        assert "Symbolbild" in (it["image_credit"] or "")


def test_image_files_served_as_webp(items):
    urls = {it["image_url"] for it in items} | {it["image_thumb"] for it in items}
    for u in urls:
        if not u.startswith("/news-images/"):
            continue
        r = requests.get(f"{BASE_URL}{u}", timeout=30)
        assert r.status_code == 200, u
        assert r.headers.get("content-type", "").startswith("image/webp"), (u, r.headers.get("content-type"))
        assert r.content[:4] == b"RIFF" and r.content[8:12] == b"WEBP", u
        size = len(r.content)
        if u.endswith("-sm.webp"):
            assert 3_000 < size <= 30_720, (u, size)
        else:
            assert 15_000 < size <= 102_400, (u, size)


def test_all_library_files_exist():
    from routes import market_news as mn
    keys = {k for _, k in mn._IMAGE_RULES} | {k for v in mn._IMAGE_DEFAULTS.values() for k in v}
    for k in keys:
        for suffix in (".webp", "-sm.webp"):
            assert os.path.exists(f"/app/frontend/public/news-images/{k}{suffix}"), k + suffix


def test_feature_cards_differ(items):
    assert items[0]["image_url"] != items[1]["image_url"]


# Topic mapping (pure function)
@pytest.mark.parametrize("title,cat,expected", [
    ("Emission von Unverzinslichen Schatzanweisungen des Bundes", "zinsen", "zinsen_anleihen"),
    ("EIA: U.S. crude oil inventories fall", "rohstoffe", "rohstoffe_oel"),
    ("SEC charges adviser with fraud", "boerse", "boerse_aufsicht"),
    ("Federal Reserve announces enforcement action", "zinsen", "boerse_aufsicht"),
    ("Zahlungsbilanz im Oktober", "wirtschaft", "wirtschaft_hafen"),
    ("Gold price hits record", "rohstoffe", "rohstoffe_gold"),
    ("Verbraucherpreise steigen um 2,3 %", "wirtschaft", "zinsen_inflation"),
])
def test_topic_mapping(title, cat, expected):
    from routes import market_news as mn
    assert mn._image_candidates({"title": title, "summary": "", "category": cat})[0] == expected


def test_insolvency_maps_to_unternehmen():
    from routes import market_news as mn
    k = mn._image_candidates({"title": "Zahl der Unternehmensinsolvenzen gestiegen", "summary": "", "category": "unternehmen"})[0]
    assert k.startswith("unternehmen_")


# Article page uses same image as overview
def test_article_same_image(items):
    it = next((i for i in items if i.get("lang") == "de"), items[0])
    r = requests.get(f"{BASE_URL}/api/market-news/article/{it['id']}", timeout=60)
    assert r.status_code == 200
    a = r.json()
    assert a["image_url"] == it["image_url"]
    assert a["image_is_symbol"] == it["image_is_symbol"]
    assert a["image_credit"] == it["image_credit"]


def test_image_key_stable(items):
    r = requests.get(f"{BASE_URL}/api/market-news", params={"limit": 40, "offset": 0, "q": ""}, timeout=30)
    again = {i["id"]: i["image_url"] for i in r.json()["items"]}
    for it in items:
        if it["id"] in again:
            assert again[it["id"]] == it["image_url"]


# Per-category feature cards differ (immobilien may have only 1 item)
@pytest.mark.parametrize("cat", ["alle", "boerse", "wirtschaft", "unternehmen", "zinsen", "rohstoffe", "immobilien"])
def test_feature_cards_differ_per_category(cat):
    r = requests.get(f"{BASE_URL}/api/market-news", params={"category": cat, "limit": 8}, timeout=30)
    assert r.status_code == 200
    its = r.json()["items"]
    assert all(i["image_is_symbol"] for i in its)
    if len(its) >= 2:
        assert its[0]["image_url"] != its[1]["image_url"], (cat, its[0]["image_url"])


# _image_fields ignores RSS press images unless source in allow-list (empty)
def test_image_fields_ignores_rss_images():
    from routes import market_news as mn
    assert mn._IMAGE_ALLOWED_SOURCES == set()
    for src in ("SPIEGEL", "Handelsblatt", mn.ACTIVE_SOURCES[0]):
        f = mn._image_fields({"title": "Gold", "summary": "", "category": "rohstoffe", "source": src,
                              "image_url": "https://press.example/photo.jpg", "image_key": "rohstoffe_gold"})
        assert f["image_is_symbol"] is True
        assert f["image_url"] == "/news-images/rohstoffe_gold.webp"


# All library files within size budget and 16:9
def test_library_sizes_and_dimensions():
    from PIL import Image
    d = "/app/frontend/public/news-images"
    for fn in os.listdir(d):
        path = os.path.join(d, fn)
        size = os.path.getsize(path)
        with Image.open(path) as im:
            w, h = im.size
        assert abs(w / h - 16 / 9) < 0.01, (fn, w, h)
        if fn.endswith("-sm.webp"):
            assert size <= 30_720, (fn, size)
            assert w >= 320, (fn, w)
        else:
            assert size <= 102_400, (fn, size)
            assert w >= 1024, (fn, w)


# iteration_129: topical-only variants — no image_key outside _image_candidates(doc)
@pytest.mark.parametrize("cat", ["alle", "boerse", "wirtschaft", "unternehmen", "zinsen", "rohstoffe", "immobilien"])
def test_api_keys_within_topical_candidates(cat):
    import routes.market_news as mn
    r = requests.get(f"{BASE_URL}/api/market-news", params={"category": cat, "limit": 40}, timeout=30)
    assert r.status_code == 200
    for it in r.json()["items"]:
        key = KEY_RX.match(it["image_url"]).group(1)
        assert key in mn._image_candidates(it), (it["title"], key)


@pytest.mark.parametrize("title,family", [
    ("Global refinery inputs fell sharply", "rohstoffe_oel"),
    ("U.S. crude oil imports from Venezuela", "rohstoffe_oel"),
    ("LNG imports make up increasing share of natural gas supply", "rohstoffe_gas"),
    ("Share of solar generation with battery storage is increasing", "wirtschaft_energie"),
    ("Monthly wind generation is higher", "wirtschaft_energie"),
])
def test_topical_variants_only(title, family):
    import routes.market_news as mn
    cands = mn._image_candidates({"title": title, "summary": "", "category": "rohstoffe"})
    assert cands and all(c == family or c.startswith(family + "_") for c in cands)
