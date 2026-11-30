# Prüfbericht Gesamtsystem – 30.11.2026 (Vorschau-Umgebung)

Umfang: Frontend (121 öffentliche Routen, ca. 30 Detailseiten mit Parametern, 54 Admin-Seiten), Backend (rund 240 Endpunkte), MongoDB (112 Collections), 8 geplante Hintergrundaufgaben, Sicherheitsprüfung (nur lesend), Abhängigkeiten.
Geprüft: rund 230 Funktionen und Routen im Erst-Audit, dazu 32 automatisierte Backend-Tests (iteration_154: 20, iteration_155: 12, alle bestanden) und End-to-End-Prüfungen als Besucher, Kunde und Admin bei 360 bis 2560 px.
Testberichte: /app/test_reports/iteration_154.json und iteration_155.json. Datensicherungen: /app/backups/pre_audit_2026-11-30.gz und pre_fixes_2026-11-30.gz (mongodump).
Nichts wurde veröffentlicht. Echte Kundendaten wurden weder gelöscht noch geändert. Alle Testbuchungen liefen auf Testkonten und wurden wieder entfernt.

## Gefundene Fehler: 44 (Kritisch 3 · Hoch 8 · Mittel 13 · Niedrig 14 · Datenaltlasten 6)

### Kritisch – alle behoben
| # | Fehler | Ursache | Behebung | Vorher → Nachher (Testkonto demo.kunde) |
|---|---|---|---|---|
| K1 | Anleihen flossen mit 0 € in Depotwert und Verlauf ein | services/portfolio_state.py las die Felder nominal_betrag/aktueller_kurs; gespeichert sind nominal_amount/average_purchase_price_pct | Neue zentrale Berechnung (calc_version 2) mit allen Feldvarianten | Anleihen 0 € → 1.080 € |
| K2 | Vier verschiedene Gesamtwerte | Backend, Frontend und Kontoauszug rechneten mit eigenen Regeln. Der Kontoauszug bewertete zum Kaufkurs, das Backend ließ unbepreiste Positionen weg | Eine Regel überall: Admin-Bewertung → Live-Kurs → Einstand (gekennzeichnet). Der Kontoauszug nutzt /api/portfolio/summary | 8.658 / 11.162 / 11.257 / 8.700 € → 11.396 € auf allen Seiten |
| K3 | Jahresperformance +24 % trotz Verlust | Heutiger Wert (mit IPO und Anleihen) minus erster Snapshot (ohne beides); Ein- und Auszahlungen zählten als Gewinn | Ein-/Auszahlungen und Korrekturen werden herausgerechnet (einfache Dietz-Methode); Alt-Snapshots werden bei der Ausgabe auf die neue Basis gehoben (Kennzeichen „restated“), gespeichert bleibt alles unverändert | +24,00 % → −1,49 % (−170 €) |

### Hoch
| # | Fehler | Status |
|---|---|---|
| H1 | Anmeldung blieb nach Abmelden bis zu 30 Tage gültig | Behoben: serverseitige Sitzungen (user_sessions). Logout beendet die Sitzung, ein Passwortwechsel oder -reset beendet alle Sitzungen. Getestet: altes Token → 401 |
| H2 | Keine Abmeldung bei Inaktivität, Token 24 h gültig | Behoben: Abmeldung nach 8 h ohne Aktivität (Server und Browser), absolute Obergrenze 12 h |
| H3 | Geldbuchungen im Admin ohne Änderungsprotokoll | Behoben: hash-verketteter Protokolleintrag mit Admin, Zeitpunkt, Kunde, Betrag sowie Saldo vor und nach der Buchung. Prüfroute /api/admin/portfolio/cash/audit/verify erkennt Änderungen und entfernte Einträge |
| H4 | Spalte „Nächstes Ex“ zeigte vergangene Termine | Behoben: Spalte heißt „Ex-Tag“, vergangene Termine sind mit „(zuletzt)“ markiert |
| H5 | Automatische Aufgaben in der VORSCHAU erreichen die App nicht (HTTP 404) | OFFEN, Plattformseite: Der Vorschau-Cron zeigt auf eine alte Vorschau-Adresse und läuft stündlich statt alle 15 Min. Der Abgleich durch die Plattform schlägt fehl. Nachrichten aktualisieren sich in der Vorschau deshalb nur beim Serverstart. Die Live-Umgebung wurde nicht geprüft |
| H6 | /news/nachrichten leer | OFFEN, Folge von H5 (Zusammenfassungen werden in der Vorschau seit 19.11. nicht erzeugt) |
| H7 | Echte Admin- und Kundenpasswörter im Klartext in der Datei memory/test_credentials.md; Inhaber-Admin-Passwort hat nur 9 Zeichen | OFFEN: Passwort-Rotation braucht Ihre Entscheidung |
| H8 | Dividenden-Kategorien (Erhöhung, Kürzung, Sonder, HV, Rückkauf) leer | Kein Programmfehler: Die angebundenen offiziellen Quellen haben aktuell keine solchen Meldungen. Der Leer-Hinweis wird korrekt angezeigt |

