"""8 个 Mock API 端点（契约第 11 节）。"""

from __future__ import annotations

from fastapi import APIRouter, Request

from . import feedback as feedback_service
from . import parser, recommend, reports, safety, state_service
from .envelope import ApiError, envelope
from .mock_data import DEFAULT_FEEDBACK, Store
from .models import (
    FeedbackRequest,
    ParseRequest,
    PersonalBaseline,
    StateEvaluateRequest,
    SubjectiveFeedback,
    WearableToday,
)

router = APIRouter(prefix="/api/v1")


def _store(request: Request) -> Store:
    return request.app.state.store


def _wearable(store: Store, user_id: str) -> WearableToday:
    wearable = store.wearables.get(user_id)
    if wearable is None:
        raise ApiError("USER_NOT_FOUND")
    return wearable


def _baseline(store: Store, user_id: str) -> PersonalBaseline:
    baseline = store.baselines.get(user_id)
    if baseline is None:
        raise ApiError("USER_NOT_FOUND")
    return baseline


def _feedback_for(
    store: Store, user_id: str, provided: SubjectiveFeedback | None
) -> SubjectiveFeedback | None:
    if provided is not None:
        return provided
    return DEFAULT_FEEDBACK.get(user_id)


@router.get("/mock/users/{user_id}/wearable/today")
def get_wearable_today(user_id: str, request: Request) -> dict:
    store = _store(request)
    return envelope(_wearable(store, user_id).model_dump(mode="json"))


@router.get("/mock/users/{user_id}/baseline")
def get_baseline(user_id: str, request: Request) -> dict:
    store = _store(request)
    return envelope(_baseline(store, user_id).model_dump(mode="json"))


@router.post("/state/evaluate")
def evaluate_state(payload: StateEvaluateRequest, request: Request) -> dict:
    store = _store(request)
    wearable = _wearable(store, payload.user_id)
    baseline = _baseline(store, payload.user_id)
    feedback = _feedback_for(store, payload.user_id, payload.subjective_feedback)
    result = state_service.evaluate(
        wearable, baseline, feedback, safety.not_triggered()
    )
    result.recommended_actions = recommend.build(
        wearable,
        baseline,
        feedback,
        result.level,
        result.safety,
        store.adjustments.get(payload.user_id),
        3,
    )
    return envelope(result.model_dump(mode="json"))


@router.get("/recommendations/micro-actions")
def list_micro_actions(
    user_id: str, request: Request, limit: int = 3
) -> dict:
    if limit < 1 or limit > 10:
        raise ApiError("INVALID_REQUEST", "limit 需在 1 到 10 之间")
    store = _store(request)
    wearable = _wearable(store, user_id)
    baseline = _baseline(store, user_id)
    feedback = _feedback_for(store, user_id, None)
    _, level = state_service.score_and_level(wearable, baseline, feedback)
    actions = recommend.build(
        wearable,
        baseline,
        feedback,
        level,
        safety.not_triggered(),
        store.adjustments.get(user_id),
        limit,
    )
    return envelope([action.model_dump(mode="json") for action in actions])


@router.post("/chat/parse")
def parse_text(payload: ParseRequest, request: Request) -> dict:
    store = _store(request)
    wearable = _wearable(store, payload.user_id)
    baseline = _baseline(store, payload.user_id)
    feedback = _feedback_for(store, payload.user_id, None)
    _, level = state_service.score_and_level(wearable, baseline, feedback)
    result = parser.parse(payload.text, level)
    return envelope(result.model_dump(mode="json"))


@router.post("/feedback")
def submit_feedback(payload: FeedbackRequest, request: Request) -> dict:
    return envelope(feedback_service.submit(_store(request), payload))


@router.get("/reports/weekly")
def weekly_report(user_id: str, request: Request) -> dict:
    store = _store(request)
    _wearable(store, user_id)
    return envelope(reports.weekly(store, user_id))


@router.get("/state/history")
def state_history(user_id: str, request: Request, days: int = 7) -> dict:
    if days < 1 or days > 30:
        raise ApiError("INVALID_REQUEST", "days 需在 1 到 30 之间")
    store = _store(request)
    _wearable(store, user_id)
    return envelope(reports.history(store, user_id, days))
