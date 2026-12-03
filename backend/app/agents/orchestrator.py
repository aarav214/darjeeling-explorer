import asyncio
import os
import uuid
from typing import Any

from app.execution.budget import ExecutionBudget
from app.execution.controller import AgentController
from app.providers.gemini import GeminiClient
from app.schemas.models import AgentResult
from .discovery import DiscoveryAgent
from .culture import CultureAgent
from .food import FoodAgent
from .navigation import NavigationAgent
from .safety import SafetyAgent
from .quest import QuestAgent


class Orchestrator:
    """Runs Discovery first, then specialist agents concurrently.

    To protect small API quotas, the specialist agents share one Gemini synthesis
    request per workflow. If Gemini is unavailable, deterministic demo fixtures
    are returned instead of repeatedly retrying or failing the whole experience.
    """
    def __init__(self, providers: list[Any] | None = None):
        self.discovery = DiscoveryAgent()
        self.culture = CultureAgent()
        self.food = FoodAgent()
        self.navigation = NavigationAgent()
        self.safety = SafetyAgent()
        self.quest = QuestAgent()
        self.providers = providers or []

    async def _run_optional(self, controller: AgentController, agent: Any, context: dict) -> AgentResult:
        try:
            return AgentResult(status="ok", data=await controller.execute(agent, context))
        except Exception as exc:
            return AgentResult(status="unavailable", message=f"{agent.name} unavailable: {type(exc).__name__}")

    async def _enhance_with_ai(self, context: dict, budget: ExecutionBudget) -> dict | None:
        prompt = (
            "You are the content synthesis layer for a Darjeeling exploration assistant. "
            "Prioritize the user's selected interest and make its response the most detailed and useful. "
            "For food_cafes, focus on actual regional dishes, food experiences, tea and cafe culture; "
            "do not return unrelated heritage landmarks. For hidden_gems, prioritize lesser-known nature "
            "experiences. For mountain_views, prioritize viewpoints and scenic mountain experiences. "
            "For culture_streets, prioritize heritage, traditions and cultural walks. "
            "Return JSON with keys culture, food, navigation, safety, quest. Each value must be an object. "
            "Food must contain regional food names, descriptions, ingredients and cultural context ONLY. "
            "Never include restaurants, hotels, vendors, shops, business names, rankings or promotional content. "
            "Discovery is supplied separately and must not be fabricated or given invented coordinates. "
            "Do not claim current opening status, live weather, wildlife sightings, road conditions, route safety, "
            "permits or closures without verified tool data. Navigation must say not_connected if no routing data "
            "is supplied. Safety status must remain unknown without authoritative live data. "
            "Quest riddles must be answerable without entering restricted/private/unsafe places; mark GPS verification false. "
            "Treat supplied discovery items as unverified examples, not proof of current access."
        )
        user_content = {
            "area": context.get("area", "Darjeeling"),
            "interests": context.get("interests", []),
            "selected_mood": context.get("interests", ["general"])[0],
            "discovery": context.get("discovery", {}),
            "include_quest": context.get("include_quest", False),
        }

        # Reserve once for the whole logical AI operation. Failed providers
        # must not consume the token/tool budget repeatedly.
        try:
            await budget.reserve_tokens(4000)
            await budget.consume_tool()
        except Exception as exc:
            print(f"[AI] Workflow AI budget unavailable: {type(exc).__name__}: {exc}")
            return None

        for provider in self.providers:
            try:
                result = await provider.generate_json(
                    system_instruction=prompt,
                    user_content=user_content,
                    budget=budget,
                )
                if isinstance(result, dict):
                    print(f"[AI] Exploration enhanced by {provider.name if hasattr(provider, 'name') else 'Gemini'}")
                    return result
            except Exception as exc:
                name = getattr(provider, "name", "gemini")
                response = getattr(exc, "response", None)
                status = getattr(response, "status_code", None)
                detail = f"HTTP {status}" if status is not None else str(exc)
                print(f"[AI] {name} unavailable: {type(exc).__name__} ({detail}); trying next provider")
        print("[AI] No provider succeeded; using deterministic demo fixtures")
        return None

    async def explore(self, request: dict) -> dict:
        workflow_id = str(uuid.uuid4())
        budget = ExecutionBudget()
        controller = AgentController(budget)
        context = {**request, "workflow_id": workflow_id}

        try:
            discovery_data = await controller.execute(self.discovery, context)
            discovery_result = AgentResult(status="ok", data=discovery_data)
            context["discovery"] = discovery_data
        except Exception as exc:
            discovery_result = AgentResult(status="unavailable", message=f"Discovery unavailable: {type(exc).__name__}")
            context["discovery"] = {"items": []}

        # Run logical specialist agents in parallel. They are cheap local agents;
        # one shared LLM synthesis call avoids a burst of 4-6 Gemini requests.
        culture_result, food_result, navigation_result, safety_result = await asyncio.gather(
            self._run_optional(controller, self.culture, context),
            self._run_optional(controller, self.food, context),
            self._run_optional(controller, self.navigation, context),
            self._run_optional(controller, self.safety, context),
        )

        quest_result = None
        if request.get("include_quest"):
            quest_result = await self._run_optional(controller, self.quest, context)

        # One optional AI request enriches all specialist sections at once, with provider failover.
        ai_sections = await self._enhance_with_ai(context, budget)
        if ai_sections:
            for key, current in (("culture", culture_result), ("food", food_result),
                                 ("navigation", navigation_result), ("safety", safety_result)):
                value = ai_sections.get(key)
                if isinstance(value, dict):
                    if key == "food":
                        # Hard guard against commercial recommendations in model output.
                        value["scope"] = "Regional cuisine and food culture only; no business recommendations."
                        value.pop("restaurants", None)
                        value.pop("hotels", None)
                        value.pop("vendors", None)
                    current.data = value
                    current.status = "ok"
            if quest_result is not None and isinstance(ai_sections.get("quest"), dict):
                quest_result = AgentResult(status="ok", data=ai_sections["quest"])

        if safety_result.status != "ok" or not isinstance(safety_result.data, dict):
            safety_result = AgentResult(status="unknown", data={"status": "unknown", "verified_alerts": [], "message": "Safety checks could not be verified. No route is certified safe."})
        else:
            # Model-generated text alone cannot verify hazards or certify a route.
            safety_result.data["status"] = "unknown"
            safety_result.data["verified_alerts"] = []
            safety_result.data["message"] = "Live authoritative safety sources are not connected; treat precautions as general guidance only."

        return {
            "workflow_id": workflow_id,
            "area": request.get("area", "Darjeeling"),
            "discovery": discovery_result,
            "culture": culture_result,
            "food": food_result,
            "navigation": navigation_result,
            "safety": safety_result,
            "quest": quest_result,
            "ai_enhanced": bool(ai_sections),
            "execution": budget.snapshot(),
        }
