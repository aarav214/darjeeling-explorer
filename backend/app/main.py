
import os
from pathlib import Path
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parents[2]
load_dotenv(ROOT_DIR / '.env', override=False)
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.agents.orchestrator import Orchestrator
from app.execution.policies import ProviderLimits
from app.providers.client import ProviderClient
from app.providers.gemini import GeminiClient
from app.providers.openai_compatible import OpenAICompatibleClient
from app.schemas.models import ExploreRequest, ExploreResponse


@asynccontextmanager
async def lifespan(app: FastAPI):
    limits = ProviderLimits(
        requests_per_minute=int(os.getenv("PROVIDER_RPM", "5")),
        max_concurrent_requests=int(os.getenv("PROVIDER_CONCURRENCY", "1")),
        max_retries=int(os.getenv("PROVIDER_MAX_RETRIES", "2")),
        request_timeout_seconds=float(
            os.getenv("PROVIDER_TIMEOUT_SECONDS", "25")
        ),
    )

    http = httpx.AsyncClient()
    gate = ProviderClient(
        rpm=limits.requests_per_minute,
        concurrency=limits.max_concurrent_requests,
        retries=limits.max_retries,
        timeout=limits.request_timeout_seconds,
    )

    app.state.orchestrator = Orchestrator([
    GeminiClient(gate, http),
    OpenAICompatibleClient("glm", gate, http),
])

    yield

    await http.aclose()


app = FastAPI(
    title="Darjeeling Explorer API",
    version="0.2.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "service": "darjeeling-explorer-api",
    }


@app.post("/api/explore", response_model=ExploreResponse)
async def explore(payload: ExploreRequest):
    try:
        return await app.state.orchestrator.explore(
            payload.model_dump()
        )
    except TimeoutError:
        raise HTTPException(
            status_code=504,
            detail="Exploration workflow timed out. Please try again shortly.",
        )
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Exploration workflow failed. Please retry later.",
        )
