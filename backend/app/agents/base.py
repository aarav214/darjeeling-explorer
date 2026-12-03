from typing import Any


class BaseAgent:
    name = "base"
    async def run(self, context: dict[str, Any]) -> dict[str, Any]:
        raise NotImplementedError
