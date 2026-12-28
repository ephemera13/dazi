# B 数据契约（v1.1 冻结版）

> 版本：v1.1（2026-12-26 冻结）
> 用途：B（状态与推荐逻辑）与 A/C/D 的接口契约；C/D 按此并行开发，A 集成以此为唯一依据。
> 原则：后端 JSON 字段全站统一用 `snake_case`；全部为模拟数据，不采集真实健康数据；阿里云 API Key 只放后端 `.env`，不提交 GitHub。

## 1. B 的边界

B 负责：穿戴数据模拟、个人基线、状态计算、状态卡依据文案、自然语言解析、安全转介、微行动推荐、统一 Mock API、反馈回流调整、周报聚合。

不属于 B：页面骨架/公共组件/路由（A）、约练房间与匹配页面（C）、周报与反馈页（D）。

分工细则：

- A：页面骨架/公共组件/路由、状态等级名称与颜色 token、全队版本与 app 工程归属。
- C：候选搭子数据、匹配评分、约练房间与签到状态机。
- D：反馈页、周报页、匿名聚合展示、举报拉黑前端；只渲染 B 聚合好的周报，不自己攒数据。

边界约定：B 的解析接口只输出结构化意图；意图为 `find_partner` 时，C 拿解析结果（含 `partner_constraints`）去做匹配和房间流程，B 不做匹配页面。

## 2. 通用约定

### 2.1 统一信封

成功：

```json
{
  "data": { },
  "meta": {
    "source": "mock",
    "version": "v1.1",
    "algorithm_version": "state-v1",
    "generated_at": "2026-12-26T21:00:00+08:00"
  }
}
```

失败：

```json
{
  "error": {
    "code": "USER_NOT_FOUND",
    "message": "测试账号不存在",
    "details": null
  }
}
```

### 2.2 错误码表

| HTTP | code | 场景 |
|---|---|---|
| 400 | `INVALID_REQUEST` | 参数缺失或枚举非法 |
| 401 | `UNAUTHORIZED` | 演示 token 缺失或错误 |
| 404 | `USER_NOT_FOUND` | 测试账号不存在 |
| 409 | `DUPLICATE_SUBMISSION` | 反馈重复提交（服务端强制校验状态 + 幂等） |
| 422 | `VALIDATION_ERROR` | 字段类型/范围错误（FastAPI 默认） |
| 500 | `INTERNAL_ERROR` | 未预期错误，不暴露堆栈 |

### 2.3 字段命名

- 后端 JSON 一律 `snake_case`，本文件所有字段名即为接口字段名。
- 缺失值用 `null`，不用空字符串；布尔字段用 `true` / `false`。
- 枚举一律小写字符串，取值集合在本文件逐项列出，不接受同义变体。
- 前端（RN）内部 camelCase 不改契约，由前端 API 层负责映射。

### 2.4 时间与周界

- 所有时间戳字段用 ISO 8601 带时区，例 `2026-12-26T21:00:00+08:00`。
- `date` 字段为 Asia/Shanghai 日期，格式 `YYYY-MM-DD`。
- 周报周界为周一至周日（Asia/Shanghai）。
- 相对时间（如「今晚 7 点」）解析为绝对时间时，以请求时刻为基准。

### 2.5 强度枚举

- 全站统一 `low` / `moderate` / `high`。
- 微行动推荐 `MicroAction.intensity` 只取 `low` / `moderate`。
- 后端只输出上述取值；前端若内部使用其他同义枚举，由前端适配层自行映射，不反向要求后端改枚举。

### 2.6 运动类型 code + label

后端统一同时给出两个字段：

- `activity_code`：英文代码，逻辑判断用，如 `walk` / `run` / `stretch` / `breathing` / `mobility` / `light_strength`。
- `activity_label`：中文展示名，界面直接渲染，如「散步」「拉伸」。

约定：逻辑分支只判断 code，展示只读 label；不把中文名当逻辑判断依据。
`MicroAction.type` 的枚举值本身即 code，沿用 v1 定义。

### 2.7 端口与代码落点

