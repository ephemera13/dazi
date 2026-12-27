"""状态计算：子分、总分、等级、展示档位、依据与理由（契约第 5 节）。"""

from __future__ import annotations

from .envelope import now_iso
from .models import (
    Evidence,
    Level,
    PersonalBaseline,
    Reason,
    SafetyResult,
    StateResult,
    SubjectiveFeedback,
    WearableToday,
)

WEIGHTS: dict[str, float] = {
    "sleep": 0.35,
    "recovery": 0.25,
    "activity": 0.20,
    "subjective": 0.20,
}

HEADLINES: dict[Level, str] = {
    Level.recovery_first: "今天先恢复，别硬练",
    Level.light_activity: "轻一点动，别加量",
    Level.stable: "状态平稳，按节奏来",
    Level.energetic: "状态不错，可以往前一步",
}

DISPLAY_CONCLUSIONS: dict[Level, str] = {
    Level.recovery_first: "恢复一下",
    Level.light_activity: "恢复一下",
    Level.stable: "稳一稳",
    Level.energetic: "往前一步",
}

LEVEL_TAILS: dict[Level, str] = {
    Level.recovery_first: "先恢复比加练更重要",
    Level.light_activity: "轻量活动就够，不用加量",
    Level.stable: "按平常节奏活动即可",
    Level.energetic: "可以适当加一点强度",
}


def fmt_number(value: float) -> str:
    rounded = round(float(value), 1)
    if rounded.is_integer():
        return str(int(rounded))
    return f"{rounded}"


def clamp(value: float, low: float = 0.0, high: float = 100.0) -> float:
    return max(low, min(high, value))


def sedentary_score(minutes: float) -> float:
    if minutes < 60:
        return 40.0
    if minutes < 120:
        return 25.0
    if minutes < 240:
        return 10.0
    return 0.0


def hrv_delta_pct(wearable: WearableToday, baseline: PersonalBaseline) -> float:
    if baseline.hrv_ms_median <= 0:
        return 0.0
    delta = wearable.hrv_ms - baseline.hrv_ms_median
    return round(delta / baseline.hrv_ms_median * 100, 2)


def compute_sub_scores(
    wearable: WearableToday,
    baseline: PersonalBaseline,
    feedback: SubjectiveFeedback | None,
) -> dict[str, float]:
    scores = {
        "sleep": clamp(wearable.sleep_score),
        "recovery": clamp(
            70
            - 3 * (wearable.resting_hr - baseline.resting_hr_median)
            + hrv_delta_pct(wearable, baseline)
        ),
        "activity": clamp(
            min(wearable.steps_today / 8000, 1) * 60
            + sedentary_score(wearable.sedentary_minutes)
        ),
    }
    if feedback is not None and feedback.fatigue_level is not None:
        scores["subjective"] = clamp((5 - feedback.fatigue_level) / 4 * 100)
    return scores


def total_score(scores: dict[str, float]) -> float:
    weight_sum = sum(WEIGHTS[key] for key in scores)
    if weight_sum <= 0:
        return 0.0
    weighted = sum(WEIGHTS[key] * value for key, value in scores.items())
    return round(weighted / weight_sum, 1)


def score_to_level(score: float) -> Level:
    if score < 40:
        return Level.recovery_first
    if score < 60:
        return Level.light_activity
    if score < 80:
        return Level.stable
    return Level.energetic


def score_and_level(
    wearable: WearableToday,
    baseline: PersonalBaseline,
    feedback: SubjectiveFeedback | None,
) -> tuple[float, Level]:
    scores = compute_sub_scores(wearable, baseline, feedback)
    energy = total_score(scores)
    return energy, score_to_level(energy)


def _sleep_evidence(
    wearable: WearableToday, baseline: PersonalBaseline
) -> tuple[Evidence, Reason]:
    diff = round(baseline.sleep_hours_median - wearable.sleep_hours, 1)
    if diff > 0:
        text = f"比平时少睡约 {fmt_number(diff)} 小时"
        impact = "negative"
        conclusion = "睡眠偏短"
    elif diff < 0:
        text = f"比平时多睡约 {fmt_number(abs(diff))} 小时"
        impact = "positive"
        conclusion = "睡眠充足"
    else:
        text = "与平时接近"
        impact = "neutral"
        conclusion = "睡眠正常"
    value = f"{fmt_number(wearable.sleep_hours)} 小时"
    evidence = Evidence(
        code="sleep",
        label="睡眠",
        value=value,
        baseline=f"平时 {fmt_number(baseline.sleep_hours_median)} 小时",
        impact=impact,
        text=text,
        value_number=wearable.sleep_hours,
        unit="小时",
        display_text=value,
    )
    return evidence, Reason(conclusion=conclusion, detail=text)


