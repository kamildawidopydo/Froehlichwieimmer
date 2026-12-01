# CHANGELOG (ab 2026-11-30; ältere Einträge stehen in PRD.md)

## 2026-12-01 – Vollständiges 1:1-Migrations-Backup
- Paket `backend/exports/full_backup_20261201_122419.zip` (ca. 402 MiB), Download unter Admin → Systemstatus (nur für Admins). Bericht: memory/BACKUP_REPORT_2026-12-01.md.
- Baukasten: migration/build_full_backup.py und migration/package/* (README, MIGRATION, install.sh, restore_db.py, migrate.py, pkg_common.py).
- Testwiederherstellung in einer isolierten Datenbank: alle Collections, Indizes, Finanzabgleich und Dateien identisch.
- Neue Schalter JOBS_PAUSED und EMAIL_PAUSED (Migrationsschutz gegen doppelte Prozesse und Mails); neue Admin-Endpunkte /api/admin/system/full-backup(/download).

## 2026-12-01 – Vorbereitung als eigenständiges Projekt (investreel.com)
- Alle Web-Adressen von essenceinvest.com auf investreel.com umgestellt; E-Mail-Adressen @essenceinvest.com unverändert.
- Verschlüsselten Vollexport `migration/data.enc` erstellt: 19.716 Dokumente, 113 Collections, 76 Dateien; Passphrase im Secret MIGRATION_PASSPHRASE. Export- und Importskript sowie Anleitung `migration/MIGRATION.md`. Rundlauf in einer Prüfdatenbank fehlerfrei.

## 2026-11-30 (Runde 3, Abschlussprüfung – nicht abgeschlossen, Guthaben aufgebraucht)
- E-Mail-422: Ursache laut Anbieter „undeliverable_recipient“ bei erfundenen Testadressen. Über die Resend-Testsenke wurden Einladung, Reset, Admin-Reset, Willkommen, Passwortänderung und Dokument mit HTTP 202 angenommen.
- Neu bei E-Mails: Bestätigungsmail „Ihr Passwort wurde geändert“; Einladungsmail mit eigenem Text (gültig 72 h); Protokoll in `email_events` mit Anzeige im Systemstatus; Kontingent- und Abrechnungsfehler des Anbieters ergeben 503.
- Zeitplaner: Wiederholung nach Fehlschlag (max. 3 Versuche, Sperre 4 Min). Getestet: nur eine Instanz startet je Termin, Lauf nach Neustart wieder pünktlich.
- Tages-Snapshot: Eine vollständige Bewertung wird nicht mehr durch eine unvollständige überschrieben.
- Datenlücke: echte Zeitachse und grau markierte Lücke in der Depotentwicklung, Hinweis auch im Dashboard.
- Behoben:
  - Kennzahlen auf „Mein Depot“ auch ohne Snapshots sichtbar
  - eigene 404-Seite
  - Achsenbeschriftungen im Dashboard-Diagramm überlappen nicht mehr
  - Kundenname in den Geldbuchungen
- Testsuite: 6 Suiten, die echte Mails ans Firmenpostfach auslösten, werden standardmäßig nicht mehr ausgeführt (conftest `collect_ignore`).
- Abhängigkeiten aktualisiert: pillow 13, filelock 4.2.1, oauthlib 4.0.1, PyJWT 2.15, dnspython 2.9.2. Im Frontend entfernt: zod, to-ico, jimp (ungenutzt); Dev-Werkzeuge aktualisiert.
- Testdaten aus iteration 157 gelöscht (31 Testkonten und zugehörige Datensätze). Sicherung vorher: `backups/pre_cleanup_iter157_2026-11-30.gz`.
- Offen:
  - Inhaber-Admin-Passwort ist in der Git-Historie, in Testdateien und als Seed-Wert offengelegt → Inhaber muss es ändern.
  - FRONTEND_URL muss beim ersten Veröffentlichen auf die Live-Domain gesetzt werden.
  - Der abschließende vollständige Testlauf nach den Korrekturen fehlt (iteration 158 nicht gelaufen).

## 2026-11-30 (Runde 2) – Passwortsicherheit, Erträge, Verlauf, Scheduler, Systemstatus
- Bericht: memory/PRUEFBERICHT_RUNDE2_2026-11-30.md; Test iteration_156. Screenshots: memory/screens/before_* und after_*.
- Argon2id mit Rehash beim Login; Einladungs- und Reset-Links statt vorläufiger Passwörter; POST /api/admin/users/{id}/password-reset; security_events; QA-Passwörter rotiert → /root/.qa_credentials.json.
- Ledger-Typen interest/coupon/dividend/fee/tax aktiv; Admin-Einzahlung mit booking_type; /performance liefert since_start mit TWR und MWR sowie Erträge (realized); Snapshots enthalten income_cum.
- DepotPerformance: 5 Ansichten, Kapital-Linie, Kennzahlenleiste.
- services/job_scheduler.py (interner Fallback, Mongo-Lease job_locks, job_runs per Middleware), routes/admin_system.py, Seite /admin/system-status.
- Abhängigkeiten aktualisiert (weasyprint 70, pymongo 4.18.3 + motor 3.7.1 u. a.), puppeteer/formidable entfernt, axios 1.20; lib/fetchDedupe.js.
- Löschen von Konten mit Buchungen gesperrt (409).

## 2026-11-30 – Gesamtprüfung und freigegebene Korrekturen
- Bericht: memory/PRUEFBERICHT_2026-11-30.md; Tests iteration_154 und iteration_155.
- Zentrale Depotberechnung services/portfolio_state.py (calc_version 2) mit neuer Route /api/portfolio/performance (MTD/YTD ohne Geldflüsse, einfache Dietz-Methode). Snapshots enthalten restated und net_flows_cum. Frontend-Helfer lib/depotPerformance.js. Der Kontoauszug nutzt jetzt /summary.
- Sitzungen: user_sessions (sid im JWT), Logout widerruft die Sitzung, Passwortwechsel und -reset widerrufen alle, 8 h Inaktivität (Server und AuthContext), Zugang max. 12 h.
- Admin-Geldbuchungen: Prüfdialog, stabiler Idempotenzschlüssel, hash-verkettetes audit_log (entity_type cash_booking, seq, Unique-Index, Kettenkopf audit_chain_heads), /api/admin/portfolio/cash/audit/verify.
- Dividenden: Spalte „Ex-Tag“ mit Markierung „(zuletzt)“. Unternehmensnachrichten: Auslieferungsmeldungen gelten nicht mehr als Quartalszahlen (lang_v 5).
- Kleinere Korrekturen: Ticker mit „=“ und „^“, Link Altersvorsorge, deutsche Orderstatus, Admin-Tabelle mobil.
- Abhängigkeiten: fastapi 0.165.0, starlette 1.10.0, urllib3 2.8.0, pypdf 6.21.4.
- Testdaten bereinigt (nach mongodump-Sicherung).
