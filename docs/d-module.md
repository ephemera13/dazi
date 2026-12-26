# 元气运动搭子 · D 模块

## 范围与文件

独立运行的 Expo Router 客户端，包含履约反馈、运动周报、匿名聚合展示、举报与拉黑、通用页面状态、演示数据和自动化测试。所有样本都是虚构数据，本地内存模拟写入。完整重载会恢复初始数据。不会发送匿名投稿、举报或拉黑到真实服务，也不会更改匹配结果。

```text
app/
  app/  _layout.tsx  index.tsx  feedback.tsx  weekly.tsx  anonymous.tsx
  src/features/
    feedback/   FeedbackScreen.tsx  FeedbackForm.tsx  feedbackTypes.ts  feedbackSchema.ts  feedbackMock.ts  feedbackApi.ts
    weekly/     WeeklyReportScreen.tsx  WeeklyChart.tsx  weeklyTypes.ts  weeklyMock.ts  weeklyApi.ts
    anonymous/  AnonymousFeedScreen.tsx  AnonymousCard.tsx  anonymousTypes.ts  anonymousMock.ts  anonymousApi.ts
    report/     ReportModal.tsx  BlockConfirmModal.tsx  ReportActions.tsx  reportTypes.ts  reportMock.ts  reportApi.ts  reportStore.ts
    components/ UI.tsx  states/{EmptyState,LoadingState,ErrorState}.tsx
    mock/       mockData.ts  useDemo.ts
    __tests__/  dModule.test.tsx  api.test.ts
  app.json  package.json  pnpm-lock.yaml  pnpm-workspace.yaml  tsconfig.json
  babel.config.js  jest.config.js  metro.config.js  tailwind.config.js  nativewind-env.d.ts  global.css
docs/
  d-module.md  d-test-checklist.md  d-demo-script.md
```

## 路由与页面

| 路由 | 页面和操作 |
| --- | --- |
| / | 独立演示首页。选择读取、写入场景和周报样本后进入页面 |
| /feedback?roomId=room-101 | 约练详情 → 待反馈表单 → 成功只读 → 查看周报。省略 roomId 默认第一条，未知房间显示空态。可切换记录、举报搭子或二次确认拉黑 |
| /weekly | 周时间、5 个指标、7 日柱状图、按数据生成的建议 → 查看匿名反馈 |
| /anonymous | 匿名反馈列表 → 在选中的内容下举报 → 成功后关闭弹层并显示提示 |

临时入口接收 C 的房间参数。接入主项目时把三个页面的路由文件复制到现有 Expo Router 路由根目录，按实际层级调整导入路径。保留团队现有首页和导航，移除演示开关界面。页面默认由 Stack 处理顶部安全区，其余边由 SafeAreaView 处理。

```tsx
router.push({ pathname: '/feedback', params: { roomId: 'room-101' } })
```

## 数据契约

| 对象 | 字段和含义 |
| --- | --- |
| FeedbackRecord | id、roomId 为记录与房间 ID，partnerName 为搭子昵称，activityType 为运动类型，completedAt 为完成时间，取消或未履约样本借用该字段显示约练时间。以上为字符串 |
| 履约状态 | status 取 completed、cancelled、missed。已完成且无 submittedAt 为待反馈。未提交时省略 rating，避免伪造分数。已提交时 submittedAt 为非空时间字符串，rating 必须是 1–5 整数。tags 为字符串数组，comment 最长 300 |
| FeedbackPayload | id、rating、tags、comment。仅已完成且未提交记录允许写入，不重复提交 |
| WeeklyReport | weekStart、weekEnd 为 ISO 日期。completedCount 为次数，totalMinutes 为分钟，totalDistance 为公里，streakDays 为周内最长连续打卡天数，averageIntensity 使用 0–5 刻度。dailyMinutes 包含 date 周几标签和 minutes 非负整数。recommendation 为建议字符串 |
| AnonymousPost | id 为内容 ID，activityType 为运动，intensity 为 low、medium、high，content 为审核后正文，createdAt 为相对时间字符串，anonymous 必须为 true，likeCount 为非负整数。固定称呼为匿名搭子 |
| ReportPayload | targetType 取 user、room 或 feedback，targetId 是相应对象 ID，reason 必选虚假信息、骚扰或不礼貌、广告或引流、违规内容、其他之一，description 可选且最长 200 |
| BlockPayload | targetUserId 为搭子 ID，blocked 为布尔值。弹窗确认发送 true，接口也支持 false |

