"""反馈回路：幂等 409 与调整说明（契约第 9 节）。"""

from __future__ import annotations

import re

from fastapi.testclient import TestClient


def _payload(**overrides: object) -> dict[str, object]:
    payload: dict[str, object] = {
        "user_id": "demo_user_002",
        "session_id": "session-001",
        "rating": 5,
        "tags": ["准时"],
        "comment": "一起走得很舒服",
        "perceived_intensity": 2,
        "willing_to_repeat": True,
        "completed": True,
        "fatigue_after": 2,
    }
    payload.update(overrides)
    return payload


def test_feedback_accepts_and_adjusts(client: TestClient) -> None:
    response = client.post("/api/v1/feedback", json=_payload())
    assert response.status_code == 200

    data = response.json()["data"]
    assert data["accepted"] is True
    adjustment = data["adjustment"]
    assert adjustment["applied"] is True
    assert adjustment["duration_scale"] == 1.2
    assert adjustment["message"]


def test_duplicate_feedback_returns_409(client: TestClient) -> None:
    first = client.post("/api/v1/feedback", json=_payload())
    assert first.status_code == 200

    second = client.post("/api/v1/feedback", json=_payload())
    assert second.status_code == 409
    assert second.json()["error"]["code"] == "DUPLICATE_SUBMISSION"


def test_feedback_high_intensity_downgrades(client: TestClient) -> None:
    data = client.post(
        "/api/v1/feedback",
        json=_payload(
            session_id="session-002",
            perceived_intensity=5,
            fatigue_after=5,
            completed=True,
            willing_to_repeat=False,
        ),
    ).json()["data"]

    adjustment = data["adjustment"]
    assert adjustment["duration_scale"] == 0.7
    assert adjustment["intensity_downgrade"] is True


def test_feedback_rejects_unknown_skip_reason(client: TestClient) -> None:
    response = client.post(
        "/api/v1/feedback",
        json=_payload(session_id="session-003", skip_reason="lazy"),
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "INVALID_REQUEST"


def test_feedback_unknown_user(client: TestClient) -> None:
    response = client.post(
        "/api/v1/feedback", json=_payload(user_id="not_exists")
    )
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "USER_NOT_FOUND"


def test_recommendation_title_matches_duration(client: TestClient) -> None:
    client.post(
        "/api/v1/feedback",
        json=_payload(
            session_id="session-010",
            perceived_intensity=5,
            fatigue_after=5,
            completed=True,
            willing_to_repeat=False,
        ),
    )

    response = client.get(
        "/api/v1/recommendations/micro-actions",
        params={"user_id": "demo_user_002", "limit": 3},
    )
    assert response.status_code == 200

    actions = response.json()["data"]
    assert actions
    for action in actions:
        matched = re.search(r"(\d+) 分钟", action["title"])
        assert matched is not None
        assert int(matched.group(1)) == action["duration_minutes"]


def test_skipped_feedback_requires_skip_reason(client: TestClient) -> None:
    response = client.post(
        "/api/v1/feedback",
        json={
            "user_id": "demo_user_002",
            "session_id": "session-020",
            "completed": False,
        },
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "INVALID_REQUEST"


def test_skipped_feedback_rejects_rating(client: TestClient) -> None:
    response = client.post(
        "/api/v1/feedback",
        json={
            "user_id": "demo_user_002",
            "session_id": "session-021",
            "completed": False,
            "skip_reason": "too_tired",
            "rating": 4,
        },
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "INVALID_REQUEST"


def test_skipped_feedback_accepts_skip_reason(client: TestClient) -> None:
    response = client.post(
        "/api/v1/feedback",
        json={
            "user_id": "demo_user_002",
            "session_id": "session-022",
            "completed": False,
            "skip_reason": "too_tired",
        },
    )
    assert response.status_code == 200
    assert response.json()["data"]["accepted"] is True
