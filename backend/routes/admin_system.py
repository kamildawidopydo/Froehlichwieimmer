"""Admin · Systemstatus & Aktualisierungen (Hintergrundprozesse, Datenaktualität, Fehler, Sicherheit)."""

from __future__ import annotations

import asyncio
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException

from server import db, require_admin
from services.job_scheduler import load_jobs, next_fire, prev_fire, run_job

router = APIRouter(prefix="/api/admin/system", tags=["admin-system"])
BACKUP_DIR = Path("/app/backups")


def _iso(v) -> Optional[str]:
    if isinstance(v, datetime):
        return (v if v.tzinfo else v.replace(tzinfo=timezone.utc)).isoformat()
    return v


def _age_min(v) -> Optional[float]:
    if not isinstance(v, datetime):
        return None
    v = v if v.tzinfo else v.replace(tzinfo=timezone.utc)
    return round((datetime.now(timezone.utc) - v).total_seconds() / 60, 1)


async def _latest(coll: str, field: str, query: Optional[dict] = None):
    doc = await db[coll].find_one(query or {}, {field: 1}, sort=[(field, -1)])
    return (doc or {}).get(field)


async def _freshness() -> list[dict]:
    rows = [
        ("Aktienkurse (Cache)", "stock_prices_cache", "fetched_at", 30),
        ("Unternehmensnachrichten", "company_news", "fetched_at", 60),
        ("Marktnachrichten", "market_news", "fetched_at", 60),
        ("Marktnachrichten (Rohdaten)", "news_raw", "fetched_at", 60),
        ("Finanznachrichten (Artikel)", "news_articles", "published_at", 24 * 60),
        ("Depot-Verlauf (Snapshots)", "portfolio_snapshots", "created_at", 26 * 60),
        ("Dividenden-Daten", "stock_public_dividends_cache", "cached_at", 26 * 60),
        ("Wechselkurse", "forex_rate_cache", "cached_at", 26 * 60),
    ]
    names = set(await db.list_collection_names())
    out = []
    for label, coll, field, max_age in rows:
        if coll not in names:
            out.append({"label": label, "collection": coll, "last": None, "age_min": None, "status": "unknown",
                        "detail": "Keine Daten-Collection vorhanden"})
            continue
        last = await _latest(coll, field)
        age = _age_min(last)
        out.append({"label": label, "collection": coll, "last": _iso(last), "age_min": age, "max_age_min": max_age,
                    "status": "unknown" if age is None else ("ok" if age <= max_age else "stale"),
                    "records": await db[coll].estimated_document_count()})
    return out


