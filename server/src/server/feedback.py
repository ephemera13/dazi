"""反馈回路：写入、幂等 409 与推荐调整（契约第 9 节）。"""

from __future__ import annotations

from .envelope import ApiError
from .mock_data import Adjustment, Store
from .models import FeedbackRequest

SKIP_REASONS = {"no_time", "too_tired", "not_interested", "other"}


def _compute_adjustment(store: Store, payload: FeedbackRequest) -> Adjustment:
    adjustment = Adjustment()
    notes: list[str] = []

    perceived = payload.perceived_intensity
    fatigue_after = payload.fatigue_after

    if (perceived is not None and perceived >= 4) or (
        fatigue_after is not None and fatigue_after >= 4
    ):
        adjustment.duration_scale = 0.7
        adjustment.intensity_downgrade = True
        notes.append("主观强度或事后疲惫偏高，下次同类推荐时长减 30% 并降一级强度")
    elif (
        payload.completed
        and payload.willing_to_repeat
        and perceived is not None
        and perceived <= 2
    ):
        adjustment.duration_scale = 1.2
        notes.append("你觉得轻松且愿意再来，下次时长增加 20%，上限 30 分钟")

    if payload.skip_reason == "too_tired":
        streak = store.too_tired_streak.get(payload.user_id, 0) + 1
        store.too_tired_streak[payload.user_id] = streak
        if streak >= 2:
            adjustment.prefer_recovery = True
            notes.append("连续两次因太累跳过，默认推荐改为恢复类")
    else:
        store.too_tired_streak[payload.user_id] = 0

    adjustment.message = "；".join(notes) if notes else None
    return adjustment


def submit(store: Store, payload: FeedbackRequest) -> dict[str, object]:
    if payload.user_id not in store.wearables:
        raise ApiError("USER_NOT_FOUND")
    if payload.skip_reason is not None and payload.skip_reason not in SKIP_REASONS:
        raise ApiError("INVALID_REQUEST", "skip_reason 取值不在枚举内")

    key = (payload.user_id, payload.session_id)
    if key in store.submissions:
        raise ApiError("DUPLICATE_SUBMISSION", "该次反馈已提交")
    store.submissions.add(key)

    adjustment = _compute_adjustment(store, payload)
    store.adjustments[payload.user_id] = adjustment

    return {
        "accepted": True,
        "session_id": payload.session_id,
        "adjustment": {
            "applied": adjustment.message is not None,
            "duration_scale": adjustment.duration_scale,
            "intensity_downgrade": adjustment.intensity_downgrade,
            "prefer_recovery": adjustment.prefer_recovery,
            "message": adjustment.message,
        },
    }
