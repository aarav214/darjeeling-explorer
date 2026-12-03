from .base import BaseAgent


class DiscoveryAgent(BaseAgent):
    name = "discovery"

    async def run(self, context: dict) -> dict:
        # Safe demo fixtures only. Replace with verified geospatial/place data before launch.
        area = context.get("area", "Darjeeling")
        examples = [
            {"name": "Tiger Hill area", "category": "sightseeing", "description": "A well-known viewpoint area; check access and weather before travelling.", "activities": ["mountain views", "sunrise viewing"], "verification_status": "unverified", "safety_notes": ["Visibility depends on weather", "Confirm current access locally"]},
            {"name": "Sukna forest region", "category": "wildlife", "description": "A forest landscape in the wider Siliguri–Darjeeling approach; wildlife observation must follow forest rules.", "activities": ["nature observation", "birdwatching where permitted"], "verification_status": "unverified", "safety_notes": ["Do not approach or feed wildlife", "Enter only where public access is permitted"]},
            {"name": "Ghoom local market area", "category": "market", "description": "An example of a local market experience for observing everyday community life.", "activities": ["local shopping", "observe local produce and crafts"], "verification_status": "unverified", "safety_notes": ["Check market days and operating hours"]},
        ]
        return {"area": area, "items": examples, "notice": "Demo examples only; confirm exact locations, coordinates, access and opening status before travel."}
