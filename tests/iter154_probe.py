import os, json, requests
BASE = "https://invest-portal-180--8qn7tg8i.preview.emergentagent.com"
s = requests.Session()
r = s.post(f"{BASE}/api/auth/login", json={"email": "demo.kunde@kapital-direkt24.de", "password": "KundeDemo2026!"})
print("login", r.status_code, r.text[:200])
sm = s.get(f"{BASE}/api/portfolio/summary").json()
print(json.dumps({k: v for k, v in sm.items() if k != "stocks"}, indent=1))
print("stocks", {k: v for k, v in sm["stocks"].items() if k != "items"})
for it in sm["stocks"]["items"]:
    print("  ", it["symbol"], it["quantity"], it["avg_cost"], it["price"], it["price_basis"], it["market_value"], it["cost_basis"], it["day_change"])
print("calc", round(sm["cash"]["balance"] + sm["stocks"]["market_value"] + sm["bonds"]["market_value"], 2))
pf = s.get(f"{BASE}/api/portfolio/performance").json()
print(json.dumps(pf, indent=1))
sn = s.get(f"{BASE}/api/portfolio/snapshots?range=max").json()
print("snaps", len(sn))
for x in sn:
    print("  ", x.get("snapshot_date"), x.get("total_value"), x.get("bond_value"), x.get("stock_value"), x.get("cash_balance", x.get("cash_value")), x.get("net_flows_cum"), x.get("restated"), x.get("invested"))
print(list(sn[-1].keys()) if sn else None)
