from datetime import datetime, timezone
import json
import math
import urllib.error
import urllib.request
from typing import Dict, List, Literal, Optional
from uuid import uuid4

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

router = APIRouter(prefix="/intelligence", tags=["Unified intelligence"])

ModuleStatus = Literal["available", "partial", "unavailable", "error", "demo"]
EvidenceType = Literal[
    "observed", "modelled", "estimated",
    "contextual", "sample", "self_reported", "unavailable"
]
Confidence = Literal["low", "medium", "high"]

ALLOWED_MODULES = {
    "flood",
    "weather",
    "healthcare",
    "pollution",
    "community",
    "agriculture",
    "community_reports",
}


class AssessmentScope(BaseModel):
    location: str = Field(min_length=1, max_length=200)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    radius_km: float = Field(gt=0, le=500)


class ModuleEvidence(BaseModel):
    status: ModuleStatus
    evidence_type: EvidenceType = "unavailable"
    provider: Optional[str] = Field(default=None, max_length=200)
    model: Optional[str] = Field(default=None, max_length=200)
    retrieved_at: Optional[str] = Field(default=None, max_length=100)
    spatial_scope: Optional[str] = Field(default=None, max_length=300)
    summary: str = Field(default="", max_length=3000)
    findings: List[str] = Field(default_factory=list, max_length=50)
    limitations: List[str] = Field(default_factory=list, max_length=50)
    confidence: Optional[Confidence] = None


class UnifiedAssessmentRequest(BaseModel):
    scope: AssessmentScope
    modules: Dict[str, ModuleEvidence]


@router.post("/assessments")
def create_unified_assessment(request: UnifiedAssessmentRequest):
    unknown = sorted(set(request.modules) - ALLOWED_MODULES)

    if unknown:
        raise HTTPException(
            status_code=422,
            detail=f"Unsupported module name(s): {', '.join(unknown)}",
        )

    # Include all registered modules, even when some were not assessed.
    modules = {}

    for name in sorted(ALLOWED_MODULES):
        evidence = request.modules.get(name)

        if evidence is None:
            modules[name] = ModuleEvidence(
                status="unavailable",
                evidence_type="unavailable",
                summary="No assessment evidence was supplied for this module.",
                limitations=[
                    "This module was not run or did not return evidence."
                ],
            ).model_dump()
        else:
            modules[name] = evidence.model_dump()

    # Unsubmitted modules remain in the response for API compatibility,
    # but must not make a focused assessment appear incomplete.
    submitted_statuses = [
        evidence.status for evidence in request.modules.values()
    ]

    if not submitted_statuses or all(
        status == "unavailable" for status in submitted_statuses
    ):
        assessment_status = "unavailable"
    elif any(
        status in {"error", "unavailable"} for status in submitted_statuses
    ):
        assessment_status = "partial"
    elif any(
        status in {"partial", "demo"} for status in submitted_statuses
    ):
        assessment_status = "partial"
    else:
        assessment_status = "available"

    return {
        "assessment_id": str(uuid4()),
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "status": assessment_status,
        "scope": request.scope.model_dump(),
        "modules": modules,
        "overall_risk_score": None,
        "overall_risk_level": None,
        "interpretation": (
            "This is a coordinated evidence summary, not a validated "
            "combined hazard score. Interpret each module using its own "
            "evidence, spatial coverage and limitations."
        ),
        "guardrails": [
            "Rainfall or weather forecasts alone do not establish flood extent or flood probability.",
            "OpenStreetMap facilities are contextual features, not proof of hazard or service capacity.",
            "Modelled values and estimates must not be described as direct measurements.",
            "Unavailable data must remain unavailable; it must not be interpreted as zero risk.",
            "This response is not an official emergency alert or evacuation instruction.",
        ],
    }


class PopulationRequest(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    radius_km: float = Field(gt=0, le=100)


def _screening_polygon(latitude: float, longitude: float, radius_km: float):
    """Create a geodesic circle polygon for the WorldPop area query."""
    earth_radius_km = 6371.0088
    angular_distance = radius_km / earth_radius_km
    lat1 = math.radians(latitude)
    lon1 = math.radians(longitude)
    coordinates = []

    for index in range(36):
        bearing = 2 * math.pi * index / 36
        lat2 = math.asin(
            math.sin(lat1) * math.cos(angular_distance)
            + math.cos(lat1) * math.sin(angular_distance) * math.cos(bearing)
        )
        lon2 = lon1 + math.atan2(
            math.sin(bearing) * math.sin(angular_distance) * math.cos(lat1),
            math.cos(angular_distance) - math.sin(lat1) * math.sin(lat2),
        )
        coordinates.append([math.degrees(lon2), math.degrees(lat2)])

    coordinates.append(coordinates[0])
    return {"type": "Polygon", "coordinates": [coordinates]}


@router.post("/population")
def get_screened_area_population(request: PopulationRequest):
    """Return a modelled WorldPop population estimate for a screening area."""
    payload = {
        "geojson": _screening_polygon(
            request.latitude, request.longitude, request.radius_km
        ),
        "year": 2026,
    }
    upstream_request = urllib.request.Request(
        "https://api.worldpop.org/v3/population",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(upstream_request, timeout=25) as response:
            result = json.loads(response.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, ValueError) as exc:
        raise HTTPException(
            status_code=502,
            detail="WorldPop population service is temporarily unavailable.",
        ) from exc

    data = result.get("data", result)
    if not isinstance(data, dict):
        raise HTTPException(status_code=502, detail="WorldPop returned an invalid response.")

    total = data.get("total_population")
    area = data.get("area_km2")
    density = data.get("population_density")
    year = data.get("data_year", payload["year"])

    if not isinstance(total, (int, float)) or not math.isfinite(total) or total < 0:
        raise HTTPException(status_code=502, detail="WorldPop did not return a valid population estimate.")

    return {
        "status": "available",
        "total_population": round(total),
        "area_km2": area,
        "population_density": density,
        "data_year": year,
        "data_source": "WorldPop Global2 R2025A, approximately 100 m grid",
        "retrieved_at": datetime.now(timezone.utc).isoformat(),
    }
