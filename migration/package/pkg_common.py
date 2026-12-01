"""Gemeinsame Funktionen: Verschlüsselung (AES-256-GCM + scrypt) und Datenbank-Fingerabdruck."""
import hashlib
import os
from collections import defaultdict

from bson import BSON
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.scrypt import Scrypt

MAGIC, AAD = b"MIG2", b"full-backup-v2"


def _key(passphrase: str, salt: bytes) -> bytes:
    return Scrypt(salt=salt, length=32, n=2**15, r=8, p=1).derive(passphrase.encode())


def encrypt_bytes(data: bytes, passphrase: str) -> bytes:
    salt, nonce = os.urandom(16), os.urandom(12)
    return MAGIC + salt + nonce + AESGCM(_key(passphrase, salt)).encrypt(nonce, data, AAD)


def decrypt_bytes(blob: bytes, passphrase: str) -> bytes:
    if blob[:4] != MAGIC:
        raise ValueError("Unbekanntes Dateiformat")
    salt, nonce = blob[4:20], blob[20:32]
    try:
        return AESGCM(_key(passphrase, salt)).decrypt(nonce, blob[32:], AAD)
    except Exception as e:  # noqa: BLE001
        raise ValueError("Entschlüsselung fehlgeschlagen: falsche Passphrase oder beschädigte Datei") from e


def _num(v) -> float:
    try:
        return round(float(v or 0), 2)
    except (TypeError, ValueError):
        return 0.0


def fingerprint_db(db) -> dict:
    """Anzahl + Inhalts-Hash je Collection, Indizes und Finanz-Abgleich je Kunde."""
    cols, idx = {}, {}
    for c in sorted(db.list_collection_names()):
        h, n = hashlib.sha256(), 0
        for d in db[c].find({}, sort=[("_id", 1)]):
            h.update(BSON.encode(d))
            n += 1
        cols[c] = {"count": n, "sha256": h.hexdigest()}
        idx[c] = sorted(str(sorted(v.items())) for v in db[c].index_information().values())
    fin = defaultdict(lambda: {"cash_sum": 0.0, "cash_entries": 0, "stock_qty": 0.0, "bond_nominal": 0.0})
    for e in db.cash_ledger.find({}, {"user_id": 1, "amount": 1}):
        k = str(e.get("user_id"))
        fin[k]["cash_sum"] = round(fin[k]["cash_sum"] + _num(e.get("amount")), 2)
        fin[k]["cash_entries"] += 1
    for p in db.stock_positions.find({}, {"user_id": 1, "quantity": 1}):
        fin[str(p.get("user_id"))]["stock_qty"] += _num(p.get("quantity"))
    for p in db.bond_positions.find({}, {"user_id": 1, "nominal": 1, "nominal_amount": 1}):
        fin[str(p.get("user_id"))]["bond_nominal"] += _num(p.get("nominal") or p.get("nominal_amount"))
    key = {c: cols.get(c, {}).get("count", 0) for c in (
        "users", "cash_ledger", "stock_positions", "bond_positions", "stock_orders", "order_executions",
        "bond_executions", "payout_requests", "portfolio_snapshots", "storage_files", "audit_log", "position_adjustments")}
    return {"collections": cols, "indexes": idx, "finance": dict(sorted(fin.items())),
            "key_counts": key, "documents_total": sum(v["count"] for v in cols.values())}
