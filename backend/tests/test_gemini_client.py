import json
import os

import httpx
import pytest

from app.execution.budget import ExecutionBudget
from app.providers.client import ProviderClient
from app.providers.gemini import GeminiClient


@pytest.mark.asyncio
async def test_gemini_json_and_cache(monkeypatch):
    monkeypatch.setenv("GEMINI_ENABLED", "true")
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    calls = {"count": 0}

    def handler(request: httpx.Request):
        calls["count"] += 1
        payload = {"candidates": [{"content": {"parts": [{"text": json.dumps({"food": {"regional_foods": []}})}]}}]}
        return httpx.Response(200, json=payload)

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as http:
        client = GeminiClient(ProviderClient(rpm=10, concurrency=1, retries=0), http)
        budget = ExecutionBudget()
        args = {"system_instruction": "return json", "user_content": {"area": "Darjeeling"}, "budget": budget}
        first = await client.generate_json(**args)
        second = await client.generate_json(**args)

    assert first == second == {"food": {"regional_foods": []}}
    assert calls["count"] == 1
    assert budget.tool_calls == 1


@pytest.mark.asyncio
async def test_gemini_disabled_raises(monkeypatch):
    monkeypatch.setenv("GEMINI_ENABLED", "false")
    async with httpx.AsyncClient() as http:
        client = GeminiClient(ProviderClient(), http)
        with pytest.raises(Exception, match="not enabled"):
            await client.generate_json(
                system_instruction="x", user_content={}, budget=ExecutionBudget()
            )
