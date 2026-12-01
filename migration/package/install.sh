#!/usr/bin/env bash
# Installiert den Original-Quellcode 1:1 im NEUEN Emergent-Projekt (Pfad /app) und die exakten Abhängigkeiten.
# Aufruf: bash install.sh   (im entpackten Ordner full_backup_<STAMP>)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"

echo "1/4 Prüfsummen"
(cd "$HERE" && sha256sum -c --quiet SHA256SUMS)

echo "2/4 Quellcode nach /app kopieren (.env-Dateien des neuen Projekts bleiben erhalten)"
for f in /app/backend/.env /app/frontend/.env; do [ -f "$f" ] && cp "$f" "$f.keep"; done
rsync -a --exclude '.git' "$HERE/source/" /app/
for f in /app/backend/.env /app/frontend/.env; do [ -f "$f.keep" ] && mv "$f.keep" "$f"; done

echo "3/4 Python-Abhängigkeiten (exakte Versionen aus requirements.txt)"
pip install -q -r /app/backend/requirements.txt --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/

echo "4/4 Frontend-Abhängigkeiten (exakt aus yarn.lock)"
(cd /app/frontend && yarn install --frozen-lockfile)

echo "Fertig. Weiter mit MIGRATION.md Schritt 'Secrets' und danach: python $HERE/migrate.py"
