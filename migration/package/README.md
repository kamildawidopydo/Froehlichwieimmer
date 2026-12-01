# Migrationspaket – HX.FM / Kapitalmitte Finanzportal

Dieses ZIP enthält das gesamte System als 1:1-Kopie zur Übernahme in ein **neues, unabhängiges** Emergent-Projekt.

## Inhalt
| Pfad | Inhalt |
|---|---|
| `source/` | Kompletter Original-Quellcode: Frontend (React), Backend (FastAPI), Skripte, Vorlagen, Assets, Schriften, Bilder, PDFs, Tests, Cron-Konfiguration `.emergent/crons.yml`, `requirements.txt`, `package.json`, `yarn.lock` |
| `data/db_<name>.enc` | Verschlüsselte, vollständige MongoDB-Sicherung je Datenbank: alle Collections, Datensätze, Indizes, IDs, Passwort-Hashes, Audit-Logs |
| `data/files.enc` | Verschlüsselte Kundendokumente und Medien aus dem externen Dateispeicher, mit SHA-256 je Datei |
| `data/env.enc` | Verschlüsselte Original-Umgebungsvariablen (`.env`-Dateien) |
| `.env.example` | Alle Variablennamen ohne Werte |
| `install.sh` | Installiert Quellcode und exakte Abhängigkeiten |
| `restore_db.py` | Prüfung, Datenbank-, Datei- und Env-Wiederherstellung, Abgleich |
| `migrate.py` | Kompletter Übernahme-Durchlauf mit Migrationsschutz |
| `MIGRATION.md` | Schritt-für-Schritt-Anleitung inkl. Deployment und Domain investreel.com |
| `MANIFEST.json` | Anzahl und Inhalts-Hash je Collection, Indizes, Finanz-Abgleich je Kunde, Dateiliste, nicht enthaltene Bestandteile |
| `FILES.txt` | Liste aller Quellcode-Dateien |
| `VERIFY.json` | Ergebnis der Testwiederherstellung in einer isolierten Datenbank |
| `SHA256SUMS` | Prüfsummen aller Paketdateien |

## Verschlüsselung
AES-256-GCM. Der Schlüssel wird per scrypt aus Ihrer `MIGRATION_PASSPHRASE` abgeleitet; ohne sie lassen sich die Daten nicht öffnen. Die Passphrase ist nicht im Paket enthalten.

## Technische Kurzbeschreibung
- **Frontend**: React (CRA + craco, Tailwind, shadcn/ui, Recharts, visx), Einstieg `source/frontend/src/App.js`; Seiten unter `src/pages`, Komponenten unter `src/components`, Rechenlogik unter `src/lib`.
- **Backend**: FastAPI `source/backend/server.py` mit Routern `source/backend/routes/*` und Diensten `source/backend/services/*`. Alle API-Pfade beginnen mit `/api`.
  - Portfolio- und Renditeberechnung: `services/portfolio_state.py`
  - Geldbuchungen: `services/cash_service.py`
  - Tages-Snapshots: `services/portfolio_snapshot_service.py`
  - Zeitplaner: `services/job_scheduler.py`
- **Datenbank**: MongoDB (`MONGO_URL`, `DB_NAME`).
- **Anmeldung**: Eigene Session-Anmeldung mit Argon2id-Hashes (bcrypt wird beim Login automatisch umgestellt), serverseitige Sitzungen, Rollen admin / user / recruiting.
- **Integrationen**:
  - von Emergent verwaltet: E-Mail (Resend), Dateispeicher, KI-Schlüssel
  - Kurs- und Nachrichtendaten: Alpha Vantage, Twelve Data, Marketaux, Yahoo, RSS
  - Bilder: Unsplash
  - Fehlerprotokoll: Sentry
  - Zahlungsanbieter wie Stripe sind **nicht** eingebunden; Ein- und Auszahlungen laufen als Admin-Buchungen mit Bestätigung, Idempotenz und Audit-Kette.
- **Hintergrundprozesse**: `.emergent/crons.yml` plus interner Fallback-Zeitplaner; Pause per `JOBS_PAUSED=1`, E-Mail-Pause per `EMAIL_PAUSED=1`.
