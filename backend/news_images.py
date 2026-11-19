"""KI-Symbolbilder für Nachhaltigkeits-Nachrichten (Gemini Nano Banana via Emergent LLM Key)."""

from __future__ import annotations

import asyncio
import base64
import io
import logging
import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict

from dotenv import load_dotenv
from PIL import Image

load_dotenv()
logger = logging.getLogger(__name__)

MODEL = "gemini-3.1-flash-image-preview"
RETRY_AFTER = timedelta(hours=6)
_sem = asyncio.Semaphore(2)
_inflight: set = set()

SCENES = {
    "energie": ["an offshore wind farm at sea", "a large solar park seen from above", "a high-voltage grid substation", "rows of battery storage containers next to a substation", "power transmission lines across a landscape at dusk", "technicians inspecting a wind turbine nacelle"],
    "rohstoffe": ["an open-pit copper mine", "rare earth mineral samples in a laboratory", "copper cathodes stacked in a warehouse", "a metal processing plant interior", "lithium brine evaporation ponds"],
    "technologie": ["a semiconductor cleanroom with silicon wafers", "a modern data center hall with server racks", "industrial robot arms on an assembly line", "a macro view of a microchip on a wafer", "an automated factory floor with conveyor systems"],
    "recycling": ["a modern recycling plant with sorting lines", "battery cells being dismantled for recycling", "bales of sorted recyclable materials", "recovered metal granulate in an industrial facility"],
    "wasser": ["water treatment basins seen from above", "modern water pumps and pipes in a utility plant", "a membrane filtration facility", "a reservoir with water infrastructure"],
    "batterien": ["rows of grid battery storage containers", "battery cell production line in a factory", "electric vehicle charging stations in a parking area", "battery modules being assembled"],
    "krypto_bitcoin": ["a physical golden coin with an abstract circuit pattern on a dark desk", "rows of cryptocurrency mining rigs in a dim industrial hall", "a hardware wallet device lying next to a notebook", "a close-up of glowing network cables in a server rack"],
    "krypto_ethereum": ["an abstract network of glowing connected nodes over a city at night", "a developer workstation with code on monitors seen from behind, code unreadable", "a modern fintech office with laptops and soft blue light"],
    "krypto_regulierung": ["the facade of a classical government building with columns", "a parliament chamber with empty seats", "a judge's gavel on a wooden desk next to documents", "European flags in front of a modern institutional building"],
    "krypto_blockchain": ["a modern data center hall with server racks", "a macro view of glowing fiber-optic cables", "an abstract digital infrastructure with interconnected server lights"],
    "krypto_etf": ["a stock exchange trading floor with traders, screens unreadable", "a financial district skyline at dusk", "a portfolio manager's desk with multiple monitors, charts unreadable"],
    "krypto_markt": ["a trader's desk with blurred market screens", "a calm financial district at morning", "a smartphone on a desk showing a blurred trading app"],
    "aktien": ["a modern sustainable office building with green facade", "a calm financial district at morning", "a sober stock exchange trading floor without screens text", "a corporate campus with solar roofs"],
    "potenzial_RHM": ["a large industrial production hall with heavy machinery", "armored vehicle chassis on an assembly line in a factory", "engineers inspecting metal components in a defense manufacturing plant"],
    "potenzial_IFX": ["a semiconductor cleanroom with silicon wafers", "a macro view of a power microchip on a circuit board", "a wafer handling robot in a chip fab"],
    "potenzial_DBK": ["a modern bank headquarters tower in Frankfurt style at dusk", "a quiet bank trading floor with blurred screens", "a financial district skyline with glass towers"],
    "potenzial_ALV": ["an insurance office meeting with documents on a desk, faces not visible", "a modern insurance headquarters building", "a family home under a stormy sky symbolising insurance"],
    "potenzial_SIE": ["industrial automation robots on a production line", "a high-speed train in a modern station", "a gas turbine in an energy technology factory"],
    "potenzial_SAP": ["a modern office with enterprise software dashboards on monitors, content unreadable", "a server room with blue lights", "a team workspace with laptops in a software company"],
    "potenzial_AMZN": ["a large logistics warehouse with shelving and conveyor belts", "parcel delivery vans at a distribution center", "a cloud data center hall with server racks"],
    "potenzial_GOOGL": ["a modern data center hall with colorful cables", "a smartphone showing a blurred search screen on a desk", "a tech campus with modern architecture"],
    "potenzial_MSFT": ["a cloud data center with server racks and cool lighting", "a modern office with laptops and collaboration screens, content unreadable", "a developer workstation seen from behind, code unreadable"],
    "potenzial_AAPL": ["a sleek unbranded smartphone and laptop on a minimal desk", "a close-up of electronic components inside a device", "a minimalist electronics retail interior without logos"],
    "potenzial_NVDA": ["a close-up of a high-performance GPU board in a server", "an AI data center with rows of GPU servers", "a macro view of a microchip on a wafer"],
}


