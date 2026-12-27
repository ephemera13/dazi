"""统一信封、错误码与时间工具（契约第 2.1、2.2 节）。"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

API_VERSION = "v1.1"
ALGORITHM_VERSION = "state-v1"
SHANGHAI = timezone(timedelta(hours=8))

# code -> (HTTP 状态码, 默认文案)
ERROR_CODES: dict[str, tuple[int, str]] = {
    "INVALID_REQUEST": (400, "参数缺失或枚举非法"),
    "UNAUTHORIZED": (401, "演示 token 缺失或错误"),
    "USER_NOT_FOUND": (404, "测试账号不存在"),
    "DUPLICATE_SUBMISSION": (409, "反馈重复提交"),
    "VALIDATION_ERROR": (422, "字段类型或范围错误"),
    "INTERNAL_ERROR": (500, "未预期错误"),
}


def now_iso() -> str:
    return datetime.now(SHANGHAI).replace(microsecond=0).isoformat()


def envelope(data: Any) -> dict[str, Any]:
    return {
        "data": data,
        "meta": {
            "source": "mock",
            "version": API_VERSION,
            "algorithm_version": ALGORITHM_VERSION,
            "generated_at": now_iso(),
        },
    }


def error_body(
    code: str, message: str | None = None, details: Any = None
) -> dict[str, Any]:
    return {
        "error": {
            "code": code,
            "message": message or ERROR_CODES[code][1],
            "details": details,
        }
    }


class ApiError(Exception):
    """业务错误，由异常处理器转成统一错误信封。"""

    def __init__(
        self, code: str, message: str | None = None, details: Any = None
    ) -> None:
        self.code = code
        self.status_code = ERROR_CODES[code][0]
        self.message = message or ERROR_CODES[code][1]
        self.details = details
        super().__init__(self.message)
