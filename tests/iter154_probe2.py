import requests, json
BASE = "https://invest-portal-180--8qn7tg8i.preview.emergentagent.com"
s = requests.Session()
s.post(f"{BASE}/api/auth/login", json={"email": "demo.kunde@kapital-direkt24.de", "password": "KundeDemo2026!"})
d = s.get(f"{BASE}/api/portfolio/statements").json()
print([k for k in d.keys()])
types = {}
for e in d["entries"]:
    types[e["type"]] = types.get(e["type"], 0) + 1
print(types)
for e in d["entries"][-4:]:
    print(e["booked_at"], e["type"], e["direction"], e["amount"], e["description"], e["running_balance"])
for k in d:
    if k not in ("entries",):
        print(k, str(d[k])[:300])
for p in ["/api/news", "/api/company-news", "/api/stocks/GC=F/history", "/api/stocks/SAP/history"]:
    r = requests.get(BASE + p); print(p, r.status_code, r.text[:150])
