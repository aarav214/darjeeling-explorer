from .base import BaseAgent

class NavigationAgent(BaseAgent):
    name = "navigation"
    async def run(self, context: dict) -> dict:
        return {"status": "not_connected", "message": "Routing is not connected in this MVP. Add a routing provider before showing turn-by-turn directions or travel times."}