def _recovery_evidence(
    wearable: WearableToday, baseline: PersonalBaseline
) -> tuple[Evidence, Reason]:
    hr_diff = round(wearable.resting_hr - baseline.resting_hr_median, 1)
    pct = hrv_delta_pct(wearable, baseline)
    parts: list[str] = []
    if hr_diff > 0:
        parts.append(f"静息心率比平时高 {fmt_number(hr_diff)} bpm")
    elif hr_diff < 0:
        parts.append(f"静息心率比平时低 {fmt_number(abs(hr_diff))} bpm")
    if pct < 0:
        parts.append(f"HRV 低 {fmt_number(abs(pct))}%")
    elif pct > 0:
        parts.append(f"HRV 高 {fmt_number(pct)}%")
    text = "，".join(parts) if parts else "恢复指标与平时接近"
    if hr_diff > 3 or pct < -10:
        impact = "negative"
        conclusion = "恢复不足"
    elif hr_diff < 0 and pct > 0:
        impact = "positive"
        conclusion = "恢复良好"
    else:
        impact = "neutral"
        conclusion = "恢复尚可"
    evidence = Evidence(
        code="recovery",
        label="恢复",
        value=(
            f"{fmt_number(wearable.resting_hr)} bpm / "
            f"HRV {fmt_number(wearable.hrv_ms)} ms"
        ),
        baseline=(
            f"平时 {fmt_number(baseline.resting_hr_median)} bpm / "
            f"HRV {fmt_number(baseline.hrv_ms_median)} ms"
        ),
        impact=impact,
        text=text,
        value_number=wearable.resting_hr,
        unit="bpm",
        display_text=(
            f"{fmt_number(wearable.resting_hr)} bpm / "
            f"HRV {fmt_number(wearable.hrv_ms)} ms"
        ),
    )
    return evidence, Reason(conclusion=conclusion, detail=text)


def _activity_evidence(
    wearable: WearableToday, baseline: PersonalBaseline
) -> tuple[Evidence, Reason]:
    if (
        wearable.steps_today < baseline.steps_median * 0.8
        or wearable.sedentary_minutes >= 240
    ):
        impact = "negative"
        conclusion = "活动量偏低"
    elif wearable.steps_today >= baseline.steps_median:
        impact = "positive"
        conclusion = "活动量充足"
    else:
        impact = "neutral"
        conclusion = "活动量尚可"
    text = (
        f"久坐 {int(wearable.sedentary_minutes)} 分钟，"
        f"今日 {int(wearable.steps_today)} 步"
    )
    value = f"{int(wearable.steps_today)} 步"
    evidence = Evidence(
        code="activity",
        label="活动",
        value=value,
        baseline=f"平时 {int(baseline.steps_median)} 步",
        impact=impact,
        text=text,
        value_number=wearable.steps_today,
        unit="步",
        display_text=value,
    )
    return evidence, Reason(conclusion=conclusion, detail=text)


def _subjective_evidence(
    feedback: SubjectiveFeedback,
) -> tuple[Evidence, Reason] | None:
    fatigue = feedback.fatigue_level
    if fatigue is None:
        return None
    if fatigue >= 4:
        impact = "negative"
        conclusion = "主观疲惫"
    elif fatigue <= 2:
        impact = "positive"
        conclusion = "主观状态尚可"
    else:
        impact = "neutral"
        conclusion = "主观状态一般"
    text = f"自评疲惫 {fatigue}/5"
    evidence = Evidence(
        code="subjective",
        label="主观感受",
        value=f"疲惫 {fatigue}/5",
        baseline="1 很轻松，5 非常疲惫",
        impact=impact,
        text=text,
        value_number=float(fatigue),
        unit="级",
        display_text=f"疲惫 {fatigue}/5",
    )
    return evidence, Reason(conclusion=conclusion, detail=text)


def _summary(
    wearable: WearableToday,
    baseline: PersonalBaseline,
    level: Level,
) -> str:
    parts = [f"睡眠 {fmt_number(wearable.sleep_hours)} 小时"]
    hr_diff = round(wearable.resting_hr - baseline.resting_hr_median, 1)
    if hr_diff > 0:
        parts.append(f"静息心率比平时高 {fmt_number(hr_diff)} bpm")
    elif hr_diff < 0:
        parts.append(f"静息心率比平时低 {fmt_number(abs(hr_diff))} bpm")
    if wearable.sedentary_minutes >= 120:
        parts.append(f"久坐 {int(wearable.sedentary_minutes)} 分钟")
    return "、".join(parts) + f"，{LEVEL_TAILS[level]}。"


def _confidence(
    baseline: PersonalBaseline, feedback: SubjectiveFeedback | None
) -> str:
    if baseline.confidence == "low":
        return "medium"
    if feedback is None or feedback.fatigue_level is None:
        return "medium"
    return "high"


def evaluate(
    wearable: WearableToday,
    baseline: PersonalBaseline,
    feedback: SubjectiveFeedback | None,
    safety: SafetyResult,
) -> StateResult:
    scores = compute_sub_scores(wearable, baseline, feedback)
    energy = total_score(scores)
    level = score_to_level(energy)

    evidence: list[Evidence] = []
    reasons: list[Reason] = []
    pairs = [
        _sleep_evidence(wearable, baseline),
        _recovery_evidence(wearable, baseline),
        _activity_evidence(wearable, baseline),
    ]
    if feedback is not None:
        subjective = _subjective_evidence(feedback)
        if subjective is not None:
            pairs.append(subjective)
    for item, reason in pairs:
        evidence.append(item)
        reasons.append(reason)

    return StateResult(
        energy_score=energy,
        level=level,
        headline=HEADLINES[level],
        summary=_summary(wearable, baseline, level),
        evidence=evidence,
        confidence=_confidence(baseline, feedback),
        safety=safety,
        generated_at=now_iso(),
        sub_scores={key: round(value, 1) for key, value in scores.items()},
        display_conclusion=DISPLAY_CONCLUSIONS[level],
        reasons=reasons,
        recommended_actions=[],
    )
