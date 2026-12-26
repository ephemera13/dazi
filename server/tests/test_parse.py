"""规则版解析：find_partner 与 partner_constraints。"""

from __future__ import annotations

from fastapi.testclient import TestClient


def test_find_partner_for_walk(client: TestClient) -> None:
    response = client.post(
        "/api/v1/chat/parse",
        json={"user_id": "demo_user_001", "text": "今晚想找人散步"},
    )
    assert response.status_code == 200

    data = response.json()["data"]
    assert data["intent"] == "find_partner"
    assert data["activity_code"] == "walk"
    assert data["activity_label"] == "散步"
    assert data["time_text"] == "今晚"
    assert data["scheduled_at"] is not None
    assert data["scheduled_at"].endswith("+08:00")
    assert data["needs_clarification"] is False
    assert data["missing_slots"] == []
    assert data["safety"]["triggered"] is False

    constraints = data["partner_constraints"]
    assert constraints is not None
    assert constraints["energy_level"] == "recovery_first"
    assert constraints["max_intensity"] == "low"
    assert constraints["suitable_activities"] == ["walk"]
    assert constraints["safety_triggered"] is False
    assert "run" in constraints["avoid_activities"]


def test_find_partner_missing_time(client: TestClient) -> None:
    data = client.post(
        "/api/v1/chat/parse",
        json={"user_id": "demo_user_003", "text": "想找人跑步"},
    ).json()["data"]

    assert data["intent"] == "find_partner"
    assert data["needs_clarification"] is True
    assert "time_text" in data["missing_slots"]
    assert data["clarification_question"]
    assert data["partner_constraints"]["energy_level"] == "energetic"


def test_quick_query_intents(client: TestClient) -> None:
    query = client.post(
        "/api/v1/chat/parse",
        json={"user_id": "demo_user_002", "text": "我今天状态怎么样"},
    ).json()["data"]
    assert query["intent"] == "query_state"

    action = client.post(
        "/api/v1/chat/parse",
        json={"user_id": "demo_user_002", "text": "推荐个现在能做的动作"},
    ).json()["data"]
    assert action["intent"] == "request_micro_action"

    feeling = client.post(
        "/api/v1/chat/parse",
        json={"user_id": "demo_user_002", "text": "今天有点累"},
    ).json()["data"]
    assert feeling["intent"] == "log_feeling"
