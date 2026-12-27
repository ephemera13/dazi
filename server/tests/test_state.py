"""三个演示场景的分数、等级与展示档位（契约第 5、6 节）。"""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

SCENARIOS = [
    (
        "demo_user_001",
        {"fatigue_level": 4, "soreness_level": 2, "mood_level": 3},
        34.0,
        "recovery_first",
        "恢复一下",
        {"sleep": 58.0, "recovery": 24.0, "activity": 13.5, "subjective": 25.0},
    ),
    (
        "demo_user_002",
        {"fatigue_level": 2, "soreness_level": 1, "mood_level": 4},
        74.0,
        "stable",
        "稳一稳",
        {"sleep": 82.0, "recovery": 64.0, "activity": 71.5, "subjective": 75.0},
    ),
    (
        "demo_user_003",
        {"fatigue_level": 1, "soreness_level": 1, "mood_level": 5},
        93.5,
        "energetic",
        "往前一步",
        {"sleep": 90.0, "recovery": 88.0, "activity": 100.0, "subjective": 100.0},
    ),
]


@pytest.mark.parametrize(
    ("user_id", "feedback", "score", "level", "display", "sub_scores"),
    SCENARIOS,
)
def test_scenario_state(
    client: TestClient,
    user_id: str,
    feedback: dict[str, int],
    score: float,
    level: str,
    display: str,
    sub_scores: dict[str, float],
) -> None:
    response = client.post(
        "/api/v1/state/evaluate",
        json={"user_id": user_id, "subjective_feedback": feedback},
    )
    assert response.status_code == 200

    data = response.json()["data"]
    assert data["energy_score"] == score
    assert data["level"] == level
    assert data["display_conclusion"] == display
    assert data["sub_scores"] == sub_scores
    assert data["headline"]
    assert data["summary"]
    assert data["confidence"] in ("low", "medium", "high")
    assert data["generated_at"]


@pytest.mark.parametrize(
    ("user_id", "feedback", "score", "level", "display", "sub_scores"),
    SCENARIOS,
)
def test_state_has_reasons_and_actions(
    client: TestClient,
    user_id: str,
    feedback: dict[str, int],
    score: float,
    level: str,
    display: str,
    sub_scores: dict[str, float],
) -> None:
    data = client.post(
        "/api/v1/state/evaluate",
        json={"user_id": user_id, "subjective_feedback": feedback},
    ).json()["data"]

    assert data["reasons"]
    for reason in data["reasons"]:
        assert reason["conclusion"]
        assert reason["detail"]

    assert data["evidence"]
    for item in data["evidence"]:
        assert item["code"]
        assert item["display_text"]
        assert item["unit"]

    assert data["recommended_actions"]
    for action in data["recommended_actions"]:
        assert action["reason"]

    assert len(data["recommended_actions"]) <= 3


def test_recovery_first_only_low_intensity(client: TestClient) -> None:
    data = client.post(
        "/api/v1/state/evaluate",
        json={"user_id": "demo_user_001", "subjective_feedback": {"fatigue_level": 4}},
    ).json()["data"]

    assert data["level"] == "recovery_first"
    for action in data["recommended_actions"]:
        assert action["intensity"] == "low"
        assert action["duration_minutes"] <= 10
        assert action["type"] in ("walk", "stretch", "breathing")


def test_state_without_subjective_feedback(client: TestClient) -> None:
    response = client.post(
        "/api/v1/state/evaluate", json={"user_id": "demo_user_002"}
    )
    assert response.status_code == 200

    data = response.json()["data"]
    assert "subjective" in data["sub_scores"]
    assert data["reasons"]
