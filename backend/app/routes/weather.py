from fastapi import APIRouter, HTTPException, Query

from app.services import weather
from app.services.weather import WeatherUnavailableError

router = APIRouter(tags=["weather"])


@router.get("/weather/geocode")
def geocode_place(q: str = Query(..., min_length=2, max_length=120)):
    try:
        return weather.geocode(q)
    except WeatherUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc))


@router.get("/weather")
def get_weather(
    lat: float = Query(..., ge=-90.0, le=90.0),
    lon: float = Query(..., ge=-180.0, le=180.0),
):
    try:
        return weather.get_weather(lat, lon)
    except WeatherUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
