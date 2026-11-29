import io
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from fastapi.testclient import TestClient
from PIL import Image

from app.main import app
from app.services import ai_provider

client = TestClient(app)
URL = "/api/v1/crop/analyze"
CKPT = Path(__file__).resolve().parents[1] / "backend" / "ml" / "artifacts" / "efficientnet_b0_tomato.pt"


@pytest.fixture(autouse=True)
def no_llm(monkeypatch):
    monkeypatch.setattr(ai_provider.settings, "llm_provider", "")


def jpeg_bytes():
    buf = io.BytesIO()
    Image.new("RGB", (300, 300), (40, 120, 40)).save(buf, format="JPEG")
    buf.seek(0)
    return buf


def test_rejects_wrong_type():
    r = client.post(URL, files={"file": ("a.txt", io.BytesIO(b"hi"), "text/plain")})
    assert r.status_code == 415


def test_rejects_corrupt_image():
    r = client.post(URL, files={"file": ("a.jpg", io.BytesIO(b"not an image"), "image/jpeg")})
    assert r.status_code == 400


def test_unsupported_crop_skips_the_model():
    sid = client.post("/api/v1/chat", json={"message": "mere gehun ki fasal peeli hai"}).json()["session_id"]
    r = client.post(URL, files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")}, data={"session_id": sid})
    assert r.status_code == 200 and r.json()["status"] == "unsupported_crop"


@pytest.mark.skipif(not CKPT.exists(), reason="model checkpoint not present")
def test_no_crop_runs_auto_detection():
    val_dir = Path(__file__).resolve().parents[1] / "backend" / "ml" / "data" / "processed_all" / "val" / "Tomato___Early_blight"
    sample = next(val_dir.glob("*"), None) if val_dir.exists() else None
    fh = open(sample, "rb") if sample else jpeg_bytes()
    try:
        r = client.post(URL, files={"file": ("a.jpg", fh, "image/jpeg")}, data={"language": "en"})
    finally:
        fh.close()
    assert r.status_code == 200
    body = r.json()
    assert body["status"] in ("confident", "uncertain") and len(body["top_predictions"]) == 3


def test_other_crop_skips_the_model():
    r = client.post(URL, files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")}, data={"crop": "other", "language": "en"})
    assert r.status_code == 200
    assert r.json()["status"] == "unsupported_crop"


def test_single_class_crop_refuses():
    for c in ("orange", "squash"):
        r = client.post(URL, files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")}, data={"crop": c, "language": "en"})
        assert r.status_code == 200
        assert r.json()["status"] == "unsupported_crop"


def test_healthy_only_crop_is_unsupported():
    for c in ("blueberry", "raspberry", "soybean"):
        r = client.post(URL, files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")}, data={"crop": c, "language": "en"})
        assert r.status_code == 200
        assert r.json()["status"] == "unsupported_crop"


def test_cross_crop_photo_returns_uncertain(monkeypatch):
    import torch
    from ml.inference.predictor import Predictor

    p = Predictor.__new__(Predictor)
    p.threshold = 0.85
    p.margin = 0.15
    p.cross_crop_threshold = 0.70
    p.device = torch.device("cpu")
    p.size = 224
    p.classes = ["Potato___Early_blight", "Potato___healthy", "Tomato___Early_blight"]
    p.crop_to_indices = {"potato": [0, 1], "tomato": [2]}
    p.tf = lambda img: torch.zeros(3, 224, 224)

    class FakeCam:
        last_unmasked_probs = torch.tensor([0.05, 0.05, 0.90])

        def heatmap(self, x, allowed=None):
            return None, 0, torch.tensor([0.92, 0.08, 0.0])

    p.cam = FakeCam()
    out = p.predict(Image.new("RGB", (224, 224)), crop="potato", explain=False)
    assert out["status"] == "uncertain"
    assert out["top_predictions"] == []
    assert "may not be a potato leaf" in out["message"].lower()


def test_crop_masking_only_returns_chosen_crop():
    from app.services import vision

    class FakePredictor:
        def predict(self, image, crop=None, top_k=3, explain=True):
            assert crop == "potato"
            return {
                "status": "confident",
                "crop": "potato",
                "threshold": 0.85,
                "top_predictions": [
                    {"label": "Potato___Early_blight", "crop": "potato", "disease": "Early blight", "confidence": 0.92, "is_healthy": False},
                    {"label": "Potato___Late_blight", "crop": "potato", "disease": "Late blight", "confidence": 0.05, "is_healthy": False},
                    {"label": "Potato___healthy", "crop": "potato", "disease": "healthy", "confidence": 0.03, "is_healthy": True},
                ],
            }

    from app.services import agriculture
    orig_pred = vision._predictor
    orig_supported = agriculture.get_supported_crops
    try:
        vision._predictor = FakePredictor()
        agriculture.get_supported_crops = lambda: {"tomato", "potato"}
        r = client.post(URL, files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")}, data={"crop": "potato", "language": "en"})
        assert r.status_code == 200
        body = r.json()
        assert body["crop"] == "potato"
        assert all(p["crop"] == "potato" for p in body["top_predictions"])
    finally:
        vision._predictor = orig_pred
        agriculture.get_supported_crops = orig_supported


@pytest.mark.skipif(not CKPT.exists(), reason="model checkpoint not present")
def test_analyze_returns_ranked_predictions():
    val_dir = Path(__file__).resolve().parents[1] / "backend" / "ml" / "data" / "processed_all" / "val" / "Tomato___Early_blight"
    sample = next(val_dir.glob("*"), None) if val_dir.exists() else None
    fh = open(sample, "rb") if sample else jpeg_bytes()
    try:
        r = client.post(URL, files={"file": ("a.jpg", fh, "image/jpeg")}, data={"crop": "tomato", "language": "en"})
    finally:
        fh.close()
    assert r.status_code == 200
    body = r.json()
    assert body["status"] in ("confident", "uncertain") and len(body["top_predictions"]) == 3
