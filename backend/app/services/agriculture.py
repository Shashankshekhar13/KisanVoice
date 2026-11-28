"""Maps model labels to knowledge-base documents, detects the crop a farmer mentions,
and builds the local (no-LLM) answer."""
import json
import re
from pathlib import Path

from app.services.retrieval import Retriever

META = Path(__file__).resolve().parents[3] / "knowledge_base" / "metadata" / "sources.json"

LABEL_TO_DOC = {
    "Tomato___Bacterial_spot": "tomato_bacterial_spot",
    "Tomato___Early_blight": "tomato_early_blight",
    "Tomato___Late_blight": "tomato_late_blight",
    "Tomato___Leaf_Mold": "tomato_leaf_mold",
    "Tomato___Septoria_leaf_spot": "tomato_septoria_leaf_spot",
    "Tomato___Spider_mites Two-spotted_spider_mite": "tomato_spider_mites",
    "Tomato___Target_Spot": "tomato_target_spot",
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus": "tomato_yellow_leaf_curl_virus",
    "Tomato___Tomato_mosaic_virus": "tomato_mosaic_virus",
    "Tomato___healthy": "tomato_healthy",
}

SUPPORTED_CROPS = {"tomato"}

CROP_ALIASES = {
    "tomato": ["tomato", "tomatoes", "tamatar", "टमाटर"],
    "wheat": ["wheat", "gehun", "gehu", "गेहूं", "गेहूँ"],
    "rice": ["rice", "paddy", "dhan", "chawal", "धान", "चावल"],
    "cotton": ["cotton", "kapas", "कपास"],
    "potato": ["potato", "aloo", "alu", "आलू"],
    "maize": ["maize", "corn", "makka", "मक्का"],
    "sugarcane": ["sugarcane", "ganna", "गन्ना"],
    "onion": ["onion", "pyaz", "pyaaz", "प्याज"],
    "chilli": ["chilli", "chili", "mirch", "मिर्च"],
    "soybean": ["soybean", "soyabean", "सोयाबीन"],
}

EN_SECTIONS = ["Symptoms", "What to do now", "Prevention", "When to get expert help"]
HI_SECTION = "हिंदी सारांश"

SYMPTOM_TERMS = {
    "spots": ["daag", "dag", "dhabbe", "dhabba", "दाग", "धब्बे", "धब्बा"],
    "brown": ["bhura", "bhure", "bhuri", "भूरे", "भूरा", "भूरी"],
    "yellow": ["peela", "peele", "peeli", "पीले", "पीला", "पीली"],
    "curling": ["murna", "murjha", "मुड़", "सिकुड़"],
    "wilting": ["murjhana", "मुरझा", "मुरझाना"],
    "insects pests mites": ["kide", "keede", "kida", "कीड़े", "कीट"],
    "white powder mold": ["safed", "सफेद"],
    "leaves": ["patte", "patta", "पत्ते", "पत्ता"],
    "fruit": ["phal", "फल"],
}


def expand_query(q: str) -> str:
    t = q.lower()
    extra = [en for en, words in SYMPTOM_TERMS.items()
             if any(re.search(rf"(?<!\w){re.escape(w)}(?!\w)", t) for w in words)]
    return f"{q} {' '.join(extra)}" if extra else q


def detect_crop(text: str) -> str | None:
    t = text.lower()
    for crop, aliases in CROP_ALIASES.items():
        for a in aliases:
            if re.search(rf"(?<!\w){re.escape(a)}(?!\w)", t):
                return crop
    return None


def sources_for(doc_id: str) -> list[dict]:
    try:
        return json.loads(META.read_text(encoding="utf-8")).get(doc_id, [])
    except (FileNotFoundError, json.JSONDecodeError):
        return []


def guidance_for(label: str, retriever: Retriever) -> dict | None:
    doc_id = LABEL_TO_DOC.get(label)
    if not doc_id:
        return None
    sections = retriever.sections(doc_id)
    if not sections:
        return None
    return {"doc_id": doc_id, "title": retriever.title(doc_id),
            "sections": sections, "sources": sources_for(doc_id)}


def local_answer(guidance: dict, lang: str = "en") -> str:
    sec = guidance["sections"]
    if lang == "hi" and HI_SECTION in sec:
        return f"{guidance['title']}\n\n{sec[HI_SECTION]}"
    parts = [guidance["title"]] + [f"{h}: {sec[h]}" for h in EN_SECTIONS if h in sec]
    return "\n\n".join(parts)


def unsupported_crop_message(crop: str, lang: str = "en") -> str:
    if lang == "hi":
        return (f"अभी KisanVoice फोटो से सिर्फ़ टमाटर के पत्तों की जाँच कर सकता है। "
                f"{crop} के लिए कृपया अपने नज़दीकी कृषि अधिकारी या किसान कॉल सेंटर से सलाह लें।")
    return (f"KisanVoice can currently analyze photos of tomato leaves only. "
            f"For {crop}, please ask your local agriculture officer or Kisan Call Centre.")
