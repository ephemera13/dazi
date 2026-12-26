"""微行动推荐规则（契约第 8 节）与反馈调整的应用。"""

from __future__ import annotations

from dataclasses import dataclass

from .mock_data import Adjustment
from .models import (
    Level,
    MicroAction,
    PersonalBaseline,
    SafetyResult,
    SubjectiveFeedback,
    WearableToday,
)

RECOVERY_TYPES = ("walk", "stretch", "breathing")

CAUTIONS = ["如头晕胸闷立即停止"]
STRENGTH_CAUTIONS = ["关节不适立即停止", "如头晕胸闷立即停止"]


@dataclass(frozen=True)
class ActionSpec:
    action_id: str
    title: str
    type: str
    duration_minutes: int
    intensity: str
    suitable_for: tuple[str, ...]


SPECS: tuple[ActionSpec, ...] = (
    ActionSpec(
        action_id="walk_10min",
        title="慢走 10 分钟",
        type="walk",
        duration_minutes=10,
        intensity="low",
        suitable_for=("recovery_first", "light_activity", "stable"),
    ),
    ActionSpec(
        action_id="stretch_8min",
        title="全身拉伸 8 分钟",
        type="stretch",
        duration_minutes=8,
        intensity="low",
        suitable_for=(
            "recovery_first",
            "light_activity",
            "stable",
            "energetic",
        ),
    ),
    ActionSpec(
        action_id="breathing_5min",
        title="呼吸放松 5 分钟",
        type="breathing",
        duration_minutes=5,
        intensity="low",
        suitable_for=(
            "recovery_first",
            "light_activity",
            "stable",
            "energetic",
        ),
    ),
    ActionSpec(
        action_id="mobility_10min",
        title="关节活动度 10 分钟",
        type="mobility",
        duration_minutes=10,
        intensity="low",
        suitable_for=("light_activity", "stable", "energetic"),
    ),
    ActionSpec(
        action_id="walk_20min",
        title="快走 20 分钟",
        type="walk",
        duration_minutes=20,
        intensity="moderate",
        suitable_for=("light_activity", "stable", "energetic"),
    ),
    ActionSpec(
        action_id="light_strength_15min",
        title="轻力量 15 分钟",
        type="light_strength",
        duration_minutes=15,
        intensity="moderate",
        suitable_for=("stable", "energetic"),
    ),
)


def _reason(
    spec: ActionSpec,
    wearable: WearableToday,
    baseline: PersonalBaseline,
    feedback: SubjectiveFeedback | None,
) -> str:
    if spec.type == "walk":
        return (
            f"久坐已 {int(wearable.sedentary_minutes)} 分钟，"
            f"先动起来比加量更重要"
        )
    if spec.type == "stretch":
        return (
            f"今天睡了 {wearable.sleep_hours} 小时，"
            f"平时 {baseline.sleep_hours_median} 小时，先放松"
        )
    if spec.type == "breathing":
        if feedback is not None and feedback.fatigue_level is not None:
            return f"自评疲惫 {feedback.fatigue_level}/5，先用呼吸把状态降下来"
        return "先用呼吸把状态降下来"
    if spec.type == "mobility":
        if feedback is not None and feedback.soreness_level is not None:
            return f"酸痛自评 {feedback.soreness_level}/5，用活动度代替力量"
        return "用活动度练习代替力量训练"
    return f"今日已走 {int(wearable.steps_today)} 步，可做一次轻力量巩固"


def _eligible(spec: ActionSpec, level: Level, recovery_only: bool) -> bool:
    if level is Level.recovery_first or recovery_only:
        return (
            spec.intensity == "low"
            and spec.duration_minutes <= 10
            and spec.type in RECOVERY_TYPES
        )
    return level.value in spec.suitable_for


def _priority(
    spec: ActionSpec,
    sedentary_high: bool,
    soreness_high: bool,
) -> int:
    if sedentary_high and spec.type in ("walk", "stretch"):
        return 0
    if soreness_high and spec.type in ("mobility", "breathing"):
        return 0
    return 1


def build(
    wearable: WearableToday,
    baseline: PersonalBaseline,
    feedback: SubjectiveFeedback | None,
    level: Level,
    safety: SafetyResult,
    adjustment: Adjustment | None = None,
    limit: int = 3,
) -> list[MicroAction]:
    if safety.triggered or not safety.allow_exercise_recommendation:
        return []

    recovery_only = bool(adjustment and adjustment.prefer_recovery)
    sedentary_high = wearable.sedentary_minutes >= 120
    soreness_high = bool(
        feedback is not None
        and feedback.soreness_level is not None
        and feedback.soreness_level >= 4
    )
    available = None
    if feedback is not None:
        available = feedback.available_minutes

    candidates = [spec for spec in SPECS if _eligible(spec, level, recovery_only)]
    if soreness_high:
        candidates = [
            spec for spec in candidates if spec.type != "light_strength"
        ]
    candidates.sort(
        key=lambda spec: _priority(spec, sedentary_high, soreness_high)
    )

    scale = adjustment.duration_scale if adjustment else 1.0
    downgrade = bool(adjustment and adjustment.intensity_downgrade)

    actions: list[MicroAction] = []
    for spec in candidates:
        duration = spec.duration_minutes
        if scale != 1.0:
            duration = round(duration * scale)
            duration = min(duration, 30)
        if available is not None and available > 0:
            duration = min(duration, available)
        if duration < 5:
            continue
        intensity = spec.intensity
        if downgrade and intensity == "moderate":
            intensity = "low"
        cautions = (
            STRENGTH_CAUTIONS
            if spec.type == "light_strength"
            else list(CAUTIONS)
        )
        actions.append(
            MicroAction(
                action_id=spec.action_id,
                title=spec.title,
                type=spec.type,
                duration_minutes=duration,
                intensity=intensity,
                reason=_reason(spec, wearable, baseline, feedback),
                suitable_for=list(spec.suitable_for),
                cautions=list(cautions),
            )
        )
        if len(actions) >= limit:
            break
    return actions
