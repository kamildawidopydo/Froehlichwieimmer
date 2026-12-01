"""
Interner Fallback-Scheduler für die Plattform-Crons (.emergent/crons.yml).

Hintergrund: In der Vorschau-Umgebung erreichte der Plattform-Cron die App nicht
(veraltete Ziel-URL → HTTP 404). Dieser Scheduler läuft im Backend-Prozess,
liest dieselbe crons.yml und ruft dieselben /api/cron/*-Endpunkte lokal auf.

Schutz vor Doppel-/Parallelläufen:
  * Jeder Aufruf eines /api/cron/*-Endpunkts (Plattform ODER intern) wird in
    `job_runs` protokolliert (Middleware in server.py).
  * Ein fälliger Job wird intern nur gestartet, wenn seit dem letzten geplanten
    Zeitpunkt KEIN Lauf protokolliert wurde (Plattform hat Vorrang).
  * Mongo-Lease `job_locks` verhindert, dass mehrere Prozesse/Pods denselben
    Termin auslösen.
"""

from __future__ import annotations

import asyncio
import logging
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Optional
from zoneinfo import ZoneInfo

import httpx
import yaml
from croniter import croniter

logger = logging.getLogger("job_scheduler")
CRONS_FILE = Path(__file__).resolve().parents[2] / ".emergent" / "crons.yml"
INTERNAL_HEADER = "X-Internal-Scheduler"
LOCAL_BASE = "http://127.0.0.1:8001"
MARKET_WARM_JOB = {"name": "market-data-refresh", "cron": "*/15 * * * *", "path": None,
                   "description": "Kurse & Wechselkurse aller Depot-Positionen aktualisieren (intern)"}


def load_jobs() -> list[dict]:
    try:
        raw = yaml.safe_load(CRONS_FILE.read_text()) or {}
    except Exception:  # noqa: BLE001
        logger.exception("crons.yml nicht lesbar")
        raw = {}
    jobs = []
    for c in raw.get("crons") or []:
        ep = str(c.get("endpoint") or "")
        path = ep.split("{{BASE_URL}}", 1)[-1] if "/api/cron/" in ep else None
        if c.get("name") and c.get("cron") and path:
            jobs.append({"name": c["name"], "cron": c["cron"], "path": path, "tz": c.get("timezone"),
                         "description": c.get("description")})
    jobs.append(MARKET_WARM_JOB)
    return jobs


def _tz(job: dict):
    return ZoneInfo(job["tz"]) if job.get("tz") else timezone.utc


def prev_fire(job: dict, now: datetime) -> datetime:
    return croniter(job["cron"], now.astimezone(_tz(job))).get_prev(datetime).astimezone(timezone.utc)


def next_fire(job: dict, now: datetime) -> datetime:
    return croniter(job["cron"], now.astimezone(_tz(job))).get_next(datetime).astimezone(timezone.utc)


def job_for_path(path: str) -> Optional[str]:
    for j in load_jobs():
        if j.get("path") and path.startswith(j["path"]):
            return j["name"]
    return None


async def record_run(db, job: str, source: str, status: str, started: datetime, duration_ms: int,
                     http_status: Optional[int] = None, detail: Optional[str] = None, records: Optional[int] = None) -> None:
    await db.job_runs.insert_one({"job": job, "source": source, "status": status, "http_status": http_status,
                                  "started_at": started, "duration_ms": duration_ms, "detail": (detail or "")[:500],
                                  "records": records})


MAX_ATTEMPTS = 3
LEASE = timedelta(minutes=4)


async def _acquire(db, job: str, fire: datetime) -> bool:
    """Atomare Mongo-Lease je Termin. Gleicher Termin erneut nur nach Ablauf der Lease
    (fehlgeschlagener Versuch), höchstens MAX_ATTEMPTS-mal."""
    now = datetime.now(timezone.utc)
    res = await db.job_locks.update_one(
        {"_id": job, "fire": {"$lt": fire}},
        {"$set": {"fire": fire, "until": now + LEASE, "holder": os.getpid(), "attempts": 1}},
    )
    if res.modified_count:
        return True
    res = await db.job_locks.update_one(
        {"_id": job, "fire": fire, "until": {"$lt": now}, "attempts": {"$lt": MAX_ATTEMPTS}},
        {"$set": {"until": now + LEASE, "holder": os.getpid()}, "$inc": {"attempts": 1}},
    )
    if res.modified_count:
        return True
    try:
        await db.job_locks.insert_one({"_id": job, "fire": fire, "until": now + LEASE, "holder": os.getpid(), "attempts": 1})
        return True
    except Exception:  # noqa: BLE001 — Dokument existiert, Termin bereits vergeben
        return False


async def warm_market_data(db) -> int:
    """Kurse (inkl. EUR-Umrechnung) aller gehaltenen Aktien + Watchlist-Symbole aktualisieren."""
    from services.stock_price_service import get_quotes
    symbols = set(await db.stock_positions.distinct("symbol", {"is_active": {"$ne": False}}))
    symbols |= set(await db.stock_alerts.distinct("symbol", {"is_active": True}))
    symbols = sorted(s for s in symbols if s)
    if not symbols:
        return 0
    quotes = await get_quotes(db, symbols)
    return sum(1 for q in quotes.values() if q and q.get("price") is not None)


async def run_job(db, job: dict, source: str = "internal") -> dict:
    started = datetime.now(timezone.utc)
    t0 = asyncio.get_event_loop().time()
    if job["path"] is None:
        try:
            n = await warm_market_data(db)
            status, detail, code = "ok", f"{n} Kurse aktualisiert", None
        except Exception as exc:  # noqa: BLE001
            n, status, detail, code = None, "error", str(exc), None
        await record_run(db, job["name"], source, status, started, int((asyncio.get_event_loop().time() - t0) * 1000), code, detail, n)
        return {"status": status, "detail": detail}
    secret = os.environ.get("WEBHOOK_CRON_SECRET", "")
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.post(f"{LOCAL_BASE}{job['path']}", headers={"Authorization": f"Bearer {secret}", INTERNAL_HEADER: source})
        return {"status": "ok" if r.status_code < 400 else "error", "http_status": r.status_code}
    except Exception as exc:  # noqa: BLE001 — Middleware protokolliert keinen Lauf, daher hier
        await record_run(db, job["name"], source, "error", started, int((asyncio.get_event_loop().time() - t0) * 1000), None, str(exc))
        return {"status": "error", "detail": str(exc)}


async def tick(db) -> None:
    if os.environ.get("JOBS_PAUSED") == "1":
        return
    now = datetime.now(timezone.utc)
    for job in load_jobs():
        fire = prev_fire(job, now)
        if now - fire > timedelta(minutes=13):
            continue  # Termin verpasst (z. B. Pod schlief) — nächster regulärer Termin
        ran = await db.job_runs.find_one({"job": job["name"], "status": "ok", "started_at": {"$gte": fire - timedelta(seconds=30)}})
        if ran:
            continue  # Termin bereits erfolgreich ausgeführt (Plattform-Cron, anderer Prozess oder manueller Lauf)
        if now - fire < timedelta(seconds=90):
            continue  # Plattform-Cron Vorrang lassen
        if await _acquire(db, job["name"], fire):
            logger.info("internal scheduler: %s (Termin %s)", job["name"], fire.isoformat())
            asyncio.create_task(run_job(db, job))


async def scheduler_loop(db) -> None:
    await asyncio.sleep(20)
    while True:
        try:
            await tick(db)
        except Exception:  # noqa: BLE001
            logger.exception("internal scheduler tick failed")
        await asyncio.sleep(30)
