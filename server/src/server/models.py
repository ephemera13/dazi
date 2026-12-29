"""数据模型与枚举，字段名与 docs/b-data-contract.md v1.1 一致。"""

from __future__ import annotations

from enum import Enum

from pydantic import BaseModel, Field


class Level(str, Enum):
    recovery_first = "recovery_first"
    light_activity = "light_activity"
    stable = "stable"
    energetic = "energetic"


class SafetyLevel(str, Enum):
    none = "none"
    stop_and_seek_help = "stop_and_seek_help"


class SafetyCategory(str, Enum):
    none = "none"
    physical_symptom = "physical_symptom"
    injury_pain = "injury_pain"
    emotional_crisis = "emotional_crisis"


class Intent(str, Enum):
    query_state = "query_state"
    request_micro_action = "request_micro_action"
    find_partner = "find_partner"
    log_feeling = "log_feeling"
    safety_concern = "safety_concern"
    unknown = "unknown"


class SafetyResult(BaseModel):
    triggered: bool
    level: SafetyLevel = SafetyLevel.none
    category: SafetyCategory = SafetyCategory.none
    message: str | None = None
    allow_exercise_recommendation: bool = True


class WearableToday(BaseModel):
    user_id: str
    date: str
    sleep_hours: float
    sleep_score: float
    resting_hr: float
    hrv_ms: float
    steps_today: float
    sedentary_minutes: float
    active_minutes: float
    source: str = "mock"
    recorded_at: str
    is_stale: bool


class PersonalBaseline(BaseModel):
    user_id: str
    window_days: int = 7
    resting_hr_median: float
    hrv_ms_median: float
    sleep_hours_median: float
    steps_median: float
    confidence: str = "high"


class SubjectiveFeedback(BaseModel):
    fatigue_level: int | None = Field(default=None, ge=1, le=5)
    soreness_level: int | None = Field(default=None, ge=1, le=5)
    mood_level: int | None = Field(default=None, ge=1, le=5)
    available_minutes: int | None = Field(default=None, ge=0)


class Evidence(BaseModel):
    code: str
    label: str
    value: str
    baseline: str
    impact: str
    text: str
    value_number: float | None = None
    unit: str | None = None
    display_text: str | None = None


class Reason(BaseModel):
    conclusion: str
    detail: str


class MicroAction(BaseModel):
    action_id: str
    title: str
    type: str
    duration_minutes: int
    intensity: str
    reason: str
    suitable_for: list[str] = Field(default_factory=list)
    cautions: list[str] = Field(default_factory=list)


class StateResult(BaseModel):
    energy_score: float
    level: Level
    headline: str
    summary: str
    evidence: list[Evidence]
    confidence: str
    safety: SafetyResult
    generated_at: str
    sub_scores: dict[str, float]
    display_conclusion: str
    reasons: list[Reason]
    recommended_actions: list[MicroAction] = Field(default_factory=list)


class PartnerConstraints(BaseModel):
    max_intensity: str
    suitable_activities: list[str] = Field(default_factory=list)
    avoid_activities: list[str] = Field(default_factory=list)
    safety_triggered: bool = False
    energy_level: Level


class ParseResult(BaseModel):
    intent: Intent
    activity: str | None = None
    time_text: str | None = None
    duration_minutes: int | None = None
    intensity: str | None = None
    location_preference: str | None = None
    missing_slots: list[str] = Field(default_factory=list)
    needs_clarification: bool = False
    clarification_question: str | None = None
    confidence: float = 0.0
    safety: SafetyResult
    activity_code: str | None = None
    activity_label: str | None = None
    scheduled_at: str | None = None
    partner_constraints: PartnerConstraints | None = None


class StateEvaluateRequest(BaseModel):
    user_id: str
    subjective_feedback: SubjectiveFeedback | None = None


class ParseRequest(BaseModel):
    user_id: str
    text: str


class FeedbackRequest(BaseModel):
    user_id: str
    session_id: str
    rating: int | None = Field(default=None, ge=1, le=5)
    tags: list[str] = Field(default_factory=list)
    comment: str | None = Field(default=None, max_length=300)
    perceived_intensity: int | None = Field(default=None, ge=1, le=5)
    willing_to_repeat: bool | None = None
    completed: bool | None = None
    fatigue_after: int | None = Field(default=None, ge=1, le=5)
    skip_reason: str | None = None
    completed_at: str | None = None
    buddy_id: str | None = None


class ReportRequest(BaseModel):
    user_id: str
    target_type: str
    target_id: str
    reason: str
    description: str | None = Field(default=None, max_length=200)


class BlockRequest(BaseModel):
    user_id: str
    target_user_id: str
    blocked: bool
