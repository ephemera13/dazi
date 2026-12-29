"""统一信封与错误码表（契约第 2.1、2.2 节）。"""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from server import routes
from server.app import create_app


def test_success_envelope(client: TestClient) -> None:
    response = client.get("/api/v1/mock/users/demo_user_001/wearable/today")
    assert response.status_code == 200

    body = response.json()
    assert set(body) == {"data", "meta"}
    assert body["data"]["user_id"] == "demo_user_001"
    assert body["data"]["source"] == "mock"
    assert body["data"]["is_stale"] in (True, False)
    assert body["data"]["recorded_at"]

    meta = body["meta"]
    assert meta["source"] == "mock"
    assert meta["version"] == "v1.1"
    assert meta["algorithm_version"] == "state-v1"
    assert meta["generated_at"]


def test_user_not_found_envelope(client: TestClient) -> None:
    response = client.get("/api/v1/mock/users/not_exists/wearable/today")
    assert response.status_code == 404

    body = response.json()
    assert set(body) == {"error"}
    assert body["error"]["code"] == "USER_NOT_FOUND"
    assert body["error"]["message"] == "测试账号不存在"
    assert body["error"]["details"] is None


def test_validation_error_envelope(client: TestClient) -> None:
    response = client.post(
        "/api/v1/state/evaluate",
        json={
            "user_id": "demo_user_001",
            "subjective_feedback": {"fatigue_level": 9},
        },
    )
    assert response.status_code == 422

    body = response.json()
    assert body["error"]["code"] == "VALIDATION_ERROR"
    assert isinstance(body["error"]["details"], list)


def test_invalid_limit_envelope(client: TestClient) -> None:
    response = client.get(
        "/api/v1/recommendations/micro-actions",
        params={"user_id": "demo_user_001", "limit": 99},
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "INVALID_REQUEST"


def test_cors_preflight(client: TestClient) -> None:
    response = client.options(
        "/api/v1/mock/users/demo_user_001/wearable/today",
        headers={
            "Origin": "http://localhost:8081",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "*"
    assert "GET" in response.headers["access-control-allow-methods"]


def test_unexpected_error_carries_cors_header(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def boom(*args: object, **kwargs: object) -> None:
        raise RuntimeError("boom")

    monkeypatch.setattr(routes.state_service, "evaluate", boom)

    with TestClient(create_app(), raise_server_exceptions=False) as test_client:
        response = test_client.post(
            "/api/v1/state/evaluate", json={"user_id": "demo_user_001"}
        )

    assert response.status_code == 500
    assert response.json()["error"]["code"] == "INTERNAL_ERROR"
    assert response.headers["access-control-allow-origin"] == "*"
