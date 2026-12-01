"""Stellt Datenbank, Dateien und (optional) Umgebungsvariablen aus dem Paket im NEUEN Projekt wieder her.

  python restore_db.py check                 Prüfsummen + Entschlüsselung prüfen (ändert nichts)
  python restore_db.py db      [--force]     Datenbank wiederherstellen (bricht ab, wenn Ziel schon Benutzer hat)
  python restore_db.py files                 Dokumente/Medien in den Dateispeicher des neuen Projekts hochladen
  python restore_db.py env  <zielordner>     Original-.env-Dateien zur Ansicht entpacken (nicht committen!)
  python restore_db.py verify                Wiederhergestellte Datenbank gegen MANIFEST.json prüfen
Benötigt: MIGRATION_PASSPHRASE, MONGO_URL, DB_NAME (des neuen Projekts), für files: EMERGENT_LLM_KEY.
"""
import hashlib
import io
import json
import os
import subprocess
import sys
import tarfile
from pathlib import Path

PKG = Path(__file__).resolve().parent
sys.path.insert(0, str(PKG))
from pkg_common import decrypt_bytes, fingerprint_db  # noqa: E402

MANIFEST = json.loads((PKG / "MANIFEST.json").read_text())
SOURCE_DB = MANIFEST["source_db"]


def _pass() -> str:
    return os.environ["MIGRATION_PASSPHRASE"]


def check() -> None:
    bad = []
    for line in (PKG / "SHA256SUMS").read_text().splitlines():
        digest, name = line.split("  ", 1)
        if hashlib.sha256((PKG / name).read_bytes()).hexdigest() != digest:
            bad.append(name)
    for f in (PKG / "data").glob("*.enc"):
        decrypt_bytes(f.read_bytes(), _pass())
    print(json.dumps({"checksum_errors": bad, "decrypt": "ok", "databases": list(MANIFEST["databases"])}, ensure_ascii=False))
    if bad:
        sys.exit(1)


def restore_db(force: bool) -> None:
    from pymongo import MongoClient
    url, target = os.environ["MONGO_URL"], os.environ["DB_NAME"]
    db = MongoClient(url)[target]
    if db.users.estimated_document_count() and not force:
        sys.exit(f"Zieldatenbank {target} enthält bereits Benutzer – Abbruch (mit --force überschreiben).")
    dump = decrypt_bytes((PKG / "data" / f"db_{SOURCE_DB}.enc").read_bytes(), _pass())
    subprocess.run(["mongorestore", f"--uri={url}", "--archive", "--gzip", "--drop",
                    f"--nsFrom={SOURCE_DB}.*", f"--nsTo={target}.*"], input=dump, check=True)
    # Migrationsschutz: Sitzungen und Sperren des alten Systems nicht weiterverwenden.
    db.user_sessions.delete_many({})
    db.job_locks.delete_many({})
    print("Datenbank wiederhergestellt. Sitzungen zurückgesetzt (alle melden sich einmal neu an).")


def restore_files() -> None:
    sys.path.insert(0, "/app/backend")
    from services.emergent_storage import put_object
    tar = tarfile.open(fileobj=io.BytesIO(decrypt_bytes((PKG / "data" / "files.enc").read_bytes(), _pass())))
    index = json.load(tar.extractfile("objects_index.json"))
    for o in index:
        data = tar.extractfile("objects/" + o["path"]).read()
        assert hashlib.sha256(data).hexdigest() == o["sha256"], o["path"]
        put_object(o["path"], data, o["content_type"])
    print(json.dumps({"uploaded": len(index)}))


def restore_env(target: str) -> None:
    tar = tarfile.open(fileobj=io.BytesIO(decrypt_bytes((PKG / "data" / "env.enc").read_bytes(), _pass())))
    tar.extractall(target)
    print(f"Original-.env-Dateien nach {target} entpackt. Werte über die Secrets-Karte übernehmen, Ordner danach löschen.")


def verify() -> None:
    from pymongo import MongoClient
    db = MongoClient(os.environ["MONGO_URL"])[os.environ["DB_NAME"]]
    src, now = MANIFEST["databases"][SOURCE_DB], fingerprint_db(db)
    volatile = {"user_sessions", "job_locks"}
    diff = {c: (v["count"], now["collections"].get(c, {}).get("count")) for c, v in src["collections"].items()
            if c not in volatile and now["collections"].get(c) != v}
    print(json.dumps({"collections_identical": not diff, "diffs": diff,
                      "finance_identical": now["finance"] == src["finance"], "key_counts": now["key_counts"]}, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "check"
    {"check": check, "db": lambda: restore_db("--force" in sys.argv), "files": restore_files,
     "env": lambda: restore_env(sys.argv[2]), "verify": verify}[cmd]()
