"""Conversation orchestration: session memory, and routing between chat, vision and knowledge.
Memory is in-process (lost on restart). SQLite persistence is a later upgrade."""
import re
import time
import uuid
from collections import OrderedDict
from dataclasses import dataclass, field
from functools import lru_cache

from app.services import ai_provider, profiles, vision
from app.services.agriculture import (
    HI_SECTION, detect_crop, expand_query, get_supported_crops, guidance_for,
    local_answer, sources_for, unsupported_crop_message,
)
from app.services.retrieval import Retriever

MAX_SESSIONS = 500
MAX_TURNS = 10

TEXT = {
    "en": {
        "ask_photo": "To find out exactly which problem it is, please take a clear close-up photo of one affected leaf in daylight.",
        "ask_photo_crop": "You mentioned {crop}. Please take a clear close-up photo of one affected leaf in daylight.",
        "no_match": "I could not find a clear match in my guidance. Please tell me the crop and what you see on the leaves (spots, colour, curling, insects), and upload a close-up leaf photo.",
        "uncertain": "I am not sure about this photo. Hold your phone steady in bright daylight, fill the frame with one leaf, and avoid shadows or hands.",
        "ask_crop": "Please tell me or select which crop this leaf is from before I check the photo.",
        "assume": "This check assumes the photo is a leaf from the selected crop.",
    },
    "hi": {
        "ask_photo": "सही समस्या जानने के लिए कृपया दिन की रोशनी में एक प्रभावित पत्ते की साफ़, पास से फोटो लें।",
        "ask_photo_crop": "आपने {crop} बताया है। एक प्रभावित पत्ते की साफ़ फोटो लें।",
        "no_match": "मुझे इसका स्पष्ट जवाब नहीं मिला। कृपया फसल का नाम और पत्तों पर क्या दिख रहा है (दाग, रंग, मुड़ना, कीड़े) बताएं, और पत्ते की पास से फोटो भेजें।",
        "uncertain": "फोटो साफ़ नहीं है या पत्ता स्पष्ट नहीं दिख रहा। दिन की रोशनी में फोन स्थिर रखकर एक पत्ते की पास से साफ़ फोटो लें, और छाया या हाथ से बचें।",
        "ask_crop": "कृपया फोटो की जाँच से पहले बताएं या चुनें कि यह किस फसल का पत्ता है।",
        "assume": "यह जाँच चुनी गई फसल के पत्ते के आधार पर की गई है।",
    },
}

CROP_LABELS_HI = {
    "tomato": "टमाटर",
    "potato": "आलू",
    "maize": "मक्का",
    "apple": "सेब",
    "grape": "अंगूर",
    "pepper": "शिमला मिर्च",
    "peach": "आड़ू",
    "cherry": "चेरी",
    "strawberry": "स्ट्रॉबेरी",
}


@dataclass
class Session:
    id: str
    crop: str | None = None
    language: str = "en"
    history: list[dict] = field(default_factory=list)
    last_doc: str | None = None
    last_status: str | None = None
    last_vision: str | None = None
    updated: float = field(default_factory=time.time)


_store: "OrderedDict[str, Session]" = OrderedDict()


@lru_cache(maxsize=1)
def get_retriever() -> Retriever:
    return Retriever()


def get_session(session_id: str | None) -> Session:
    if session_id and session_id in _store:
        s = _store[session_id]
        _store.move_to_end(session_id)
    else:
        s = Session(id=uuid.uuid4().hex)
        _store[s.id] = s
        while len(_store) > MAX_SESSIONS:
            _store.popitem(last=False)
    s.updated = time.time()
    return s


def remember(s: Session, role: str, text: str) -> None:
    s.history.append({"role": role, "text": text})
    del s.history[:-MAX_TURNS * 2]


def _answer_from_hits(hits, retriever: Retriever, language: str):
    top_doc = hits[0][0].doc_id
    secs = retriever.sections(top_doc)
    title = retriever.title(top_doc)
    if language == "hi" and HI_SECTION in secs:
        text = f"{title}\n\n{secs[HI_SECTION]}"
    else:
        text = title + "\n\n" + "\n\n".join(
            f"{c.section}: {c.text}" for c, _ in hits[:2] if c.doc_id == top_doc)
    context = "\n\n".join(f"[{c.title} / {c.section}] {c.text}" for c, _ in hits)
    return top_doc, text, context