def _scene(topic: str, title: str) -> str:
    options = SCENES.get(topic, SCENES["aktien"])
    return options[sum(map(ord, title)) % len(options)]


def _prompt(title: str, subtitle: str, topic: str) -> str:
    return (
        "Photorealistic editorial photograph for a German business news article. "
        f"Headline: \"{title}\". Context: \"{subtitle[:240]}\". "
        f"Show a realistic, calm scene of {_scene(topic, title)} that fits the headline. "
        "Natural light, professional magazine quality, landscape format. "
        "Strictly no text, no letters, no logos, no brand names, no charts, no recognisable real people, "
        "and do not depict the specific real event; it must read as a generic illustrative symbol image."
    )


def _to_webp(raw: bytes) -> bytes:
    im = Image.open(io.BytesIO(raw)).convert("RGB")
    w, h = im.size
    target = 8 / 5
    if w / h > target:
        nw = int(h * target)
        im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else:
        nh = int(w / target)
        im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
    im = im.resize((960, 600), Image.LANCZOS)
    out = io.BytesIO()
    im.save(out, "WEBP", quality=80)
    return out.getvalue()


async def _generate(coll, doc: Dict[str, Any], topic: str) -> None:
    aid = str(doc["_id"])
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    async with _sem:
        try:
            chat = LlmChat(api_key=os.environ["EMERGENT_LLM_KEY"], session_id=f"news-img-{uuid.uuid4()}",
                           system_message="You create photorealistic editorial images.")
            chat.with_model("gemini", MODEL).with_params(modalities=["image", "text"])
            _, images = await chat.send_message_multimodal_response(
                UserMessage(text=_prompt(doc.get("title") or "", doc.get("subtitle") or "", topic)))
            if not images:
                raise RuntimeError("no image returned")
            data = await asyncio.to_thread(_to_webp, base64.b64decode(images[0]["data"]))
            await coll.update_one({"_id": aid}, {"$set": {"status": "ok", "data": data, "model": MODEL,
                                                          "created_at": datetime.now(timezone.utc)}}, upsert=True)
        except Exception as exc:
            logger.warning("news image generation failed for %s: %s", aid, exc)
            await coll.update_one({"_id": aid}, {"$set": {"status": "failed", "created_at": datetime.now(timezone.utc)}}, upsert=True)
        finally:
            _inflight.discard(aid)


async def image_states(coll, ids: list) -> Dict[str, Dict[str, Any]]:
    docs = await coll.find({"_id": {"$in": ids}}, {"status": 1, "created_at": 1}).to_list(len(ids))
    return {d["_id"]: d for d in docs}


def ensure_image(coll, doc: Dict[str, Any], topic: str, state: Dict[str, Any] | None) -> None:
    aid = str(doc["_id"])
    if aid in _inflight or (state and state.get("status") == "ok"):
        return
    if state and state.get("status") == "failed":
        created = state.get("created_at")
        if created and datetime.now(timezone.utc) - created < RETRY_AFTER:
            return
    _inflight.add(aid)
    asyncio.create_task(_generate(coll, doc, topic))
