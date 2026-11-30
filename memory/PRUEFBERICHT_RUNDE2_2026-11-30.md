# Prüfbericht Runde 2 – 30.11.2026 (Vorschau, nicht veröffentlicht)

Sicherungen: pre_round2_2026-11-30.gz (mongodump). Die Wiederherstellung habe ich in eine Test-Datenbank geprüft: 18.758 Dokumente, 114 Collections, 0 Abweichungen, danach wieder gelöscht.
Tests: /app/test_reports/iteration_156.json (16/16 Backend-Tests, UI rund 85 %). Die dort gefundenen Fehler habe ich behoben und gezielt nachgeprüft (siehe unten).
Screenshots: /app/memory/screens/before_*.jpeg und after_*.jpeg (Kunden-Dashboard, Depotübersicht, Depotentwicklung, Dividenden, Admin-Dashboard, Kundenverwaltung, Geldbuchungen, Systemstatus, Mobil).

## 1 Passwortsicherheit
- Hashing jetzt Argon2id. Bestehende bcrypt-Hashes bleiben gültig und werden beim nächsten Login automatisch umgestellt: kein Zugangsverlust, kein Massen-Reset nötig (getestet).
- In der Datenbank liegen keine Klartext-Passwörter (geprüft: alle 30 Konten nur mit Hash).
- Klartext entfernt aus memory/test_credentials.md. Die QA-Passwörter habe ich rotiert; sie liegen nur noch in /root/.qa_credentials.json (außerhalb von Projekt und Git, Rechte 600).
- Alte Passwörter in backend/tests/* und in der Git-Historie sind dadurch ungültig. Die Git-Historie kann ich nicht umschreiben.
- Admins sehen nie Passwörter:
  - Neue Kunden und Recruiting-Zugänge erhalten einen Einladungslink (72 h), kein vorläufiges Passwort mehr.
  - Neu: „Passwort-Reset senden“ in der Kundendetailansicht (Link 1 h gültig).
- Reset-Link: einmalig verwendbar (jetzt atomar), läuft ab, ein neuer Link macht ältere ungültig, danach enden alle Sitzungen (getestet).
- E-Mail-Versand: Der Anbieter lehnt erfundene Testadressen ab („Undeliverable recipient“, 422). Der Versand an echte Adressen ist technisch angebunden, ein Empfang konnte nicht geprüft werden.
- Offengelegt waren:
  - Inhaber-Admin petrowski616@outlook.com: muss vom Inhaber geändert werden, von mir nicht angefasst.
  - QA-Konten: rotiert.
  - Patron/Legacy-Admins: Passwörter beim Start gesperrt.
- Seed-Passwörter (ADMIN_PASSWORD, ADMIN_EXTRAS, TEST_CUSTOMER_PASSWORD) stehen als Umgebungsvariablen in backend/.env (nicht in Git). Sie legen nur fehlende Konten an. Empfehlung: in den Plattform-Secrets pflegen und Werte rotieren.
- Neu: Sicherheitsprotokoll (security_events) für Anmeldungen, Abmeldungen und Passwort-Ereignisse.

## 2 Erträge und Kategorien
- Neue Buchungstypen: interest (Zinsen), coupon (Anleihezinsen), dividend (Dividenden und Sonderdividenden), fee (Gebühren), tax (Steuern).
- Sie zählen als Ertrag oder Aufwand, nicht als Ein- oder Auszahlung (getestet).
- Nur deposit, withdrawal und adjustment gelten als externe Geldflüsse.
- Realisierte Kursgewinne kommen aus den Verkaufsausführungen. Erträge stecken einmal im Cash-Saldo und werden nur ausgewiesen, nicht doppelt addiert.
- Migration: In der Datenbank gibt es keine bisherige „Einzahlung“ mit Zins-, Kupon- oder Dividendenbezug; nichts war umzuklassifizieren, keine Buchung wurde geändert.
- Währungsgewinne: Alle Positionen sind in EUR geführt; Kursumrechnungen stecken im nicht realisierten Ergebnis, kein separater Ausweis.

## 3 Depotentwicklung
- Neue Ansichten: Depotwert (mit gestricheltem eingezahltem Kapital), Performance %, G/V €, Erträge kumuliert, Buch-G/V.
- Neue Kennzahlen: TWR, MWR/XIRR p. a. (ab 30 Tagen), nicht realisiert, realisierte Kursgewinne, Zinsen & Dividenden, Gebühren & Steuern.
- Historische Werte bleiben unverändert. Zwischen 28.10. und 30.11. fehlen Tageswerte, weil der Plattform-Cron nicht lief; sie wurden nicht erfunden.

## 4 Hintergrundprozesse
- Ursache: Die Cron-Tabelle der Vorschau zeigt auf eine alte Vorschau-Adresse (HTTP 404) und wird von der Plattform nicht neu abgeglichen. Das ist ein Plattformfehler, nicht im App-Code.
- Lösung: interner Fallback-Scheduler im Backend.
  - Er liest .emergent/crons.yml und ruft dieselben Endpunkte lokal auf.
  - Eine Mongo-Sperre pro Termin verhindert Doppelläufe. Der Plattform-Cron hat Vorrang, ein Termin, der dort bereits erfolgreich lief, wird übersprungen.
  - Zusätzlicher Prozess market-data-refresh alle 15 Min (Kurse und EUR-Umrechnung).
  - Getestet: alle Termine liefen intern, keine Doppelläufe, nicht authentisierte Aufrufe werden nicht als Lauf gezählt.
- Neu: Admin-Seite „Systemstatus & Aktualisierungen“ mit Prozessen, letztem und nächstem Lauf, Status, Fehlern der letzten 24 h, manuellem Start mit Rückfrage, Datenaktualität, Fehler-, Sicherheits- und Buchungsprotokoll sowie Sicherungen.
- Testplan Live-Umgebung, nach dem Veröffentlichen:
  - Systemstatus öffnen: Die Quelle der Läufe muss „platform“ sein, jeder Termin darf nur einmal laufen.
  - Nach 15 bzw. 30 Min erneut prüfen.
  - Um 22:00 muss portfolio-snapshots einmal gelaufen sein.

## 5 Abhängigkeiten
- Backend: FastAPI 0.165 / Starlette 1.10 (Runde 1), weasyprint 70, soupsieve 4.0, pymongo 4.18.3 + motor 3.7.1, aiohttp 3.14.4, PyJWT 2.14, certifi, dnspython, multidict, pyasn1, brotli, black. python-jose und ecdsa entfernt.
  - PDF-Erzeugung, Uploads und Anmeldung getestet.
  - litellm 1.83 habe ich zurückgenommen, weil es die KI-Bibliothek (OpenAI-Pin) bricht.
- Offen im Backend: litellm (OpenAI-Pin), filelock 4, oauthlib 4 und pillow 13 (jeweils Hauptversionssprung).
- Frontend: axios auf 1.20; ungenutzte puppeteer und formidable entfernt (vorher 21 hohe + 28 mittlere Meldungen, jetzt 1 + 1).
- Offen im Frontend: zod (nur indirekt genutzt, Fix erst in v4) und i18next (mittel, Fix erst in v26).

## 6 Admin
- Systemstatus, Sicherheits-, Fehler-, Buchungsprotokoll und Sicherungsstatus sind neu (Seite oben).
- Bereits vorhanden waren Audit-Log, Kunden, Geldbuchungen, Nachrichten-Pipeline und Datenquellen.
- Das Löschen von Kundenkonten mit Buchungen oder Beständen ist jetzt gesperrt (409), damit Buchungen nachvollziehbar bleiben.
- Eine eigene Zins- und Dividendenverwaltung gibt es nicht. Gebucht wird über die Geldbuchung mit Buchungsart.

## 7 Performance
- Startseite: API-Anfragen 67 → 59 (24 verschiedene); /api/company-news 8 → 4. Laden der Seite ca. 0,4 s.
- Mein Depot: Daten nach ca. 1,2 s sichtbar (Testagent).
- Verbleibende Doppel-Anfragen kommen aus axios-Aufrufen und Komponenten, die mehrfach eingebunden sind.

## Nachträglich behoben (aus iteration_156)
- Cron-Protokoll zählte nicht authentisierte Aufrufe → behoben, Herkunftsangabe nur noch von localhost.
- Gestrichelte Linie und Raster im Diagramm unsichtbar → behoben.
- Ansicht-Tabs auf dem Handy abgeschnitten → behoben.
- Legende in der Ansicht Buch-G/V falsch eingeblendet → behoben.
- Hinweistext in der Kundenverwaltung veraltet → behoben.
- Reset-Token nicht atomar eingelöst → behoben.
- Verwaiste Einladungs-Tokens nach dem Löschen eines Recruiting-Zugangs → behoben.
- Nachprüfung: Screenshots after_* und gezielte API-Prüfungen; kein erneuter vollständiger Testagent-Lauf.

## Verbleibende Einschränkungen
- Das Live-System und dessen Cron-Aufgaben habe ich nicht geprüft.
- Inhaber-Passwort ändern.
- Seed-Passwörter in die Plattform-Secrets verschieben.
- Ältere Testbuchungen (Sept./Okt.) auf den Testkonten sind erhalten (nicht gelöscht, Buchungshistorie).
- Datumsauswahl im Kontoauszug im US-Format.
- Chat-Knopf verdeckt auf dem Handy einen Hinweistext.