- 后端监听 `8000`；前端环境变量 `EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:8000`；Android 模拟器访问宿主机用 `http://10.0.2.2:8000`。
- B 的代码落点：`server/src/server/` 下，具体模块划分由 B 自定。

### 2.8 一次请求返回

状态卡所需内容在同一次 `POST /api/v1/state/evaluate` 响应中返回：`StateResult` 内嵌 `recommended_actions`（Top 1–3），A 不需要为了拿推荐再发第二次请求。

## 3. 工程与版本口径

本节只写团队与仓库约定，一律以 A 骨架为准；不记录任何个人机器的安装现状。

| 项 | 约定 |
|---|---|
| Node | ≥26 |
| pnpm | `11.25.0`，由 `packageManager` 锁定 |
| Expo | SDK `58.1.5` |
| React Native | `0.88.2` |
| React | `19.3.0` |
| NativeWind | `4.2.7` |
| Python | ≥3.12，`.python-version=3.12` |
| 后端端口 | `8000`（详见 2.7） |
| B 代码落点 | `server/src/server/`（详见 2.7） |

约定说明：

- 以上版本以 A 骨架为准，B/C/D 按此对齐，不各自另提版本。
- `pnpm-workspace.yaml` 只含 `app`；`server` 不在 workspace 内。
- 调整本节任一项需先改本节并升本文档版本号，再通知消费方。

CI 后端测试现状：

- A 的 `ci.yml` 后端 job 已包含 `uv sync --locked`、`uv run ruff check .` 与 `uv run pytest`。
- `server/pyproject.toml` 的 dev 依赖含 `pytest>=9.2.0` 与 `httpx>=0.29.0`，本地与 CI 均使用 `uv run pytest` 验证。
- A 侧 pytest 集成项已完成，见第 12 节。

待对齐项（不是仓库事实）：

- pnpm：本机当前为 `12.30.1`，计划降到约定的 `11.25.0`；在完成对齐前不计入仓库状态，也不改变本节约定值。

## 4. 核心数据结构

### 4.1 穿戴模拟数据 WearableToday

| 字段 | 类型 | 示例 | 说明 |
|---|---|---|---|
| user_id | string | "demo_user_001" | 预置测试账号 |
| date | string | "2026-12-25" | 数据日期 |
| sleep_hours | number | 5.6 | 睡眠时长（小时） |
| sleep_score | number 0–100 | 58 | 模拟睡眠评分 |
| resting_hr | number | 72 | 静息心率 bpm |
| hrv_ms | number | 31 | HRV（毫秒） |
| steps_today | number | 1800 | 今日步数 |
| sedentary_minutes | number | 260 | 今日久坐分钟 |
| active_minutes | number | 12 | 今日活动分钟 |
| source | string | "mock" | 固定标注模拟来源 |
| recorded_at | string | "2026-12-25T07:30:00+08:00" | 数据写入时间（v1.1 新增） |
| is_stale | boolean | false | 距 `recorded_at` 超过 6 小时为 `true`（v1.1 新增） |

### 4.2 个人基线 PersonalBaseline

基线 = 最近 7 天（不含今天）的中位数；不足 3 天时用默认值且 `confidence` 降为 `low`。

| 字段 | 类型 | 示例 |
|---|---|---|
| user_id | string | "demo_user_001" |
| window_days | number | 7 |
| resting_hr_median | number | 64 |
| hrv_ms_median | number | 40 |
| sleep_hours_median | number | 7.4 |
| steps_median | number | 6500 |
| confidence | "low" / "medium" / "high" | "high" |

### 4.3 主观反馈 SubjectiveFeedback（用户自填，可缺省）

| 字段 | 类型 | 说明 |
|---|---|---|
| fatigue_level | 1–5 | 1 很轻松，5 非常疲惫 |
| soreness_level | 1–5 | 肌肉酸痛程度 |
| mood_level | 1–5 | 情绪状态 |
| available_minutes | number | 现在能拿出的时间 |

### 4.4 状态结果 StateResult（A 的状态卡直接用）

