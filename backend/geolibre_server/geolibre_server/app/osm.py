"""Secure server-side proxy for the Overpass.ch OpenStreetMap API."""

from __future__ import annotations

import json
import os
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

router = APIRouter(prefix="/osm", tags=["openstreetmap"])

OVERPASS_URL = "https://api.overpass.ch/v1/interpreter"
REQUEST_TIMEOUT_SECONDS = 75
MAX_RESPONSE_BYTES = 25 * 1024 * 1024


class OverpassRequest(BaseModel):
    query: str = Field(min_length=1, max_length=64_000)


@router.post("/overpass")
def run_overpass(request: OverpassRequest) -> dict:
    """Forward an Overpass QL query using the backend-only provider key."""

    query = request.query.strip()
    if not query:
        raise HTTPException(status_code=400, detail="An Overpass query is required.")

    api_key = os.environ.get("OVERPASS_CH_KEY", "").strip()
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="The Overpass provider key is not configured on the GeoLibre server.",
        )

    body = urlencode({"data": query}).encode("utf-8")
    upstream_request = Request(
        OVERPASS_URL,
        data=body,
        headers={
            "X-API-Key": api_key,
            "Accept": "application/json",
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": "GeoMindAI/0.1 OpenStreetMap data client",
        },
        method="POST",
    )

    try:
        with urlopen(
            upstream_request,
            timeout=REQUEST_TIMEOUT_SECONDS,
        ) as response:
            raw = response.read(MAX_RESPONSE_BYTES + 1)

        if len(raw) > MAX_RESPONSE_BYTES:
            raise HTTPException(
                status_code=413,
                detail="The OpenStreetMap response exceeded the allowed size.",
            )

        try:
            payload = json.loads(raw)
        except (json.JSONDecodeError, UnicodeDecodeError) as exc:
            raise HTTPException(
                status_code=502,
                detail="The OpenStreetMap provider returned an invalid JSON response.",
            ) from exc

        if not isinstance(payload, dict):
            raise HTTPException(
                status_code=502,
                detail="The OpenStreetMap provider returned an unexpected response.",
            )

        if payload.get("remark") and "elements" not in payload:
            remark = str(payload["remark"]).lower()
            status = 504 if "timeout" in remark or "timed out" in remark else 502
            raise HTTPException(
                status_code=status,
                detail="The OpenStreetMap provider could not complete the query.",
            )

        return payload

    except HTTPException:
        raise
    except HTTPError as exc:
        if exc.code in (400, 429, 504):
            status = exc.code
            message = {
                400: "The OpenStreetMap provider rejected the query.",
                429: "The OpenStreetMap provider rate limit was reached.",
                504: "The OpenStreetMap provider timed out.",
            }[status]
        elif exc.code in (401, 403):
            status = 502
            message = "The OpenStreetMap provider rejected its API credentials."
        else:
            status = 503
            message = "The OpenStreetMap provider is temporarily unavailable."

        raise HTTPException(status_code=status, detail=message) from exc
    except TimeoutError as exc:
        raise HTTPException(
            status_code=504,
            detail="The OpenStreetMap provider request timed out.",
        ) from exc
    except URLError as exc:
        raise HTTPException(
            status_code=503,
            detail="Could not connect to the OpenStreetMap provider.",
        ) from exc
