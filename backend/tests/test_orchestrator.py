import pytest
from app.agents.orchestrator import Orchestrator

@pytest.mark.asyncio
async def test_orchestrator_returns_all_core_agents():
    result = await Orchestrator().explore({"area": "Darjeeling", "include_quest": True})
    assert result["discovery"].status == "ok"
    assert result["food"].status == "ok"
    assert result["safety"].status == "ok"
    assert result["quest"] is not None
    assert result["execution"]["agent_calls"] <= 12
