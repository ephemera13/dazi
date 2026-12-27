# D 模块接入说明

## 需要确认的问题

| 负责人 | 缺口 | 当前兼容方式 |
| --- | --- | --- |
| B、C | C 没有服务端 session_id、completedAt 和反馈状态，后续由谁分配会话 ID、记录完成时间、回查评价？ | 当前 room.id 临时作 session_id，页面标「约定时间」。仅当前进程缓存回执，重启后用 409 识别重复，不回填未经确认的评分。 |
| B、C | 每个房间可有 1–2 位搭子，B 的评分请求没有搭子 ID。多人如何评价？ | 按用户及房间只提交一次，分别展示每位搭子的操作。等契约确认后再拆分评分。 |
| C | no_show 何时触发，取消或未履约需要回传原因吗？ | 观察终态，取消和未履约只读。C 目前有 timeout 事件，界面没有超时触发器，可通过单测和演示记录复现。 |
| A、B、D | 匿名、举报、拉黑缺路径、鉴权、审核 DTO、幂等规则、屏蔽生效范围与归属。 | 只演示本地样本，举报不会送达平台，拉黑不影响 C 的匹配。匿名卡片不持有作者 ID。 |
| B、C | C 的完成记录和里程何时写入周报数据源？ | B 目前聚合演示记录，反馈可改变建议，次数未必增加。D 不累加房间、不估算距离。 |
| A、B | 正式账号、隐私授权范围、正式 meta.source、跨域策略和错误体何时确定？ | 沿用 A 测试账号与授权状态，周报和历史须授权。按 v1.1 的 mock 信封校验。A 的 ApiError 只有 HTTP 状态可用于分类。 |

## 工程与改动边界

基线为 main 的 e1f172e 与 C 的 036130a。D 分支包含两者，审查 D 的增量可用 `git diff origin/feature/c-booking-loop...HEAD`。建议合并 C 时保留原提交历史。宿主是根 pnpm 工作区下的 `app/`，文件路由在 `app/app/`，源码在 `app/src/`。使用根锁文件。旧独立 SDK 54 配置已撤下。

本机 Node 26.15.1（仓库要求 ≥26）、pnpm 11.25.0、Expo 58.1.5、React Native 0.88.2、React 19.3.0、TypeScript 6.0.3、NativeWind 4.2.7。后端在 server/，Python 3.12.14，按 uv.lock 同步。

- 原 D 的独立主题、Provider、路由和全本地请求已移入宿主。通过 `@/components` 引入 Screen、Card、Button、BottomSheet、StatusBadge、WeeklyReportCard、useToast。Screen 负责 TopNavBar、安全区和滚动。三个状态组件委托 StateCard。标签用 `@/components/SinkPressable`，样式用 `@/theme` 的 useAppTheme、spacing、radii、typography。公共库另有 InputBar、MatchingReasonCard、ExplanationCard、PrivacyDisclosure、StatusCard。
- 使用根 QueryClientProvider 与 ToastProvider。Zustand 保存场景与弹窗目标，当前房间、隐私授权分别订阅 useBookingStore、useAppStore。D 未改根布局、主题、锁文件、后端、匹配和状态机。
- 共享文件涉及两个入口与一项可选样式。app/app/status.tsx 增加运动周报与开发期反馈演示，方便没有活动房间时进入。app/app/booking/room.tsx 把待接入文案换为终态操作，传 roomId。app/src/components/WeeklyReportCard.tsx 透传可选 style，D 用它为不可点击的卡片添加 spacing.card 内边距，其他调用默认不变。
- B 提供 Python 模型和接口文档，宿主没有可直接导入的同名反馈、周报 TS 模型。D 仅对消费字段定义 Zod 边界并推导类型，复用 A 的 DEMO_USER_ID 和 stateResultSchema.shape.level、C 的 Room 与状态标签。旧 missed 对应 no_show，旧 medium 对应 moderate。演示数据已统一。

## 页面跳转与字段映射

`/status → /booking → /booking/match → /booking/room`。C 页之间通过 store 传递。matching 经 match 变 matched，随后 check_in 到 checked_in，complete 到 completed。matching 或 matched 可 cancel 到 cancelled，matched 可 timeout 到 no_show。D 不从地址栏接收履约状态。

`/booking/room → /feedback?roomId=<当前房间 ID> → /weekly → /anonymous`。已完成才能评分，其他终态只读。记录里按搭子举报或拉黑，匿名卡片只举报内容，均使用底部弹层。无房间、ID 不符或未终结显示空态。当前房间未持久化，冷启动深链不恢复旧房间。周报也可从 /status 直达，未授权时可到 /privacy。

