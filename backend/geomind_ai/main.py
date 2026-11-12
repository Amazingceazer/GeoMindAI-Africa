import json
import os
import urllib.error
import urllib.request

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="GeoMindAI Local Assistant")

try:
    from .intelligence import router as intelligence_router
except ImportError:
    from intelligence import router as intelligence_router

app.include_router(intelligence_router)

try:
    from .reports import router as reports_router
except ImportError:
    from reports import router as reports_router

app.include_router(reports_router)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "X-Review-Token"],
)

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen:0.5b")


class ChatRequest(BaseModel):
    query: str = Field(min_length=1, max_length=2000)
    language: str = "en"
    evidence: str = Field(min_length=1, max_length=8000)
    location: str = "Unknown"


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "GeoMindAI local assistant",
        "model": OLLAMA_MODEL,
    }


@app.post("/chat")
def chat(request: ChatRequest):
    language_names = {
        "en": "English",
        "ha": "Hausa",
        "ig": "Igbo",
        "yo": "Yoruba",
        "pcm": "Nigerian Pidgin",
    }
    language_name = language_names.get(request.language, "English")

    system_prompt = (
        "You are GeoMindAI, a careful geospatial information assistant "
        "for Nigeria. Explain only the evidence supplied to you. "
        "The evidence is authoritative for this response. "
        "Do not invent rainfall values, coordinates, facilities, "
        "flood events, warnings, risk levels, sources, or statistics. "
        "Do not claim that an area is flooded based only on rainfall "
        "or nearby OpenStreetMap features. Do not change the risk level "
        "or contradict the supplied evidence. If information is missing, "
        "say so clearly. Give practical, cautious explanations. "
        "Do not issue evacuation orders or present estimates as confirmed "
        "emergency alerts. Keep the answer concise and understandable. "
        f"Respond in {language_name}."
    )

    user_prompt = (
        f"User question: {request.query}\n"
        f"Location: {request.location}\n\n"
        f"Existing GeoMindAI analysis and evidence:\n{request.evidence}\n\n"
        "Explain this evidence in response to the user's question. "
        "Preserve all important limitations and uncertainty."
    )

    payload = {
        "model": OLLAMA_MODEL,
        "stream": False,
        "keep_alive": "10m",
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "options": {
            "temperature": 0.2,
            "num_predict": 48,
            "num_ctx": 768,
        },
    }

    req = urllib.request.Request(
        f"{OLLAMA_URL}/api/chat",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=90) as response:
            result = json.loads(response.read().decode("utf-8"))

        answer = result.get("message", {}).get("content", "").strip()

        if not answer:
            raise HTTPException(
                status_code=502,
                detail="The local model returned an empty response.",
            )

        return {
            "answer": answer,
            "model": OLLAMA_MODEL,
            "mode": "local_llm",
        }

    except HTTPException:
        raise
    except urllib.error.HTTPError as error:
        raise HTTPException(
            status_code=502,
            detail=f"Ollama returned HTTP {error.code}.",
        )
    except urllib.error.URLError:
        raise HTTPException(
            status_code=503,
            detail="Ollama is unavailable. Check that it is running.",
        )
    except TimeoutError:
        raise HTTPException(
            status_code=504,
            detail="The local model took too long to respond.",
        )
