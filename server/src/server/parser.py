"""规则版自然语言解析：关键词匹配，离线可用，不调用大模型。"""

from __future__ import annotations

import re
from datetime import datetime, time, timedelta

from . import safety
from .envelope import SHANGHAI
from .models import (
    Intent,
    Level,
    ParseResult,
    PartnerConstraints,
)

ACTIVITIES: tuple[tuple[tuple[str, ...], str, str], ...] = (
    (("散步", "走路", "遛弯", "走走"), "walk", "散步"),
    (("跑步", "慢跑", "跑"), "run", "跑步"),
    (("拉伸",), "stretch", "拉伸"),
    (("瑜伽", "活动度"), "mobility", "活动度"),
    (("力量", "撸铁"), "light_strength", "力量"),
    (("呼吸", "冥想"), "breathing", "呼吸"),
)

DATE_OFFSETS: tuple[tuple[tuple[str, ...], int], ...] = (
    (("明早", "明天早上", "明天"), 1),
    (("今晚", "今天晚上", "今天"), 0),
)

PERIOD_HOURS: tuple[tuple[tuple[str, ...], int], ...] = (
    (("今晚", "今天晚上"), 19),
    (("明早", "明天早上"), 7),
    (("早上", "上午"), 9),
    (("中午",), 12),
    (("下午",), 15),
    (("晚上",), 19),
)

PM_PERIODS = ("今晚", "今天晚上", "晚上", "下午")

HOUR_PATTERN = re.compile(r"(\d{1,2})\s*[点时]")
MINUTE_PATTERN = re.compile(r"[点时]\s*(\d{1,2})?\s*分?")
DURATION_MINUTE = re.compile(r"(\d+)\s*分钟")
DURATION_HOUR = re.compile(r"(\d+(?:\.\d+)?)\s*个?\s*小时")

LOCATIONS = ("公园", "操场", "健身房", "小区", "河边", "学校", "公司")

FIND_PARTNER_WORDS = ("找人", "找搭子", "搭子", "一起", "结伴", "约人", "同伴")
REQUEST_WORDS = ("推荐", "做什么", "来个", "微行动", "现在能练", "练点什么")
QUERY_WORDS = ("状态", "怎么样", "适合", "能不能练", "我该")
FEELING_WORDS = ("累", "困", "酸痛", "心情", "疲惫")

MAX_INTENSITY: dict[Level, str] = {
    Level.recovery_first: "low",
    Level.light_activity: "moderate",
    Level.stable: "moderate",
    Level.energetic: "high",
}

DEFAULT_SUITABLE = ("walk", "stretch")


def _detect_activity(text: str) -> tuple[str | None, str | None]:
    for words, code, label in ACTIVITIES:
        if any(word in text for word in words):
            return code, label
    return None, None


def _first_match(text: str, words: tuple[str, ...]) -> tuple[int, str] | None:
    """返回最左命中；同一起点时取更长的词。"""
    best: tuple[int, str] | None = None
    for word in words:
        index = text.find(word)
        if index < 0:
            continue
        if best is None or index < best[0] or (
            index == best[0] and len(word) > len(best[1])
        ):
            best = (index, word)
    return best


def _detect_time(text: str) -> tuple[str | None, datetime | None]:
    today = datetime.now(SHANGHAI).date()

    # 第 1 步：先定日期偏移，显式小时不再影响偏移。
    day_offset = 0
    date_word = None
    for words, offset in DATE_OFFSETS:
        found = _first_match(text, words)
        if found is not None:
            day_offset = offset
            date_word = found[1]
            break

    # 第 2 步：时段词只提供默认小时。
    period_word = None
    period_hour = None
    period_start = 0
    period_end = 0
    for words, hour in PERIOD_HOURS:
        found = _first_match(text, words)
        if found is not None:
            period_word = found[1]
            period_hour = hour
            period_start = found[0]
            period_end = found[0] + len(found[1])
            break

    target = today + timedelta(days=day_offset)

    # 第 3 步：有显式小时就以它为准。
    hour_match = HOUR_PATTERN.search(text)
    if hour_match:
        hour = int(hour_match.group(1))
        minute = 0
        minute_match = MINUTE_PATTERN.search(text[hour_match.start() :])
        if minute_match and minute_match.group(1):
            minute = int(minute_match.group(1))
        if 0 <= hour <= 23 and 0 <= minute <= 59:
            if period_word in PM_PERIODS and hour < 12:
                hour += 12
            clock = hour_match.group(0)
            gap = text[period_end : hour_match.start()]
            if period_word is not None and gap.strip() == "":
                clock = text[period_start : hour_match.end()]
            moment = datetime.combine(
                target, time(hour=hour, minute=minute), tzinfo=SHANGHAI
            )
            return clock, moment

    # 第 4 步：没有显式小时才回落到时段词默认小时。
    if period_hour is not None:
        moment = datetime.combine(
            target, time(hour=period_hour), tzinfo=SHANGHAI
        )
        return period_word, moment

    if date_word is not None:
        return date_word, None

    return None, None


