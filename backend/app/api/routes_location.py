"""Location Search Routes."""

from typing import List

from fastapi import APIRouter, Query

from app.services.geocoding import (
    GeocodingResult,
    reverse_geocode_indian_location,
    search_indian_locations,
)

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
