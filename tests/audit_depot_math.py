# Audit: Mein-Depot math verification vs backend APIs (read-only)
import os, sys, json, requests
from decimal import Decimal
BASE = os.environ["REACT_APP_BACKEND_URL"].rstrip("/")
creds = {"demo": ("demo.kunde@kapital-direkt24.de", "KundeDemo2026!"), "tester": ("tester@mester.de", "HHHKKK222")}
for who, (e, p) in creds.items():
    s = requests.Session()
    r = s.post(f"{BASE}/api/auth/login", json={"email": e, "password": p}); assert r.status_code == 200, r.text
    summ = s.get(f"{BASE}/api/portfolio/summary").json()
    pos = s.get(f"{BASE}/api/portfolio/stock-positions").json()
    bonds = s.get(f"{BASE}/api/portfolio/bond-positions").json()
    cash = s.get(f"{BASE}/api/portfolio/cash").json()
    st = s.get(f"{BASE}/api/portfolio/statements").json()
    print(f"\n===== {who} =====")
    print("summary:", json.dumps(summ))
    mv = sum(Decimal(str(x["market_value"])) for x in pos if x.get("market_value") is not None)
    cb = sum(Decimal(str(x["cost_basis"])) for x in pos)
    pcb = sum(Decimal(str(x["cost_basis"])) for x in pos if x.get("market_value") is not None)
    bcb = sum(Decimal(str(x.get("cost_basis") or 0)) for x in bonds)
    bval = sum(Decimal(str(x.get("nominal_betrag") or 0)) * Decimal(str(x.get("aktueller_kurs") or 0)) / 100 for x in bonds)
    for x in pos:
        if x.get("price") is not None:
            calc = Decimal(str(x["quantity"])) * Decimal(str(x["price"]))
            if abs(calc - Decimal(str(x["market_value"]))) > Decimal("0.011"):
                print("  MV mismatch", x["symbol"], calc, x["market_value"])
        print(f"  pos {x['symbol']} qty={x['quantity']} avg={x['avg_cost']} cb={x['cost_basis']} px={x.get('price')} cur={x.get('currency')} mv={x.get('market_value')} status={x.get('price_status')}")
    print(f"  calc stocks mv={mv} cost={cb} priced_cost={pcb}; bonds n={len(bonds)} cost={bcb} value@kurs={bval}")
    tv = Decimal(str(summ["cash"]["balance"])) + mv
    print(f"  calc total(cash+stocks)={tv} api total={summ['total_value']} | incl bonds={tv+bval}")
    print(f"  calc P/L={mv-pcb} api={summ['profit_loss']} pct={(mv-pcb)/pcb*100 if pcb else 0}")
    # ledger check
    bal = Decimal("0")
    for en in st.get("entries", []):
        bal += Decimal(en["signed_amount"])
    print(f"  ledger sum={bal} closing={st.get('closing_balance')} cash_balance={cash.get('cash_balance')} entries={st.get('count')} hist={len(cash.get('history', []))}")
    keys = [en.get("idempotency_key") for en in st.get("entries", []) if en.get("idempotency_key")]
    print("  dup idempotency keys:", len(keys) - len(set(keys)))
    types = {}
    for en in st.get("entries", []): types[en["type"]] = types.get(en["type"], 0) + 1
    print("  ledger types:", types)
    for ep in ["orders", "snapshots", "watchlist", "alerts", "quotes?symbols=SAP"]:
        r = s.get(f"{BASE}/api/portfolio/{ep}"); print(f"  GET {ep}: {r.status_code} len={len(r.json()) if r.ok and isinstance(r.json(), list) else r.text[:120]}")
    o = s.get(f"{BASE}/api/portfolio/orders").json()
    print("  order statuses:", {k: sum(1 for x in o if x['status'] == k) for k in set(x['status'] for x in o)})
    print("  pending:", [(x['symbol'], x['limit_price'], x['reserved_cash']) for x in o if x['status'] in ('pending', 'open')])
    print("  reserved total:", sum(Decimal(x['reserved_cash'] or '0') for x in o if x['status'] in ('pending', 'open')), "balance-available=", Decimal(str(summ['cash']['balance'])) - Decimal(str(summ['cash']['available'])))
