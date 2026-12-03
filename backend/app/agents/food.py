from .base import BaseAgent


class FoodAgent(BaseAgent):
    name = "food"

    async def run(self, context: dict) -> dict:
        # Deliberately excludes restaurants, hotels, vendors and commercial rankings.
        foods = [
            {"name": "Momos", "description": "Dumplings commonly found across Himalayan food traditions.", "ingredients": ["dough", "vegetable or meat filling"], "cultural_context": "A widely recognised Himalayan-region comfort food."},
            {"name": "Thukpa", "description": "A warming noodle soup with regional variations.", "ingredients": ["noodles", "broth", "vegetables; sometimes meat"], "cultural_context": "Associated with Tibetan and Himalayan food traditions."},
            {"name": "Gundruk", "description": "A fermented leafy-green preparation.", "ingredients": ["fermented leafy greens"], "cultural_context": "A traditional food in Nepali communities."},
            {"name": "Kinema", "description": "A fermented soybean preparation.", "ingredients": ["soybeans"], "cultural_context": "Known in parts of the eastern Himalayan region."},
            {"name": "Sel Roti", "description": "A ring-shaped rice-based bread.", "ingredients": ["rice flour", "sugar", "oil"], "cultural_context": "A traditional Nepali festive food."},
            {"name": "Aloo Dum", "description": "A spiced potato preparation with local variations.", "ingredients": ["potatoes", "spices"], "cultural_context": "Popular in the wider Darjeeling–Nepali food landscape."},
        ]
        return {"regional_foods": foods, "scope": "Cuisine and food culture only; no restaurant, hotel, vendor or business recommendations."}
