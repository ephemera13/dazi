"""三个演示场景的固定模拟数据与内存存储（契约第 6 节）。"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime, timedelta

from .envelope import SHANGHAI
from .models import PersonalBaseline, SubjectiveFeedback, WearableToday

# 场景一/二/三的今日穿戴数据。
# 说明：场景一 HRV 取 31.2 而非 31，是为了让「相对基线 40」恰好等于 −22%，
# 这样恢复子分正好 24，总分正好 34，与契约第 6 节复算一致。
WEARABLE_SPECS: dict[str, dict[str, float]] = {
    "demo_user_001": {
        "sleep_hours": 5.6,
        "sleep_score": 58,
        "resting_hr": 72,
        "hrv_ms": 31.2,
        "steps_today": 1800,
        "sedentary_minutes": 260,
        "active_minutes": 12,
    },
    "demo_user_002": {
        "sleep_hours": 7.2,
        "sleep_score": 82,
        "resting_hr": 63,
        "hrv_ms": 38.8,
        "steps_today": 6200,
        "sedentary_minutes": 90,
        "active_minutes": 35,
    },
    "demo_user_003": {
        "sleep_hours": 7.8,
        "sleep_score": 90,
        "resting_hr": 58,
        "hrv_ms": 44.8,
        "steps_today": 9100,
        "sedentary_minutes": 45,
        "active_minutes": 62,
    },
}

BASELINE_SPECS: dict[str, dict[str, float]] = {
    "demo_user_001": {
        "resting_hr_median": 64,
        "hrv_ms_median": 40,
        "sleep_hours_median": 7.4,
        "steps_median": 6500,
    },
    "demo_user_002": {
        "resting_hr_median": 62,
        "hrv_ms_median": 40,
        "sleep_hours_median": 7.0,
        "steps_median": 6000,
    },
    "demo_user_003": {
        "resting_hr_median": 60,
        "hrv_ms_median": 40,
        "sleep_hours_median": 7.1,
        "steps_median": 7000,
    },
}

# 三个场景对应的主观反馈（契约第 6 节：疲惫 4/5、2/5、1/5）。
DEFAULT_FEEDBACK: dict[str, SubjectiveFeedback] = {
    "demo_user_001": SubjectiveFeedback(
        fatigue_level=4, soreness_level=2, mood_level=3, available_minutes=10
    ),
    "demo_user_002": SubjectiveFeedback(
        fatigue_level=2, soreness_level=1, mood_level=4, available_minutes=30
    ),
    "demo_user_003": SubjectiveFeedback(
        fatigue_level=1, soreness_level=1, mood_level=5, available_minutes=45
    ),
}


# 预审白名单匿名展示数据：只保留展示字段，不持有作者 ID。
ANONYMOUS_FEED_SPECS: tuple[tuple[str, str, str, str, int, int], ...] = (
    ("af_001", "walk", "low", "状态一般，出门走了 10 分钟，回来舒服多了。", 12, 3),
    ("af_002", "stretch", "low", "睡前拉伸 8 分钟，肩颈没那么紧了。", 9, 8),
    ("af_003", "breathing", "low", "心里很乱，先做了 5 分钟呼吸，能坐下来了。", 21, 26),
    ("af_004", "walk", "moderate", "快走 20 分钟出了点汗，晚上睡得很沉。", 7, 50),
)


@dataclass
class Session:
    date: str
    minutes: int
    intensity: float
    distance_km: float


@dataclass
class Adjustment:
    duration_scale: float = 1.0
    intensity_downgrade: bool = False
    prefer_recovery: bool = False
    message: str | None = None


@dataclass
class Store:
    wearables: dict[str, WearableToday] = field(default_factory=dict)
    baselines: dict[str, PersonalBaseline] = field(default_factory=dict)
    sessions: dict[str, list[Session]] = field(default_factory=dict)
    history: dict[str, list[dict[str, object]]] = field(default_factory=dict)
    submissions: set[tuple[str, str]] = field(default_factory=set)
    adjustments: dict[str, Adjustment] = field(default_factory=dict)
    too_tired_streak: dict[str, int] = field(default_factory=dict)
    reports: set[tuple[str, str, str]] = field(default_factory=set)
    blocks: dict[tuple[str, str], bool] = field(default_factory=dict)
    anonymous_feed: list[dict[str, object]] = field(default_factory=list)


def _is_stale(recorded_at: datetime, now: datetime) -> bool:
    return (now - recorded_at) > timedelta(hours=6)


def _build_anonymous_feed(now: datetime) -> list[dict[str, object]]:
    items: list[dict[str, object]] = []
    for feed_id, activity, intensity, content, likes, hours in (
        ANONYMOUS_FEED_SPECS
    ):
        created = (now - timedelta(hours=hours)).replace(microsecond=0)
        items.append(
            {
                "id": feed_id,
                "activity_type": activity,
                "intensity": intensity,
                "content": content,
                "created_at": created.isoformat(),
                "anonymous": True,
                "like_count": likes,
            }
        )
    return items


def _build_wearable(user_id: str, today: date, now: datetime) -> WearableToday:
    spec = WEARABLE_SPECS[user_id]
    recorded = datetime.combine(today, datetime.min.time()).replace(
        hour=7, minute=30, tzinfo=SHANGHAI
    )
    return WearableToday(
        user_id=user_id,
        date=today.isoformat(),
        sleep_hours=spec["sleep_hours"],
        sleep_score=spec["sleep_score"],
        resting_hr=spec["resting_hr"],
        hrv_ms=spec["hrv_ms"],
        steps_today=spec["steps_today"],
        sedentary_minutes=spec["sedentary_minutes"],
        active_minutes=spec["active_minutes"],
        source="mock",
        recorded_at=recorded.replace(microsecond=0).isoformat(),
        is_stale=_is_stale(recorded, now),
    )


def _build_sessions(today: date) -> list[Session]:
    week_start = today - timedelta(days=today.weekday())
    sessions: list[Session] = []
    for offset in range(today.weekday() + 1):
        if offset % 2:
            continue
        sessions.append(
            Session(
                date=(week_start + timedelta(days=offset)).isoformat(),
                minutes=20 + offset * 5,
                intensity=2.0 + (offset % 3) * 0.5,
                distance_km=round(1.5 + offset * 0.3, 1),
            )
        )
    return sessions


def _build_history(
    baseline: PersonalBaseline, base_energy: float, today: date
) -> list[dict[str, object]]:
    points: list[dict[str, object]] = []
    for index in range(7):
        day = today - timedelta(days=7 - index)
        points.append(
            {
                "date": day.isoformat(),
                "energy_score": round(base_energy + (index % 5) * 3 - 6, 1),
                "sleep_hours": round(
                    baseline.sleep_hours_median - 0.5 + (index % 3) * 0.4, 1
                ),
                "steps": int(baseline.steps_median - 800 + (index % 4) * 500),
            }
        )
    return points


# 场景分数对应的历史基线分，用于 state/history 演示数据。
HISTORY_BASE_ENERGY: dict[str, float] = {
    "demo_user_001": 44,
    "demo_user_002": 68,
    "demo_user_003": 82,
}


def build_store(today: date | None = None) -> Store:
    now = datetime.now(SHANGHAI)
    today = today or now.date()
    store = Store()
    store.anonymous_feed = _build_anonymous_feed(now)
    for user_id in WEARABLE_SPECS:
        spec = BASELINE_SPECS[user_id]
        store.wearables[user_id] = _build_wearable(user_id, today, now)
        store.baselines[user_id] = PersonalBaseline(
            user_id=user_id,
            window_days=7,
            resting_hr_median=spec["resting_hr_median"],
            hrv_ms_median=spec["hrv_ms_median"],
            sleep_hours_median=spec["sleep_hours_median"],
            steps_median=spec["steps_median"],
            confidence="high",
        )
        store.sessions[user_id] = _build_sessions(today)
        store.history[user_id] = _build_history(
            store.baselines[user_id], HISTORY_BASE_ENERGY[user_id], today
        )
        store.adjustments[user_id] = Adjustment()
    return store
