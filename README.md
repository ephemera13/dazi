# 元气运动搭子

本项目按「状态感知 → 约练 → 搭子匹配 → 签到履约 → 反馈周报」组织演示主线，采用「统一骨架 + 按流程切片并行 + 一人集成」的协作方式。首版只使用模拟数据和预置测试账号，不采集真实健康数据、录音或定位信息。

当前代码已完成 A、B 两个角色的整合：A 提供 Expo 客户端骨架、公共组件和集成入口，B 提供状态、解析、推荐、反馈与周报 Mock API。C、D 继续基于 A 的公共组件和 B 的数据契约完成剩余主流程。

## 角色完成情况

### A 角色：项目骨架与集成

状态：**已完成当前阶段内容**

- 建立 React Native + Expo + TypeScript 客户端工程和 pnpm workspace。
- 完成设计 Token、深浅色主题和统一页面骨架。
- 完成通用按钮、弹窗与底部弹层、卡片、标签徽章、输入框、Toast、加载/空态/错误态、顶部导航等公共组件。
- 完成 Expo Router 路由、全局 Zustand 状态、本地 SQLite 设置存储和 SecureStore 封装。
- 完成隐私授权、暂不开启、撤回授权及首页分流。
- 完成今日状态卡，并对接 B 的 `POST /api/v1/state/evaluate`。
- 完成状态请求的 Zod 校验、字段映射、加载态、失败重试、未授权空态和无微行动兼容。
- 完成公共组件预览页、界面示例数据和本地通知封装。
- 完成统一 API 请求封装和领域接口模块。
- 完成前端 Lint、TypeScript、Jest 检查和 GitHub Actions CI。
- 完成 README、设计规范、组件清单、架构说明、演示脚本和集成检查清单。
- 负责后续 C、D 分支接入、完整主流程联调和最终演示脚本。

### B 角色：状态与推荐逻辑

状态：**已完成当前阶段内容**

- 冻结 `docs/b-data-contract.md` v1.1，统一字段、枚举、时间、周界、错误码和响应信封。
- 提供 3 个固定演示账号的穿戴数据和固定个人基线数据。
- 完成睡眠、恢复、活动、主观反馈四个子分的状态计算和四档等级映射。
- 完成状态标题、摘要、结构化依据和面向 A 状态卡的解释文案。
- 完成规则版自然语言解析，包括意图、活动、时间、时长、强度、地点、缺失槽位和追问。
- 完成 `partner_constraints`，并向 C 提供可直接消费的状态约束。
- 完成安全关键词识别、三类安全转介和风险状态处理。
- 完成恢复优先、久坐、酸痛、可用时间和安全触发的微行动推荐规则。
- 完成演示用反馈调整、周报聚合和 7 天状态历史接口。
- 完成统一成功/失败信封、参数校验、错误码处理和 8 个 Mock API。
- 完成后端 pytest、HTTPX 和 Ruff 检查，并接入 GitHub Actions。

### C 角色：约练闭环

状态：**待接入**

- 完成文字或语音约练输入页面，继续使用 A 的 `InputBar`、按钮、Toast 和状态组件。
- 调用 B 的 `POST /api/v1/chat/parse`，展示解析结果、追问、缺失信息和安全转介。
- 在 `safety.triggered` 时停止后续运动推荐和匹配流程。
- 完成 1-2 位候选搭子匹配、可解释匹配理由和状态约束消费。
- 完成约练房间页面、房间状态同步和搭子信息展示。
- 完成签到、取消、完成等履约状态机及其异常状态。
- 按需要接入 FastAPI WebSocket，更新房间、匹配和签到状态。
- 如需语音识别，只在后端保存阿里云语音识别凭证，遵守不长期保存原始语音的约束。

### D 角色：反馈与测试保障

状态：**待接入**

- 完成履约反馈页面，并接入 B 的 `POST /api/v1/feedback`。
- 完成周报页面，并接入 B 的 `GET /api/v1/reports/weekly` 和 `GET /api/v1/state/history`。
- 完成匿名聚合内容展示、举报和拉黑入口。
- 完成无数据、加载中、失败和重试状态，并复用 A 的 `StateCard` 等公共组件。
- 完成跨页面加载、空态、错误态和视觉一致性走查。
- 整理演示用假数据、测试清单和可复现的验收步骤。
- 不接入第三方行为分析，不在日志中输出敏感信息。

## 环境与技术栈

