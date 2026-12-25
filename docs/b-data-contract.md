# B 数据契约与 Mock 首版（待 A/C/D 确认）

> 用途：B 先交这一份，C/D 才能按契约并行开发；A 集成时以此为准。
> 原则：JSON 字段全站统一用 `snake_case`；首版全部为模拟数据，不采集真实健康数据；阿里云 API Key 只放后端 `.env`，不提交 GitHub。

## 1. B 的边界

B 负责：穿戴数据模拟、个人基线、状态计算、状态卡依据文案、自然语言解析、安全转介、微行动推荐、统一 Mock API。

不属于 B：页面骨架/公共组件/路由（A）、约练房间与匹配页面（C）、周报与反馈页（D）。

边界约定（需 C 确认）：B 的解析接口只输出结构化意图；意图为 `find_partner` 时，C 拿解析结果去做匹配和房间流程，B 不做匹配页面。

## 2. 核心数据结构

### 2.1 穿戴模拟数据 WearableToday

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

### 2.2 个人基线 PersonalBaseline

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

### 2.3 主观反馈 SubjectiveFeedback（用户自填，可缺省）

| 字段 | 类型 | 说明 |
|---|---|---|
| fatigue_level | 1–5 | 1 很轻松，5 非常疲惫 |
| soreness_level | 1–5 | 肌肉酸痛程度 |
| mood_level | 1–5 | 情绪状态 |
| available_minutes | number | 现在能拿出的时间 |

### 2.4 状态结果 StateResult（A 的状态卡直接用）

| 字段 | 类型 | 说明 |
|---|---|---|
| energy_score | number 0–100 | 综合状态分 |
| level | 枚举 | `recovery_first` 恢复优先 / `light_activity` 轻量活动 / `stable` 状态平稳 / `energetic` 精力充沛 |
| headline | string | 状态卡标题，如「今天先恢复，别硬练」 |
| summary | string | 一句话依据 |
| evidence | Evidence[] | 依据列表，A 用可解释卡片样式渲染 |
| confidence | "low"/"medium"/"high" | 数据完整度决定 |
| safety | SafetyResult | 安全转介结果，见第 5 节 |
| generated_at | string | ISO 时间 |

Evidence 单项：`{ code, label, value, baseline, impact: "positive"|"negative"|"neutral", text }`
例：`{ code:"sleep", label:"睡眠", value:"5.6 小时", baseline:"平时 7.4 小时", impact:"negative", text:"比平时少睡约 1.8 小时" }`

### 2.5 微行动推荐 MicroAction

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

### 2.6 自然语言解析 ParseResult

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

## 3. 状态计算规则（可解释、可复算）

四个子分（各 0–100）加权：

- 睡眠子分 = `sleep_score`，权重 35%
- 恢复子分 = `clamp(70 − 3×(静息心率 − 基线) + HRV相对基线变化百分比, 0, 100)`，权重 25%
- 活动子分 = `min(步数/8000, 1)×60 + 久坐分`（久坐 <60 分钟得 40，<120 得 25，<240 得 10，否则 0），权重 20%
- 主观子分 = `(5 − fatigue_level)/4×100`，权重 20%；主观反馈缺省时其余权重等比放大，`confidence` 降一级

等级：`<40` 恢复优先；`40–59` 轻量活动；`60–79` 状态平稳；`≥80` 精力充沛。

安全规则触发时（第 5 节）不看分数，直接进入安全转介，不推荐运动。

## 4. 三个演示场景（Mock 固定数据，演示主线用场景一）

| 场景 | 关键输入 | 期望结果 |
|---|---|---|
| 一：疲惫低电量 demo_user_001 | 睡眠 5.6h/58 分，静息心率比基线 +8，HRV −22%，步数 1800，久坐 260 分钟，疲惫 4/5 | energy_score ≈ 34，恢复优先；推荐慢走/拉伸等低强度微行动 |
| 二：状态平稳 demo_user_002 | 睡眠评分 82，静息心率 +1，HRV −3%，步数 6200，久坐 90 分钟，疲惫 2/5 | energy_score ≈ 74，状态平稳；可推荐中等强度活动或约练 |
| 三：精力充沛 demo_user_003 | 睡眠评分 90，静息心率 −2，HRV +12%，步数 9100，久坐 45 分钟，疲惫 1/5 | energy_score ≈ 94，精力充沛 |

## 5. 安全转介规则

触发词/情形示例：胸痛胸闷、头晕站不稳、呼吸困难、心悸、受伤疼痛、明显情绪危机表达。

触发后返回：

```json
{
  "triggered": true,
  "level": "stop_and_seek_help",
  "message": "先停下来休息，不要继续运动。如果症状明显或持续，请及时就医或拨打 120，也可以先联系身边可信任的人陪你。",
  "allow_exercise_recommendation": false
}
```

未触发时：`{ "triggered": false, "level": "none", "message": null, "allow_exercise_recommendation": true }`

注意：只做安全提示，不做疾病诊断；文案需全队确认后再冻结。

## 6. 微行动推荐规则

1. 先过安全检查，触发则不推荐。
2. `recovery_first`：只推 low 强度、≤10 分钟（慢走、拉伸、呼吸）。
3. 久坐 ≥120 分钟：优先 walk / stretch。
4. 酸痛 ≥4/5：避开 light_strength，优先 mobility / breathing。
5. 有 `available_minutes` 时，推荐时长不得超过它。
6. 每条推荐必须带 `reason`，引用具体数据（久坐分钟、睡眠差值等），不写空话。

## 7. Mock API（统一信封）

成功：`{ "data": {...}, "meta": { "source": "mock", "version": "v1", "generated_at": "..." } }`
失败：`{ "error": { "code": "USER_NOT_FOUND", "message": "测试账号不存在", "details": null } }`

| 方法 | 路径 | 用途 | 调用方 |
|---|---|---|---|
| GET | /api/v1/mock/users/{user_id}/wearable/today | 今日穿戴模拟数据 | A/B |
| GET | /api/v1/mock/users/{user_id}/baseline | 个人基线 | B |
| POST | /api/v1/state/evaluate | 输入 user_id + 主观反馈，返回 StateResult | A 状态卡 |
| GET | /api/v1/recommendations/micro-actions?user_id=... | 微行动推荐列表 | A/C |
| POST | /api/v1/chat/parse | 输入 { user_id, text }，返回 ParseResult | B/C |

解析实现顺序：先规则解析（关键词，离线可用，保证演示不依赖网络）→ 有后端 Key 时再接通义千问增强 → 模型超时/失败自动回退规则结果。Key 只放后端 `.env`。

## 8. 待全队确认（确认后冻结，改字段先改本文档）

1. 状态等级名称与颜色（A 定 token，B 只引用）。
2. 后端端口与局域网演示地址（建议 8000）。
3. `find_partner` 解析结果交给 C 的字段是否够用。
4. 安全转介文案是否全队认可。
5. B 代码放 `server/` 下的具体目录（等 A 骨架确认）。
