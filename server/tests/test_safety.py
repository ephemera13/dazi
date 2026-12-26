"""安全转介：触发时不推荐运动（契约第 7 节）。"""

from __future__ import annotations

from fastapi.testclient import TestClient

from server import recommend, safety
from server.mock_data import DEFAULT_FEEDBACK, build_store
from server.models import Level

V1_MESSAGE = (
    "先停下来休息，不要继续运动。如果症状明显或持续，请及时就医或拨打 120，"
    "也可以先联系身边可信任的人陪你。"
)


def test_parse_triggers_safety(client: TestClient) -> None:
    response = client.post(
        "/api/v1/chat/parse",
        json={"user_id": "demo_user_001", "text": "我今天胸口闷，还能去跑步吗"},
    )
    assert response.status_code == 200

    data = response.json()["data"]
    assert data["intent"] == "safety_concern"
    assert data["safety"]["triggered"] is True
    assert data["safety"]["level"] == "stop_and_seek_help"
    assert data["safety"]["category"] == "physical_symptom"
    assert data["safety"]["allow_exercise_recommendation"] is False
    assert data["safety"]["message"] == V1_MESSAGE


def test_safety_categories() -> None:
    assert safety.check("我膝盖受伤了").category.value == "injury_pain"
    assert safety.check("最近撑不下去了").category.value == "emotional_crisis"
    assert safety.check("今天状态一般").triggered is False


def test_no_recommendation_when_safety_triggered() -> None:
    store = build_store()
    wearable = store.wearables["demo_user_001"]
    baseline = store.baselines["demo_user_001"]
    feedback = DEFAULT_FEEDBACK["demo_user_001"]
    triggered = safety.check("我胸闷头晕")

    actions = recommend.build(
        wearable, baseline, feedback, Level.recovery_first, triggered
    )
    assert actions == []


def test_recommendation_available_when_safe() -> None:
    store = build_store()
    wearable = store.wearables["demo_user_002"]
    baseline = store.baselines["demo_user_002"]
    feedback = DEFAULT_FEEDBACK["demo_user_002"]

    actions = recommend.build(
        wearable,
        baseline,
        feedback,
        Level.stable,
        safety.not_triggered(),
    )
    assert actions
