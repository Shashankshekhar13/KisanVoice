"""Open-Meteo geocoding and 4-day weather forecast with in-memory TTL caching."""
import time
from typing import Any

import httpx

from app.core.config import settings

GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"

_cache: dict[tuple[float, float], tuple[float, dict[str, Any]]] = {}


class WeatherUnavailableError(Exception):
    """Raised when Open-Meteo cannot be reached or returns an invalid response."""


def clear_cache() -> None:
    _cache.clear()


def assess_risks(current: dict[str, Any], daily: list[dict[str, Any]]) -> list[str]:
    """Generic awareness rules of thumb (not validated disease-specific thresholds).

    - wet_humid: high relative humidity or rain with mild/warm temperatures.
    - hot_dry: high daytime temperature with low relative humidity.
    - rain_soon: elevated precipitation probability in the next 48 hours.
    """
    risks: list[str] = []
    near_days = daily[:3]

    cur_rh = current.get("relative_humidity_2m")
    cur_temp = current.get("temperature_2m")

    wet_humid = any(
        (d.get("humidity_max") is not None and d["humidity_max"] >= 75)
        or (
            d.get("rain_chance") is not None
            and d["rain_chance"] >= 50
            and d.get("temp_max") is not None
            and d["temp_max"] >= 20
        )
        for d in near_days
    ) or (cur_rh is not None and cur_rh >= 80)

    if wet_humid:
        risks.append("wet_humid")

    hot_dry = any(
        d.get("temp_max") is not None
        and d["temp_max"] >= 32
        and d.get("humidity_max") is not None
        and d["humidity_max"] <= 45
        for d in near_days
    ) or (
        cur_temp is not None
        and cur_temp >= 32
        and cur_rh is not None
        and cur_rh <= 45
    )

    if hot_dry:
        risks.append("hot_dry")

    rain_soon = any(
        d.get("rain_chance") is not None and d["rain_chance"] >= 50
        for d in daily[:2]
    )
    if rain_soon:
        risks.append("rain_soon")

    return risks


def geocode(query: str, count: int = 5) -> list[dict[str, Any]]:
    try:
        resp = httpx.get(
            GEOCODE_URL,
            params={"name": query, "count": count, "language": "en", "format": "json"},
            timeout=8.0,
        )
        resp.raise_for_status()
        data = resp.json()
    except Exception as exc:
        raise WeatherUnavailableError("Geocoding service is currently unavailable.") from exc

    results = data.get("results") or []
    return [
        {
            "name": r.get("name", ""),
            "admin1": r.get("admin1"),
            "country": r.get("country"),
            "latitude": r["latitude"],
            "longitude": r["longitude"],
        }
        for r in results
        if "latitude" in r and "longitude" in r
    ]


def _daily_max_humidity(hourly: dict[str, Any]) -> dict[str, float]:
    times = hourly.get("time") or []
    rhs = hourly.get("relative_humidity_2m") or []
    by_day: dict[str, list[float]] = {}
    for t, rh in zip(times, rhs):
        if rh is None:
            continue
        day = str(t)[:10]
        by_day.setdefault(day, []).append(float(rh))
    return {day: max(vals) for day, vals in by_day.items() if vals}


def get_weather(lat: float, lon: float) -> dict[str, Any]:
    key = (round(lat, 2), round(lon, 2))
    now = time.time()
    cached = _cache.get(key)
    if cached and (now - cached[0]) < settings.weather_cache_seconds:
        return cached[1]

    try:
        resp = httpx.get(
            FORECAST_URL,
            params={
                "latitude": lat,
                "longitude": lon,
                "current": "temperature_2m,relative_humidity_2m",
                "hourly": "relative_humidity_2m",
                "daily": "temperature_2m_max,temperature_2m_min,precipitation_probability_max",
                "forecast_days": 4,
                "timezone": "auto",
            },
            timeout=8.0,
        )
        resp.raise_for_status()
        raw = resp.json()
    except Exception as exc:
        raise WeatherUnavailableError("Weather service is currently unavailable.") from exc

    cur = raw.get("current") or {}
    daily_raw = raw.get("daily") or {}
    dates = daily_raw.get("time") or []
    tmax = daily_raw.get("temperature_2m_max") or []
    tmin = daily_raw.get("temperature_2m_min") or []
    rain = daily_raw.get("precipitation_probability_max") or []
    rh_by_day = _daily_max_humidity(raw.get("hourly") or {})

    days: list[dict[str, Any]] = []
    for i, d in enumerate(dates):
        days.append(
            {
                "date": d,
                "temp_max": tmax[i] if i < len(tmax) else None,
                "temp_min": tmin[i] if i < len(tmin) else None,
                "rain_chance": rain[i] if i < len(rain) else None,
                "humidity_max": rh_by_day.get(d),
            }
        )

    current_out = {
        "temperature_2m": cur.get("temperature_2m"),
        "relative_humidity_2m": cur.get("relative_humidity_2m"),
    }
    payload = {
        "latitude": raw.get("latitude", lat),
        "longitude": raw.get("longitude", lon),
        "timezone": raw.get("timezone"),
        "current": current_out,
        "daily": days,
        "risks": assess_risks(current_out, days),
        "attribution": "Weather data by Open-Meteo.com (CC BY 4.0)",
    }
    _cache[key] = (now, payload)
    return payload
