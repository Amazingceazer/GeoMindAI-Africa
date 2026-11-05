from datetime import datetime, timezone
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
    "flood", "weather", "healthcare", "pollution", "community"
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

    # Include all five modules, even when some were not assessed.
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

    statuses = [item["status"] for item in modules.values()]

    if all(status == "unavailable" for status in statuses):
        assessment_status = "unavailable"
    elif any(status in {"error", "unavailable"} for status in statuses):
        assessment_status = "partial"
    elif any(status in {"partial", "demo"} for status in statuses):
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
