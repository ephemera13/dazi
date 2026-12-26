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

TIME_WORDS: tuple[tuple[tuple[str, ...], int, int], ...] = (
    (("今晚", "今天晚上"), 19, 0),
    (("明早", "明天早上"), 7, 1),
    (("早上", "上午"), 9, 0),
    (("中午",), 12, 0),
    (("下午",), 15, 0),
    (("晚上",), 19, 0),
)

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


def _detect_activity(text: str) -> tuple[str | None, str | None]:
    for words, code, label in ACTIVITIES:
        if any(word in text for word in words):
            return code, label
    return None, None


def _detect_time(text: str) -> tuple[str | None, datetime | None]:
    today = datetime.now(SHANGHAI).date()
    for words, hour, day_offset in TIME_WORDS:
        for word in words:
            if word in text:
                target = today + timedelta(days=day_offset)
                moment = datetime.combine(
                    target, time(hour=hour), tzinfo=SHANGHAI
                )
                return word, moment
    hour_match = HOUR_PATTERN.search(text)
    if hour_match:
        hour = int(hour_match.group(1))
        minute = 0
        minute_match = MINUTE_PATTERN.search(text[hour_match.start() :])
        if minute_match and minute_match.group(1):
            minute = int(minute_match.group(1))
        if 0 <= hour <= 23 and 0 <= minute <= 59:
            moment = datetime.combine(
                today, time(hour=hour, minute=minute), tzinfo=SHANGHAI
            )
            return hour_match.group(0), moment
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
) -> PartnerConstraints:
    max_intensity = MAX_INTENSITY[energy_level]
    if max_intensity == "low":
        avoid = ["run", "light_strength"]
    elif max_intensity == "moderate":
        avoid = ["light_strength"]
    else:
        avoid = []
    if activity_code is not None:
        suitable = [activity_code]
    else:
        suitable = ["walk", "stretch"]
    return PartnerConstraints(
        max_intensity=max_intensity,
        suitable_activities=suitable,
        avoid_activities=avoid,
        safety_triggered=safety_triggered,
        energy_level=energy_level,
    )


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

    needs_clarification = bool(missing_slots)
    if safety_result.triggered:
        confidence = 0.95
    elif intent is Intent.unknown:
        confidence = 0.3
    elif needs_clarification:
        confidence = 0.6
    else:
        confidence = 0.9

    constraints = None
    if intent is Intent.find_partner:
        constraints = _constraints(
            energy_level, activity_code, safety_result.triggered
        )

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