def _detect_duration(text: str) -> int | None:
    hour_match = DURATION_HOUR.search(text)
    if hour_match:
        return int(float(hour_match.group(1)) * 60)
    minute_match = DURATION_MINUTE.search(text)
    if minute_match:
        return int(minute_match.group(1))
    return None


def _detect_intensity(text: str) -> str | None:
    if "低强度" in text:
        return "low"
    if "中等强度" in text:
        return "moderate"
    if "中强度" in text:
        return "moderate"
    if "高强度" in text:
        return "high"
    if any(word in text for word in ("慢", "轻", "轻松", "随便")):
        return "low"
    if any(word in text for word in ("快", "猛", "高强度", "大汗", "爆汗")):
        return "high"
    if "中等" in text:
        return "moderate"
    return None


def _detect_location(text: str) -> str | None:
    for word in LOCATIONS:
        if word in text:
            return word
    return None


def _detect_intent(text: str) -> Intent:
    if any(word in text for word in FIND_PARTNER_WORDS):
        return Intent.find_partner
    if any(word in text for word in REQUEST_WORDS):
        return Intent.request_micro_action
    if any(word in text for word in QUERY_WORDS):
        return Intent.query_state
    if any(word in text for word in FEELING_WORDS):
        return Intent.log_feeling
    return Intent.unknown


def _constraints(
    energy_level: Level,
    activity_code: str | None,
    safety_triggered: bool,
) -> tuple[PartnerConstraints, bool]:
    max_intensity = MAX_INTENSITY[energy_level]
    if max_intensity == "low":
        avoid = ["run", "light_strength"]
    elif max_intensity == "moderate":
        avoid = ["light_strength"]
    else:
        avoid = []
    blocked = False
    if activity_code is not None and activity_code not in avoid:
        suitable = [activity_code]
    else:
        blocked = activity_code is not None
        suitable = [item for item in DEFAULT_SUITABLE if item not in avoid]
    constraints = PartnerConstraints(
        max_intensity=max_intensity,
        suitable_activities=suitable,
        avoid_activities=avoid,
        safety_triggered=safety_triggered,
        energy_level=energy_level,
    )
    return constraints, blocked


def parse(text: str, energy_level: Level) -> ParseResult:
    safety_result = safety.check(text)
    activity_code, activity_label = _detect_activity(text)
    time_text, moment = _detect_time(text)
    duration = _detect_duration(text)
    intensity = _detect_intensity(text)
    location = _detect_location(text)

    if safety_result.triggered:
        intent = Intent.safety_concern
    else:
        intent = _detect_intent(text)

    missing_slots: list[str] = []
    clarification: str | None = None
    if intent is Intent.find_partner:
        if time_text is None:
            missing_slots.append("time_text")
        if activity_code is None:
            missing_slots.append("activity")
        if missing_slots:
            clarification = "想约在什么时候、做什么活动？我按你的状态帮你找合适的搭子。"

    constraints = None
    if intent is Intent.find_partner:
        constraints, blocked = _constraints(
            energy_level, activity_code, safety_result.triggered
        )
        if blocked:
            if "activity" not in missing_slots:
                missing_slots.append("activity")
            clarification = "你现在更适合散步或拉伸，要不要换成轻一点的活动？"

    needs_clarification = bool(missing_slots)
    if safety_result.triggered:
        confidence = 0.95
    elif intent is Intent.unknown:
        confidence = 0.3
    elif needs_clarification:
        confidence = 0.6
    else:
        confidence = 0.9

    return ParseResult(
        intent=intent,
        activity=activity_label,
        time_text=time_text,
        duration_minutes=duration,
        intensity=intensity,
        location_preference=location,
        missing_slots=missing_slots,
        needs_clarification=needs_clarification,
        clarification_question=clarification,
        confidence=confidence,
        safety=safety_result,
        activity_code=activity_code,
        activity_label=activity_label,
        scheduled_at=moment.replace(microsecond=0).isoformat()
        if moment is not None
        else None,
        partner_constraints=constraints,
    )
