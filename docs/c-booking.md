# 任务 C：约练闭环接入说明

C 负责「约练解析的前端 → 搭子匹配与匹配理由 → 约练房间 → 签到 / 取消 / 履约状态机」。
代码已经放进 A 的骨架工程，只使用 `app/src/components/` 里的公共组件。

## 路由

| 路径 | 文件 | 作用 |
| --- | --- | --- |
| `/booking` | `app/app/booking/index.tsx` | 输入一句话或点示例，展示解析结果，补填缺失字段，确认后去找搭子 |
| `/booking/match` | `app/app/booking/match.tsx` | 候选搭子排序与逐条匹配理由，勾选 1–2 位后进入房间 |
| `/booking/room` | `app/app/booking/room.tsx` | 约练信息、履约进度、签到 / 取消 / 完成 |

入口在 `/status` 页的「发起约练」按钮。

## 目录

```text
app/src/booking/
├── types.ts          # 状态、事件、搭子、partner_constraints 等类型
├── machine.ts        # 履约状态机（纯函数）
├── matching.ts       # 候选搭子数据与匹配评分（纯函数）
├── parse.ts          # 调 B 的 POST /api/v1/chat/parse，snake_case 转 camelCase
├── local-parse.ts    # 接口连不上时的本地规则兜底
└── booking-ui.tsx    # C 页面内用到的信息行、操作区
app/src/stores/use-booking-store.ts   # 约练流程的 Zustand 状态
app/src/booking/__tests__/            # 状态机、匹配、解析的测试
app/src/stores/__tests__/use-booking-store.test.ts
```

## 与 B 的接口对接

- 输入页把 `{ user_id, text }` 发到 `POST /api/v1/chat/parse`，经 A 的 `apiRequest` 用 Zod 校验统一信封。
- `intent = find_partner` 时，用返回的 `partner_constraints` 做匹配：
  - 候选搭子今天的最高强度不能超过 `max_intensity`；
  - 运动项目必须与约练项目一致；
  - 约练项目落在 `avoid_activities` 时，页面提示换成适合的项目，确认按钮不可点；
  - `safety_triggered` 为 `true` 或 `safety.triggered` 为 `true` 时停止匹配，只显示安全提示。
- `needs_clarification = true` 时展示 `clarification_question`，用户补填后再确认。
- 接口不可用或返回格式不符时，自动改用本地规则解析，结果里 `source` 标为 `local`，此时没有搭子限制条件。

## 状态机

```text
matching ──match──▶ matched ──check_in──▶ checked_in ──complete──▶ completed
   │                  │
   └─────cancel───────┴────cancel──────▶ cancelled
                      │
                      └────timeout──────▶ no_show
```

非法迁移会抛错，`useBookingStore.dispatch` 会先判断再执行，不会破坏当前状态。

## 给 B 的反馈

`partner_constraints` 的字段足够完成匹配。建议补充两项：

1. 希望邀请几位搭子（1 或 2 位），现在只能由用户在匹配页自己选。
2. 约练的时长 `duration_minutes` 在用户没说时为 `null`，前端目前按 30 分钟处理。

## 给 D 的接入点

房间状态变为 `completed` 时，`useBookingStore.getState().room` 里保留了 `room.id`、`invite` 和 `buddies`，可作为履约反馈的摘要。目前完成后的反馈入口是说明文字，等 D 的反馈页合并后替换为跳转。

## 本地验证

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm lint
pnpm start
```

B 的接口在 `server/` 目录运行后，输入页会自动改用 B 的解析结果。
