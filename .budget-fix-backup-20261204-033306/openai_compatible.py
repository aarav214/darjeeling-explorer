"""OpenAI-compatible adapters for DeepSeek, Moonshot Kimi and Zhipu GLM."""
import json
import os
from typing import Any

import httpx

from app.execution.budget import ExecutionBudget
from .client import ProviderClient


PROVIDERS = {
    "deepseek": {
        "key": "DEEPSEEK_API_KEY",
        "model_key": "DEEPSEEK_MODEL",
        "default_model": "deepseek-chat",
        "base_url": "https://api.deepseek.com/v1",
    },
    "kimi": {
        "key": "KIMI_API",
        "model_key": "KIMI_MODEL",
        "default_model": "moonshot-v1-8k",
        "base_url": "https://api.moonshot.cn/v1",
    },
    "glm": {
        "key": "GLM_API",
        "model_key": "GLM_MODEL",
        "default_model": "glm-4-flash",
        "base_url": "https://open.bigmodel.cn/api/paas/v4",
    },
}


class OpenAICompatibleClient:
    def __init__(self, name: str, gate: ProviderClient, http: httpx.AsyncClient):
        if name not in PROVIDERS:
            raise ValueError(f"Unsupported provider: {name}")
        config = PROVIDERS[name]
        self.name = name
        self.api_key = os.getenv(config["key"], "").strip()
        self.model = os.getenv(config["model_key"], config["default_model"]).strip()
        self.base_url = os.getenv(
            f"{name.upper()}_BASE_URL", config["base_url"]
        ).rstrip("/")
        self.gate = gate
        self.http = http

    async def generate_json(
        self,
        *,
        system_instruction: str,
        user_content: dict[str, Any],
        budget: ExecutionBudget,
        max_output_tokens: int = 1800,
    ) -> dict[str, Any]:
        if not self.api_key:
            raise RuntimeError(f"{self.name} API key is not configured")

        await budget.reserve_tokens(2000)
        await budget.consume_tool()

        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_instruction},
                {
                    "role": "user",
                    "content": json.dumps(user_content, ensure_ascii=False),
                },
            ],
            "temperature": 0.3,
            "max_tokens": max_output_tokens,
            "response_format": {"type": "json_object"},
        }

        async def operation():
            response = await self.http.post(
                f"{self.base_url}/chat/completions",
                headers={"Authorization": f"Bearer {self.api_key}"},
                json=payload,
                timeout=8.0,
            )
            response.raise_for_status()
            return response.json()

        # Fail over quickly instead of spending the whole workflow retrying one provider.
        raw = await self.gate.call(operation, retries=0)
        try:
            content = raw["choices"][0]["message"]["content"]
            result = json.loads(content)
        except (KeyError, IndexError, TypeError, json.JSONDecodeError) as exc:
            raise ValueError(f"{self.name} returned invalid JSON") from exc

        if not isinstance(result, dict):
            raise ValueError(f"{self.name} response must be a JSON object")
        return result