| 字段 | 类型 | 说明 |
|---|---|---|
| energy_score | number 0–100 | 综合状态分（仅内部计算与调试，展示层不显示，见 5.3） |
| level | 枚举 | `recovery_first` 恢复优先 / `light_activity` 轻量活动 / `stable` 状态平稳 / `energetic` 精力充沛 |
| headline | string | 状态卡标题，如「今天先恢复，别硬练」 |
| summary | string | 一句话依据 |
| evidence | Evidence[] | 依据列表，A 用可解释卡片样式渲染 |
| confidence | "low"/"medium"/"high" | 数据完整度决定 |
| safety | SafetyResult | 安全转介结果，见第 7 节 |
| generated_at | string | ISO 时间 |
| sub_scores | object | 四个子分，各 0–100：`{ "sleep": 58, "recovery": 24, "activity": 13.5, "subjective": 25 }`（v1.1 新增） |
| display_conclusion | string | 展示档位：`"恢复一下"` / `"稳一稳"` / `"往前一步"`，映射见 5.3（v1.1 新增） |
| reasons | object[] | `{ "conclusion": "睡眠偏短", "detail": "比平时少睡约 1.8 小时" }[]`，A 依据列表直接用（v1.1 新增） |
| recommended_actions | MicroAction[] | 内嵌微行动推荐，Top 1–3；状态与推荐一次请求返回（v1.1 新增） |

`reasons` 与 `evidence` 的关系：两者同时返回，A 的 `ExplanationList` / 状态卡依据 / 匹配理由统一消费 `reasons` 的 `{conclusion, detail}`；`evidence` 保留原始结构化字段，供调试与周报复用，不删字段。

Evidence 单项：`{ code, label, value, baseline, impact: "positive"|"negative"|"neutral", text }`
例：`{ code:"sleep", label:"睡眠", value:"5.6 小时", baseline:"平时 7.4 小时", impact:"negative", text:"比平时少睡约 1.8 小时" }`

v1.1 增补：把数值拆成机器可读与展示可用两部分，前端可自行格式化。

| 字段 | 类型 | 示例 | 说明 |
|---|---|---|---|
| code | string | "sleep" | 依据代码，逻辑用 |
| label | string | "睡眠" | 中文名 |
| baseline | string | "平时 7.4 小时" | 基线描述 |
| impact | "positive"/"negative"/"neutral" | "negative" | 方向 |
| text | string | "比平时少睡约 1.8 小时" | 一句话说明 |
| value_number | number | 5.6 | 当前值（v1.1 新增） |
| unit | string | "小时" | 单位（v1.1 新增） |
| display_text | string | "5.6 小时" | 展示文本（v1.1 新增） |
| value | string | "5.6 小时" | v1 字段，为遵守「只加不删」保留；新代码只读 `display_text` |

### 4.5 微行动推荐 MicroAction

| 字段 | 类型 | 示例 |
|---|---|---|
| action_id | string | "walk_10min" |
| title | string | "慢走 10 分钟" |
| type | 枚举 | walk / stretch / breathing / mobility / light_strength |
| duration_minutes | number | 10 |
| intensity | "low" / "moderate" | "low" |
| reason | string | "久坐已 260 分钟，先动起来比加量更重要" |
| suitable_for | string[] | ["recovery_first","light_activity"] |
| cautions | string[] | ["如头晕胸闷立即停止"] |

### 4.6 自然语言解析 ParseResult

| 字段 | 类型 | 说明 |
|---|---|---|
| intent | 枚举 | query_state / request_micro_action / find_partner / log_feeling / safety_concern / unknown |
| activity | string \| null | walk、run、stretch 等 |
| time_text | string \| null | 原文时间，如「今晚 7 点」 |
| duration_minutes | number \| null | |
| intensity | "low"/"moderate"/"high" \| null | |
| location_preference | string \| null | |
| missing_slots | string[] | 还缺什么，如 ["time_text"] |
| needs_clarification | boolean | 缺关键信息时为 true |
| clarification_question | string \| null | 追问文案 |
| confidence | number 0–1 | |
| safety | SafetyResult | 解析时同步做安全检查 |
| activity_code | string \| null | 运动类型代码，逻辑用（v1.1 新增） |
| activity_label | string \| null | 运动类型中文展示名（v1.1 新增） |
| scheduled_at | string \| null | 解析后的绝对时间，ISO 8601；相对时间以请求时刻为基准（v1.1 新增） |
| partner_constraints | object \| null | `intent = find_partner` 时必填，交给 C（v1.1 新增） |

