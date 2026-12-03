from typing import Any, Literal
from pydantic import BaseModel, Field


class ExploreRequest(BaseModel):
    latitude: float | None = None
    longitude: float | None = None
    area: str = "Darjeeling"
    interests: list[str] = Field(default_factory=lambda: ["nature", "culture", "food"])
    include_quest: bool = False
    radius_km: float = Field(default=8, ge=1, le=30)


class DiscoveryItem(BaseModel):
    name: str
    category: Literal["sightseeing", "wildlife", "market", "heritage", "nature", "local_experience"]
    description: str
    activities: list[str] = Field(default_factory=list)
    latitude: float | None = None
    longitude: float | None = None
    verification_status: Literal["verified", "unverified", "unknown"] = "unverified"
    safety_notes: list[str] = Field(default_factory=list)


class FoodItem(BaseModel):
    name: str
    description: str
    ingredients: list[str] = Field(default_factory=list)
    cultural_context: str | None = None
    dietary_notes: list[str] = Field(default_factory=list)


class AgentResult(BaseModel):
    status: Literal["ok", "partial", "unavailable", "unknown"] = "ok"
    data: Any = None
    message: str | None = None


class ExploreResponse(BaseModel):
    workflow_id: str
    area: str
    discovery: AgentResult
    culture: AgentResult
    food: AgentResult
    navigation: AgentResult
    safety: AgentResult
    quest: AgentResult | None = None
    ai_enhanced: bool = False
    execution: dict
