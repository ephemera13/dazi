# 任务 C：约练闭环接入说明

C 负责「约练解析的前端 → 搭子匹配与匹配理由 → 约练房间 → 签到 / 取消 / 履约状态机」。
代码已经放进 A 的骨架工程，只使用 `app/src/components/` 里的公共组件。

## 路由

| 路径 | 文件 | 作用 |
| --- | --- | --- |
| `/booking` | `app/app/booking/index.tsx` | 输入一句话、语音或点示例，展示解析结果，补填缺失字段，确认后去找搭子 |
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
├── local-parse.ts    # 接口连不上时的本地规则兜底（含与 B 一致的安全关键词）
├── voice.ts          # 语音输入：录音 → 交给 B 转写 → 文字进入解析
└── booking-ui.tsx    # C 页面内用到的信息行、操作区
app/src/stores/use-booking-store.ts   # 约练流程的 Zustand 状态
app/src/booking/__tests__/            # 状态机、匹配、解析、语音的测试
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
- **安全识别不会因为接口不可用而丢失**：本地规则使用与 B `server/src/server/safety.py` 相同的三类关键词和提示语，命中时 `intent` 为 `safety_concern`，确认按钮不可点，`confirm()` 也会拒绝进入匹配页。

## 语音输入

输入框右侧的麦克风按钮可以录音约练，流程是：录音 → 交给 B 转成文字 → 文字进入和手动输入相同的解析流程。

- 录音最长 30 秒，到时间自动结束并转写；也可以点「说完了，转成文字」。
- 录音文件在转写结束（成功或失败）后立即删除，App 不保存原始语音；取消录音时录音文件同样会删除。
- 没有麦克风权限时提示继续用文字输入，不阻塞页面。
- 新增依赖：`expo-audio`（录音）和 `expo-file-system`（删除录音文件）；`app.config.ts` 里登记了麦克风权限说明。

**需要 B 提供的转写接口**（按 README 的约定，语音识别用阿里云，凭证只放在后端）：

```text
POST /api/v1/voice/transcribe
请求：multipart/form-data
  user_id  测试账号，例如 demo_user_001
  file     录音文件，m4a（AAC），单声道 16k
返回：{ "data": { "text": "转写出来的文字" }, "meta": { ... } }
```

接口返回 404、501 或连接不上时，页面提示「语音转文字服务还没有接通，请先用文字输入」，不会把语音当作无风险的文字处理。B 提供接口之前，语音按钮可以完成录音和取消，但无法得到文字。

## 状态机

```text
matching ──match──▶ matched ──check_in──▶ checked_in ──complete──▶ completed
   │                  │
   └─────cancel───────┴────cancel──────▶ cancelled
                      │
                      └────timeout──────▶ no_show
```

非法迁移会抛错，`useBookingStore.dispatch` 会先判断再执行，不会破坏当前状态。

签到、完成、取消、未履约四种结果都能在房间页演示：待签到状态下点「模拟到点未签到（演示）」触发 `timeout`，房间记为 `no_show` 并记录 `noShowAt`。正式环境由系统在约定时间之后触发同一个事件。

## 给 B 的反馈

`partner_constraints` 的字段足够完成匹配。还需要 B 配合三项：

1. **语音转写接口** `POST /api/v1/voice/transcribe`，格式见上面「语音输入」一节。目前后端还没有这个接口，语音输入暂时得不到文字。
2. 希望邀请几位搭子（1 或 2 位），现在只能由用户在匹配页自己选。
3. 约练的时长 `duration_minutes` 在用户没说时为 `null`，前端目前按 30 分钟处理。

## 给 D 的接入点

房间状态变为 `completed`、`cancelled` 或 `no_show` 时，从 `useBookingStore.getState().room` 取履约记录：

| D 需要的内容 | 房间里的字段 | 说明 |
| --- | --- | --- |
| 会话编号（B 的 `session_id`） | `room.id` | 格式 `room-` 加创建时的时间戳，当前进程内唯一 |
| 搭子 | `room.buddies` | 每位搭子的 `id` 和 `name` |
| 约练信息 | `room.invite` | 运动、时间、地点、时长、强度 |
| 实际完成时间 | `room.completedAt` | 点「完成运动」时记下的 ISO 时间，未完成时为 `null` |
| 签到时间 | `room.checkedInAt` | 同上 |
| 取消 / 未履约时间 | `room.cancelledAt` / `room.noShowAt` | 同上 |

跳转写法：`router.push({ pathname: "/feedback", params: { roomId: room.id } })`。

两点说明：

- 房间只保存在当前运行时的内存里，App 重启后房间会清空。需要重启后还能查到履约记录，要等 B 提供房间或会话的存储接口；在那之前 `room.id` 临时作为 `session_id`。
- `no_show` 由 `timeout` 事件触发，房间页在待签到状态下提供「模拟到点未签到（演示）」入口，并记录 `noShowAt`。

## 示例句子（与 B 保持一致）

输入页的三条示例：

| 示例 | 来源 | 解析结果 |
| --- | --- | --- |
| 今晚七点找搭子一起去操场散步30分钟，低强度 | 演示统一使用，已通过 B 的接口验证 | 时间、项目、地点、时长、强度全部识别 |
| 明早 8 点想找人跑步 | B 后端测试用例 | 识别时间和项目，提示补填地点 |
| 下午 4 点想找人散步 | B 后端测试用例 | 识别时间和项目，提示补填地点 |

后两句直接取自 B 的 `server/tests/test_parse.py`。B 的示例写法是「想找人 + 项目」，时间用阿拉伯数字，不带地点、时长和强度。接口连不上时，这三句在本地规则下也能解析，时间保留用户原来的写法，与 B 返回原文字符的做法一致。

## 本地验证

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm lint
pnpm start
```

B 的接口在 `server/` 目录运行后，输入页会自动改用 B 的解析结果。
