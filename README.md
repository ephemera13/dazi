# 元气运动搭子

本项目按「状态感知 → 约练 → 搭子匹配 → 签到履约 → 反馈周报」组织演示主线。

当前仓库完成的是 **A 角色：项目骨架与集成**，包括 Expo 客户端地基、设计 Token、公共组件、全局状态、隐私授权页、今日状态卡、组件预览页和集成文档。`server/` 仅按《安装.md》完成 uv 基础环境与依赖安装，后端业务、统一 Mock API 和 B/C/D 页面仍留给对应负责人。

## 技术栈

- React Native + Expo + TypeScript
- Expo Router + NativeWind + Lucide
- Zustand + TanStack Query + Zod
- Expo SQLite + SecureStore + Notifications
- Jest + React Native Testing Library
- ESLint + TypeScript + GitHub Actions

## 本地命令

```powershell
pnpm install
pnpm start
pnpm check

cd server
uv sync --locked
uv run ruff check .
```

Android 模拟器访问本机后端时，把 `app/.env.example` 复制为 `app/.env`，并按需设置 `EXPO_PUBLIC_API_BASE_URL`。真实环境变量文件和任何密钥都不提交到 Git。

## 当前路由

| 路径 | 页面 | 负责人 |
|---|---|---|
| `/privacy` | 隐私授权与撤回 | A |
| `/status` | 今日状态卡示例 | A |
| `/components` | 公共组件交付预览 | A |

主流程其余路由要等 B/C/D 页面接口与占位策略确认后再做最终集成，不在本阶段擅自补设。

## 文档

- [设计 Token](docs/design-tokens.md)
- [公共组件清单](docs/components.md)
- [客户端架构与边界](docs/architecture.md)
- [演示脚本](docs/demo-script.md)
- [集成检查清单](docs/integration-checklist.md)
