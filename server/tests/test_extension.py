"""v1.1 兼容扩展：匿名展示、举报、拉黑与反馈可选字段（契约 12.1）。"""

from __future__ import annotations

from fastapi.testclient import TestClient

FEED_KEYS = {
    "id",
    "activity_type",
    "intensity",
    "content",
    "created_at",
    "anonymous",
    "like_count",
}


def _report(**overrides: object) -> dict[str, object]:
    payload: dict[str, object] = {
        "user_id": "demo_user_001",
        "target_type": "user",
        "target_id": "demo_user_003",
        "reason": "harassment",
        "description": "在房间里反复人身攻击",
    }
    payload.update(overrides)
    return payload


def test_anonymous_feed_without_author(client: TestClient) -> None:
    response = client.get("/api/v1/anonymous/feed")
    assert response.status_code == 200

    body = response.json()
    assert body["meta"]["version"] == "v1.1"
    assert body["meta"]["algorithm_version"] == "state-v1"

    items = body["data"]["items"]
    assert items
    for item in items:
        assert set(item) == FEED_KEYS
        assert item["anonymous"] is True
        assert "user_id" not in item
        assert "author_id" not in item


def test_report_accepts_then_conflicts(client: TestClient) -> None:
    first = client.post("/api/v1/reports", json=_report())
    assert first.status_code == 200
    assert first.json()["data"]["accepted"] is True

    second = client.post("/api/v1/reports", json=_report())
    assert second.status_code == 409
    assert second.json()["error"]["code"] == "DUPLICATE_SUBMISSION"


def test_report_rejects_bad_target_type(client: TestClient) -> None:
    response = client.post("/api/v1/reports", json=_report(target_type="planet"))
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "INVALID_REQUEST"


def test_report_rejects_blank_reason(client: TestClient) -> None:
    response = client.post("/api/v1/reports", json=_report(reason="   "))
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "INVALID_REQUEST"


def test_report_rejects_long_description(client: TestClient) -> None:
    response = client.post("/api/v1/reports", json=_report(description="x" * 201))
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"


def test_report_unknown_user(client: TestClient) -> None:
    response = client.post("/api/v1/reports", json=_report(user_id="ghost"))
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "USER_NOT_FOUND"


def test_block_writes_memory_only(client: TestClient) -> None:
    blocked = client.post(
        "/api/v1/blocks",
        json={
            "user_id": "demo_user_002",
            "target_user_id": "demo_user_003",
            "blocked": True,
        },
    )
    assert blocked.status_code == 200
    assert blocked.json()["data"]["blocked"] is True

    unblocked = client.post(
        "/api/v1/blocks",
        json={
            "user_id": "demo_user_002",
            "target_user_id": "demo_user_003",
            "blocked": False,
        },
    )
    assert unblocked.status_code == 200
    assert unblocked.json()["data"]["blocked"] is False


def test_block_unknown_user(client: TestClient) -> None:
    response = client.post(
        "/api/v1/blocks",
        json={
            "user_id": "ghost",
            "target_user_id": "demo_user_003",
            "blocked": True,
        },
    )
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "USER_NOT_FOUND"


def test_report_rejects_blank_target_id(client: TestClient) -> None:
    response = client.post("/api/v1/reports", json=_report(target_id="   "))
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "INVALID_REQUEST"


def test_block_rejects_blank_target_user(client: TestClient) -> None:
    response = client.post(
        "/api/v1/blocks",
        json={
            "user_id": "demo_user_002",
            "target_user_id": "   ",
            "blocked": True,
        },
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "INVALID_REQUEST"


def test_feedback_still_accepts_legacy_payload(client: TestClient) -> None:
    legacy = {
        "user_id": "demo_user_002",
        "session_id": "session-ext-1",
        "rating": 4,
        "completed": True,
    }
    assert client.post("/api/v1/feedback", json=legacy).status_code == 200


def test_feedback_accepts_optional_extension_fields(client: TestClient) -> None:
    extended = {
        "user_id": "demo_user_002",
        "session_id": "session-ext-2",
        "rating": 4,
        "completed": True,
        "completed_at": "2026-12-27T19:30:00+08:00",
        "buddy_id": "demo_user_003",
    }
    assert client.post("/api/v1/feedback", json=extended).status_code == 200
