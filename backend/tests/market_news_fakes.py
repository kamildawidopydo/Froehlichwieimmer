# Stateful in-memory fakes for routes.market_news (_col / _meta) — supports the atomic claim flow, no real DB/LLM
from datetime import datetime, timezone
from types import SimpleNamespace


def _match(doc, flt):
    for k, v in flt.items():
        if k == "$or":
            if not any(_match(doc, sub) for sub in v):
                return False
            continue
        cur = doc.get(k, None)
        if isinstance(v, dict):
            for op, val in v.items():
                if op == "$exists" and (k in doc) != val:
                    return False
                if op == "$lt" and not (cur is not None and cur < val):
                    return False
                if op == "$ne" and cur == val:
                    return False
        elif cur != v:
            return False
    return True


def _apply(doc, upd):
    for k, v in upd.get("$set", {}).items():
        doc[k] = v
    for k in upd.get("$unset", {}):
        doc.pop(k, None)
    for k, v in upd.get("$inc", {}).items():
        doc[k] = doc.get(k, 0) + v


class FakeCol:
    """Single-collection fake; records every write as (filter, update, matched)."""

    def __init__(self):
        self.store = {}
        self.updates = []   # update docs only (backwards compatible with old tests)
        self.writes = []    # (filter, update, matched)
        self.claims = []

    def put(self, doc):
        self.store[doc["_id"]] = {k: v for k, v in doc.items() if k != "content_html"} | (
            {"content_html": doc["content_html"]} if "content_html" in doc else {})
        return doc

    async def find_one_and_update(self, flt, upd, **kw):
        doc = self.store.get(flt["_id"])
        self.claims.append((flt, upd))
        if doc is None or not _match(doc, flt):
            return None
        before = dict(doc)
        _apply(doc, upd)
        return before

    async def update_one(self, flt, upd, **kw):
        doc = self.store.get(flt["_id"])
        matched = doc is not None and _match(doc, flt)
        if matched:
            _apply(doc, upd)
            self.updates.append(upd)
        self.writes.append((flt, upd, matched))
        return SimpleNamespace(matched_count=int(matched), modified_count=int(matched))


class FakeMeta:
    """llm_usage counter honoring conditional filters (day / calls $lt cap)."""

    def __init__(self, calls=0, day=None):
        self.doc = {"_id": "llm_usage", "day": day or datetime.now(timezone.utc).strftime("%Y-%m-%d"), "calls": calls}
        self.updates = []

    async def find_one(self, flt):
        return dict(self.doc)

    async def update_one(self, flt, upd, upsert=False, **kw):
        matched = _match(self.doc, flt)
        if matched:
            _apply(self.doc, {k: v for k, v in upd.items() if k != "$setOnInsert"})
            if "$inc" in upd or "$set" in upd:
                self.updates.append(upd)
        return SimpleNamespace(matched_count=int(matched), modified_count=int(matched))