def handle_chat(message: str, session_id: str | None, language: str) -> dict:
    effective_lang = "hi" if re.search(r"[\u0900-\u097F]", message) else language
    s = get_session(session_id)
    s.language = effective_lang
    crop = detect_crop(message)
    if crop:
        s.crop = crop
    remember(s, "user", message)
    retriever = get_retriever()
    base = {"session_id": s.id, "language": effective_lang, "detected_crop": s.crop,
            "sources": [], "fallback_reason": None}

    if s.crop and s.crop not in get_supported_crops():
        reply = unsupported_crop_message(s.crop, effective_lang)
        remember(s, "assistant", reply)
        return {**base, "reply": reply, "source": "local", "needs_photo": False}

    hits = []
    q = expand_query(message)
    if s.last_status == "confident" and s.last_doc:
        hits = retriever.search(q, 3, doc_id=s.last_doc)  # follow-up about the diagnosed problem
    if not hits:
        hits = retriever.search(q, 3)
    if not hits:
        reply = TEXT[effective_lang]["no_match"]
        remember(s, "assistant", reply)
        return {**base, "reply": reply, "source": "local", "needs_photo": s.last_doc is None}

    top_doc, local_text, context = _answer_from_hits(hits, retriever, effective_lang)
    out = ai_provider.generate(message, context, effective_lang, local_text, vision=s.last_vision)
    needs_photo = s.last_doc is None
    if needs_photo and s.crop:
        crop_name = CROP_LABELS_HI.get(s.crop, s.crop) if effective_lang == "hi" else s.crop.title()
        photo_prompt = TEXT[effective_lang]["ask_photo_crop"].format(crop=crop_name)
    elif needs_photo:
        photo_prompt = TEXT[effective_lang]["ask_photo"]
    else:
        photo_prompt = ""
    reply = out["text"] + (("\n\n" + photo_prompt) if photo_prompt else "")
    remember(s, "assistant", reply)
    return {**base, "reply": reply, "source": out["source"], "fallback_reason": out["fallback_reason"],
            "needs_photo": needs_photo, "sources": sources_for(top_doc)}


def handle_analysis(
    image,
    session_id: str | None,
    language: str,
    profile_id: str | None = None,
    crop: str | None = None,
) -> dict:
    s = get_session(session_id)
    s.language = language

    chosen_crop = crop.strip().lower() if crop and crop.strip() else s.crop
    if chosen_crop:
        s.crop = chosen_crop

    if chosen_crop == "other" or (chosen_crop and chosen_crop not in get_supported_crops()):
        label_crop = "this crop" if chosen_crop == "other" else chosen_crop
        reply = unsupported_crop_message(label_crop, language)
        remember(s, "assistant", reply)
        scan_id = profiles.record_scan(profile_id, s.id, "unsupported_crop")
        return {"session_id": s.id, "scan_id": scan_id, "crop": chosen_crop,
                "status": "unsupported_crop", "reply": reply, "source": "local"}

    result = vision.analyze(image, crop=chosen_crop)  # None = auto-detect across all classes
    detected_crop = chosen_crop or result.get("crop")
    if result["status"] == "unsupported_crop":
        reply = unsupported_crop_message(detected_crop or "this crop", language)
        remember(s, "assistant", reply)
        scan_id = profiles.record_scan(profile_id, s.id, "unsupported_crop")
        return {"session_id": s.id, "scan_id": scan_id, "crop": detected_crop,
                "status": "unsupported_crop", "reply": reply, "source": "local"}

    base = {"session_id": s.id, "crop": detected_crop,
            "top_predictions": result.get("top_predictions", []),
            "assumption": None, "gradcam_png_base64": result.get("gradcam_png_base64")}

    if result["status"] != "confident":
        s.last_doc, s.last_status, s.last_vision = None, "uncertain", None
        if result.get("reason") == "cross_crop":
            reply = (
                f"यह फोटो {chosen_crop} के पत्ते की नहीं लगती। कृपया सही फसल चुनें और पास से साफ़ फोटो भेजें।"
                if language == "hi"
                else f"This photo may not be a {chosen_crop} leaf. Please check the crop and send a clear close-up."
            )
            top_preds = []
        else:
            reply = TEXT[language]["uncertain"]
            top_preds = result.get("top_predictions", [])
        remember(s, "assistant", reply)
        top0 = top_preds[0] if top_preds else None
        scan_id = profiles.record_scan(
            profile_id, s.id, "uncertain",
            confidence=top0["confidence"] if top0 else None,
        )
        return {**base, "top_predictions": top_preds, "scan_id": scan_id,
                "status": "uncertain", "reply": reply, "source": "local"}

    top = result["top_predictions"][0]
    retriever = get_retriever()
    g = guidance_for(top["label"], retriever)
    if not g:
        reply = TEXT[language]["no_match"]
        scan_id = profiles.record_scan(
            profile_id, s.id, "confident",
            disease=top["disease"], label=top["label"], confidence=top["confidence"],
        )
        return {**base, "scan_id": scan_id, "status": "confident", "reply": reply, "source": "local"}

    local = local_answer(g, language)
    context = "\n\n".join(f"{h}: {t}" for h, t in g["sections"].items() if h != HI_SECTION)
    note = f"{top['crop']} - {top['disease']} ({top['confidence']:.0%})"
    out = ai_provider.generate(f"What is wrong with my {top['crop']} leaf and what should I do?",
                               context, language, local, vision=note)
    s.last_doc, s.last_status, s.last_vision = g["doc_id"], "confident", note
    remember(s, "assistant", out["text"])
    scan_id = profiles.record_scan(
        profile_id, s.id, "confident",
        disease=top["disease"], label=top["label"], confidence=top["confidence"],
    )
    return {**base, "scan_id": scan_id, "status": "confident", "reply": out["text"], "source": out["source"],
            "fallback_reason": out["fallback_reason"], "sources": g["sources"]}
