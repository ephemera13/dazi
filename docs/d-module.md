# D 模块接入说明

## 本次接入结论

普通入口通过 A 的 apiRequest 和 D 的 requestData 访问 B 的 FastAPI 服务，包含匿名列表、举报、拉黑、反馈、周报与近期趋势。B 当前提供进程内演示服务，重启会清空举报和拉黑状态。请只使用演示账号和样本。

### 多搭子评价规则

B 对 (user_id, session_id) 去重，且只接收一个 buddy_id。D 因此每个房间只发送一次评价。单人自动关联唯一成员。多人先选择一位搭子，再提交评分，界面显示最终评价对象。不会默认选第一位、拼接 ID 或按人数发送多次。若产品要求逐人评分，需要 B 先调整幂等规则。

### 仍需确认

- B、C 需要确认重启后的房间与历史评价恢复方式。D 按 C 约定用 room.id 作为 session_id，当前进程缓存回执。服务端反馈 409 只显示此前已提交。
- B、C 尚未打通实际运动里程与周报记录。D 直接展示聚合值，反馈可能改变建议，次数未必增加。C 提供 timeout 事件，当前分支尚无自动超时入口。
- A、B、D 需要确认正式鉴权、审核流程、举报后续处理和屏蔽范围。B 目前只记录拉黑状态，不会过滤 C 的匹配结果。匿名内容只能来自 B 的预审接口，私人反馈不会自动进入列表。

## 工程与改动边界

基线为 main 的 e1f172e、B 的 47c1129 与 C 的 bf4540e。D 分支保留这些提交的历史。本轮 D 变更可以用 `git diff 8fe61a7 HEAD` 查看。宿主是根 pnpm 工作区下的 `app/`，文件路由在 `app/app/`，源码在 `app/src/`。使用根锁文件。旧独立 SDK 54 配置已撤下。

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
| invite.activityLabel、timeText | activityType、scheduledFor | 仅缺少实际完成时间时显示约定时间 |
| room.completedAt | completedAt → completed_at | 已完成时直接传 C 的 ISO 时间，按设备时区展示。缺失则省略，不用当前时间或约定时间补写 |
| buddies[].name、id | 搭子昵称，buddyIds 校验成员，buddyId → buddy_id | 选择和校验均以 ID 为准。昵称不发送到 B，举报和拉黑按各自的目标 ID 操作 |
| rating、tags、comment | 表单同名字段 | 评分 1–5，标签多选，文字 ≤300，空文字发 null |
| perceivedIntensity、fatigueAfter、willingToRepeat | perceived_intensity、fatigue_after、willing_to_repeat | 两项 1–5、一项布尔，空值 null。评分和自身感受独立 |
| week_start、week_end、completed_count | weekStart、weekEnd、completedCount | 上海时区周一至周日，0 次显示空态 |
| total_minutes、total_distance_km、streak_days | totalMinutes、totalDistance、streakDays | 分钟、千米、天 |
| average_intensity、daily_minutes、recommendation | averageIntensity、dailyMinutes、recommendation | 0–5，七项数字按周一至周日绘图，原样显示建议 |
| 历史 date、energy_score、level、sleep_hours、steps | 按原日期展示近期状态图 | ≤7 个历史日，独立于自然周，不按下标拼接 |
| items[].id、content、intensity、anonymous | id、content、intensity、anonymous | 必须为匿名，强度为 low / moderate / high，仅保留展示字段 |
| activity_type、created_at、like_count | activityType、createdAt、likeCount | 使用 C 的 ACTIVITY_LABELS。walk 散步、stretch 拉伸、breathing 呼吸、run 跑步、mobility 活动度、light_strength 力量。时间显示为相对时间 |
| targetType、targetId | target_type、target_id | 匿名内容举报传 feedback 及内容 ID，不持有作者 ID。搭子举报传 user 及成员 ID |
| targetUserId、blocked | target_user_id、blocked | 只使用目标成员 ID，回执须匹配当前账号、目标和布尔状态 |

## B 接口与切换

