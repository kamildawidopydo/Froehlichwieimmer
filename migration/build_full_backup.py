"""Erstellt das vollständige, verschlüsselte 1:1-Migrationspaket (ZIP) und prüft es per Test-Wiederherstellung.

Aufruf:  cd /app/backend && python ../migration/build_full_backup.py
Benötigt: MONGO_URL, DB_NAME, MIGRATION_PASSPHRASE, EMERGENT_LLM_KEY (Dateispeicher)
Ergebnis: /app/backend/exports/full_backup_<STAMP>.zip (+ .sha256). Download: Admin → Systemstatus.
Verändert keine bestehenden Daten; die Testwiederherstellung läuft in einer eigenen, danach gelöschten Datenbank.
"""
import hashlib
import io
import json
import os
import shutil
import subprocess
import sys
import tarfile
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path("/app")
sys.path.insert(0, str(ROOT / "backend"))
sys.path.insert(0, str(ROOT / "migration" / "package"))
from dotenv import load_dotenv  # noqa: E402

load_dotenv(ROOT / "backend" / ".env")

from bson import BSON  # noqa: E402
from pymongo import MongoClient  # noqa: E402

from pkg_common import decrypt_bytes, encrypt_bytes, fingerprint_db  # noqa: E402

EXPORT_DIR = ROOT / "backend" / "exports"
SKIP_SOURCE = ("migration/data.enc",)
ENV_FILES = ["backend/.env", "frontend/.env", "lovable_source/.env"]


def sh(*cmd: str, **kw) -> bytes:
    return subprocess.run(cmd, check=True, capture_output=True, **kw).stdout


def source_files() -> list[tuple[bytes, str]]:
    """(Original-Pfad als Bytes, Name im Paket). Ungültige UTF-8-Bytes im Dateinamen werden durch „�“ ersetzt."""
    raw = sh("git", "-C", str(ROOT), "ls-files", "-z").split(b"\0")
    raw += sh("git", "-C", str(ROOT), "ls-files", "-z", "--others", "--exclude-standard").split(b"\0")
    raw += [b"memory/test_credentials.md", b".emergent/crons.yml", b".emergent/emergent.yml"]
    out = {}
    for b in raw:
        name = b.decode("utf-8", "replace")
        if b and os.path.isfile(os.path.join(b"/app", b)) and name not in SKIP_SOURCE:
            out[name] = b
    return [(out[k], k) for k in sorted(out)]


def env_example(path: Path) -> str:
    lines = [f"# Vorlage zu {path.relative_to(ROOT)} – Werte NICHT committen; echte Werte liegen verschlüsselt in data/env.enc"]
    for raw in path.read_text().splitlines():
        if "=" in raw and not raw.lstrip().startswith("#"):
            lines.append(raw.split("=", 1)[0].strip() + "=")
    return "\n".join(lines) + "\n"


