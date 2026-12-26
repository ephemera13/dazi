"""安全转介（契约第 7 节）。

三类文案尚未拍板，实现统一先沿用 v1 示例文案，不单独代拟
injury_pain 与 emotional_crisis 的措辞。
"""

from __future__ import annotations

from .models import SafetyCategory, SafetyLevel, SafetyResult

V1_EXAMPLE_MESSAGE = (
    "先停下来休息，不要继续运动。如果症状明显或持续，请及时就医或拨打 120，"
    "也可以先联系身边可信任的人陪你。"
)

TRIGGERS: dict[SafetyCategory, tuple[str, ...]] = {
    SafetyCategory.physical_symptom: (
        "胸痛",
        "胸闷",
        "胸口",
        "头晕",
        "站不稳",
        "呼吸困难",
        "喘不上",
        "心悸",
        "心慌",
    ),
    SafetyCategory.injury_pain: (
        "受伤",
        "扭伤",
        "拉伤",
        "骨折",
        "疼得厉害",
        "疼痛",
        "膝盖疼",
        "腰疼",
        "脚踝疼",
    ),
    SafetyCategory.emotional_crisis: (
        "不想活",
        "活着没意思",
        "想死",
        "撑不下去",
        "绝望",
        "崩溃",
    ),
}


def not_triggered() -> SafetyResult:
    return SafetyResult(
        triggered=False,
        level=SafetyLevel.none,
        category=SafetyCategory.none,
        message=None,
        allow_exercise_recommendation=True,
    )


def matched_category(text: str | None) -> SafetyCategory:
    if not text:
        return SafetyCategory.none
    for category, words in TRIGGERS.items():
        if any(word in text for word in words):
            return category
    return SafetyCategory.none


def check(text: str | None) -> SafetyResult:
    category = matched_category(text)
    if category is SafetyCategory.none:
        return not_triggered()
    return SafetyResult(
        triggered=True,
        level=SafetyLevel.stop_and_seek_help,
        category=category,
        message=V1_EXAMPLE_MESSAGE,
        allow_exercise_recommendation=False,
    )
