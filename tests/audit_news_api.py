# Audit: public news APIs (company-news, market-news) – duplicates, future dates, sort, scope flag, outbound links
import os, requests, collections, concurrent.futures as cf
from datetime import datetime, timezone, timedelta
BASE = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
now = datetime.now(timezone.utc)

def pd(s):
    return datetime.fromisoformat(s.replace("Z", "+00:00")) if s else None

def check(name, items, scope):
    titles = collections.Counter((i.get("title") or "").strip().lower() for i in items)
    urls = collections.Counter(i.get("url") or i.get("link") or i.get("source_url") for i in items)
    dt = [pd(i.get("published_at")) for i in items]
    fut = [i["title"] for i, d in zip(items, dt) if d and d > now + timedelta(minutes=5)]
    unsorted = sum(1 for a, b in zip(dt, dt[1:]) if a and b and a < b)
    wrong_scope = []
    for i, d in zip(items, dt):
        if not d: continue
        old = (now - d) > timedelta(hours=24)
        flag = i.get("is_archive", i.get("archived", i.get("is_current")))
        if scope == "current" and old: wrong_scope.append(i["title"][:50])
        if scope == "archive" and not old: wrong_scope.append(i["title"][:50])
    print(f"[{name}] n={len(items)} dup_titles={[t for t,c in titles.items() if c>1][:3]} dup_urls={[u for u,c in urls.items() if c>1 and u][:3]} future={fut[:3]} unsorted_pairs={unsorted} wrong_scope={wrong_scope[:3]}")
    return items

all_links = set()
print("keys sample:")
r = requests.get(f"{BASE}/api/company-news", params={"limit": 30, "focus": "dividende", "scope": "all"}); d = r.json()
print(r.status_code, list(d["items"][0].keys()) if d["items"] else d, "total", d["total"], "covered", d["covered_symbols"][:40])
for scope in ["current", "archive", "all"]:
    for focus in ["", "dividende"]:
        items = []
        for off in range(0, 120, 30):
            j = requests.get(f"{BASE}/api/company-news", params={"limit": 30, "offset": off, "focus": focus, "scope": scope}).json()
            items += j["items"]
            if len(j["items"]) < 30: break
        check(f"company scope={scope} focus={focus or '-'} total={j['total']}", items, scope)
        all_links |= {i.get("url") or i.get("link") for i in items if (i.get("url") or i.get("link"))}
# by symbol
for sym in ["SAP", "ALV", "AAPL", "VOW3", "XXXX"]:
    j = requests.get(f"{BASE}/api/company-news", params={"symbols": sym, "limit": 30, "scope": "all"}).json()
    other = [i["symbol"] for i in j["items"] if i.get("symbol") != sym]
    print(f"symbol={sym}: total={j['total']} foreign_symbols={other[:3]}")
r = requests.get(f"{BASE}/api/company-news", params={"region": "de"}); print("region param accepted? status", r.status_code, "(ignored – no such param in API)")
# categories / Quartalszahlen check for delivery reports
for cat in ["quartalszahlen", "dividenden", "erhoehungen", "kuerzungen", "sonderdividenden", "hauptversammlungen", "aktienrueckkaeufe", "alle"]:
    r = requests.get(f"{BASE}/api/company-news", params={"category": cat, "limit": 30, "scope": "all"})
    if r.status_code != 200:
        print(f"category {cat}: {r.status_code} {r.text[:150]}"); continue
    j = r.json(); ts = [i["title"] for i in j["items"]]
    deliveries = [t for t in ts if any(k in t.lower() for k in ["liefert", "auslieferung", "deliver"])]
    print(f"category {cat}: total={j['total']} delivery_like={deliveries[:3]}")
# market news
mc = requests.get(f"{BASE}/api/market-news/categories"); print("market categories", mc.status_code, str(mc.json())[:400])
items = []
for off in range(0, 80, 40):
    j = requests.get(f"{BASE}/api/market-news", params={"limit": 40, "offset": off, "scope": "all"}).json()
    items += j.get("items", [])
print("market keys", list(items[0].keys()) if items else j)
check("market scope=all", items, "all")
for sc in ["current", "archive"]:
    j = requests.get(f"{BASE}/api/market-news", params={"limit": 40, "scope": sc}).json(); check(f"market scope={sc} total={j.get('total')}", j.get("items", []), sc)
ids = [i.get("id") for i in items[:3]]
for i in ids:
    r = requests.get(f"{BASE}/api/market-news/article/{i}"); print("article", i, r.status_code, len(r.text))
print("article bogus", requests.get(f"{BASE}/api/market-news/article/doesnotexist").status_code)
# outbound link check
def head(u):
    try:
        r = requests.get(u, timeout=12, allow_redirects=True, headers={"User-Agent": "Mozilla/5.0"}, stream=True); return u, r.status_code
    except Exception as e:
        return u, type(e).__name__
links = list(all_links)[:80]
with cf.ThreadPoolExecutor(16) as ex:
    res = list(ex.map(head, links))
bad = [(u, s) for u, s in res if not (isinstance(s, int) and s < 400)]
print(f"outbound links checked={len(res)} bad={len(bad)}")
for u, s in bad[:15]: print("  BAD", s, u)