def main() -> None:
    passphrase = os.environ["MIGRATION_PASSPHRASE"]
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    work = Path(f"/tmp/fullbk_{stamp}")
    pkg = work / f"full_backup_{stamp}"
    (pkg / "source").mkdir(parents=True)
    (pkg / "data").mkdir()
    mongo_url, db_name = os.environ["MONGO_URL"], os.environ["DB_NAME"]
    client = MongoClient(mongo_url)

    # 1 Quellcode 1:1
    files = source_files()
    for raw, f in files:
        dst = pkg / "source" / f
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(os.path.join(b"/app", raw), dst)
    renamed = [f for raw, f in files if raw.decode("utf-8", "replace") != raw.decode("utf-8", "surrogateescape")]

    # 2 Datenbanken (alle Nicht-System-Datenbanken, inkl. Indizes)
    dbs = [d for d in client.list_database_names() if d not in ("admin", "config", "local")]
    db_meta = {}
    for d in dbs:
        dump = sh("mongodump", f"--uri={mongo_url}", f"--db={d}", "--archive", "--gzip")
        (pkg / "data" / f"db_{d}.enc").write_bytes(encrypt_bytes(dump, passphrase))
        db_meta[d] = fingerprint_db(client[d])

    # 3 Dateien aus dem externen Speicher + lokale Upload-/Musterordner
    from services.emergent_storage import get_object
    buf, missing, stored = io.BytesIO(), [], []
    with tarfile.open(fileobj=buf, mode="w") as tar:
        for f in client[db_name].storage_files.find({"storage_path": {"$exists": True}}, {"storage_path": 1, "content_type": 1}):
            try:
                data, ctype = get_object(f["storage_path"])
            except Exception as e:  # noqa: BLE001
                missing.append({"path": f["storage_path"], "error": str(e)[:160]})
                continue
            info = tarfile.TarInfo("objects/" + f["storage_path"])
            info.size = len(data)
            tar.addfile(info, io.BytesIO(data))
            stored.append({"path": f["storage_path"], "content_type": ctype, "size": len(data),
                           "sha256": hashlib.sha256(data).hexdigest()})
        meta = json.dumps(stored, ensure_ascii=False).encode()
        info = tarfile.TarInfo("objects_index.json")
        info.size = len(meta)
        tar.addfile(info, io.BytesIO(meta))
    (pkg / "data" / "files.enc").write_bytes(encrypt_bytes(buf.getvalue(), passphrase))

    # 4 Umgebungsvariablen (verschlüsselt) + .env.example
    envbuf = io.BytesIO()
    with tarfile.open(fileobj=envbuf, mode="w") as tar:
        for e in ENV_FILES:
            if (ROOT / e).exists():
                tar.add(ROOT / e, arcname=e)
    (pkg / "data" / "env.enc").write_bytes(encrypt_bytes(envbuf.getvalue(), passphrase))
    (pkg / ".env.example").write_text("".join(env_example(ROOT / e) + "\n" for e in ENV_FILES if (ROOT / e).exists()))

    # 5 Dokumentation + Skripte
    for name in ("README.md", "MIGRATION.md", "install.sh", "restore_db.py", "migrate.py", "pkg_common.py"):
        shutil.copy2(ROOT / "migration" / "package" / name, pkg / name)

    # 6 Manifest
    manifest = {
        "stamp": stamp, "created_at": datetime.now(timezone.utc).isoformat(), "source_db": db_name,
        "source_files": len(files), "source_files_renamed_invalid_utf8": renamed, "databases": db_meta,
        "storage_objects": len(stored), "storage_objects_missing": missing,
        "env_files": [e for e in ENV_FILES if (ROOT / e).exists()],
        "not_included": {
            "node_modules / Python-Pakete": "werden per install.sh aus yarn.lock / requirements.txt exakt neu installiert",
            "backend/exports, /app/exports, /app/backups": "ältere Sicherungsarchive, nicht Teil des laufenden Systems",
            "Caches (.ruff_cache, __pycache__, build)": "werden neu erzeugt",
            "Plattform-Einstellungen (Job-ID, Deployment, Domain, Plattform-Secrets)": "gehören zur Emergent-Plattform, nicht zum Projekt",
        },
    }
    (pkg / "MANIFEST.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1))
    (pkg / "FILES.txt").write_text("\n".join(f for _, f in files) + "\n")

    # 7 Prüfsummen über alle Paketdateien
    sums = []
    for p in sorted(pkg.rglob("*")):
        if p.is_file() and p.name != "SHA256SUMS":
            sums.append(f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.relative_to(pkg)}")
    (pkg / "SHA256SUMS").write_text("\n".join(sums) + "\n")

    # 8 Testwiederherstellung in isolierter Datenbank
    test_db = f"restoretest_{stamp}"
    try:
        dump = decrypt_bytes((pkg / "data" / f"db_{db_name}.enc").read_bytes(), passphrase)
        subprocess.run(["mongorestore", f"--uri={mongo_url}", "--archive", "--gzip",
                        f"--nsFrom={db_name}.*", f"--nsTo={test_db}.*"], input=dump, check=True, capture_output=True)
        restored = fingerprint_db(client[test_db])
        diff = {c: {"source": v, "restored": restored["collections"].get(c)}
                for c, v in db_meta[db_name]["collections"].items() if restored["collections"].get(c) != v}
        fin_ok = restored["finance"] == db_meta[db_name]["finance"]
        idx_ok = restored["indexes"] == db_meta[db_name]["indexes"]
        files_tar = tarfile.open(fileobj=io.BytesIO(decrypt_bytes((pkg / "data" / "files.enc").read_bytes(), passphrase)))
        files_ok = all(hashlib.sha256(files_tar.extractfile("objects/" + s["path"]).read()).hexdigest() == s["sha256"] for s in stored)
    finally:
        client.drop_database(test_db)
    verify = {"collections_identical": not diff, "collection_diffs": diff, "finance_identical": fin_ok,
              "indexes_identical": idx_ok, "files_identical": files_ok, "test_db_dropped": test_db not in client.list_database_names()}
    (pkg / "VERIFY.json").write_text(json.dumps(verify, ensure_ascii=False, indent=1))
    with open(pkg / "SHA256SUMS", "a") as fh:
        fh.write(f"{hashlib.sha256((pkg / 'VERIFY.json').read_bytes()).hexdigest()}  VERIFY.json\n")

    # 9 ZIP
    EXPORT_DIR.mkdir(exist_ok=True)
    zpath = EXPORT_DIR / f"full_backup_{stamp}.zip"
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED, compresslevel=6, strict_timestamps=False) as z:
        for p in sorted(pkg.rglob("*")):
            if p.is_file():
                z.write(p, p.relative_to(work))
    zsha = hashlib.sha256(zpath.read_bytes()).hexdigest()
    zpath.with_suffix(".zip.sha256").write_text(f"{zsha}  {zpath.name}\n")
    shutil.rmtree(work)
    print(json.dumps({"zip": str(zpath), "bytes": zpath.stat().st_size, "sha256": zsha, "source_files": len(files),
                      "databases": {d: m["documents_total"] for d, m in db_meta.items()},
                      "storage_objects": len(stored), "missing_objects": len(missing), "verify": verify}, ensure_ascii=False))


if __name__ == "__main__":
    main()
