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
    "energie": "renewable energy infrastructure such as wind farms, solar parks, power grid substations or battery storage containers",
    "rohstoffe": "raw material processing, mining equipment, industrial metals like copper or rare earth mineral samples",
    "technologie": "semiconductor cleanroom production, microchip wafers, data center halls or industrial robots",
    "recycling": "a modern recycling plant, battery recycling or industrial material recovery",
    "wasser": "water treatment basins, modern water technology or utility pipe infrastructure",
    "aktien": "a modern sustainable corporate building, financial district or a sober trading environment",
}


def _prompt(title: str, subtitle: str, topic: str) -> str:
    return (
        "Photorealistic editorial photograph for a German business news article. "
        f"Headline: \"{title}\". Context: \"{subtitle[:240]}\". "
        f"Show a realistic, calm scene of {SCENES.get(topic, SCENES['aktien'])} that fits the headline. "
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
