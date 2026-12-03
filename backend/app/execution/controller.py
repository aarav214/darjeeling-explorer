import asyncio
from typing import Any

from .budget import ExecutionBudget


class AgentController:
    def __init__(self, budget: ExecutionBudget):
        self.budget = budget
        self.semaphore = asyncio.Semaphore(budget.limits.max_concurrent_agents)

    async def execute(self, agent: Any, context: dict) -> dict:
        await self.budget.consume_agent(agent.name)
        async with asyncio.timeout(self.budget.limits.timeout_seconds):
            async with self.semaphore:
                self.budget.check_deadline()
                await self.budget.consume_step()
                return await agent.run(context)
