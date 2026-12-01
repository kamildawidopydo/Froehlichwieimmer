# Backup-Bericht – full_backup_20261201_122419.zip (01.12.2026)

ZIP-Prüfsumme (SHA-256, nach Aufnahme dieses Berichts): 50787d35963f777baba05b971c0d4ba159e6b6eae5a3c80eebf6417e10a7df96 · Größe ca. 422 MB. Maßgeblich ist der Wert auf der Seite Systemstatus bzw. in der .sha256-Datei. Die Kopie dieses Berichts im ZIP nennt noch den Wert vor seiner Aufnahme (69427b5c…).

## Enthalten und geprüft
| Bereich | Umfang | Prüfung |
|---|---|---|
| Quellcode | 5.458 Dateien (Frontend, Backend, Skripte, Vorlagen, Assets, Schriften, Bilder, PDFs, Tests, lovable_source, legacy_source, memory, .emergent/crons.yml) | Liste in FILES.txt, SHA-256 je Datei |
| Datenbank kapitalmitte | 113 Collections, 20.103 Dokumente inkl. Indizes, IDs, Passwort-Hashes, Audit-Logs | Testwiederherstellung in isolierter Datenbank: Inhalts-Hash jeder Collection identisch, Indizes identisch, danach gelöscht |
| Datenbank test_database | 1 Dokument | mit gesichert |
| Kennzahlen | 30 Benutzerkonten, 92 Kontobuchungen, 7 Aktien- und 6 Anleihepositionen, 38 Aktienorders, 22 Ausführungen, 7 Anleiheausführungen, 24 Auszahlungsanträge, 146 Depot-Tageswerte, 76 Dokumente, 208 Audit-Einträge, 52 Positionskorrekturen | identisch nach Wiederherstellung |
| Finanzabgleich | Summe der Kontobuchungen, Stückzahlen und Nominalwerte je Kunde | identisch nach Wiederherstellung |
| Dokumente und Medien | 76 Dateien aus dem externen Speicher (0 fehlend) | SHA-256 je Datei identisch |
| Umgebungsvariablen | backend/.env, frontend/.env, lovable_source/.env – verschlüsselt; Namen in .env.example | entschlüsselbar |
| Skripte | install.sh, restore_db.py, migrate.py | `check`, `db` und `verify` im entpackten Paket gegen eine isolierte Datenbank erfolgreich; Prüfsummen ok |
| Download | Admin → Systemstatus → Datensicherungen → „ZIP herunterladen“ | über die öffentliche Vorschau-Adresse vollständig geladen, Prüfsumme stimmt |

## Ausdrücklich NICHT im Paket
- **node_modules / Python-Pakete**: werden exakt aus yarn.lock / requirements.txt neu installiert (install.sh).
- **Ältere Sicherungsarchive** (backend/exports, /app/exports, /app/backups) und **Caches**: nicht Teil des laufenden Systems.
- **Plattform-Einstellungen**: Job-ID, Deployment, Domain, von Emergent verwaltete Schlüssel (E-Mail, Dateispeicher, KI). Diese vergibt das neue Projekt selbst.
- **Git-Historie** (.git): nicht enthalten; der aktuelle Stand aller Dateien ist vollständig enthalten.
- **Ein Dateiname geändert**: `lovable_source/.lovable/plan/fr+?hlich-markenbereinigung-2026-10-05.md` enthielt ungültige Zeichen, die ZIP nicht speichern kann. Dafür steht ein Ersatzzeichen im Namen; der Inhalt ist unverändert.
- **Stripe / Zahlungsanbieter**: im System nicht vorhanden, daher nichts zu exportieren.

## Nicht getestet
- `install.sh` (überschreibt /app) ist nur im neuen Projekt ausführbar.
- Datei-Upload in den Speicher eines neuen Projekts (`restore_db.py files`) ist erst dort möglich.

## Schutz vor Doppelungen
- Neue Schalter `JOBS_PAUSED=1` und `EMAIL_PAUSED=1` stoppen im neuen Projekt alle Hintergrundprozesse und E-Mails. `migrate.py` startet nur, wenn beide gesetzt sind.
- Sitzungen und Prozess-Sperren des alten Systems werden beim Import zurückgesetzt.
- Es gibt keine automatischen Zahlungen.

Das bestehende Projekt, seine Datenbank und www.essenceinvest.com wurden nicht verändert.
