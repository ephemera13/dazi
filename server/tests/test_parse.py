"""规则版解析：find_partner 与 partner_constraints。"""

from __future__ import annotations

from datetime import datetime, timedelta

from fastapi.testclient import TestClient

from server.envelope import SHANGHAI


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


def test_explicit_hour_overrides_evening_default(client: TestClient) -> None:
    data = client.post(
        "/api/v1/chat/parse",
        json={"user_id": "demo_user_002", "text": "今晚8点想找人散步"},
    ).json()["data"]

    assert data["intent"] == "find_partner"
    assert data["time_text"] == "今晚8点"
    assert data["scheduled_at"] is not None

    scheduled = datetime.fromisoformat(data["scheduled_at"])
    assert scheduled.utcoffset() is not None
    assert scheduled.date() == datetime.now(SHANGHAI).date()
    assert (scheduled.hour, scheduled.minute) == (20, 0)


def test_explicit_hour_keeps_original_spacing(client: TestClient) -> None:
    data = client.post(
        "/api/v1/chat/parse",
        json={"user_id": "demo_user_002", "text": "今晚 8 点想找人散步"},
    ).json()["data"]

    assert data["time_text"] == "今晚 8 点"

    scheduled = datetime.fromisoformat(data["scheduled_at"])
    assert scheduled.date() == datetime.now(SHANGHAI).date()
    assert (scheduled.hour, scheduled.minute) == (20, 0)


def test_explicit_hour_with_tomorrow_morning(client: TestClient) -> None:
    data = client.post(
        "/api/v1/chat/parse",
        json={"user_id": "demo_user_002", "text": "明早 8 点想找人跑步"},
    ).json()["data"]

    assert data["intent"] == "find_partner"
    assert data["activity_code"] == "run"
    assert data["time_text"] == "明早 8 点"

    scheduled = datetime.fromisoformat(data["scheduled_at"])
    tomorrow = datetime.now(SHANGHAI).date() + timedelta(days=1)
    assert scheduled.date() == tomorrow
    assert (scheduled.hour, scheduled.minute) == (8, 0)


def test_explicit_hour_with_afternoon_default(client: TestClient) -> None:
    data = client.post(
        "/api/v1/chat/parse",
        json={"user_id": "demo_user_002", "text": "下午 4 点想找人散步"},
    ).json()["data"]

    assert data["time_text"] == "下午 4 点"

    scheduled = datetime.fromisoformat(data["scheduled_at"])
    assert scheduled.date() == datetime.now(SHANGHAI).date()
    assert (scheduled.hour, scheduled.minute) == (16, 0)


def test_find_partner_blocked_activity_falls_back(client: TestClient) -> None:
    data = client.post(
        "/api/v1/chat/parse",
        json={"user_id": "demo_user_001", "text": "今晚想找人跑步"},
    ).json()["data"]

    assert data["intent"] == "find_partner"
    constraints = data["partner_constraints"]
    suitable = constraints["suitable_activities"]
    avoid = constraints["avoid_activities"]

    assert suitable
    assert set(suitable) & set(avoid) == set()
    assert "run" in avoid
    assert "run" not in suitable
    assert constraints["max_intensity"] == "low"
    assert data["needs_clarification"] is True
    assert data["clarification_question"]
    assert "散步" in data["clarification_question"]


def test_demo_sentence_with_explicit_intensity(client: TestClient) -> None:
    data = client.post(
        "/api/v1/chat/parse",
        json={
            "user_id": "demo_user_002",
            "text": "今晚七点找搭子一起去操场散步30分钟，低强度",
        },
    ).json()["data"]

    assert data["intent"] == "find_partner"
    assert data["activity_code"] == "walk"
    assert data["duration_minutes"] == 30
    assert data["location_preference"] == "操场"
    assert data["intensity"] == "low"


def test_intensity_mid_word(client: TestClient) -> None:
    data = client.post(
        "/api/v1/chat/parse",
        json={"user_id": "demo_user_002", "text": "今晚想找人散步，中强度"},
    ).json()["data"]

    assert data["intensity"] == "moderate"
