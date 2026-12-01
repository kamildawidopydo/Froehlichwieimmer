"""Verschlüsselter Vollexport (MongoDB + gespeicherte Dateien) für die Übernahme in ein neues, eigenständiges Projekt.

Aufruf:  cd /app/backend && python ../migration/export_data.py
Benötigt: MONGO_URL, DB_NAME, MIGRATION_PASSPHRASE, EMERGENT_LLM_KEY (Dateispeicher).
Ergebnis: /app/migration/data.enc  (AES-256-GCM, Schlüssel per scrypt aus der Passphrase)
"""
import io
import json
import os
import subprocess
import sys
import tarfile
from datetime import datetime, timezone

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))
from dotenv import load_dotenv  # noqa: E402

load_dotenv(os.path.join(os.path.dirname(__file__), "..", "backend", ".env"))

from cryptography.hazmat.primitives.ciphers.aead import AESGCM  # noqa: E402
from cryptography.hazmat.primitives.kdf.scrypt import Scrypt  # noqa: E402
from pymongo import MongoClient  # noqa: E402

OUT = os.path.join(os.path.dirname(__file__), "data.enc")
# Sitzungen, Einmal-Links und Sperren gehören nicht ins neue Projekt.
EXCLUDE = ["user_sessions", "password_reset_tokens", "job_locks", "login_attempts"]


def main() -> None:
    passphrase = os.environ["MIGRATION_PASSPHRASE"]
    if len(passphrase) < 12:
        sys.exit("MIGRATION_PASSPHRASE muss mindestens 12 Zeichen haben.")
    mongo_url, db_name = os.environ["MONGO_URL"], os.environ["DB_NAME"]

    cmd = ["mongodump", f"--uri={mongo_url}", f"--db={db_name}", "--archive", "--gzip"]
    cmd += [f"--excludeCollection={c}" for c in EXCLUDE]
    dump = subprocess.run(cmd, check=True, capture_output=True).stdout

    db = MongoClient(mongo_url)[db_name]
    from services.emergent_storage import get_object
    files, missing = [], []
    for f in db.storage_files.find({"storage_path": {"$exists": True}}, {"storage_path": 1}):
        try:
            data, ctype = get_object(f["storage_path"])
            files.append((f["storage_path"], data, ctype))
        except Exception as e:  # noqa: BLE001
            missing.append({"path": f["storage_path"], "error": str(e)[:120]})

    counts = {c: db[c].count_documents({}) for c in db.list_collection_names() if c not in EXCLUDE}
    manifest = {
        "created_at": datetime.now(timezone.utc).isoformat(),
        "source_db": db_name,
        "collections": counts,
        "documents_total": sum(counts.values()),
        "files": [{"path": p, "content_type": t, "size": len(d)} for p, d, t in files],
        "files_missing": missing,
        "excluded_collections": EXCLUDE,
    }

    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w") as tar:
        def add(name: str, data: bytes) -> None:
            info = tarfile.TarInfo(name)
            info.size = len(data)
            tar.addfile(info, io.BytesIO(data))
        add("manifest.json", json.dumps(manifest, ensure_ascii=False, indent=1).encode())
        add("mongo.archive.gz", dump)
        for p, d, _ in files:
            add("files/" + p, d)

    salt, nonce = os.urandom(16), os.urandom(12)
    key = Scrypt(salt=salt, length=32, n=2**15, r=8, p=1).derive(passphrase.encode())
    enc = AESGCM(key).encrypt(nonce, buf.getvalue(), b"migration-v1")
    with open(OUT, "wb") as fh:
        fh.write(b"MIG1" + salt + nonce + enc)
    print(json.dumps({"out": OUT, "bytes": os.path.getsize(OUT), "documents": manifest["documents_total"],
                      "collections": len(counts), "files": len(files), "files_missing": len(missing)}))


if __name__ == "__main__":
    main()
