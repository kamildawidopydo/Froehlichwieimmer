# MIGRATION.md – Übernahme in ein neues, unabhängiges Emergent-Projekt (investreel.com)

Das bestehende Projekt und die Website **www.essenceinvest.com bleiben unverändert online**. Nichts in diesem Ablauf greift auf das alte Projekt zu.

## A. Neues Projekt anlegen (Inhaber)
1. In Emergent ein **neues Projekt** starten, nicht „Fork“. Damit bekommt es eine eigene Job-ID, eine eigene Datenbank, einen eigenen Dateispeicher, ein eigenes Backend und Frontend sowie ein eigenes Deployment.
2. Das ZIP `full_backup_<STAMP>.zip` im neuen Chat hochladen und schreiben: „Spiele dieses Migrationspaket nach MIGRATION.md ein.“

## B. Im neuen Projekt (Agent)
1. ZIP nach `/app/_import/` entpacken und `sha256sum -c SHA256SUMS` ausführen.
2. Secrets über die sichere Eingabekarte anlegen, nie im Chat:
   - `MIGRATION_PASSPHRASE`: dieselbe wie beim Export.
   - `JOBS_PAUSED=1` und `EMAIL_PAUSED=1` (Migrationsschutz gegen doppelte Hintergrundprozesse und Mails).
   - Werte aus `data/env.enc` (`python restore_db.py env /tmp/envview`, nach Übernahme löschen):
     - **Gleich lassen**: `CAREER_FILES_KEY` (sonst sind die Bewerbungsdateien nicht lesbar), Datenanbieter-Keys (Alpha Vantage, Twelve Data, Marketaux, Unsplash), `SENTRY_*`, `EMAIL_FROM_NAME`, `EMAIL_REPLY_TO`, `SENDER_EMAIL`, `PRODUCT_INQUIRY_TO`, `ADMIN_EMAIL`.
     - **Neu erzeugen**: `JWT_SECRET`, `WEBHOOK_CRON_SECRET`.
     - **Nicht übernehmen**: `MONGO_URL`, `DB_NAME`, `EMERGENT_*` (setzt die Plattform des neuen Projekts) sowie `ADMIN_PASSWORD`, `ADMIN_EXTRAS`, `TEST_CUSTOMER_*` (die Konten kommen mit der Datenbank).
   - `CORS_ORIGINS=https://investreel.com,https://www.investreel.com` sowie die Vorschau-URL des neuen Projekts.
   - Frontend: `REACT_APP_SITE_URL=https://investreel.com`. `REACT_APP_BACKEND_URL` bleibt der Wert des neuen Projekts.
3. `bash install.sh` ausführen, danach Backend und Frontend neu starten.
4. `python migrate.py` ausführen (prüft, stellt Datenbank und Dateien her, gleicht ab). `verify` muss `collections_identical: true` und `finance_identical: true` zeigen.
5. Prüfen: Login Admin und Kunde, Kontostände, Depot, Dokumente öffnen, Systemstatus.
6. Veröffentlichen (eigenes Deployment) und unter Manage Publishing → Domain **investreel.com** verbinden. DNS-Einträge beim Domain-Anbieter setzen.
7. Secret `FRONTEND_URL=https://investreel.com` setzen und erneut veröffentlichen.

## C. Umstellung (Schutz vor Doppelungen)
- Solange beide Systeme dieselben Kunden führen, im neuen Projekt `JOBS_PAUSED=1` und `EMAIL_PAUSED=1` lassen. Sonst erhalten Kunden Kontoauszüge, Alarme und Benachrichtigungen doppelt.
- Buchungen nur in **einem** System erfassen. Zahlungen laufen nicht automatisch (kein Zahlungsanbieter), Auszahlungen werden manuell im Admin gebucht; Idempotenzschlüssel verhindern Doppelbuchungen innerhalb eines Systems.
- Am Umstellungstag: im alten System keine Buchungen mehr, neues Backup erstellen, im neuen Projekt mit `python restore_db.py db --force` einspielen, danach `JOBS_PAUSED=0` und `EMAIL_PAUSED=0`.

## D. Rücksetzung
Das alte Projekt bleibt unverändert. Bei Problemen das neue Projekt einfach nicht veröffentlichen bzw. die Domain wieder trennen; der Datenstand des alten Systems ist nicht betroffen.