反馈只与本地记录关联，周报由独立场景生成，每日最多模拟一次运动。匿名流使用预审样本，Zod 去除额外身份字段，非白名单正文会被隐藏。私人反馈不会自动发布到匿名流。

## Mock API 与场景

| 文件 | 函数 | 正常响应 | empty |
| --- | --- | --- | --- |
| feedback/feedbackApi.ts | getFeedbackList(options?) | FeedbackRecord[] | [] |
| 同上 | submitFeedback(payload, options?) | 写入后的 FeedbackRecord | 未收到结果，保持原记录 |
| weekly/weeklyApi.ts | getWeeklyReport(options?) | WeeklyReport | 七日全零 |
| anonymous/anonymousApi.ts | getAnonymousFeed(options?) | AnonymousPost[] | [] |
| report/reportApi.ts | submitReport(payload, options?) | ReportPayload | 未收到结果，不写入 |
| 同上 | blockUser(payload, options?) | BlockPayload | 未收到结果，不写入 |

```ts
await getWeeklyReport({ scenario: 'success', variant: 'single' })
await getWeeklyReport({ scenario: 'empty' })
await getAnonymousFeed({ scenario: 'timeout' })
await submitFeedback({ id: 'fb-pending', rating: 5, tags: ['准时到达'], comment: '很轻松' }, { scenario: 'success' })
```

在首页选场景后打开目标页面。也可以改 src/features/mock/mockData.ts 的 MOCK_SCENARIO 和 WRITE_SCENARIO，重载生效。直接调用接口时显式参数优先。success 和 empty 默认 500 ms，loading 等待 4 秒后成功，error 在 500 ms 后报错，timeout 等待 2.5 秒后报错，invalid 模拟字段缺失。delayMs 可覆盖延迟用于测试。重试会切到正常场景，回首页可再次演示失败。真实校验或重复写入错误仍需修正数据。

## 本地运行

使用 Node 22 和 pnpm 11，在仓库根目录打开终端。独立演示使用 Expo SDK 54、React 19.1、RN 0.81.5 和 NativeWind 4。与团队安装说明中的 SDK 58 不同，集成时按 A 的宿主版本匹配依赖。

```sh
cd app
pnpm install --frozen-lockfile
pnpm web
```

可用 pnpm start 启动 Metro，在匹配 SDK 的客户端打开。Android 模拟器使用 pnpm android，macOS 的 iOS 模拟器使用 pnpm ios。运行 pnpm typecheck 和 pnpm test 分别检查类型与执行 Jest。Windows 若脚本策略阻止 pnpm，可用 pnpm.cmd。

## 真实接口与团队交接

1. A 提供主题、导航、安全区、按钮、弹层、提示、请求封装和根 Provider。将 components/UI.tsx 和 states 内临时组件替换为对应实现。已有 QueryClientProvider 可直接复用。若没有，参见 app/app/_layout.tsx，在组件外创建单一 QueryClient，根层用 SafeAreaProvider 和 QueryClientProvider 包住 Stack。
2. B 提供统一请求返回格式、错误码、超时时间、周统计口径、匿名审核和推荐回流约定。B 分支的 moderate 对应这里的 medium，应在适配层转换。B 当前的主观疲劳字段和本模块约练评分分开处理。
3. C 提供房间 ID、记录 ID、搭子 ID、履约状态与实际时间。替换 feedbackMock.ts 的 partnerIds，确定取消时间、未履约时间及房间详情跳转。服务端确认提交权限和幂等规则。
4. 逐个替换四个 Api 文件的 request 回调，使用团队客户端请求约练列表、提交反馈、周报、匿名列表、举报、拉黑。保留输入和响应 Zod 校验，按约定做时间与字段映射。匿名内容由服务端审核并脱敏，换掉演示正文白名单后仅消费审核通过的展示 DTO。匿名举报继续使用内容 ID。
5. 保留 TanStack Query 缓存、pending、错误与手动重试，移除演示参数和模拟恢复逻辑。真实重试应再次请求服务端。提交成功后按用户、周和房间刷新相关缓存。Zustand 只保存演示开关和弹窗目标，接口结果由 Query 管理。
