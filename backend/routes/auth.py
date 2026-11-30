"""Auth-Routen — extrahiert aus server.py (Session 78.0).

Behavior 1:1 identisch zu den bisherigen `@api.post("/auth/...")`-Decorators.
Shared state (db, JWT-Helper, Cookie-Helper, Pydantic-Modelle) wird aus
server.py via top-level import bezogen. Der Import ist sicher, weil dieses
Modul erst am Ende von server.py via `from routes import auth as _auth_routes`
geladen wird — zu diesem Zeitpunkt sind alle Namen in server.py bereits
definiert.

Keine neuen Auth-Features, kein neues Cookie-Verhalten, keine neuen
Response-Shapes. Reiner Struktur-Refactor.
"""
from __future__ import annotations

import ipaddress

import asyncio
import hashlib
import logging
import secrets
from datetime import datetime, timedelta, timezone
from html import escape as html_escape

import jwt
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field


def _hash_reset_token(raw: str) -> str:
    """SHA-256 Hash für Reset-Tokens. Tokens sind bereits 32-Byte high-entropy
    aus `secrets.token_urlsafe(32)` — SHA-256 (nicht bcrypt) ist adäquat und
    schnell. Plaintext-Token gelangt NIEMALS in die Datenbank.
    """
    return hashlib.sha256((raw or "").encode("utf-8")).hexdigest()

# Alle Helper aus server.py — server.py ist beim Import dieses Moduls bereits
# vollständig geladen (routes-Import steht am Ende von server.py).
from server import (
    db,
    hash_password,
    verify_password,
    create_access_token,
    start_session,
    log_security_event,
    password_needs_rehash,
    revoke_sessions,
    token_from_request,
    validate_session,
    set_auth_cookies,
    clear_auth_cookies,
    public_user,
    get_current_user,
    check_lockout,
    record_failed_login,
    clear_login_attempts,
    _as_aware,
    JWT_SECRET,
    JWT_ALGORITHM,
    ACCESS_TOKEN_MINUTES,
    RegisterInput,
    LoginInput,
    UpdateMeInput,
    ForgotInput,
    ResetInput,
    _client_ip,
)

IP_MAX_ATTEMPTS = 20


def _is_internal_ip(ip: str) -> bool:
    try:
        addr = ipaddress.ip_address(ip)
    except ValueError:
        return True
    return addr.is_private or addr.is_loopback or addr.is_link_local

logger = logging.getLogger(__name__)

_BG_TASKS: set = set()
_SITE_HOSTS = ("essenceinvest.com", ".emergent.host", ".preview.emergentagent.com")


def _site_base(request: Request) -> str:
    origin = (request.headers.get("origin") or "").rstrip("/")
    host = origin.split("://")[-1]
    if origin.startswith("https://") and any(host == h.lstrip(".") or host.endswith(h) for h in _SITE_HOSTS):
        return origin
    return "https://essenceinvest.com"


def reset_email_html(name: str, link: str, purpose: str = "reset") -> str:
    greet = f"Guten Tag {html_escape(name)}," if name else "Guten Tag,"
    if purpose == "invite":
        title, intro, cta = ("Ihr Kundenkonto ist eingerichtet",
                             "für Sie wurde ein Kundenkonto angelegt. Legen Sie über den Knopf Ihr persönliches Passwort fest:",
                             "Passwort festlegen")
        note = "Der Link ist 72 Stunden gültig und kann nur einmal verwendet werden. Danach können Sie jederzeit über „Passwort vergessen“ einen neuen Link anfordern."
    else:
        title, intro, cta = ("Passwort zurücksetzen",
                             "Sie haben angefordert, das Passwort für Ihr Kundenkonto zurückzusetzen. Klicken Sie auf den Knopf, um ein neues Passwort festzulegen:",
                             "Neues Passwort festlegen")
        note = "Der Link ist 1 Stunde gültig und kann nur einmal verwendet werden. Wenn Sie das nicht angefordert haben, können Sie diese E-Mail ignorieren – Ihr Passwort bleibt unverändert."
    return f"""
    <div style="font-family:'Helvetica Neue',Arial,sans-serif;max-width:600px;margin:0 auto;color:#0B1F33;">
      <div style="background:#0A2540;padding:24px;"><h1 style="color:#fff;font-size:18px;margin:0;">{title}</h1></div>
      <div style="padding:24px;background:#fff;">
        <p style="font-size:14px;">{greet}</p>
        <p style="font-size:14px;">{intro}</p>
        <p style="margin:24px 0;"><a href="{link}" style="background:#1F4D3A;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none;font-size:14px;">{cta}</a></p>
        <p style="font-size:13px;color:#6B7C93;">{note}</p>
        <p style="font-size:12px;color:#8894a6;margin-top:28px;line-height:1.5;">HX Capital GmbH · Neuer Wall 54 · 20354 Hamburg<br>Amtsgericht Hamburg · Geschäftsführer: Benjamin Tanaphop Goj</p>
      </div>
    </div>
    """

