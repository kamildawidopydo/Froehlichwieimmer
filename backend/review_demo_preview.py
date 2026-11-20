"""100 Musterkommentare für die technische Vorschau – getrennt gespeichert, nie öffentlich."""

from __future__ import annotations

import random
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

DEMO_LABEL = "Demo – nicht veröffentlicht"
BATCH = "preview_100"

THEMES: Dict[str, tuple] = {
    "Persönliche Betreuung": (["persoenliche-betreuung"], [
        "Mein Ansprechpartner kennt meine Situation inzwischen sehr genau.",
        "Ich habe nicht das Gefühl, eine Nummer zu sein.",
        "Bei jedem Termin wurde an das letzte Gespräch angeknüpft.",
        "Die Betreuung fühlt sich persönlich und nicht standardisiert an.",
    ]),
    "Freundliche Beratung": (["beratung"], [
        "Die Beratung war freundlich und ohne jeden Verkaufsdruck.",
        "Alle Fragen wurden geduldig beantwortet, auch die einfachen.",
        "Das Gespräch war angenehm und auf Augenhöhe.",
        "Ich wurde herzlich empfangen und fühlte mich gut aufgehoben.",
    ]),
    "Vertrauen": (["vertrauen"], [
        "Mit der Zeit ist echtes Vertrauen entstanden.",
        "Empfehlungen wurden immer nachvollziehbar begründet.",
        "Ich hatte nie das Gefühl, dass etwas verschwiegen wird.",
        "Auch Risiken wurden offen angesprochen.",
    ]),
    "Erreichbarkeit": (["erreichbarkeit"], [
        "Rückrufe kamen meist noch am selben Tag.",
        "Per E-Mail bekomme ich zuverlässig schnelle Antworten.",
        "Auch kurzfristige Termine waren möglich.",
        "Wenn es eilig war, hat sich jemand Zeit genommen.",
    ]),
    "Transparenz": (["transparenz"], [
        "Kosten und Gebühren wurden von Anfang an klar aufgeschlüsselt.",
        "Ich weiß genau, wofür ich was bezahle.",
        "Die Unterlagen waren übersichtlich und vollständig.",
        "Vor- und Nachteile wurden offen gegenübergestellt.",
    ]),
    "Kundenservice": (["service"], [
        "Der Service bei Änderungen am Vertrag war unkompliziert.",
        "Formalitäten wurden mir weitgehend abgenommen.",
        "Unterlagen kamen schnell und vollständig.",
        "Ein Problem mit einer Überweisung wurde zügig geklärt.",
    ]),
    "Verständliche Erklärungen": (["beratung", "transparenz"], [
        "Fachbegriffe wurden verständlich erklärt.",
        "Ich habe zum ersten Mal verstanden, wie mein Depot aufgebaut ist.",
        "Die Erklärungen waren klar und ohne Fachchinesisch.",
        "Komplexe Themen wurden anschaulich mit Beispielen erläutert.",
    ]),
    "Investmentinformationen": (["investmentuebersicht"], [
        "Die Depotübersicht ist klar und gut lesbar.",
        "Ich sehe jederzeit, wie sich meine Anlagen entwickeln.",
        "Die regelmäßigen Auswertungen helfen mir bei Entscheidungen.",
        "Die Aufteilung meines Vermögens ist übersichtlich dargestellt.",
    ]),
    "Langfristige Zusammenarbeit": (["langfristigkeit"], [
        "Wir arbeiten seit Jahren zusammen und das bleibt so.",
        "Die Strategie wurde über die Jahre sinnvoll angepasst.",
        "Auch in schwierigen Marktphasen wurde ruhig beraten.",
        "Die jährlichen Gespräche sind für mich fester Bestandteil geworden.",
    ]),
    "Digitale Abwicklung": (["service"], [
        "Die digitale Unterschrift hat alles sehr beschleunigt.",
        "Unterlagen konnte ich bequem online hochladen.",
        "Der Videotermin war technisch problemlos.",
        "Die Online-Abwicklung hat mir viele Wege erspart.",
    ]),
}
OPENERS = ["", "Kurz gesagt: ", "Insgesamt positiv. ", "Ich bin zufrieden. ", "Rückblickend: ", "Mein Eindruck: ",
           "Nach mehreren Terminen kann ich sagen: ", "Ehrliche Rückmeldung: ", "Was mir aufgefallen ist: "]
CLOSERS = ["", " Gerne wieder.", " Klare Empfehlung.", " An einer Stelle hätte ich mir etwas mehr Tempo gewünscht.",
           " Insgesamt stimmig.", " Ich fühle mich gut beraten.", " Die Terminfindung hat einmal etwas länger gedauert, sonst alles bestens.",
           " Für mich genau das, was ich von einer Beratung erwarte."]
RESPONSES = ["[Demo-Antwort] Vielen Dank für Ihre Rückmeldung.", "[Demo-Antwort] Danke für Ihr Vertrauen.", None, None]


def generate(batch: str = BATCH, per_theme: int = 10, seed: int = 20261120, avoid: set | None = None) -> List[Dict[str, Any]]:
    rnd = random.Random(seed)
    names = list(THEMES)
    now = datetime.now(timezone.utc)
    seen, docs = set(avoid or ()), []
    total = per_theme * len(names)
    while len(docs) < total:
        main = names[len(docs) % len(names)]
        second = rnd.choice([n for n in names if n != main]) if rnd.random() < 0.45 else None
        topics, pool = THEMES[main]
        parts = rnd.sample(pool, rnd.choice([1, 2, 3, 4]))
        if second:
            parts.append(rnd.choice(THEMES[second][1]))
            topics = topics + [t for t in THEMES[second][0] if t not in topics]
        text = "[Musterkommentar] " + (rnd.choice(OPENERS) + " ".join(parts) + rnd.choice(CLOSERS)).strip()
        if text in seen:
            continue
        seen.add(text)
        created = now - timedelta(days=rnd.randint(3, 700), hours=rnd.randint(0, 23))
        resp = rnd.choice(RESPONSES)
        docs.append({
            "display_name": DEMO_LABEL, "first_name": "Demo", "last_name": "", "email": "",
            "rating": rnd.choice([5, 5, 5, 4, 4, 3]), "text": text, "status": "approved",
            "is_demo": True, "is_verified": False, "is_featured": False, "topics": topics, "demo_batch": batch,
            "demo_label": DEMO_LABEL, "demo_theme": main, "created_at": created,
            "admin_response": resp, "responded_at": created + timedelta(days=1) if resp else None,
        })
    return docs