通过 `app/src/features/api.ts` 调用 A 的 `@/lib/api-client`，完整路径为 EXPO_PUBLIC_API_BASE_URL 加下表路径。约定成功信封含 data 和 meta，meta 含 source=mock、version=v1.1（兼容 v1.x 小版本并逐字段校验）、algorithm_version、generated_at。HTTP 联调仍使用 B 的演示数据。

| 方法及路径 | 输入 | data |
| --- | --- | --- |
| POST /api/v1/feedback | user_id=demo_user_001、session_id、completed_at、buddy_id、completed=true、rating、tags、comment、perceived_intensity、fatigue_after、willing_to_repeat、skip_reason=null | accepted=true、session_id、adjustment，包含 applied、duration_scale、intensity_downgrade、prefer_recovery、message |
| GET /api/v1/reports/weekly | user_id=demo_user_001 | user_id 与映射表中全部周报字段 |
| GET /api/v1/state/history | user_id=demo_user_001、days=7 | 历史记录数组，字段见上表 |
| GET /api/v1/anonymous/feed | 无参数 | items 数组，字段见上表 |
| POST /api/v1/reports | user_id、target_type（user / room / feedback）、target_id、reason、description（可空，≤200） | accepted、report_id、target_type、target_id。按 user_id、target_type、target_id 去重，409 提示已举报 |
| POST /api/v1/blocks | user_id、target_user_id、blocked | user_id、target_user_id、blocked，重复写入更新当前状态 |

请求 10 秒超时。400 参数错误，401 账号问题，404 账号或路径不存在，422 校验失败，5xx 提示重试。反馈 409 DUPLICATE_SUBMISSION 进入已提交只读，不显示刚输入的新值。无效响应和断网走错误态，不自动换成本地成功。提交时同步锁与按钮禁用，回执按用户、模式和房间缓存。成功后使当日状态与联调周报缓存失效，周报与历史可独立重试。

开发期从「反馈演示」进入 /feedback?demo=1，查看周报、匿名列表和打开弹窗会沿用本地模式。/weekly?demo=1 和 /anonymous?demo=1 也可直达。普通入口始终走 C 房间与 B HTTP。演示面板在页底，页面数据与提交结果单独控制。默认值见 `app/src/features/mock/mockData.ts` 的 MOCK_SCENARIO、WRITE_SCENARIO。支持 success、empty、loading、error、timeout、invalid。默认 500ms，慢加载 4 秒，模拟超时 2.5 秒。演示重试恢复正常，联调重试再次请求原接口。

- getFeedbackList、submitFeedback 只操作本地记录。联调入口使用 fromRoom 和 sendRoomFeedback。getWeeklyReport() 默认请求 B，显式场景或样本 variant 走本地。
- getAnonymousFeed、submitReport、blockUser 默认走 HTTP。仅演示入口或测试显式指定 scenario 才调用本地样本。普通匿名列表有独立缓存键，失败时只重试 B。演示下失败重试恢复本地正常样本。

## 运行

仓库根目录执行 `pnpm install --frozen-lockfile` 和 `pnpm check`。Windows 也可使用 pnpm.cmd。另开终端在仓库根目录运行

```powershell
cd server
uv sync --locked
uv run --locked uvicorn server.app:app --host 127.0.0.1 --port 8000
```

Android Studio 模拟器设置本地 app/.env 中的 `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8000`。使用兼容 SDK 58 的 Expo Go。从仓库根目录执行 `pnpm android` 或 `pnpm start` 后按 a，修改环境变量后重启。仅演示 D 样本可跳过服务端。B 已提供开发期 CORS。若 Android 模拟器无法访问 10.0.2.2，可启动一台模拟器后，在同一个 PowerShell 终端执行

```powershell
adb -e reverse tcp:8000 tcp:8000
$env:EXPO_PUBLIC_API_BASE_URL="http://127.0.0.1:8000"
pnpm.cmd android
```

参考 [B 数据契约](b-data-contract.md)、[C 约练](c-booking.md)、[联调与人工测试](d-test-checklist.md)、[演示流程](d-demo-script.md)。
