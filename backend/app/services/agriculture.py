"""Maps model labels to knowledge-base documents, detects the crop a farmer mentions,
and builds the local (no-LLM) answer."""
import json
import re
from pathlib import Path

from app.core.config import settings
from app.services.retrieval import Retriever
from ml.inference.predictor import resolve_checkpoint, split_label

META = Path(__file__).resolve().parents[3] / "knowledge_base" / "metadata" / "sources.json"

LABEL_TO_DOC = {
    # Apple
    "Apple___Apple_scab": "apple_apple_scab",
    "Apple___Black_rot": "apple_black_rot",
    "Apple___Cedar_apple_rust": "apple_cedar_apple_rust",
    "Apple___healthy": "apple_healthy",
    # Blueberry
    "Blueberry___healthy": "blueberry_healthy",
    # Cherry
    "Cherry_(including_sour)___Powdery_mildew": "cherry_powdery_mildew",
    "Cherry_(including_sour)___healthy": "cherry_healthy",
    # Maize (Corn)
    "Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot": "maize_gray_leaf_spot",
    "Corn_(maize)___Common_rust_": "maize_common_rust",
    "Corn_(maize)___Northern_Leaf_Blight": "maize_northern_leaf_blight",
    "Corn_(maize)___healthy": "maize_healthy",
    # Grape
    "Grape___Black_rot": "grape_black_rot",
    "Grape___Esca_(Black_Measles)": "grape_esca",
    "Grape___Leaf_blight_(Isariopsis_Leaf_Spot)": "grape_leaf_blight",
    "Grape___healthy": "grape_healthy",
    # Orange
    "Orange___Haunglongbing_(Citrus_greening)": "orange_citrus_greening",
    # Peach
    "Peach___Bacterial_spot": "peach_bacterial_spot",
    "Peach___healthy": "peach_healthy",
    # Bell Pepper
    "Pepper,_bell___Bacterial_spot": "pepper_bacterial_spot",
    "Pepper,_bell___healthy": "pepper_healthy",
    # Potato
    "Potato___Early_blight": "potato_early_blight",
    "Potato___Late_blight": "potato_late_blight",
    "Potato___healthy": "potato_healthy",
    # Raspberry
    "Raspberry___healthy": "raspberry_healthy",
    # Soybean
    "Soybean___healthy": "soybean_healthy",
    # Squash
    "Squash___Powdery_mildew": "squash_powdery_mildew",
    # Strawberry
    "Strawberry___Leaf_scorch": "strawberry_leaf_scorch",
    "Strawberry___healthy": "strawberry_healthy",
    # Tomato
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


def get_supported_crops() -> set[str]:
    """Return checkable crops (>= 2 classes and not healthy-only) in the active checkpoint."""
    ckpt_path = resolve_checkpoint(settings.model_ckpt)
    if not ckpt_path.exists():
        return {"tomato"}
    try:
        import torch
        from collections import defaultdict
        ckpt = torch.load(ckpt_path, map_location="cpu", weights_only=True)
        by_crop: dict[str, list[str]] = defaultdict(list)
        for lbl in ckpt.get("classes", []):
            crop, disease = split_label(lbl)
            by_crop[crop].append(disease)
        return {
            crop for crop, diseases in by_crop.items()
            if len(diseases) >= 2 and any(d.lower() != "healthy" for d in diseases)
        }
    except Exception:
        return {"tomato"}


SUPPORTED_CROPS = get_supported_crops()

CROP_ALIASES = {
    # Supported in multicrop
    "tomato": ["tomato", "tomatoes", "tamatar", "टमाटर"],
    "potato": ["potato", "potatoes", "aloo", "alu", "आलू"],
    "maize": ["maize", "corn", "makka", "bhutta", "मक्का", "भुट्टा"],
    "apple": ["apple", "apples", "seb", "सेब"],
    "grape": ["grape", "grapes", "angoor", "angur", "अंगूर"],
    "orange": ["orange", "oranges", "citrus", "santra", "santre", "संतरा"],
    "peach": ["peach", "peaches", "aadu", "aadoo", "आड़ू"],
    "pepper": ["pepper", "bell pepper", "capsicum", "shimla mirch", "शिमला मिर्च"],
    "cherry": ["cherry", "cherries", "चेरी"],
    "strawberry": ["strawberry", "strawberries", "स्ट्रॉबेरी"],
    "soybean": ["soybean", "soyabean", "soya", "सोयाबीन"],
    "squash": ["squash", "kaddu", "कद्दू"],
    "blueberry": ["blueberry", "blueberries", "ब्लूबेरी"],
    "raspberry": ["raspberry", "raspberries", "रास्पबेरी"],
    # Unsupported crops (explicitly routed to unsupported_crop)
    "wheat": ["wheat", "gehun", "gehu", "गेहूं", "गेहूँ"],
    "rice": ["rice", "paddy", "dhan", "chawal", "धान", "चावल"],
    "cotton": ["cotton", "kapas", "कपास"],
    "sugarcane": ["sugarcane", "ganna", "गन्ना"],
    "onion": ["onion", "pyaz", "pyaaz", "प्याज"],
    "chilli": ["chilli", "chili", "mirch", "मिर्च"],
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
        return (f"अभी KisanVoice {crop} के पत्तों की फोटो जाँच नहीं कर सकता। "
                f"कृपया अपने नज़दीकी कृषि अधिकारी या किसान कॉल सेंटर (1800-180-1551) से सलाह लें।")
    return (f"KisanVoice cannot currently analyze photos of {crop} leaves. "
            f"Please ask your local agriculture officer or Kisan Call Centre (1800-180-1551).")
