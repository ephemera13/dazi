# 公共组件清单

B/C/D 只引用本清单中的公共组件；需要新组件时由 A 补入，不在业务页复制一套样式。

## 页面与操作

| 组件 | 文件 | 约定 |
|---|---|---|
| `Screen` | `app/src/components/Screen.tsx` | K3 滚动大标题；`browse` 无固定底栏，`action` 有固定操作区 |
| `TopNavBar` | `app/src/components/TopNavBar.tsx` | N3 胶囊浮层；仅返回与最多 2 个动作，不放页面名 |
| `Button` | `app/src/components/Button.tsx` | B4；主按钮 `52`、次按钮 `44`、文字按钮 `40`；支持禁用与加载 |
| `BottomSheet` | `app/src/components/BottomSheet.tsx` | M2 底部优先；最大高度 80%；按 Z3 执行遮罩、关闭、拖拽和系统返回规则 |
| `Toast` | `app/src/components/Toast.tsx` | T1 顶部胶囊；最多一个操作；加载态不自动消失 |

## 数据与解释

| 组件 | 文件 | 约定 |
|---|---|---|
| `Card` | `app/src/components/Card.tsx` | C4 容器；`emphasis="state"` 使用状态卡阴影 |
| `StatusCard` | `app/src/components/StatusCard.tsx` | 结论 + 逐条依据 + 微行动建议；传入 `onPress` 时微行动使用 D3 点击反馈 |
| `ExplanationCard` | `app/src/components/ExplanationCard.tsx` | X1 可解释卡片；状态依据与匹配理由共用同一列表样式 |
| `MatchingReasonCard` | `app/src/components/MatchingReasonCard.tsx` | 展示候选搭子与 2–3 条匹配理由 |
| `WeeklyReportCard` | `app/src/components/WeeklyReportCard.tsx` | 已完成 + 微调建议；明确未完成不惩罚 |

## 状态与输入

| 组件 | 文件 | 约定 |
|---|---|---|
| `StatusBadge` | `app/src/components/StatusBadge.tsx` | L3 圆点状态；标签本体中性胶囊 |
| `StateCard` | `app/src/components/StateCard.tsx` | E4 加载 / 空态 / 错误态；错误先说明记录仍在 |
| `InputBar` | `app/src/components/InputBar.tsx` | F2 文字与语音一体化；支持聚焦、错误、聆听、解析 |
| `PrivacyDisclosure` | `app/src/components/PrivacyDisclosure.tsx` | Y1 简短说明 + 完整解释；固定回答采集、分析、上传、控制 |

## 交互规则

- 所有可点击按钮、卡片、标签使用 `SinkPressable`，按下位移 `2px`，不通过颜色闪烁表达点击。
- 破坏性、未保存和处理中状态的关闭规则由 `BottomSheet` 统一处理。
- 错误文案不归因用户；可恢复错误先说明记录仍在。
- 术语固定使用「约练、搭子、签到、履约、微行动、状态卡、匹配理由、周报、履约反馈」。

## 示例入口

运行 App 后打开 `/components` 可查看公共组件示例。`/status` 是今日状态卡的实际页面骨架。
