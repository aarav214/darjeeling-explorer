import asyncio
import time
from collections import defaultdict
from dataclasses import dataclass, field

from .policies import AGENT_LIMITS, WorkflowLimits


class BudgetExceeded(Exception):
    pass


@dataclass
class ExecutionBudget:
    limits: WorkflowLimits = field(default_factory=WorkflowLimits)
    started_at: float = field(default_factory=time.monotonic)
    agent_calls: int = 0
    tool_calls: int = 0
    steps: int = 0
    estimated_tokens: int = 0
    per_agent: dict[str, int] = field(default_factory=lambda: defaultdict(int))
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)

    def check_deadline(self) -> None:
        if time.monotonic() - self.started_at >= self.limits.timeout_seconds:
            raise BudgetExceeded("Workflow deadline exceeded")

    async def consume_agent(self, name: str) -> None:
        async with self.lock:
            self.check_deadline()
            agent_cap = AGENT_LIMITS.get(name, 1)
            if self.per_agent[name] >= agent_cap:
                raise BudgetExceeded(f"Invocation limit reached for agent: {name}")
            if self.agent_calls >= self.limits.max_agent_calls:
                raise BudgetExceeded("Workflow agent-call budget exhausted")
            self.per_agent[name] += 1
            self.agent_calls += 1

    async def consume_tool(self) -> None:
        async with self.lock:
            self.check_deadline()
            if self.tool_calls >= self.limits.max_tool_calls:
                raise BudgetExceeded("Workflow tool-call budget exhausted")
            self.tool_calls += 1

    async def consume_step(self) -> None:
        async with self.lock:
            self.check_deadline()
            if self.steps >= self.limits.max_steps:
                raise BudgetExceeded("Workflow step budget exhausted")
            self.steps += 1

    async def reserve_tokens(self, estimate: int) -> None:
        async with self.lock:
            self.check_deadline()
            if estimate < 0 or self.estimated_tokens + estimate > self.limits.max_estimated_tokens:
                raise BudgetExceeded("Workflow token budget exhausted")
            self.estimated_tokens += estimate

    def snapshot(self) -> dict:
        return {
            "agent_calls": self.agent_calls,
            "tool_calls": self.tool_calls,
            "steps": self.steps,
            "estimated_tokens": self.estimated_tokens,
            "per_agent": dict(self.per_agent),
            "deadline_seconds": self.limits.timeout_seconds,
        }
