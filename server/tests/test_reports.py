"""周报聚合与状态历史（契约第 10 节）。"""

from __future__ import annotations

from fastapi.testclient import TestClient

LEVELS = ("recovery_first", "light_activity", "stable", "energetic")


def test_weekly_report_shape(client: TestClient) -> None:
    response = client.get(
        "/api/v1/reports/weekly", params={"user_id": "demo_user_002"}
    )
    assert response.status_code == 200

    data = response.json()["data"]
    assert data["user_id"] == "demo_user_002"
    assert set(data["daily_minutes"]) and len(data["daily_minutes"]) == 7
    assert sum(data["daily_minutes"]) == data["total_minutes"]
    assert data["completed_count"] >= 0
    assert data["total_distance_km"] >= 0
    assert 0 <= data["streak_days"] <= 7
    assert 0 <= data["average_intensity"] <= 5
    assert data["recommendation"]


def test_state_history(client: TestClient) -> None:
    response = client.get(
        "/api/v1/state/history",
        params={"user_id": "demo_user_001", "days": 7},
    )
    assert response.status_code == 200

    points = response.json()["data"]
    assert len(points) == 7
    for point in points:
        assert point["date"]
        assert point["level"] in LEVELS
        assert 0 <= point["energy_score"] <= 100
        assert point["sleep_hours"] > 0
        assert point["steps"] > 0


def test_history_days_limit(client: TestClient) -> None:
    points = client.get(
        "/api/v1/state/history",
        params={"user_id": "demo_user_001", "days": 3},
    ).json()["data"]
    assert len(points) == 3

    invalid = client.get(
        "/api/v1/state/history",
        params={"user_id": "demo_user_001", "days": 0},
    )
    assert invalid.status_code == 400


def test_micro_actions_endpoint(client: TestClient) -> None:
    response = client.get(
        "/api/v1/recommendations/micro-actions",
        params={"user_id": "demo_user_001", "limit": 3},
    )
    assert response.status_code == 200

    actions = response.json()["data"]
    assert actions
    assert len(actions) <= 3
    for action in actions:
        assert action["action_id"]
        assert action["reason"]
        assert action["intensity"] in ("low", "moderate")
        assert action["cautions"]
