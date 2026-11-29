import re
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from fastapi.testclient import TestClient

from app.main import app
from app.services import ai_provider

client = TestClient(app)
URL = "/api/v1/chat"


@pytest.fixture(autouse=True)
def no_llm(monkeypatch):
    monkeypatch.setattr(ai_provider.settings, "llm_provider", "")


def test_chat_works_without_keys():
    r = client.post(URL, json={"message": "my tomato leaves have brown rings", "language": "en"})
    assert r.status_code == 200
    body = r.json()
    assert body["source"] == "local" and body["session_id"] and body["detected_crop"] == "tomato"


def test_unsupported_crop_gets_text_guidance_only():
    r = client.post(URL, json={"message": "mere gehun ki fasal peeli hai"})
    body = r.json()
    assert body["detected_crop"] == "wheat" and "cannot currently analyze" in body["reply"].lower()


def test_session_remembers_crop():
    first = client.post(URL, json={"message": "my wheat crop has a problem"}).json()
    second = client.post(URL, json={"message": "what should I do?", "session_id": first["session_id"]}).json()
    assert second["session_id"] == first["session_id"] and second["detected_crop"] == "wheat"


def test_hindi_reply_is_devanagari():
    r = client.post(URL, json={"message": "tomato early blight", "language": "hi"}).json()
    assert re.search(r"[\u0900-\u097F]", r["reply"])


def test_empty_message_rejected():
    assert client.post(URL, json={"message": ""}).status_code == 422


def test_hinglish_symptoms_find_guidance():
    r = client.post(URL, json={"message": "mere tamatar ke patte pe bhure daag hain"}).json()
    assert "could not find a clear match" not in r["reply"]


def test_devanagari_input_auto_replies_in_hindi():
    r = client.post(URL, json={"message": "टमाटर के पत्तों पर भूरे दाग हैं", "language": "en"}).json()
    assert r["language"] == "hi" and re.search(r"[\u0900-\u097F]", r["reply"])
