import pytest
from app.agents.food import FoodAgent

@pytest.mark.asyncio
async def test_food_agent_never_recommends_businesses():
    result = await FoodAgent().run({})
    text = str(result).lower()
    assert "regional_foods" in result
    assert "restaurant" not in text.split("scope")[0]
    assert "hotel" not in text.split("scope")[0]