router = APIRouter(prefix="/api", tags=["auth"])

# Session 82.104a — Inline Rate-Limit (slowapi-Decorator bricht Pydantic
# ForwardRef auf typed Bodies). In-memory Map per IP, gleiche Pattern wie
# `_review_rate_limit` und `_UPLOAD_RL`.
import time as _time_mod
from collections import defaultdict as _defaultdict
_AUTH_RL: dict = _defaultdict(lambda: _defaultdict(list))  # {rule: {ip: [timestamps]}}

def _rl_check(request: Request, rule_key: str, max_hits: int, window_s: int = 60) -> None:
    from routes.formular_access import _client_ip
    ip = _client_ip(request)
    now = _time_mod.time()
    hist = [t for t in _AUTH_RL[rule_key][ip] if t > now - window_s]
    if len(hist) >= max_hits:
        raise HTTPException(status_code=429, detail="Zu viele Anfragen. Bitte kurz warten.")
    hist.append(now)
    _AUTH_RL[rule_key][ip] = hist
    if len(_AUTH_RL[rule_key]) > 500:
        _AUTH_RL[rule_key].clear()


@router.post("/auth/register")
async def register(request: Request, payload: RegisterInput, response: Response):
    _rl_check(request, "register", 5)
    email = payload.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=409, detail="E-Mail ist bereits registriert.")
    doc = {
        "email": email,
        "password_hash": hash_password(payload.password),
        "name": payload.name or "",
        "first_name": (payload.first_name or "").strip() or None,
        "last_name": (payload.last_name or "").strip() or None,
        "country": (payload.country or "").strip() or None,
        "phone": (payload.phone or "").strip() or None,
        "role": "user",
        "avatar_url": None,
        "created_at": datetime.now(timezone.utc),
    }
    result = await db.users.insert_one(doc)
    doc["_id"] = result.inserted_id
    await start_session(response, str(result.inserted_id), email)
    from services.customer_mails import render, send_later
    full = " ".join(x for x in [doc.get("first_name"), doc.get("last_name")] if x) or doc.get("name") or ""
    send_later(email, "Willkommen bei der HX Capital GmbH", render(
        f"Herzlich willkommen{', ' + full if full else ''}",
        "Ihr Kundenkonto ist eingerichtet und ab sofort aktiv.",
        [("E-Mail", email), ("Eröffnet am", datetime.now(timezone.utc).strftime("%d.%m.%Y"))],
        "Zum Kundenbereich", "/login",
        steps=["Persönliche Angaben vervollständigen", "Sparangebote vergleichen", "Anlage beantragen"],
    ))
    return public_user(doc)