| 上游来源 | D 字段或显示 | 约束 |
| --- | --- | --- |
| room.id、state | id、roomId、status | 仅 completed、cancelled、no_show |
| invite.activityLabel、timeText | activityType、scheduledFor | 不替代 completedAt |
| buddies[].name、id | 搭子昵称、操作目标 | 不发送到匿名列表 |
| rating、tags、comment | 表单同名字段 | 评分 1–5，标签多选，文字 ≤300，空文字发 null |
| perceivedIntensity、fatigueAfter、willingToRepeat | perceived_intensity、fatigue_after、willing_to_repeat | 两项 1–5、一项布尔，空值 null。评分和自身感受独立 |
| week_start、week_end、completed_count | weekStart、weekEnd、completedCount | 上海时区周一至周日，0 次显示空态 |
| total_minutes、total_distance_km、streak_days | totalMinutes、totalDistance、streakDays | 分钟、千米、天 |
| average_intensity、daily_minutes、recommendation | averageIntensity、dailyMinutes、recommendation | 0–5，七项数字按周一至周日绘图，原样显示建议 |
| 历史 date、energy_score、level、sleep_hours、steps | 按原日期展示近期状态图 | ≤7 个历史日，独立于自然周，不按下标拼接 |
| 本地匿名 id、activityType、intensity、content、createdAt、anonymous、likeCount | 匿名搭子、运动与强度、正文、相对时间、点赞数 | low / moderate / high，anonymous 必为 true，过滤额外字段，正文仅允许预审样本 |

## B 接口与切换

通过 `app/src/features/api.ts` 调用 A 的 `@/lib/api-client`，完整路径为 EXPO_PUBLIC_API_BASE_URL 加下表路径。约定成功信封含 data 和 meta，meta 含 source=mock、version=v1.1、algorithm_version、generated_at。HTTP 联调仍使用 B 的演示数据。

| 方法及路径 | 输入 | data |
| --- | --- | --- |
| POST /api/v1/feedback | user_id=demo_user_001、session_id、completed=true、rating、tags、comment、perceived_intensity、fatigue_after、willing_to_repeat、skip_reason=null | accepted=true、session_id、adjustment，包含 applied、duration_scale、intensity_downgrade、prefer_recovery、message |
| GET /api/v1/reports/weekly | user_id=demo_user_001 | user_id 与映射表中全部周报字段 |
| GET /api/v1/state/history | user_id=demo_user_001、days=7 | 历史记录数组，字段见上表 |

请求 10 秒超时。400 参数错误，401 账号问题，404 账号或路径不存在，422 校验失败，5xx 提示重试。反馈 409 DUPLICATE_SUBMISSION 进入已提交只读，不显示刚输入的新值。无效响应和断网走错误态，不自动换成本地成功。提交时同步锁与按钮禁用，回执按用户、模式和房间缓存。成功后使当日状态与联调周报缓存失效，周报与历史可独立重试。

开发期从「反馈演示」进入 /feedback?demo=1，查看周报会保留 demo=1。/weekly?demo=1 也可直达。普通入口始终走 C 房间与 B HTTP。演示面板在页底，页面数据与提交结果单独控制。默认值见 `app/src/features/mock/mockData.ts` 的 MOCK_SCENARIO、WRITE_SCENARIO。支持 success、empty、loading、error、timeout、invalid。默认 500ms，慢加载 4 秒，模拟超时 2.5 秒。演示重试恢复正常，联调重试再次请求原接口。

- getFeedbackList、submitFeedback 只操作本地记录。联调入口使用 fromRoom 和 sendRoomFeedback。getWeeklyReport() 默认请求 B，显式场景或样本 variant 走本地。
- getAnonymousFeed、submitReport、blockUser 仅本地。举报收 targetType（user / room / feedback）、targetId、reason 和可选 description（≤200）。拉黑收 targetUserId 和 blocked。重载会丢失本地操作。
- 待服务端定稿后在 anonymous/anonymousApi.ts 和 report/reportApi.ts 接入 requestData，按确认的审核字段替换样本白名单，保留本地演示分支，调整提示与测试。正式服务如改变信封需同步升级 api.ts。禁止直接公开私人反馈。

## 运行

仓库根目录执行 `pnpm install --frozen-lockfile` 和 `pnpm check`。Windows 也可使用 pnpm.cmd。另开终端在仓库根目录运行

```powershell
cd server
uv sync --locked
uv run --locked uvicorn server.app:app --host 127.0.0.1 --port 8000
```

Android Studio 模拟器设置本地 app/.env 中的 `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8000`。使用兼容 SDK 58 的 Expo Go。从仓库根目录执行 `pnpm android` 或 `pnpm start` 后按 a，修改环境变量后重启。仅演示 D 样本可跳过服务端。浏览器联调需 B 配置 CORS，优先使用 Android。

参考 [B 数据契约](b-data-contract.md)、[C 约练](c-booking.md)、[联调与人工测试](d-test-checklist.md)、[演示流程](d-demo-script.md)。
