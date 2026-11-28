import io
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from fastapi.testclient import TestClient
from PIL import Image

from app.core import config, db
from app.main import app
from app.services import ai_provider

client = TestClient(app)


@pytest.fixture(autouse=True)
def isolated_db(tmp_path, monkeypatch):
    monkeypatch.setattr(config.settings, "db_path", str(tmp_path / "test_kisanvoice.db"))
    monkeypatch.setattr(ai_provider.settings, "llm_provider", "")
    db.init_db()


def _jpeg_bytes():
    buf = io.BytesIO()
    Image.new("RGB", (256, 256), (40, 120, 40)).save(buf, format="JPEG")
    buf.seek(0)
    return buf


def test_profile_crud_and_history():
    r = client.post(
        "/api/v1/profile",
        json={"name": "Ramesh", "place": "Pune", "latitude": 18.52, "longitude": 73.86, "language": "hi"},
    )
    assert r.status_code == 200
    prof = r.json()
    pid = prof["id"]
    assert prof["place"] == "Pune"
    assert prof["name"] == "Ramesh"

    r_get = client.get(f"/api/v1/profile/{pid}")
    assert r_get.status_code == 200
    assert r_get.json()["id"] == pid

    r_hist = client.get(f"/api/v1/profile/{pid}/history")
    assert r_hist.status_code == 200
    assert r_hist.json() == []

    # Chat unsupported crop, then analyze with session_id + profile_id
    chat = client.post("/api/v1/chat", json={"message": "mere gehun ki fasal peeli hai", "language": "en"}).json()
    res = client.post(
        "/api/v1/crop/analyze",
        data={"session_id": chat["session_id"], "profile_id": pid, "language": "en"},
        files={"file": ("leaf.jpg", _jpeg_bytes(), "image/jpeg")},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "unsupported_crop"
    assert body["scan_id"]

    # History now has 1 record
    hist = client.get(f"/api/v1/profile/{pid}/history").json()
    assert len(hist) == 1
    assert hist[0]["status"] == "unsupported_crop"
    assert hist[0]["helpful"] is None

    # Feedback
    fb = client.post(f"/api/v1/scans/{body['scan_id']}/feedback", json={"helpful": True})
    assert fb.status_code == 200
    hist_after = client.get(f"/api/v1/profile/{pid}/history").json()
    assert hist_after[0]["helpful"] is True

    # Delete profile -> 404 on subsequent GET
    d = client.delete(f"/api/v1/profile/{pid}")
    assert d.status_code == 200
    assert client.get(f"/api/v1/profile/{pid}").status_code == 404