@router.post("/auth/login")
async def login(payload: LoginInput, request: Request, response: Response):
    email = payload.email.lower().strip()
    # Per-email lockout (5) plus a looser per-IP limit (20) against credential stuffing.
    identifier = f"email:{email}"
    ip = _client_ip(request)
    # Internal/proxy addresses are shared by many users; only public client IPs get a counter.
    ip_identifier = None if _is_internal_ip(ip) else f"ip:{ip}"
    if ip_identifier:
        await check_lockout(ip_identifier, IP_MAX_ATTEMPTS)
    await check_lockout(identifier)
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user.get("password_hash") or ""):
        await record_failed_login(identifier)
        if ip_identifier:
            await record_failed_login(ip_identifier, IP_MAX_ATTEMPTS)
        await log_security_event("login_failed", email, request)
        raise HTTPException(status_code=401, detail="Ungültige Anmeldedaten.")
    await clear_login_attempts(identifier)
    if password_needs_rehash(user["password_hash"]):
        # Transparente Umstellung bcrypt → Argon2id beim nächsten erfolgreichen Login.
        await db.users.update_one({"_id": user["_id"]}, {"$set": {"password_hash": hash_password(payload.password),
                                                             "password_algo": "argon2id"}})
    await start_session(response, str(user["_id"]), email)
    await log_security_event("login_success", email, request, user_id=user["_id"])
    return public_user(user)


@router.post("/auth/logout")
async def logout(request: Request, response: Response, user: dict = Depends(get_current_user)):
    payload = jwt.decode(token_from_request(request), JWT_SECRET, algorithms=[JWT_ALGORITHM])
    await revoke_sessions(user["id"], "logout", payload.get("sid"))
    await log_security_event("logout", user.get("email"), request, user_id=user["id"])
    clear_auth_cookies(response)
    return {"status": "ok"}


@router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    # Session 81.05 — enrich `/api/auth/me` mit Onboarding-Feldern aus Mongo,
    # damit AuthContext den Redirect zu /onboarding auf Basis der FastAPI-Identität
    # steuern kann (nicht mehr auf Supabase-Profil angewiesen).
    doc = await db.users.find_one({"_id": ObjectId(user["id"])}) if user.get("id") else None
    enriched = dict(user)
    if doc:
        for k in ("first_name", "last_name", "phone", "country",
                  "street", "house_number", "address_addition",
                  "postal_code", "city",
                  "notification_prefs", "email_digest_enabled",
                  "onboarding_completed_steps", "onboarding_completed"):
            if k in doc:
                enriched[k] = doc[k]
        if doc.get("role") == "recruiting" and doc.get("must_change_password"):
            enriched["must_change_password"] = True
    return enriched


@router.patch("/auth/me")
async def update_me(payload: UpdateMeInput, user: dict = Depends(get_current_user)):
    update = {k: v for k, v in payload.model_dump(exclude_unset=True).items() if v is not None}
    if not update:
        return user
    await db.users.update_one({"_id": ObjectId(user["id"])}, {"$set": update})
    doc = await db.users.find_one({"_id": ObjectId(user["id"])})
    return public_user(doc)


@router.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        sub = payload.get("sub")
        if not sub or not ObjectId.is_valid(sub):
            raise HTTPException(status_code=401, detail="Invalid token subject")
        user = await db.users.find_one({"_id": ObjectId(sub)})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        await validate_session(payload.get("sid"), user, touch=False)
        access = create_access_token(str(user["_id"]), user["email"], payload["sid"])
        response.set_cookie(
            "access_token", access,
            httponly=True, secure=True, samesite="none",
            max_age=ACCESS_TOKEN_MINUTES * 60, path="/",
        )
        return {"status": "ok"}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")


@router.post("/auth/forgot-password")
async def forgot_password(request: Request, payload: ForgotInput):
    _rl_check(request, "forgot_password", 3)
    """Session 82.88 — Token wird ausschließlich als SHA-256-Hash in Mongo
    abgelegt. Response identisch für existierende/unbekannte E-Mails
    (kein User-Enumeration-Leak).
    """
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if user:
        await issue_password_link(request, user, purpose="reset")
    return {"status": "ok"}


