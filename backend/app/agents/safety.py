from .base import BaseAgent

class SafetyAgent(BaseAgent):
    name = "safety"
    async def run(self, context: dict) -> dict:
        return {"status": "unknown", "verified_alerts": [], "general_precautions": ["Follow forest and wildlife authority instructions", "Avoid approaching or feeding animals", "Check weather and local advisories before setting out", "Use marked/public routes and follow local closure notices"], "message": "No live hazard, weather, road-closure or wildlife-alert source is connected. Route safety is unknown, not verified."}
