"""AQI Data and Hourly Forecast Routes."""

from typing import Optional

from fastapi import APIRouter, Query

from app.services.aqi_provider import get_live_aqi
from app.services.forecast import get_hourly_forecast

router = APIRouter(prefix="/api/aqi", tags=["aqi"])


@router.get("", response_model=dict)
@router.get("/live", response_model=dict)
async def get_aqi_and_forecast(
    lat: float = Query(28.5355, ge=-90.0, le=90.0, description="Latitude"),
    lng: Optional[float] = Query(None, description="Longitude"),
    lon: Optional[float] = Query(None, description="Longitude"),
    city: str = Query("New Delhi", max_length=100, description="City or locality name"),
):
    """Retrieve live CPCB AQI and 24-hour forecast with safest outdoor window."""
    longitude = lon if lon is not None else (lng if lng is not None else 77.2410)
    reading = await get_live_aqi(latitude=lat, longitude=longitude, city_name=city)
    forecast = await get_hourly_forecast(latitude=lat, longitude=longitude)

    return {
        "reading": reading,
        "forecast": forecast,
    }
