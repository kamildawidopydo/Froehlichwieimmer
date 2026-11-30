# CHANGELOG (ab 2026-11-30; ältere Einträge stehen in PRD.md)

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
