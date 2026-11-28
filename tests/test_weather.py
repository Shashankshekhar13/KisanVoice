import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from fastapi.testclient import TestClient

from app.main import app
from app.services import weather

client = TestClient(app)


@pytest.fixture(autouse=True)
def clear_weather_cache():
    weather.clear_cache()


class _FakeResp:
    def __init__(self, payload):
        self._payload = payload

    def raise_for_status(self):
        return None

    def json(self):
        return self._payload


def test_geocode_success(monkeypatch):
    def fake_get(url, params=None, timeout=8.0):
        return _FakeResp({
            "results": [
                {"name": "Pune", "admin1": "Maharashtra", "country": "India", "latitude": 18.52, "longitude": 73.86}
            ]
        })

    monkeypatch.setattr(weather.httpx, "get", fake_get)
    r = client.get("/api/v1/weather/geocode?q=Pune")
    assert r.status_code == 200
    data = r.json()
    assert len(data) == 1
    assert data[0]["name"] == "Pune"


def test_weather_and_risk_assessment(monkeypatch):
    def fake_get(url, params=None, timeout=8.0):
        return _FakeResp({
            "latitude": 18.52,
            "longitude": 73.86,
            "timezone": "Asia/Kolkata",
            "current": {"temperature_2m": 28.5, "relative_humidity_2m": 82},
            "hourly": {
                "time": ["2026-11-29T00:00", "2026-11-29T12:00", "2026-11-30T12:00"],
                "relative_humidity_2m": [85, 78, 60],
            },
            "daily": {
                "time": ["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02"],
                "temperature_2m_max": [30.0, 31.0, 29.0, 28.0],
                "temperature_2m_min": [20.0, 21.0, 19.0, 18.0],
                "precipitation_probability_max": [65, 20, 10, 5],
            },
        })

    monkeypatch.setattr(weather.httpx, "get", fake_get)
    r = client.get("/api/v1/weather?lat=18.52&lon=73.86")
    assert r.status_code == 200
    body = r.json()
    assert body["current"]["temperature_2m"] == 28.5
    assert len(body["daily"]) == 4
    assert "wet_humid" in body["risks"]
    assert "rain_soon" in body["risks"]
    assert "Open-Meteo" in body["attribution"]


def test_weather_unavailable_returns_503(monkeypatch):
    def fake_get(url, params=None, timeout=8.0):
        raise RuntimeError("network down")

    monkeypatch.setattr(weather.httpx, "get", fake_get)
    r = client.get("/api/v1/weather?lat=18.52&lon=73.86")
    assert r.status_code == 503
    assert "unavailable" in r.json()["detail"].lower()
