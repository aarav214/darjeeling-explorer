from dataclasses import dataclass


@dataclass(frozen=True)
class WorkflowLimits:
    max_agent_calls: int = 12
    max_tool_calls: int = 16
    max_steps: int = 8
    max_concurrent_agents: int = 4
    max_estimated_tokens: int = 10_000
    timeout_seconds: float = 40.0


@dataclass(frozen=True)
class ProviderLimits:
    # Start conservatively. Set these below the actual quota for your API key/project.
    requests_per_minute: int = 10
    max_concurrent_requests: int = 2
    max_retries: int = 3
    request_timeout_seconds: float = 20.0


AGENT_LIMITS = {
    "discovery": 2,
    "culture": 1,
    "food": 1,
    "navigation": 1,
    "safety": 2,
    "quest": 1,
}