`partner_constraints` 结构：

```json
{
  "max_intensity": "moderate",
  "suitable_activities": ["walk", "stretch"],
  "avoid_activities": ["run"],
  "safety_triggered": false,
  "energy_level": "light_activity"
}
```

约定：`intent = find_partner` 时，C 直接用 `partner_constraints` 做匹配，不需要再调状态接口拼数据。字段是否够用待 C 确认，见第 12 节。

## 5. 状态计算规则（可解释、可复算）

### 5.1 子分与权重

四个子分（各 0–100）加权：

- 睡眠子分 = `sleep_score`，权重 35%
- 恢复子分 = `clamp(70 − 3×(静息心率 − 基线) + HRV相对基线变化百分比, 0, 100)`，权重 25%
- 活动子分 = `min(步数/8000, 1)×60 + 久坐分`（久坐 <60 分钟得 40，<120 得 25，<240 得 10，否则 0），权重 20%
- 主观子分 = `(5 − fatigue_level)/4×100`，权重 20%；主观反馈缺省时其余权重等比放大，`confidence` 降一级

子分输出到 `StateResult.sub_scores`，键名固定为 `sleep` / `recovery` / `activity` / `subjective`。

### 5.2 等级

等级：`<40` 恢复优先；`40–59` 轻量活动；`60–79` 状态平稳；`≥80` 精力充沛。

安全规则触发时（第 7 节）不看分数，直接进入安全转介，不推荐运动。

### 5.3 B 四档 ↔ A 三档映射（v1.1 新增）

A 的状态卡只有 3 档展示结论并已绑定颜色 token，B 内部仍保留 4 档与分数：

| B 内部 level | 分数区间 | A 展示 `display_conclusion` | A 徽章文案 / tone / 色值 |
|---|---|---|---|
| `recovery_first` | <40 | 恢复一下 | 轻负荷 / `recovery` / `#5F958A` |
| `light_activity` | 40–59 | 恢复一下 | 轻负荷 / `recovery` / `#5F958A` |
| `stable` | 60–79 | 稳一稳 | 适中 / `moderate` / `#B88F52` |
| `energetic` | ≥80 | 往前一步 | 偏高 / `high` / `#C57A70` |

约定：

- 展示层**不显示 `energy_score`**，状态卡只渲染 `display_conclusion`、`reasons`、`recommended_actions`、`generated_at`。
- B 后端直接在 `display_conclusion` 给出展示档位，A 不需要自己再做 4→3 归并。
- 若 A 后续想把展示扩成 4 档，需 A 改状态卡组件与颜色映射，B 同步调整本表。

## 6. 三个演示场景（Mock 固定数据，演示主线用场景一）

| 场景 | 关键输入 | 期望结果 |
|---|---|---|
| 一：疲惫低电量 demo_user_001 | 睡眠 5.6h/58 分，静息心率比基线 +8，HRV −22%，步数 1800，久坐 260 分钟，疲惫 4/5 | energy_score ≈ 34，恢复优先；推荐慢走/拉伸等低强度微行动 |
| 二：状态平稳 demo_user_002 | 睡眠评分 82，静息心率 +1，HRV −3%，步数 6200，久坐 90 分钟，疲惫 2/5 | energy_score ≈ 74，状态平稳；可推荐中等强度活动或约练 |
| 三：精力充沛 demo_user_003 | 睡眠评分 90，静息心率 −2，HRV +12%，步数 9100，久坐 45 分钟，疲惫 1/5 | energy_score ≈ 94，精力充沛 |

复算核对：

- 场景一 = 58×0.35 + 24×0.25 + 13.5×0.2 + 25×0.2 = **34**，`recovery_first` → 展示「恢复一下 / 轻负荷」。
- 场景二 = **74**，`stable` → 展示「稳一稳 / 适中」。
- 场景三 = **93.5≈94**，`energetic` → 展示「往前一步 / 偏高」。

## 7. 安全转介规则

