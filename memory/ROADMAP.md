# ROADMAP (Stand 2026-11-30, nach Runde 2)

## P0
- Veröffentlichung dieses Projekts mit einer NEUEN, eigenen Domain. Das alte Projekt behält seine Domain unverändert. Nach dem ersten Veröffentlichen: neue Domain in den Deployment-Einstellungen dieses Projekts hinzufügen, DNS beim Anbieter setzen, FRONTEND_URL = neue Domain.
- Nach der Freigabe zum Veröffentlichen: Live-Testplan für die Crons ausführen (Systemstatus: Quelle „platform“, ein Lauf je Termin).
- Inhaber-Admin-Passwort ändern; Seed-Passwörter (ADMIN_PASSWORD, ADMIN_EXTRAS, TEST_CUSTOMER_PASSWORD) in die Plattform-Secrets verschieben und rotieren.

## P1
- Hauptversionssprünge prüfen: pillow 13, oauthlib 4, filelock 4, i18next 26, zod 4; litellm erst nach einem Update der KI-Bibliothek.
- Verbleibende Doppel-Anfragen (axios) zusammenfassen.
- 404-Seite statt Weiterleitung auf „/“.

## P2
- Deutsche Datumsauswahl im Kontoauszug; Chat-Knopf auf dem Handy nicht über Inhalten.
- CSRF/SameSite-Härtung, Avatar-Abfrage über die ID absichern.
