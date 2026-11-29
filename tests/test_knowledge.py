import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from app.services import ai_provider
from app.services.agriculture import LABEL_TO_DOC, detect_crop, guidance_for, local_answer
from app.services.retrieval import Retriever

r = Retriever()


def test_every_label_has_guidance():
    for label in LABEL_TO_DOC:
        g = guidance_for(label, r)
        assert g and "Symptoms" in g["sections"], label


def test_retrieval_returns_results():
    assert r.search("brown spots with rings on leaves", 3)


def test_crop_detection():
    assert detect_crop("mere tamatar ke patte peele hain") == "tomato"
    assert detect_crop("mere aloo mein daag hai") == "potato"
    assert detect_crop("मक्का के पत्ते पर धब्बे") == "maize"
    assert detect_crop("मेरी गेहूं की फसल") == "wheat"
    assert detect_crop("the price is high") is None


def test_hindi_summary_available():
    g = guidance_for("Tomato___Early_blight", r)
    assert local_answer(g, "hi")


def test_no_key_means_local_source(monkeypatch):
    monkeypatch.setattr(ai_provider.settings, "llm_provider", "")
    out = ai_provider.generate("q", "ctx", "en", "local text")
    assert out["source"] == "local" and out["text"] == "local text"


def test_llm_failure_falls_back_and_says_so(monkeypatch):
    monkeypatch.setattr(ai_provider.settings, "llm_provider", "groq")
    monkeypatch.setattr(ai_provider.settings, "groq_api_key", "fake")
    monkeypatch.setattr(ai_provider.settings, "llm_model", "x")
    monkeypatch.setattr(ai_provider, "_groq", lambda p: (_ for _ in ()).throw(RuntimeError("boom")))
    out = ai_provider.generate("q", "ctx", "en", "local text")
    assert out["source"] == "local" and out["fallback_reason"] == "RuntimeError"
