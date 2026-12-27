# 设计 Token

基线来源：`APP设计公约 v1.1-final`。代码入口为 `app/src/theme/tokens.ts`，Tailwind 映射位于 `app/tailwind.config.js`。

## 颜色

### 品牌与辅助色

| Token | 浅色值 | 用途 |
|---|---|---|
| `brand` | `#239F83` | 主按钮、选中态、品牌标记 |
| `brandStrong` | `#177D69` | 品牌文字与强调图标 |
| `onBrand` | `#FFFFFF` | 品牌填充上的文字 |
| `brandSoft` | `#DFF3EB` | 浅填按钮与选中容器 |
| `lime` | `#DFF264` | 微行动强调 |
| `limeInk` | `#294217` | 青柠底色文字 |
| `peach` | `#F3A075` | 约练与提示辅助色 |
| `sky` | `#71B8D8` | 周报与平静信息辅助色 |

### 页面与文字

| Token | 浅色 | 深色 |
|---|---|---|
| `background` | `#EAF5F0` | `#0C1C17` |
| `surface` | `#F9FCFA` | `#163027` |
| `surfaceSoft` | `#DFF0E9` | `#1D3A30` |
| `border` | `#C9DDD6` | `#2A4B3F` |
| `nav` | `#F9FCFA` | `#13271F` |
| `text` | `#153C34` | `#ECF8F3` |
| `textMuted` | `#607B73` | `#A3BDB4` |
| `textMuted2` | `#7C958D` | `#7F9A91` |

### 语义色

| 语义 | Token | 色值 |
|---|---|---|
| 恢复 / 轻负荷 | `recovery` | `#5F958A` |
| 适中 | `moderate` | `#B88F52` |
| 偏高 | `high` | `#C57A70` |
| 签到成功 / 履约 | `success` | `#5A927B` |
| 隐私保护 / 信息 | `privacy` | `#6F879B` |
| 注意 | `warning` | `#B78042` |
| 风险 / 错误 | `danger` | `#B65F5F` |

## 字体

字体家族基线为 `MiSans`，回退顺序为 `Noto Sans SC / Microsoft YaHei / Inter`。当前 Token 保留 MiSans 名称；若运行设备没有该字体，由系统回退，不在本阶段自行引入未约定的字体加载工具。

React Native 0.88 的 `fontWeight` 只接受标准档位，因此代码把设计值写入 `fontVariationSettings.wght`，并使用 `700 / 600 / 700` 作为 Display / Label / Button 的兼容回退。视觉基线仍以表中的 `760 / 650 / 740` 为准。

| 样式 | Token | 字号 / 行高 | 字重 |
|---|---|---|---:|
| Display | `typography.display` | `31 / 36` | `760` |
| Title | `typography.title` | `18 / 25` | `760` |
| Section | `typography.section` | `15 / 20` | `760` |
| Body | `typography.body` | `12.5 / 21` | `400` |
| Body Small | `typography.bodySmall` | `11.5 / 18` | `400` |
| Caption | `typography.caption` | `10.5 / 15.5` | `400` |
| Label | `typography.label` | `10.5 / 14` | `650` |
| Button | `typography.button` | `15 / 20` | `740` |
| Nav | `typography.nav` | `9.5 / 12` | `650` |

## 间距、圆角与图标

- 基础栅格：`8px`
- 页边距 / 区块间距 / 卡片内边距：`24px`
- 页面元素间距：`16px`
- 卡片圆角：`32px`
- 卡片内层圆角：`24px`
- 输入框圆角：`20px`
- 弹层圆角：`32px`
- 图标容器圆角：`18px`
- 按钮与标签：胶囊形 `999px`
- 图标尺寸：`16 / 20 / 24 / 32px`

## 阴影

| Token | 用途 | 参数 |
|---|---|---|
| `shadows.button` | 主按钮 | `0 8 16 rgba(35,159,131,.18)` |
| `shadows.card` | 普通卡片 | `0 10 24 -4 rgba(20,60,50,.08)` |
| `shadows.stateCard` | 状态卡 | `0 14 34 rgba(20,60,50,.10)` |
| `shadows.sheet` | 底部弹层 | `0 20 48 -8 rgba(20,60,50,.18)` |

深色模式使用同一黑色透明阴影语义，不使用发光阴影。

## 动效

| 项目 | 值 |
|---|---:|
| 按下位移 | `2px`、`80ms` |
| 松手恢复 | `160ms` |
| 轻 Toast | `2800ms` |
| 可阅读 Toast | `4000ms` |
| 完整加载说明 | 约 `2000ms` 后出现 |
