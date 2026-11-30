import requests, re
B = "https://invest-portal-180--8qn7tg8i.preview.emergentagent.com"
seen = 0; bad = []
for topic in ["quartalszahlen", None]:
    params = {"limit": 30}
    if topic: params["topic"] = topic
    r = requests.get(B + "/api/company-news", params=params)
    items = r.json().get("items", [])
    print("topic", topic, r.status_code, len(items), list(r.json().keys()))
    for it in items:
        t = (it.get("title") or "")
        if "quartalszahlen" in (it.get("topics") or []) and re.search(r"liefert\b.*\baus\b|auslieferung", t.lower()):
            bad.append(t)
        if "VW" in t or "Volkswagen" in t:
            print("  VW:", it.get("topics"), t[:120])
print("bad", bad)
for p in ["/", "/themen/ruhestand-vorsorge", "/strategie/altersvorsorge", "/news/nachrichten", "/api/stocks/GC=F/history"]:
    r = requests.get(B + p); print(p, r.status_code, len(r.text))