@router.get("/status")
async def system_status(_admin: dict = Depends(require_admin)):
    now = datetime.now(timezone.utc)
    jobs = []
    for j in load_jobs():
        last = await db.job_runs.find_one({"job": j["name"]}, sort=[("started_at", -1)])
        last_ok = await db.job_runs.find_one({"job": j["name"], "status": "ok"}, sort=[("started_at", -1)])
        fails_24h = await db.job_runs.count_documents({"job": j["name"], "status": "error", "started_at": {"$gte": now - timedelta(hours=24)}})
        due = prev_fire(j, now)
        overdue = (not last_ok) or (last_ok["started_at"].replace(tzinfo=timezone.utc) if last_ok["started_at"].tzinfo is None else last_ok["started_at"]) < due - timedelta(minutes=5)
        jobs.append({
            "name": j["name"], "description": j.get("description"), "schedule": j["cron"], "internal_only": j["path"] is None,
            "last_run": _iso((last or {}).get("started_at")), "last_status": (last or {}).get("status"),
            "last_source": (last or {}).get("source"), "last_detail": (last or {}).get("detail"),
            "last_http_status": (last or {}).get("http_status"), "last_records": (last or {}).get("records"),
            "last_success": _iso((last_ok or {}).get("started_at")), "next_run": next_fire(j, now).isoformat(),
            "failures_24h": fails_24h,
            "health": "pending" if not last else ("error" if last.get("status") == "error" else ("overdue" if overdue else "ok")),
        })
    errors = [{"job": r["job"], "at": _iso(r["started_at"]), "source": r.get("source"), "http_status": r.get("http_status"),
               "detail": r.get("detail")}
              async for r in db.job_runs.find({"status": "error"}).sort("started_at", -1).limit(25)]
    news = await db.news_update_status.find_one({}, {"_id": 0}) if "news_update_status" in await db.list_collection_names() else None
    backups = sorted(BACKUP_DIR.glob("*.gz"), key=lambda p: p.stat().st_mtime, reverse=True) if BACKUP_DIR.exists() else []
    sec_since = now - timedelta(hours=24)
    security = {
        "failed_logins_24h": await db.security_events.count_documents({"kind": "login_failed", "at": {"$gte": sec_since}}),
        "successful_logins_24h": await db.security_events.count_documents({"kind": "login_success", "at": {"$gte": sec_since}}),
        "locked_identifiers": await db.login_attempts.count_documents({"locked_until": {"$gt": now}}),
        "active_sessions": await db.user_sessions.count_documents({"revoked_at": None, "last_seen": {"$gte": now - timedelta(hours=8)}}),
        "recent": [{"kind": e["kind"], "email": e.get("email"), "ip": e.get("ip"), "at": _iso(e["at"]), "actor": e.get("actor")}
                   async for e in db.security_events.find({}).sort("at", -1).limit(30)],
    }
    bookings = [{"at": _iso(a.get("changed_at")), "admin": a.get("changed_by"), "customer": (a.get("customer") or {}).get("email"),
                 "action": a.get("action"), "amount": (a.get("after") or {}).get("amount"),
                 "before": (a.get("before") or {}).get("balance"), "after": (a.get("after") or {}).get("balance")}
                async for a in db.audit_log.find({"entity_type": "cash_booking"}).sort("seq", -1).limit(15)]
    critical = [j for j in jobs if j["health"] != "ok"]
    emails = {
        "accepted_24h": await db.email_events.count_documents({"status": "accepted", "at": {"$gte": sec_since}}),
        "failed_24h": await db.email_events.count_documents({"status": "failed", "at": {"$gte": sec_since}}),
        "recent": [{"at": _iso(e["at"]), "to": e.get("to"), "subject": e.get("subject"), "status": e.get("status"),
                    "http": e.get("http"), "code": e.get("code") or e.get("message")}
                   async for e in db.email_events.find({}).sort("at", -1).limit(20)],
    }
    return {
        "generated_at": now.isoformat(),
        "overall": "error" if any(j["health"] == "error" for j in jobs) else ("warning" if critical else "ok"),
        "jobs": jobs,
        "freshness": await _freshness(),
        "errors": errors,
        "news_pipeline": {k: _iso(v) for k, v in (news or {}).items()} if news else None,
        "backups": [{"file": p.name, "size_mb": round(p.stat().st_size / 1e6, 2),
                     "at": datetime.fromtimestamp(p.stat().st_mtime, timezone.utc).isoformat()} for p in backups[:10]],
        "security": security,
        "bookings": bookings,
        "emails": emails,
        "scheduler": {"mode": "Plattform-Cron + interner Fallback-Scheduler (Mongo-Lease, keine Doppelläufe)"},
    }


@router.post("/jobs/{name}/run")
async def run_job_now(name: str, admin: dict = Depends(require_admin)):
    job = next((j for j in load_jobs() if j["name"] == name), None)
    if not job:
        raise HTTPException(status_code=404, detail="Unbekannter Prozess")
    running = await db.job_runs.find_one({"job": name, "started_at": {"$gte": datetime.now(timezone.utc) - timedelta(seconds=60)}})
    if running:
        raise HTTPException(status_code=409, detail="Dieser Prozess wurde gerade gestartet – bitte kurz warten.")
    asyncio.create_task(run_job(db, job, source=f"manual:{admin.get('email')}"))
    return {"status": "started", "job": name}



BACKUP_DIR = Path("/app/backend/exports")


def _latest_full_backup() -> Optional[Path]:
    files = sorted(BACKUP_DIR.glob("full_backup_*.zip"))
    return files[-1] if files else None


@router.get("/full-backup")
async def full_backup_info(admin: dict = Depends(require_admin)):
    p = _latest_full_backup()
    if not p:
        return {"available": False}
    sha = p.with_suffix(".zip.sha256")
    return {"available": True, "name": p.name, "size_bytes": p.stat().st_size,
            "created_at": datetime.fromtimestamp(p.stat().st_mtime, timezone.utc).isoformat(),
            "sha256": sha.read_text().split()[0] if sha.exists() else None}


@router.get("/full-backup/download")
async def full_backup_download(admin: dict = Depends(require_admin)):
    from fastapi.responses import FileResponse
    p = _latest_full_backup()
    if not p:
        raise HTTPException(status_code=404, detail="Kein Backup vorhanden")
    from server import log_security_event
    await log_security_event("full_backup_download", admin.get("email"), None, actor=p.name)
    return FileResponse(p, media_type="application/zip", filename=p.name, headers={"Cache-Control": "no-store"})
