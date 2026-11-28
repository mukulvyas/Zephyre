"""Location Search Routes."""

import asyncio
from typing import List, Optional

import httpx
from fastapi import APIRouter, Query
from pydantic import BaseModel

from app.services.geocoding import (
    GeocodingResult,
    reverse_geocode_indian_location,
    search_indian_locations,
)
from app.services.aqi_provider import get_live_aqi

router = APIRouter(prefix="/api/location", tags=["location"])


@router.get("/search", response_model=List[GeocodingResult])
async def search_locations(
    q: str = Query("", min_length=0, max_length=100, description="City or locality query in India")
):
    """Search for locations across India or get popular chips."""
    return await search_indian_locations(q)


@router.get("/reverse", response_model=GeocodingResult)
async def reverse_geocode(
    lat: float = Query(..., ge=-90.0, le=90.0, description="Latitude"),
    lon: float = Query(..., ge=-180.0, le=180.0, description="Longitude"),
):
    """Reverse geocode latitude and longitude to Indian locality and state."""
    return await reverse_geocode_indian_location(latitude=lat, longitude=lon)


class DetectLocationResponse(BaseModel):
    """Combined GPS location + live AQI for the detected coordinates."""
    location: GeocodingResult
    aqi: int
    aqi_category: str
    pm25: float
    pm10: Optional[float] = None
    humidity: Optional[float] = None
    temperature: Optional[float] = None
    station_name: str
    is_modelled: bool
    data_freshness_text: str


@router.get("/detect", response_model=DetectLocationResponse)
async def detect_location_with_aqi(
    lat: float = Query(..., ge=-90.0, le=90.0, description="Latitude from GPS"),
    lon: float = Query(..., ge=-180.0, le=180.0, description="Longitude from GPS"),
):
    """
    Single-call endpoint: reverse-geocodes GPS coordinates to an exact Indian locality
    and simultaneously fetches the live AQI for those exact coordinates.
    Returns both the precise location name and the real-time air quality data.
    """
    async with httpx.AsyncClient(timeout=8.0) as client:
        # Fire both requests in parallel
        geo_task = reverse_geocode_indian_location(latitude=lat, longitude=lon, client=client)
        # We need location name before AQI call; run them concurrently
        geo_result, _ = await asyncio.gather(
            geo_task,
            asyncio.sleep(0),  # placeholder to allow gather syntax
        )

    # Now fetch AQI with the resolved locality name for a better station label
    aqi_reading = await get_live_aqi(
        latitude=lat,
        longitude=lon,
        city_name=geo_result.display_name,
    )

    return DetectLocationResponse(
        location=geo_result,
        aqi=aqi_reading.aqi,
        aqi_category=aqi_reading.category,
        pm25=aqi_reading.pm25,
        pm10=aqi_reading.pm10,
        humidity=aqi_reading.humidity,
        temperature=aqi_reading.temperature,
        station_name=aqi_reading.station_name,
        is_modelled=aqi_reading.is_modelled,
        data_freshness_text=aqi_reading.data_freshness_text,
    )
