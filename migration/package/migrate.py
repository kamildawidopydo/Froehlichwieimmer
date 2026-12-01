"""Komplette Übernahme im NEUEN Emergent-Projekt in einem Durchlauf.

  cd /app/full_backup_<STAMP> && python migrate.py
Ablauf: Prüfsummen → Datenbank → Dateien → Abgleich. Hintergrundprozesse und E-Mails bleiben pausiert,
bis JOBS_PAUSED / EMAIL_PAUSED im neuen Projekt bewusst auf 0 gesetzt werden (Schutz vor Doppelläufen/-mails).
"""
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))


def step(*args: str) -> None:
    print("→", " ".join(args), flush=True)
    subprocess.run([sys.executable, os.path.join(HERE, "restore_db.py"), *args], check=True)


if __name__ == "__main__":
    if os.environ.get("JOBS_PAUSED") != "1" or os.environ.get("EMAIL_PAUSED") != "1":
        sys.exit("Bitte zuerst JOBS_PAUSED=1 und EMAIL_PAUSED=1 im neuen Projekt setzen (Migrationsschutz).")
    step("check")
    step("db", *(["--force"] if "--force" in sys.argv else []))
    step("files")
    step("verify")
    print("Fertig. Backend neu starten, Logins und Kontostände prüfen, erst danach JOBS_PAUSED/EMAIL_PAUSED auf 0.")
