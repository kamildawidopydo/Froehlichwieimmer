"""Stellt den verschlüsselten Vollexport (data.enc) im NEUEN Projekt wieder her.

Aufruf:  cd /app/backend && python ../migration/import_data.py            (Prüflauf, ändert nichts)
         cd /app/backend && python ../migration/import_data.py --apply    (Wiederherstellung)
Benötigt: MONGO_URL, DB_NAME des neuen Projekts, MIGRATION_PASSPHRASE, EMERGENT_LLM_KEY.
Bricht ab, wenn die Zieldatenbank bereits Benutzer enthält (Schutz vor Überschreiben), außer mit --force.
"""
import io
import json
import os
import subprocess
import sys
import tarfile

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))
from dotenv import load_dotenv  # noqa: E402

load_dotenv(os.path.join(os.path.dirname(__file__), "..", "backend", ".env"))

from cryptography.hazmat.primitives.ciphers.aead import AESGCM  # noqa: E402
from cryptography.hazmat.primitives.kdf.scrypt import Scrypt  # noqa: E402
from pymongo import MongoClient  # noqa: E402

SRC = os.path.join(os.path.dirname(__file__), "data.enc")


def decrypt(passphrase: str) -> tarfile.TarFile:
    raw = open(SRC, "rb").read()
    if raw[:4] != b"MIG1":
        sys.exit("Unbekanntes Dateiformat.")
    salt, nonce, enc = raw[4:20], raw[20:32], raw[32:]
    key = Scrypt(salt=salt, length=32, n=2**15, r=8, p=1).derive(passphrase.encode())
    try:
        plain = AESGCM(key).decrypt(nonce, enc, b"migration-v1")
    except Exception:  # noqa: BLE001
        sys.exit("Entschlüsselung fehlgeschlagen: falsche Passphrase oder beschädigte Datei.")
    return tarfile.open(fileobj=io.BytesIO(plain), mode="r")


def main() -> None:
    apply, force = "--apply" in sys.argv, "--force" in sys.argv
    tar = decrypt(os.environ["MIGRATION_PASSPHRASE"])
    manifest = json.load(tar.extractfile("manifest.json"))
    mongo_url, db_name = os.environ["MONGO_URL"], os.environ["DB_NAME"]
    db = MongoClient(mongo_url)[db_name]
    existing = db.users.count_documents({}) if "users" in db.list_collection_names() else 0
    print(json.dumps({"export_from": manifest["created_at"], "source_db": manifest["source_db"],
                      "documents": manifest["documents_total"], "files": len(manifest["files"]),
                      "target_db": db_name, "target_users_now": existing, "apply": apply}, ensure_ascii=False))
    if not apply:
        print("Prüflauf ok. Zum Wiederherstellen mit --apply erneut ausführen.")
        return
    if existing and not force:
        sys.exit("Zieldatenbank enthält bereits Benutzer. Abbruch (mit --force überschreiben).")

    dump = tar.extractfile("mongo.archive.gz").read()
    cmd = ["mongorestore", f"--uri={mongo_url}", "--archive", "--gzip", "--drop",
           f"--nsFrom={manifest['source_db']}.*", f"--nsTo={db_name}.*"]
    subprocess.run(cmd, input=dump, check=True)

    from services.emergent_storage import put_object
    up = 0
    for f in manifest["files"]:
        put_object(f["path"], tar.extractfile("files/" + f["path"]).read(), f["content_type"])
        up += 1

    bad = {c: (n, db[c].count_documents({})) for c, n in manifest["collections"].items() if db[c].count_documents({}) != n}
    print(json.dumps({"restored_documents": sum(db[c].count_documents({}) for c in manifest["collections"]),
                      "files_uploaded": up, "count_mismatches": bad}, ensure_ascii=False))


if __name__ == "__main__":
    main()
