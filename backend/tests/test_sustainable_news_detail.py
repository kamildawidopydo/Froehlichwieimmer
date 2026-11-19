# Sustainable news list/detail/image API tests (iteration 142)
import os
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
API = f"{BASE_URL}/api/content/sustainable-news"
ABB_SLUG = "china-blockiert-verkauf-der-abb-robotiksparte-an-softbank"


@pytest.fixture(scope="module")
def first_page():
    r = requests.get(API, params={"topic": "all", "limit": 6, "offset": 0}, timeout=30)
    assert r.status_code == 200
    return r.json()


# List endpoint fields
def test_list_fields(first_page):
    items = first_page["items"]
    assert len(items) == 6
    for it in items:
        for k in ("id", "slug", "title", "summary", "image", "source_name", "source_url", "published_at", "topic", "topic_label"):
            assert k in it
        assert isinstance(it["slug"], str) and it["slug"]
        assert it["image"] is None or it["image"] == f"/api/content/sustainable-news/image/{it['id']}"


def test_list_topic_and_offset():
    r = requests.get(API, params={"topic": "energie", "limit": 6, "offset": 6}, timeout=30)
    assert r.status_code == 200
    assert all(i["topic"] == "energie" for i in r.json()["items"])


def test_list_invalid_topic():
    assert requests.get(API, params={"topic": "xyz"}, timeout=30).status_code == 400


# Detail endpoint
def test_detail_from_list(first_page):
    slug = first_page["items"][0]["slug"]
    r = requests.get(f"{API}/item/{slug}", timeout=30)
    assert r.status_code == 200
    d = r.json()
    assert d["slug"] == slug and d["title"] == first_page["items"][0]["title"]
    assert isinstance(d["content"], str) and len(d["content"]) > 100
    assert isinstance(d["sources"], list) and d["sources"] and d["sources"][0]["url"].startswith("http")
    assert isinstance(d["related"], list)
    assert "image" in d


def test_detail_abb_related():
    r = requests.get(f"{API}/item/{ABB_SLUG}", timeout=30)
    assert r.status_code == 200
    syms = [x["symbol"] for x in r.json()["related"]]
    assert "ABBN.SW" in syms


def test_detail_unknown_slug_404():
    r = requests.get(f"{API}/item/TEST_does-not-exist-xyz", timeout=30)
    assert r.status_code == 404


# Image endpoint
def test_image_webp_or_404(first_page):
    with_img = [i for i in first_page["items"] if i["image"]]
    if not with_img:
        pytest.skip("no generated images yet")
    r = requests.get(f"{BASE_URL}{with_img[0]['image']}", timeout=30)
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("image/webp")
    assert r.content[:4] == b"RIFF" and r.content[8:12] == b"WEBP"


def test_image_distinct(first_page):
    with_img = [i for i in first_page["items"] if i["image"]]
    hashes = {hash(requests.get(f"{BASE_URL}{i['image']}", timeout=30).content) for i in with_img}
    assert len(hashes) == len(with_img)


def test_image_unknown_404():
    assert requests.get(f"{API}/image/TEST_nonexistent", timeout=30).status_code == 404