async def issue_password_link(request: Request, user: dict, purpose: str = "reset", actor=None) -> None:
    """Einmal-Link (nur SHA-256-Hash gespeichert). reset: 1 h gültig, invite: 72 h.
    Ältere offene Links desselben Nutzers werden ungültig."""
    email = user["email"]
    now = datetime.now(timezone.utc)
    await db.password_reset_tokens.update_many({"user_id": user["_id"], "used": False},
                                               {"$set": {"used": True, "used_at": now, "superseded": True}})
    raw_token = secrets.token_urlsafe(32)
    await db.password_reset_tokens.insert_one({
        "token_hash": _hash_reset_token(raw_token),
        "user_id": user["_id"],
        "used": False,
        "purpose": purpose,
        "issued_by": actor,
        "expires_at": now + timedelta(hours=72 if purpose == "invite" else 1),
        "created_at": now,
    })
    logger.info("password_link purpose=%s email_domain=%s", purpose, email.split("@")[-1])
    await log_security_event(f"password_{purpose}_requested", email, request, user_id=user["_id"], actor=actor)
    from server import _send_email_via_emergent
    link = f"{_site_base(request)}/reset-password?token={raw_token}"
    subject = ("Ihr Kundenkonto — Passwort festlegen" if purpose == "invite" else "Passwort zurücksetzen — HX Capital GmbH")

    async def _send_reset() -> None:
        try:
            await _send_email_via_emergent(to=email, subject=subject, html=reset_email_html(user.get("name") or "", link, purpose))
        except Exception as exc:
            logger.warning("password_link email failed: %s", exc)

    task = asyncio.create_task(_send_reset())
    _BG_TASKS.add(task)
    task.add_done_callback(_BG_TASKS.discard)


@router.post("/auth/reset-password")
async def reset_password(request: Request, payload: ResetInput):
    _rl_check(request, "reset_password", 5)
    """Session 82.88 — Verifiziert Token per Hash-Vergleich, Single-Use,
    Ablaufprüfung. Nach Erfolg wird der Token invalidiert (used=True) und der
    User erhält aktualisierten Password-Hash + Reset-Metadaten.
    """
    if not payload.token or not isinstance(payload.token, str):
        raise HTTPException(status_code=400, detail="Ungültiger Token.")
    token_hash = _hash_reset_token(payload.token)
    rec = await db.password_reset_tokens.find_one({"token_hash": token_hash})
    if not rec:
        raise HTTPException(status_code=400, detail="Ungültiger Token.")
    if rec.get("used"):
        raise HTTPException(status_code=400, detail="Token bereits verwendet.")
    if _as_aware(rec["expires_at"]) < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Token abgelaufen.")
    await _reject_weak_privileged(rec["user_id"], payload.password)
    new_hash = hash_password(payload.password)
    now = datetime.now(timezone.utc)
    # Atomar einlösen: nur eine von parallelen Anfragen kann den Token verbrauchen.
    claimed = await db.password_reset_tokens.find_one_and_update(
        {"_id": rec["_id"], "used": False}, {"$set": {"used": True, "used_at": now}})
    if not claimed:
        raise HTTPException(status_code=400, detail="Token bereits verwendet.")
    await db.users.update_one(
        {"_id": rec["user_id"]},
        {"$set": {
            "password_hash": new_hash,
            "last_password_reset_at": now,
            "must_change_password": False,
            "verified": True,
        }},
    )
    await revoke_sessions(rec["user_id"], "password_reset")
    await log_security_event("password_reset_completed", None, request, user_id=rec["user_id"])
    _notify_password_changed(await db.users.find_one({"_id": rec["user_id"]}, {"email": 1, "name": 1}))
    return {"status": "ok"}


class ForceResetInput(BaseModel):
    """Session 82.88 — Force-Reset (Pflicht-Rotation nach Admin-Setup).
    User ist authentifiziert via JWT-Cookie, muss kein current_password
    angeben, aber `new_password` muss Passwortregeln erfüllen (Länge)."""
    new_password: str = Field(..., min_length=8, max_length=200)
    model_config = {"extra": "forbid"}


