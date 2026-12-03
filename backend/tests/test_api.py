from fastapi.testclient import TestClient
from app.main import app


def test_explore_endpoint_returns_safe_demo_payload():
    with TestClient(app) as client:
        response = client.post("/api/explore", json={
            "area": "Darjeeling",
            "interests": ["nature", "food", "markets"],
            "include_quest": True,
        })
    assert response.status_code == 200
    payload = response.json()
    assert payload["food"]["data"]["scope"].startswith("Cuisine and food culture only")
    assert payload["safety"]["data"]["status"] == "unknown"
    assert payload["ai_enhanced"] is False
    assert payload["quest"] is not None
