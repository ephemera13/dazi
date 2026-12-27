"""周报聚合与状态历史（契约第 10 节）。"""

from __future__ import annotations

from datetime import date, timedelta

from .mock_data import Session, Store
from .state_service import score_to_level


def _today(store: Store, user_id: str) -> date:
    return date.fromisoformat(store.wearables[user_id].date)


def weekly(store: Store, user_id: str) -> dict[str, object]:
    today = _today(store, user_id)
    week_start = today - timedelta(days=today.weekday())
    sessions: list[Session] = [
        item
        for item in store.sessions.get(user_id, [])
        if week_start <= date.fromisoformat(item.date) <= today
    ]

    daily_minutes = [0] * 7
    for item in sessions:
        daily_minutes[date.fromisoformat(item.date).weekday()] += item.minutes

    total_minutes = sum(daily_minutes)
    total_distance = round(sum(item.distance_km for item in sessions), 1)
    if total_minutes > 0:
        weighted = sum(item.intensity * item.minutes for item in sessions)
        average_intensity = round(weighted / total_minutes, 1)
    else:
        average_intensity = 0.0

    streak = 0
    index = today.weekday()
    while index >= 0 and daily_minutes[index] > 0:
        streak += 1
        index -= 1

    if total_minutes == 0:
        recommendation = "本周还没有完成记录，先定一次 10 分钟轻活动。"
    elif total_minutes < 60:
        recommendation = (
            f"本周完成 {len(sessions)} 次、共 {total_minutes} 分钟，"
            f"节奏还可以，下周加一次轻量活动。"
        )
    else:
        recommendation = (
            f"本周完成 {len(sessions)} 次、共 {total_minutes} 分钟，"
            f"保持这个节奏。"
        )

    adjustment = store.adjustments.get(user_id)
    if adjustment is not None and adjustment.message:
        recommendation = f"{recommendation}已为你微调：{adjustment.message}"

    return {
        "user_id": user_id,
        "week_start": week_start.isoformat(),
        "week_end": (week_start + timedelta(days=6)).isoformat(),
        "completed_count": len(sessions),
        "total_minutes": total_minutes,
        "total_distance_km": total_distance,
        "streak_days": streak,
        "average_intensity": average_intensity,
        "daily_minutes": daily_minutes,
        "recommendation": recommendation,
    }


def history(store: Store, user_id: str, days: int) -> list[dict[str, object]]:
    points = store.history.get(user_id, [])[-days:]
    result: list[dict[str, object]] = []
    for point in points:
        score = float(point["energy_score"])  # type: ignore[arg-type]
        result.append(
            {
                "date": point["date"],
                "energy_score": score,
                "level": score_to_level(score).value,
                "sleep_hours": point["sleep_hours"],
                "steps": point["steps"],
            }
        )
    return result
