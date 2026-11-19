# Sustainable news endpoint (/api/content/sustainable-news) - read-only tests
import os
from datetime import datetime, timedelta, timezone
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
EP = f"{BASE_URL}/api/content/sustainable-news"
TOPICS = ["aktien", "energie", "rohstoffe", "technologie", "recycling", "wasser"]


def _get(**p):
    r = requests.get(EP, params=p, timeout=30)
    return r


def _dt(s):
    d = datetime.fromisoformat(s.replace("Z", "+00:00"))
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


class TestSustainableNews:
    def test_default_shape_sorting_age(self):
        r = _get()
        assert r.status_code == 200
        d = r.json()
        assert isinstance(d["items"], list) and isinstance(d["has_more"], bool)
        assert len(d["items"]) <= 6
        cutoff = datetime.now(timezone.utc) - timedelta(days=90, minutes=5)
        dates = []
        for it in d["items"]:
            for k in ("id", "title", "source_url", "published_at", "topic", "topic_label"):
                assert it.get(k), f"missing {k}"
            assert "source_name" in it
            assert it["source_url"].startswith("http")
            assert it["topic"] in TOPICS
            dt = _dt(it["published_at"])
            assert dt >= cutoff
            dates.append(dt)
        assert dates == sorted(dates, reverse=True)

    @pytest.mark.parametrize("topic", TOPICS)
    def test_topic_filter(self, topic):
        r = _get(topic=topic, limit=24)
        assert r.status_code == 200
        for it in r.json()["items"]:
            assert it["topic"] == topic

    def test_invalid_topic(self):
        r = _get(topic="foo")
        assert r.status_code == 400

    def test_invalid_limit(self):
        assert _get(limit=0).status_code == 422
        assert _get(limit=100).status_code == 422

    def test_paging_no_dupes(self):
        all_items = []
        offset = 0
        for _ in range(10):
            d = _get(limit=6, offset=offset).json()
            all_items += d["items"]
            if not d["has_more"]:
                break
            assert len(d["items"]) == 6
            offset += 6
        titles = [i["title"] for i in all_items]
        ids = [i["id"] for i in all_items]
        assert len(set(titles)) == len(titles)
        assert len(set(ids)) == len(ids)
        dates = [_dt(i["published_at"]) for i in all_items]
        assert dates == sorted(dates, reverse=True)
        # big page should equal concatenation
        big = _get(limit=24).json()["items"]
        assert [i["id"] for i in big] == ids[:24]
        print("total items across pages:", len(all_items))

    def test_has_more_false_past_end(self):
        d = _get(offset=200).json()
        assert d["has_more"] is False
