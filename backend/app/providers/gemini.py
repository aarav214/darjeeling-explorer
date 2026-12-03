"""Gemini REST adapter. All requests pass through the shared provider limiter."""
import json
import os
import time
import hashlib
from typing import Any

import httpx

from app.execution.budget import ExecutionBudget
from .client import ProviderClient


class GeminiNotConfigured(RuntimeError):
    pass


class GeminiClient:
    def __init__(self, provider_gate: ProviderClient, http: httpx.AsyncClient):
        self.gate = provider_gate
        self.http = http
        self.api_key = os.getenv("GEMINI_API_KEY", "").strip()
        self.model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
        self.base_url = os.getenv("GEMINI_BASE_URL", "https://generativelanguage.googleapis.com/v1beta").rstrip("/")
        self.enabled = os.getenv("GEMINI_ENABLED", "false").lower() == "true"
        self.cache_ttl_seconds = int(os.getenv("GEMINI_CACHE_TTL_SECONDS", "120"))
        self._cache: dict[str, tuple[float, dict[str, Any]]] = {}

    async def generate_json(
        self,
        *,
        system_instruction: str,
        user_content: dict[str, Any],
        budget: ExecutionBudget,
        max_output_tokens: int = 1800,
    ) -> dict[str, Any]:
        if not self.enabled or not self.api_key:
            raise GeminiNotConfigured("Gemini is not enabled or GEMINI_API_KEY is missing")

        cache_material = json.dumps({"system": system_instruction, "input": user_content, "model": self.model}, sort_keys=True, ensure_ascii=False)
        cache_key = hashlib.sha256(cache_material.encode("utf-8")).hexdigest()
        cached = self._cache.get(cache_key)
        if cached and cached[0] > time.monotonic():
            return cached[1]
        if cached:
            self._cache.pop(cache_key, None)

        # Reserve before sending; failed attempts still consume provider quota, but not
        # more than one workflow reservation is made for this single logical request.
        estimate = min(max_output_tokens + 1800, 4000)
        await budget.reserve_tokens(estimate)
        await budget.consume_tool()

        url = f"{self.base_url}/models/{self.model}:generateContent"
        payload = {
            "systemInstruction": {"parts": [{"text": system_instruction}]},
            "contents": [{"role": "user", "parts": [{"text": json.dumps(user_content, ensure_ascii=False)}]}],
            "generationConfig": {
                "temperature": 0.3,
                "responseMimeType": "application/json",
                "maxOutputTokens": max_output_tokens,
            },
        }

        async def operation():
            response = await self.http.post(
                url,
                params={"key": self.api_key},
                json=payload,
                timeout=None,  # ProviderClient applies the bounded timeout.
            )
            response.raise_for_status()
            return response.json()

        raw = await self.gate.call(operation)
        try:
            text = raw["candidates"][0]["content"]["parts"][0]["text"]
            result = json.loads(text)
        except (KeyError, IndexError, TypeError, json.JSONDecodeError) as exc:
            raise ValueError("Gemini returned an invalid JSON response") from exc
        if not isinstance(result, dict):
            raise ValueError("Gemini response must be a JSON object")
        self._cache[cache_key] = (time.monotonic() + self.cache_ttl_seconds, result)
        return result