触发词/情形示例：胸痛胸闷、头晕站不稳、呼吸困难、心悸、受伤疼痛、明显情绪危机表达。

安全转介三分类（v1.1 新增 `category`）：

| category | 覆盖情形 |
|---|---|
| `physical_symptom` | 胸痛胸闷、头晕站不稳、呼吸困难、心悸 |
| `injury_pain` | 受伤、明显疼痛 |
| `emotional_crisis` | 明显情绪危机表达 |
| `none` | 未触发 |

触发后返回：

```json
{
  "triggered": true,
  "level": "stop_and_seek_help",
  "category": "physical_symptom",
  "message": "先停下来休息，不要继续运动。如果症状明显或持续，请及时就医或拨打 120，也可以先联系身边可信任的人陪你。",
  "allow_exercise_recommendation": false
}
```

未触发时：`{ "triggered": false, "level": "none", "category": "none", "message": null, "allow_exercise_recommendation": true }`

注意：

- 只做安全提示，不做疾病诊断，不给病名。
- 上例 `message` 为沿用 v1 的示例文案；`physical_symptom`、`injury_pain`、`emotional_crisis` 三类具体文案均待全队确认，见第 12 节，本文件不代拟。

## 8. 微行动推荐规则

1. 先过安全检查，触发则不推荐。
2. `recovery_first`：只推 low 强度、≤10 分钟（慢走、拉伸、呼吸）。
3. 久坐 ≥120 分钟：优先 walk / stretch。
4. 酸痛 ≥4/5：避开 light_strength，优先 mobility / breathing。
5. 有 `available_minutes` 时，推荐时长不得超过它。
6. 每条推荐必须带 `reason`，引用具体数据（久坐分钟、睡眠差值等），不写空话。

## 9. 反馈回路（v1.1 新增）

`POST /api/v1/feedback` 输入：

- 反馈表已定字段：`session_id`、`rating`（1–5，对搭子的评价）、`tags[]`、`comment`（≤300）。
- 建议新增两个可选快选：`perceived_intensity`（1–5 主观强度）、`willing_to_repeat`（bool）。
- B 侧字段：`completed`（bool）、`fatigue_after`（1–5）、`skip_reason`（`no_time` / `too_tired` / `not_interested` / `other`，可空）。

注意：`rating`（评搭子）与 `perceived_intensity` / `fatigue_after`（自身感受）分开，不混用。

调整规则：

- `perceived_intensity ≥ 4` 或 `fatigue_after ≥ 4` → 下次同类推荐时长 −30%、强度降一级。
- `completed` 且 `willing_to_repeat` 且 `perceived_intensity ≤ 2` → 时长 +20%（上限 30 分钟）。
- 连续 2 次 `skip_reason = too_tired` → 默认推荐改恢复类。
- 响应返回 `adjustment` 说明（改了什么、为什么），供周报展示「已为你微调」。
- 仅「已完成未提交」可写，重复提交返回 `409 DUPLICATE_SUBMISSION`。

## 10. 周报聚合（v1.1 新增）

`GET /api/v1/reports/weekly?user_id=...`：B 后端聚合，D 只渲染。

聚合口径：

- 周界：Asia/Shanghai 周一至周日。
- 字段：`completed_count`、`total_minutes`、`total_distance_km`（距离数据来自 C 的实际记录）、`streak_days`、`average_intensity`（0–5，按时长加权）、`daily_minutes[7]`、`recommendation`（B 规则生成的文本）。

趋势图另用 `GET /api/v1/state/history?user_id=...&days=7`（每日 `energy_score`、`level`、`sleep_hours`、`steps`），与周报并存。

匿名聚合：

- 后端只下发审核通过的展示 DTO；`created_at` 用 ISO 时间，前端转相对时间。
- 私人反馈不自动公开。
- 举报/拉黑走统一信封与错误码，业务归属见第 12 节。

## 11. Mock API 清单

统一信封见 2.1，错误码见 2.2。

