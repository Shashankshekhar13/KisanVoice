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
def test_analyze_returns_ranked_predictions():
    r = client.post(URL, files={"file": ("a.jpg", jpeg_bytes(), "image/jpeg")}, data={"language": "en"})
    assert r.status_code == 200
    body = r.json()
    assert body["status"] in ("confident", "uncertain") and len(body["top_predictions"]) == 3
    assert body["assumption"]  # crop was never named, so the tomato assumption must be present
