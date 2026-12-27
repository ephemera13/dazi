# 客户端架构与边界

## 目录

```text
dazi/
├── app/
│   ├── app/              # Expo Router 路由
│   └── src/
│       ├── components/   # A 公共组件
│       ├── fixtures/     # 仅用于 UI 交付的示例数据
│       ├── lib/          # 请求、校验、Query、提醒封装
│       ├── storage/      # SQLite 与 SecureStore
│       ├── stores/       # Zustand 全局状态
│       └── theme/        # Token 与深浅色主题
├── server/               # B 状态、解析、推荐、反馈与周报 Mock API
├── docs/                 # A 交付文档
└── .github/              # CI
```

`server/` 已接入 B 的 FastAPI Mock 服务、统一响应信封、数据契约和测试。C/D 的业务后端或本地数据仍按各自契约继续接入。

## 路由

| 路径 | 职责 | 当前状态 |
|---|---|---|
| `/` | 根据隐私决定分流 | 完成 |
| `/privacy` | 授权、暂不开启、撤回 | 完成 |
| `/status` | 今日状态卡、加载错误态和未授权空态 | 已接入 B `POST /api/v1/state/evaluate` |
| `/components` | 公共组件预览 | 完成 |

约练解析、匹配、房间、反馈、周报等业务路由不在 A 当前实现中。是否建立占位路由仍需确认，因此没有擅自创建。

## 全局状态

`useAppStore` 只保存跨页面共享且属于 A 骨架的状态：

- `hydrated`：本机设置是否读取完成
- `privacyDecision`：`undecided | granted | deferred`
- `privacyUpdatedAt`：本次会话内最近更新时间

业务状态由 B/C/D 按各自边界增加，不把状态计算、匹配结果或房间状态塞入该 Store。

## 本地存储

- SQLite：保存 `app_settings` 等非敏感设置，已启用 WAL。
- SecureStore：只用于必要凭证或会话令牌，封装在 `app/src/storage/secure-store.ts`。
- 阿里云 API Key 永远只保存在后端环境变量，不进入客户端。

## 接口约定

- `apiRequest(path, { schema, body, ... })` 统一附带 JSON 请求头并用 Zod 校验响应。
- TanStack Query 在根布局统一注入。
- `apiRequest` 保持通用；领域请求与响应结构放在独立模块中，例如 `state-api.ts` 按 B 的 `docs/b-data-contract.md` 校验状态接口。
- 环境变量只提供 `EXPO_PUBLIC_API_BASE_URL`。

## 提醒

`local-notifications.ts` 只封装权限请求和本地定时提醒调用。何时安排久坐提醒或约练提醒由对应业务流程决定，不在应用启动时自动请求权限。

## 主题

浅色和深色 Token 均来自设计公约。页面背景、卡片、文字和状态色通过 `useAppTheme` 读取，业务页不直接硬编码颜色。