| 模块 | 确定方案 | 当前状态 |
|---|---|---|
| 移动端 | React Native + Expo + TypeScript | 已落地，Expo SDK 58 |
| 路由与 UI | Expo Router + NativeWind + Lucide | 已落地 |
| 状态与接口 | Zustand + TanStack Query + Zod | 已落地 |
| 本地存储 | Expo SQLite + SecureStore | 已落地，用于设置和必要凭证 |
| 本地提醒 | Expo Notifications | 已封装，待 C/D 业务触发 |
| 后端 | Python + FastAPI + Uvicorn | B 阶段已落地 |
| 数据库 | SQLite + SQLAlchemy | 依赖已配置；当前 B 演示服务使用内存 Store |
| 实时通信 | FastAPI WebSocket | 方案已确定，待房间和签到流程接入 |
| 大模型 | 阿里云百炼通义千问 API | 方案已确定；当前解析使用离线规则版，增强待配置 Key 后接入 |
| 语音识别 | 阿里云语音识别 | 方案已确定，待 C 接入 |
| 推荐与匹配 | 可解释规则 + 加权评分 | B 推荐规则已完成；C 匹配评分待完成 |
| 登录 | 预置测试账号 | 已使用 |
| 监控分析 | 本地结构化日志 | 不接入 Sentry、PostHog 等第三方分析 |

### 版本基线

| 环境 | 版本或要求 |
|---|---|
| Node.js | `>=26` |
| pnpm | `11.25.0`，由根目录 `packageManager` 锁定 |
| Expo | `~58.1.5` |
| React Native | `0.88.2` |
| React | `19.3.0` |
| TypeScript | `~6.0.3` |
| NativeWind | `^4.2.7` |
| Python | `>=3.12` |
| FastAPI | `>=0.168.5` |
| SQLAlchemy | `>=2.1.10` |
| Uvicorn | `>=0.58.0` |
| pytest | `>=9.2.0` |
| HTTPX | `>=0.29.0` |
| Ruff | `>=0.17.8` |

### 软件支持

| 用途 | 工具 |
|---|---|
| 代码托管 | GitHub、Issues、Projects |
| UI 设计 | Figma |
| 编辑器 | VS Code |
| Android 模拟器 | Android Studio |
| iOS 模拟器 | Xcode |
| 客户端包管理 | pnpm |
| Python 包管理 | uv |
| 接口文档 | FastAPI Swagger / OpenAPI |
| 客户端测试 | Jest + React Native Testing Library |
| 后端测试 | pytest + HTTPX |
| 代码检查 | ESLint + TypeScript + Ruff |
| 持续集成 | GitHub Actions |
| 本地运行 | Expo Dev Server + Uvicorn |

## 仓库结构

```text
dazi/
├── app/       # Expo 客户端
├── server/    # FastAPI Mock API 与后端测试
├── docs/      # 数据契约、设计规范、架构和集成文档
├── .github/   # GitHub Actions
└── README.md
```

## 本地运行

### 客户端

```powershell
pnpm install
pnpm start
pnpm check
```

### 后端

```powershell
cd server
uv sync --locked
uv run uvicorn server.app:app --host 127.0.0.1 --port 8000
uv run pytest
uv run ruff check .
```

启动后可访问：

- 状态与 Mock API：`http://127.0.0.1:8000/api/v1/...`
- Swagger / OpenAPI：`http://127.0.0.1:8000/docs`

Android 模拟器访问宿主机时，将 `app/.env.example` 复制为 `app/.env`，并设置：

```dotenv
EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:8000
```

iOS 模拟器可使用默认值 `http://127.0.0.1:8000`。使用其他设备调试时，应按实际网络环境设置宿主机地址。真实 `.env`、阿里云 API Key 和其他凭证不得提交到 GitHub。

## 当前路由

| 路径 | 页面 | 负责人 | 状态 |
|---|---|---|---|
| `/` | 隐私决定分流 | A | 已完成 |
| `/privacy` | 隐私授权、暂不开启与撤回 | A | 已完成 |
| `/status` | 今日状态卡和异常状态 | A | 已完成，已接入 B |
| `/components` | 公共组件预览 | A | 已完成 |

约练解析、匹配、房间、反馈和周报路由由 C/D 完成页面实现后，再由 A 统一接入。

## 隐私约束

- 阿里云 API Key 只能保存在后端环境变量中。
- 首版不采集真实健康数据、录音或定位信息。
- 原始语音默认不长期保存，日志中的敏感字段必须脱敏。
- 不接入 Sentry、PostHog 等第三方用户行为分析。
- 真实 `.env` 不提交到 GitHub，仓库只保留 `.env.example`。

## 相关文档

- [设计 Token](docs/design-tokens.md)
- [公共组件清单](docs/components.md)
- [客户端架构与边界](docs/architecture.md)
- [B 数据契约](docs/b-data-contract.md)
- [演示脚本](docs/demo-script.md)
- [集成检查清单](docs/integration-checklist.md)