### Mittel
M1 VW-Auslieferungsmeldung lief unter „Quartalszahlen“ (behoben: Regel für Auslieferungen ohne Ergebniszahlen) · M2 Tagesveränderung im Backend immer 0 (behoben) · M3 zwei verschiedene G/V-Prozentwerte (behoben, einheitliche Basis = gesamter Einstand) · M4 börsennotierte IPO-Werte uneinheitlich zugeordnet (behoben) · M5 Rohstoffcharts GC=F/PL=F 404 (behoben) · M6 toter Link /finanzwissen/altersvorsorge (behoben → /strategie/altersvorsorge) · M7 Admin-Buchung ohne Bestätigung, neuer Idempotenzschlüssel pro Klick (behoben: Prüfdialog mit Kunde, Art, Betrag und Zweck; ein Schlüssel pro Formular) · M8 Starlette-Sicherheitslücke (behoben: FastAPI 0.165.0 / Starlette 1.10.0, dazu urllib3 2.8.0 und pypdf 6.21.4) · M9 Admin-Guthabentabelle auf Handy und Tablet abgeschnitten (behoben) · M10 Dashboard 1M ohne Wert (behoben) · M11 Hash-Kette bei gleichzeitigen Buchungen (behoben, getestet mit 5 parallelen Buchungen) · M12 Unbekannte Adressen leiten auf „/“ statt auf eine 404-Seite (offen) · M13 Startseite: 66 Anfragen, davon 31 verschiedene (offen, Optimierung).

### Niedrig
Behoben: englische Orderstatus im Kontoauszug · Doppel-Hinweis bei Doppelbuchung · Schließen-Knopf ohne Beschriftung · toter Code in der Korrekturbuchung · Anzeigename „HackerAttempt“.
Offen (rein optisch oder Komfort): Tabellenköpfe der Dividendentabelle nicht klickbar · Promo-Hinweis verdeckt die Dividendenfilter · Achsenbeschriftungen überlappen · CSV-Export enthält interne Spalten · Datumsauswahl im US-Format · doppelte Titel bei Bundeswertpapier-Meldungen · zwei 401-Konsolenmeldungen bei Besuchern · IPO-Tabelle im Dashboard zeigt keine zum Einstand bewerteten IPOs · Escape schließt das Verlaufsfenster nicht.

### Datenaltlasten (Testkonten) – bereinigt nach Sicherung
3 Test-Orders (251 € reserviert → freigegeben) · Fehlerdatensatz „compensation_required“ (232,10 € abgebucht, ohne Stückzuteilung → als Korrektur gutgeschrieben, Status „compensated“) · 1 verwaiste Test-Order · 104 Verlaufseinträge gelöschter Testkonten · 16 Auszugs-Versandprotokolle von example.com-Testkonten · 2 Test-Benachrichtigungen · Anzeigename korrigiert. Prüfung danach: keine weiteren verwaisten Datensätze.

## Sicherheit – Bewertung: gut mit offenen Punkten
Geprüft und in Ordnung: Admin-Schutz aller /api/admin-Routen, Datentrennung zwischen Kunden (fremde Dokumente, Orders, Auszüge → 404/403), Schutz vor NoSQL-Injection (Suchbegriffe werden escaped), Bereinigung von Nachrichten-HTML, CORS, Cron-Schutz per Token, Sperre nach 5 Fehlversuchen.
Behoben: Sitzungsende bei Logout und Passwortwechsel, Inaktivitäts-Abmeldung, Starlette-Lücke.
Offen: H7 · weitere Bibliotheken mit Meldungen (weasyprint 70, soupsieve, python-jose: Hauptversions- oder Bibliothekswechsel nötig) · Härtung: CSRF-Prüfung ohne Origin/Referer, SameSite=None-Cookies, Abfrage von Avataren über die Nutzer-ID, Markdown-Links im Admin-Editor ohne Schema-Prüfung.

## Performance – Bewertung: befriedigend
Startseite unter 0,5 s bis DOMContentLoaded, Mein Depot rund 6 s bis alle Daten geladen sind; doppelte API-Aufrufe auf der Startseite (M13).

## Benutzerfreundlichkeit – Bewertung: gut
Kein horizontales Scrollen von 360 bis 2560 px auf Startseite, Nachrichten, Depot und Dashboard; das mobile Menü funktioniert.

## Hinweise zur neuen Berechnung
- Kursverlauf (Wertkurve) zeigt den echten Depotwert inkl. Ein-/Auszahlungen; Performance-Zahlen und %-Kurven sind bereinigt.
- Historische Snapshots werden mit dem heutigen Bestand nachbewertet (für zwischenzeitlich verkaufte Positionen nicht exakt; gekennzeichnet).
- Zinsgutschriften aus dem Admin werden technisch als „Einzahlung“ gebucht und zählen daher nicht als Ertrag (Änderung der Buchungstypen braucht Freigabe).
- Festgeld-/Tagesgeldverträge (derzeit 0 vorhanden) werden nur im Browser mit Zinsen bewertet, nicht in der Server-Zusammenfassung.
- Alle Nutzer müssen sich nach der nächsten Veröffentlichung einmal neu anmelden.

## Nicht prüfbar
Live-System und dessen Cron-Aufgaben (keine Veröffentlichung, kein Zugriff) · Passwort-Reset per E-Mail-Link (Vorschau versendet nicht zustellbare Mails) · erwartete/erhaltene Dividenden im Depot (keine Dividendenbuchungen vorhanden) · EUR/USD im Depot (alle Testpositionen in EUR; Umrechnungscode geprüft) · automatische Datensicherung/Wiederherstellung der Plattform.
Verbleibende Reste: 1 Test-PDF im Objektspeicher (keine Löschfunktion); 3 ältere Buchungen „TEST_iter70 Einzahlung“ (27.10.) auf tester@mester.de stammen nicht aus dieser Prüfung und wurden nicht angefasst.
