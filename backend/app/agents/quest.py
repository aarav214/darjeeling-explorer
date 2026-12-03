from .base import BaseAgent

class QuestAgent(BaseAgent):
    name = "quest"
    async def run(self, context: dict) -> dict:
        return {"challenge": {"riddle": "Find a place where the mountains meet the morning sky. What makes visibility here change so quickly?", "hint": "Think about clouds, mist and changing weather.", "answer": "Mountain viewpoint conditions are strongly affected by weather and visibility."}, "mode": "demo_only", "message": "This sample riddle is not GPS-verified. Do not use it to direct users into restricted or unsafe areas."}