| 方法 | 路径 | 用途 | 调用方 |
|---|---|---|---|
| GET | /api/v1/mock/users/{user_id}/wearable/today | 今日穿戴模拟数据 | A/B |
| GET | /api/v1/mock/users/{user_id}/baseline | 个人基线 | B |
| POST | /api/v1/state/evaluate | 输入 user_id + 主观反馈，返回 StateResult（含内嵌 recommended_actions） | A 状态卡 |
| GET | /api/v1/recommendations/micro-actions?user_id=...&limit=3 | 微行动推荐列表（换一批） | A/C |
| POST | /api/v1/chat/parse | 输入 { user_id, text }，返回 ParseResult | B/C |
| POST | /api/v1/feedback | 履约反馈回流，返回 adjustment | D |
| GET | /api/v1/reports/weekly?user_id=... | 周报聚合 | D |
| GET | /api/v1/state/history?user_id=...&days=7 | 状态历史趋势 | D |

解析实现顺序：先规则解析（关键词，离线可用，保证演示不依赖网络）→ 有后端 Key 时再接通义千问增强 → 模型超时/失败自动回退规则结果。Key 只放后端 `.env`。

端口与代码落点见 2.7。

## 12. 待定（不阻塞核心）

以下项未拍板，不阻塞本版冻结；集成前需有答案，本文件不代拟具体取值：

1. **安全转介三类文案**：三类文案（`physical_symptom` / `injury_pain` / `emotional_crisis`）均待全队确认；实现先沿用 v1 示例文案（见第 7 节）。
2. **演示 token 形式**：是否统一走请求头、具体格式、`user_id` 与 token 的关系均未定；未定前按各接口现有 `user_id` 传参实现。
3. **C 侧字段细节**：`partner_constraints` 字段是否够做匹配；候选搭子数据与匹配评分口径归 C；周报 `total_distance_km` 的数据由 C 提供，需 C 确认。
4. **D 侧字段细节**：反馈表是否接受 `perceived_intensity`、`willing_to_repeat` 两个可选快选；周报改由 B 聚合、D 只渲染是否接受；前端内部枚举与后端枚举的映射由 D 适配层承担。
5. **全队**：举报/拉黑的业务归属（A+B+D）；B 侧已按 12.1 提供内存版接口占位，业务归属与对外效果仍未定。
6. **A 侧**：已完成，CI 后端 job 已补 `uv run pytest`（现状见第 3 节）。


## 12.1 v1.1 兼容扩展（只加不删）

**动机**：D 前端把 `meta.version` 写死为 `v1.1`，一旦升级版本号会打断它的全部请求。因此本节的增补**不升 `meta.version`**（保持 `v1.1`），`algorithm_version` 也保持 `state-v1`；待 D 改为读取版本号并完成联调后，再统一在正式版本中升级。

**兼容边界**：

- 只加字段、只加接口；不删字段、不改任何现有响应字段与状态码。
- 现有 8 个接口的请求结构与响应结构完全不变。

**新增接口**：

| 方法 | 路径 | 用途 | 调用方 |
|---|---|---|---|
| GET | /api/v1/anonymous/feed | 预审白名单匿名展示，返回 `{items:[...]}` | D |
| POST | /api/v1/reports | 举报，按 `(user_id, target_type, target_id)` 幂等，重复返回 409 | A/D |
| POST | /api/v1/blocks | 拉黑写入，仅进程内存生效，不影响 C 的匹配 | A/D |

**新增可选字段**：`FeedbackRequest.completed_at`、`FeedbackRequest.buddy_id`，均可缺省，旧请求不受影响。

**匿名展示约束**：每条只返回 `id`、`activity_type`、`intensity`、`content`、`created_at`、`anonymous`、`like_count`；不持有也不返回作者 ID，用户私人反馈不会自动进入该列表，只有预审白名单内容才会出现。

**归属与业务效果**：举报与拉黑的业务归属、对外可见效果、与 C 匹配逻辑的联动仍待定，见第 12 节第 5 条；本节只提供内存版接口占位。

## 13. 冻结规则

- 改字段先改本文档：消费方不得先改代码再补文档。
- 每次改动升版本号，并在文件头更新版本与日期。
- 改动后通知消费方（A/C/D）。
- 只加字段不删字段；废弃字段保留并标注，至少跨一个版本再评估移除。