@router.post("/auth/force-reset-password")
async def force_reset_password(payload: ForceResetInput, response: Response, user: dict = Depends(get_current_user)):
    """Session 82.88 — Erlaubt einem eingeloggten User den Force-Reset ohne
    current_password (für `must_change_password=true`-Flow). Kein Token nötig
    — JWT-Cookie authentifiziert. Kein Role-Escalation möglich (role wird
    nicht aus Payload gelesen).
    """
    doc = await db.users.find_one({"_id": ObjectId(user["id"])})
    if not doc:
        raise HTTPException(status_code=404, detail="Benutzer nicht gefunden.")
    await _reject_weak_privileged(doc["_id"], payload.new_password)
    new_hash = hash_password(payload.new_password)
    now = datetime.now(timezone.utc)
    await db.users.update_one(
        {"_id": doc["_id"]},
        {"$set": {
            "password_hash": new_hash,
            "last_password_reset_at": now,
            "must_change_password": False,
            "verified": True,
        }},
    )
    await revoke_sessions(doc["_id"], "password_changed")
    await log_security_event("password_changed", doc.get("email"), None, user_id=doc["_id"])
    _notify_password_changed(doc)
    await start_session(response, str(doc["_id"]), doc["email"])
    return {"status": "ok"}


# Session 82.68 — Mongo-native Passwort-Änderung mit Current-Password-Verifikation.


class ChangePasswordInput(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=200)
    new_password: str = Field(..., min_length=8, max_length=200)

    model_config = {"extra": "forbid"}


@router.post("/auth/change-password")
async def change_password(payload: ChangePasswordInput, response: Response, user: dict = Depends(get_current_user)):
    doc = await db.users.find_one({"_id": ObjectId(user["id"])})
    if not doc:
        raise HTTPException(status_code=404, detail="Benutzer nicht gefunden.")
    if not verify_password(payload.current_password, doc["password_hash"]):
        raise HTTPException(status_code=400, detail="Aktuelles Passwort ist falsch.")
    if payload.current_password == payload.new_password:
        raise HTTPException(status_code=400, detail="Neues Passwort muss sich vom aktuellen unterscheiden.")
    await _reject_weak_privileged(doc["_id"], payload.new_password)
    new_hash = hash_password(payload.new_password)
    await db.users.update_one(
        {"_id": doc["_id"]},
        {"$set": {"password_hash": new_hash, "last_password_reset_at": datetime.now(timezone.utc), "must_change_password": False}},
    )
    await revoke_sessions(doc["_id"], "password_changed")
    await log_security_event("password_changed", doc.get("email"), None, user_id=doc["_id"])
    _notify_password_changed(doc)
    await start_session(response, str(doc["_id"]), doc["email"])
    return {"status": "ok"}


def _notify_password_changed(doc) -> None:
    if not doc or not doc.get("email"):
        return
    from services.customer_mails import render, send_later
    send_later(doc["email"], "Ihr Passwort wurde geändert", render(
        "Ihr Passwort wurde geändert",
        "Das Passwort für Ihr Kundenkonto wurde soeben geändert. Aus Sicherheitsgründen wurden alle bestehenden Anmeldungen beendet.",
        [("Konto", doc["email"]), ("Zeitpunkt", datetime.now(timezone.utc).strftime("%d.%m.%Y, %H:%M UTC"))],
        "Zur Anmeldung", "/login",
        note="Waren Sie das nicht? Fordern Sie über „Passwort vergessen“ sofort ein neues Passwort an und kontaktieren Sie unseren Kundenservice.",
    ))


async def _reject_weak_privileged(user_id, password: str) -> None:
    from server import is_weak_password
    u = await db.users.find_one({"_id": user_id}, {"role": 1})
    if u and u.get("role") in ("admin", "recruiting") and is_weak_password(password):
        raise HTTPException(status_code=400, detail="Für Administratoren mindestens 12 Zeichen und kein bekanntes Standardpasswort.")
