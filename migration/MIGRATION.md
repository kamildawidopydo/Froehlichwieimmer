# Übernahme in ein neues, eigenständiges Projekt (Ziel-Domain: investreel.com)

Stand: 2026-12-01. Das alte Projekt (finance-platform-v2, www.essenceinvest.com) bleibt unverändert.

## Was vorbereitet ist
- Alle Web-Adressen im Code zeigen auf `https://investreel.com`: Kanonische Links, Sitemap, robots.txt, strukturierte Daten, Impressum-Website, Produktinfos, Karriere, E-Mail-Links (Fallback) und erlaubte Rücksprung-Hosts.
- E-Mail-Adressen `…@essenceinvest.com` sind bewusst unverändert. Ein Postfach unter investreel.com ist nicht bekannt; Änderung erst nach Rückmeldung des Inhabers.
- `migration/data.enc`: verschlüsselter Vollexport (MongoDB ohne Sitzungen, Einmal-Links und Sperren, plus alle gespeicherten Dateien). Verschlüsselung AES-256-GCM, Schlüssel per scrypt aus `MIGRATION_PASSPHRASE`.
- Rundlauf geprüft am 2026-12-01: Prüfdatenbank → 19.659 Dokumente / 113 Collections / 76 Dateien, 0 Abweichungen; falsche Passphrase wird abgewiesen. Die Prüfdatenbank wurde danach gelöscht.
- `migration/export_data.py`, `migration/import_data.py`.

## Schritte für den Inhaber
1. Im alten Chat oben „Save to GitHub“ → neues, privates Repository anlegen.
2. In Emergent ein NEUES Projekt aus diesem GitHub-Repository starten (kein Fork).
3. Im neuen Projekt dem Agenten schreiben: „Führe migration/MIGRATION.md Abschnitt ‚Im neuen Projekt‘ aus.“
4. Nach erfolgreichem Import: veröffentlichen und unter Manage Publishing → Domain `investreel.com` verbinden (DNS beim Domain-Anbieter).

## Im neuen Projekt (Agent)
1. Secrets anlegen (über die sichere Eingabekarte, nicht im Chat):
   - `MIGRATION_PASSPHRASE`: dieselbe Passphrase wie beim Export.
   - `CAREER_FILES_KEY`: unbedingt derselbe Wert wie im alten Projekt. Damit sind die Bewerbungsdateien verschlüsselt; ohne ihn sind sie nicht lesbar.
   - `JWT_SECRET`: neuer, zufälliger Wert.
   - `ADMIN_EMAIL`, `EMAIL_FROM_NAME`, `EMAIL_REPLY_TO`, `SENDER_EMAIL`, `PRODUCT_INQUIRY_TO`: nach Vorgabe des Inhabers.
   - `WEBHOOK_CRON_SECRET`: neuer, zufälliger Wert.
   - Datenanbieter-Keys (`ALPHA_VANTAGE_KEY`, `ALPHA_VANTAGE_API_KEY`, `MARKETAUX_KEY`, `TWELVE_DATA_KEY`, `TWELVEDATA_API_KEY`, `UNSPLASH_ACCESS_KEY`) sowie `SENTRY_*`, falls genutzt.
   - E-Mail (`EMERGENT_EMAIL_KEY`) und Dateispeicher (`EMERGENT_LLM_KEY`) sind von Emergent verwaltet.
   - `ADMIN_PASSWORD`, `ADMIN_EXTRAS`, `TEST_CUSTOMER_*` NICHT übernehmen. Die Konten kommen mit dem Import, die Passwort-Hashes bleiben gültig.
2. `CORS_ORIGINS` auf `https://investreel.com,https://www.investreel.com`.
3. Frontend `REACT_APP_SITE_URL` = `https://investreel.com`.
4. Prüflauf: `cd /app/backend && python ../migration/import_data.py`. Zieldatenbank muss 0 Benutzer zeigen.
5. Wiederherstellen: `cd /app/backend && python ../migration/import_data.py --apply` → `count_mismatches` muss `{}` sein.
6. Backend neu starten, Login mit einem bestehenden Admin prüfen und den Systemstatus öffnen.
7. Nach dem Veröffentlichen: Secret `FRONTEND_URL` = `https://investreel.com`, erneut veröffentlichen.
8. Danach `migration/data.enc` aus dem Repository löschen und `MIGRATION_PASSPHRASE` entfernen.

## Hinweise
- Kunden behalten ihre Passwörter. Bestehende Anmeldungen werden nicht übernommen; jeder meldet sich einmal neu an.
- Die Exportdatei ist ein Stichtag-Abzug. Änderungen im alten Projekt nach dem Export werden nicht übertragen.
- Das Inhaber-Admin-Passwort ist offengelegt (siehe Prüfbericht) und muss im neuen Projekt sofort geändert werden.
