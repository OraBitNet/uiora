<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/banner-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="./.github/assets/banner.png">
    <img alt="uiora：Build interfaces that feel finished" src="./.github/assets/banner.png" width="100%">
  </picture>
</p>

<p align="center"><b>中文</b> · <a href="./README.en.md">English</a></p>

<p align="center">
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-111111?style=flat-square"></a>
  <a href="https://registry.orabit.net"><img alt="shadcn registry: @uiora" src="https://img.shields.io/badge/shadcn%20registry-%40uiora-111111?style=flat-square"></a>
  <img alt="131 components" src="https://img.shields.io/badge/components-131-7747ff?style=flat-square">
  <img alt="22 categories" src="https://img.shields.io/badge/categories-22-7747ff?style=flat-square">
  <img alt="React 19.2+" src="https://img.shields.io/badge/React-19.2%2B-111111?style=flat-square">
</p>

<p align="center">
  <a href="#安装"><b>安装</b></a>
  &nbsp;·&nbsp;
  <a href="#组件"><b>组件</b></a>
  &nbsp;·&nbsp;
  <a href="#主题与-token"><b>主题</b></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/OraBitNet/uiora-web"><b>文档站源码</b></a>
</p>

uiora 是一套以 shadcn registry 分发的 React 组件库。每个组件都是你自己拥有的源码：原生 CSS Modules 构建在一小份语义 token 上，动效尊重 reduced motion，键盘与屏幕阅读器的行为有明确约定。用 shadcn CLI 安装，或在项目里直接复制文件。支持 Next.js 与 Vite，不依赖 Tailwind。

从 shadcn/ui + Tailwind 迁到 uiora，见文档站的 [迁移指南](https://ui.orabit.net/docs/migrate-from-shadcn)；需要 agent 代做时安装 `migrate-from-shadcn` Skill，它会带上映射、样式规则与机械替换 CLI。

- **语义 token**：颜色、字体、间距、圆角、阴影与动效都写在 `foundation.css`
- **两种主题、八种强调色**：`data-theme` 与 `data-accent` 切换，组件无需改动
- **可访问性优先**：键盘焦点、屏幕阅读器名称、加载态焦点与 reduced motion 都有约定
- **无 Tailwind**：原生 CSS + CSS Modules，零样式运行时
- **源码归你**：安装后落在 `components/uiora/`，想改就改，不受上游版本绑架

## 展示

<table>
  <tbody>
    <tr>
      <td width="50%" align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/cover-flow-dark.webp">
          <source media="(prefers-color-scheme: light)" srcset="./.github/assets/showcase/cover-flow-light.webp">
          <img alt="Cover flow" src="./.github/assets/showcase/cover-flow-light.webp" width="100%">
        </picture>
        <br><sub><b>Cover flow</b></sub>
      </td>
      <td width="50%" align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/donut-chart-dark.webp">
          <source media="(prefers-color-scheme: light)" srcset="./.github/assets/showcase/donut-chart-light.webp">
          <img alt="Donut chart" src="./.github/assets/showcase/donut-chart-light.webp" width="100%">
        </picture>
        <br><sub><b>Donut chart</b></sub>
      </td>
    </tr>
    <tr>
      <td width="50%" align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/billing-toggle-dark.webp">
          <source media="(prefers-color-scheme: light)" srcset="./.github/assets/showcase/billing-toggle-light.webp">
          <img alt="Billing toggle" src="./.github/assets/showcase/billing-toggle-light.webp" width="100%">
        </picture>
        <br><sub><b>Billing toggle</b></sub>
      </td>
      <td width="50%" align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/orbit-logos-dark.webp">
          <source media="(prefers-color-scheme: light)" srcset="./.github/assets/showcase/orbit-logos-light.webp">
          <img alt="Orbit logos" src="./.github/assets/showcase/orbit-logos-light.webp" width="100%">
        </picture>
        <br><sub><b>Orbit logos</b></sub>
      </td>
    </tr>
    <tr>
      <td width="50%" align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/wallet-stack-dark.webp">
          <source media="(prefers-color-scheme: light)" srcset="./.github/assets/showcase/wallet-stack-light.webp">
          <img alt="Wallet stack" src="./.github/assets/showcase/wallet-stack-light.webp" width="100%">
        </picture>
        <br><sub><b>Wallet stack</b></sub>
      </td>
      <td width="50%" align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/line-chart-dark.webp">
          <source media="(prefers-color-scheme: light)" srcset="./.github/assets/showcase/line-chart-light.webp">
          <img alt="Line chart" src="./.github/assets/showcase/line-chart-light.webp" width="100%">
        </picture>
        <br><sub><b>Line chart</b></sub>
      </td>
    </tr>
    <tr>
      <td width="50%" align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/number-field-dark.webp">
          <source media="(prefers-color-scheme: light)" srcset="./.github/assets/showcase/number-field-light.webp">
          <img alt="Number field" src="./.github/assets/showcase/number-field-light.webp" width="100%">
        </picture>
        <br><sub><b>Number field</b></sub>
      </td>
      <td width="50%" align="center">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/showcase/activity-rings-dark.webp">
          <source media="(prefers-color-scheme: light)" srcset="./.github/assets/showcase/activity-rings-light.webp">
          <img alt="Activity rings" src="./.github/assets/showcase/activity-rings-light.webp" width="100%">
        </picture>
        <br><sub><b>Activity rings</b></sub>
      </td>
    </tr>
  </tbody>
</table>

## 目录

- [安装](#安装)
- [使用](#使用)
- [主题与 token](#主题与-token)
- [组件](#组件)
- [仓库结构](#仓库结构)
- [本地开发](#本地开发)
- [分发产物](#分发产物)
- [相关仓库](#相关仓库)
- [贡献](#贡献)
- [许可证](#许可证)

## 安装

要求 React 19.2 或更高版本（`useEffectEvent`）；shadcn CLI 需要 Node.js 18 或更高版本。

先在 `components.json` 里登记 registry：

```json
{
  "registries": {
    "@uiora": "https://registry.orabit.net/r/{name}.json"
  }
}
```

安装 token 层与需要的组件：

```bash
npx shadcn@latest add @uiora/foundation
npx shadcn@latest add @uiora/button
```

`foundation` 是必装项：它提供全部语义 token、主题与焦点环。其余组件各自依赖 `@uiora/cx`，由 shadcn 自动带入。

在根布局或全局样式里导入 token，且只导入一次，放在你自己的主题文件之后，让这些角色覆盖默认值：

```tsx
import "@/components/uiora/foundation.css";
```

组件按普通源码安装，用相对别名导入即可：

```tsx
import { Button } from "@/components/uiora/button/button";

export function Actions() {
  return <Button>保存更改</Button>;
}
```

不想用 CLI 时，也可以在 `https://registry.orabit.net/r/<name>.json` 取到每一项的文件内容，手动复制到 `components/uiora/<name>/`。Next.js 与 Vite 的差异只在别名与导入位置，Vite 需要在 `vite.config` 里配置 `@` 指向项目根。

## 使用

组件都是受控与非受控两用的具名导出，直接当本地组件使用：

```tsx
import { Switch } from "@/components/uiora/switch/switch";

export function Preview() {
  const [on, setOn] = React.useState(true);

  return (
    <Switch
      checked={on}
      onCheckedChange={setOn}
      aria-label="开启通知"
    />
  );
}
```

Props、可访问性说明与可运行示例在文档站源码 [uiora-web](https://github.com/OraBitNet/uiora-web) 中维护。

## 主题与 token

组件只消费语义角色，从不写颜色字面值。改主题就是改 `html` 上的一个属性：

```html
<html data-theme="dark" data-accent="violet">
```

| Token | 作用 |
| --- | --- |
| `--background` | 页面底色 |
| `--surface` | 卡片、面板、输入框底色 |
| `--border` | 分隔线与描边 |
| `--foreground` | 主文字 |
| `--text-secondary` | 次级文字 |
| `--accent` / `--accent-strong` / `--accent-subtle` | 强调色及其深浅 |
| `--accent-foreground` | 强调底色上的文字 |
| `--danger` | 危险语义 |

主题：`data-theme="dark"`。强调色：`data-accent` 取值 `neutral`、`violet`（默认）、`blue`、`green`、`amber`、`orange`、`coral`、`rose`。

间距、圆角、控件高度、字号与动效同样是 token：`--space-*`、`--radius-*`、`--control-height-*`、`--text-*`、`--duration-*`、`--ease-*`。组件里的过渡与动画都走这些变量，并在 `prefers-reduced-motion: reduce` 下收敛为淡入淡出。

## 组件

共 159 个条目：131 个 UI 组件、22 个分类，另有 foundation、cx、motion-tokens、chart-primitives 4 个基础条目与 24 个区块（认证 10、设置 9、媒体 1、应用外壳 4）。下表按分类列出 131 个组件与 4 个基础条目，区块列在表后。每项的标题、说明、依赖与安装落点都在 `registry/registry.ts` 中声明，站点由它派生；下方每个名字都可以用 `npx shadcn@latest add @uiora/<name>` 安装。

| 分类 | 组件 |
| --- | --- |
| 基础 | [foundation](https://ui.orabit.net/components/foundation)、[cx](https://ui.orabit.net/components/cx)、[motion-tokens](https://ui.orabit.net/components/motion-tokens) |
| 按钮 | [button](https://ui.orabit.net/components/button)、[action-button](https://ui.orabit.net/components/action-button)、[split-button](https://ui.orabit.net/components/split-button)、[button-group](https://ui.orabit.net/components/button-group)、[floating-button-group](https://ui.orabit.net/components/floating-button-group)、[expanding-button-group](https://ui.orabit.net/components/expanding-button-group)、[copy-button](https://ui.orabit.net/components/copy-button)、[confirm-morph](https://ui.orabit.net/components/confirm-morph)、[action-swap](https://ui.orabit.net/components/action-swap)、[icon-morph](https://ui.orabit.net/components/icon-morph) |
| 手势 | [hold-to-confirm](https://ui.orabit.net/components/hold-to-confirm)、[swipe-actions](https://ui.orabit.net/components/swipe-actions)、[reactions](https://ui.orabit.net/components/reactions) |
| 菜单 | [dropdown-menu](https://ui.orabit.net/components/dropdown-menu)、[context-menu](https://ui.orabit.net/components/context-menu)、[user-menu](https://ui.orabit.net/components/user-menu) |
| 文本输入 | [input](https://ui.orabit.net/components/input)、[form-field](https://ui.orabit.net/components/form-field)、[textarea](https://ui.orabit.net/components/textarea)、[password-field](https://ui.orabit.net/components/password-field)、[password-strength](https://ui.orabit.net/components/password-strength)、[search-field](https://ui.orabit.net/components/search-field)、[expanding-search](https://ui.orabit.net/components/expanding-search)、[inline-edit](https://ui.orabit.net/components/inline-edit)、[number-field](https://ui.orabit.net/components/number-field)、[money-input](https://ui.orabit.net/components/money-input)、[phone-input](https://ui.orabit.net/components/phone-input)、[scrub-input](https://ui.orabit.net/components/scrub-input)、[tag-input](https://ui.orabit.net/components/tag-input)、[mention-input](https://ui.orabit.net/components/mention-input)、[shortcut-recorder](https://ui.orabit.net/components/shortcut-recorder) |
| 选择 | [select](https://ui.orabit.net/components/select)、[combobox](https://ui.orabit.net/components/combobox)、[multi-select](https://ui.orabit.net/components/multi-select)、[morph-select](https://ui.orabit.net/components/morph-select)、[chip-group](https://ui.orabit.net/components/chip-group) |
| 开关 | [switch](https://ui.orabit.net/components/switch)、[checkbox](https://ui.orabit.net/components/checkbox)、[radio-group](https://ui.orabit.net/components/radio-group)、[radio-cards](https://ui.orabit.net/components/radio-cards)、[segmented-control](https://ui.orabit.net/components/segmented-control)、[toggle-group](https://ui.orabit.net/components/toggle-group)、[rating](https://ui.orabit.net/components/rating)、[billing-toggle](https://ui.orabit.net/components/billing-toggle) |
| 滑块 | [slider](https://ui.orabit.net/components/slider)、[elastic-slider](https://ui.orabit.net/components/elastic-slider)、[range-histogram-slider](https://ui.orabit.net/components/range-histogram-slider)、[ruler-slider](https://ui.orabit.net/components/ruler-slider)、[window-range](https://ui.orabit.net/components/window-range)、[lens-range](https://ui.orabit.net/components/lens-range) |
| 选择器 | [calendar](https://ui.orabit.net/components/calendar)、[date-picker](https://ui.orabit.net/components/date-picker)、[date-range-picker](https://ui.orabit.net/components/date-range-picker)、[time-picker](https://ui.orabit.net/components/time-picker)、[color-picker](https://ui.orabit.net/components/color-picker)、[emoji-picker](https://ui.orabit.net/components/emoji-picker) |
| 编辑 | [rich-text-editor](https://ui.orabit.net/components/rich-text-editor)、[signature-pad](https://ui.orabit.net/components/signature-pad)、[file-dropzone](https://ui.orabit.net/components/file-dropzone)、[avatar-upload](https://ui.orabit.net/components/avatar-upload) |
| 导航 | [tabs](https://ui.orabit.net/components/tabs)、[breadcrumb](https://ui.orabit.net/components/breadcrumb)、[pagination](https://ui.orabit.net/components/pagination)、[mega-menu-morph](https://ui.orabit.net/components/mega-menu-morph)、[toc-progress](https://ui.orabit.net/components/toc-progress) |
| 展开 | [accordion](https://ui.orabit.net/components/accordion)、[expandable-card](https://ui.orabit.net/components/expandable-card)、[expandable-text](https://ui.orabit.net/components/expandable-text)、[resizable-panels](https://ui.orabit.net/components/resizable-panels)、[scroll-area](https://ui.orabit.net/components/scroll-area) |
| 浮层 | [dialog](https://ui.orabit.net/components/dialog)、[drawer](https://ui.orabit.net/components/drawer)、[bottom-sheet](https://ui.orabit.net/components/bottom-sheet)、[popover](https://ui.orabit.net/components/popover)、[hover-card](https://ui.orabit.net/components/hover-card)、[tooltip](https://ui.orabit.net/components/tooltip)、[share-access](https://ui.orabit.net/components/share-access)、[confirm-popover](https://ui.orabit.net/components/confirm-popover) |
| 消息 | [alert](https://ui.orabit.net/components/alert)、[toast](https://ui.orabit.net/components/toast)、[toast-stack](https://ui.orabit.net/components/toast-stack)、[announcement-bar](https://ui.orabit.net/components/announcement-bar)、[cookie-consent](https://ui.orabit.net/components/cookie-consent)、[undo-toast](https://ui.orabit.net/components/undo-toast) |
| 进度 | [progress](https://ui.orabit.net/components/progress)、[skeleton](https://ui.orabit.net/components/skeleton)、[stepper](https://ui.orabit.net/components/stepper)、[countdown](https://ui.orabit.net/components/countdown)、[usage-meter](https://ui.orabit.net/components/usage-meter)、[onboarding-checklist](https://ui.orabit.net/components/onboarding-checklist) |
| 头像 | [avatar](https://ui.orabit.net/components/avatar)、[avatar-group](https://ui.orabit.net/components/avatar-group)、[badge](https://ui.orabit.net/components/badge)、[kbd](https://ui.orabit.net/components/kbd)、[presence-stack](https://ui.orabit.net/components/presence-stack) |
| 卡片 | [card](https://ui.orabit.net/components/card)、[metric-card](https://ui.orabit.net/components/metric-card)、[empty-state](https://ui.orabit.net/components/empty-state)、[metric-ticker](https://ui.orabit.net/components/metric-ticker) |
| 图表 | [chart-primitives](https://ui.orabit.net/components/chart-primitives)、[line-chart](https://ui.orabit.net/components/line-chart)、[bar-chart](https://ui.orabit.net/components/bar-chart)、[sparkline](https://ui.orabit.net/components/sparkline)、[donut-chart](https://ui.orabit.net/components/donut-chart)、[streamgraph](https://ui.orabit.net/components/streamgraph)、[brush-chart](https://ui.orabit.net/components/brush-chart)、[waffle-chart](https://ui.orabit.net/components/waffle-chart)、[slope-chart](https://ui.orabit.net/components/slope-chart)、[gauge](https://ui.orabit.net/components/gauge)、[activity-heatmap](https://ui.orabit.net/components/activity-heatmap)、[animated-counter](https://ui.orabit.net/components/animated-counter)、[ridgeline](https://ui.orabit.net/components/ridgeline)、[treemap](https://ui.orabit.net/components/treemap)、[split-bar](https://ui.orabit.net/components/split-bar) |
| 表格 | [sortable-data-table](https://ui.orabit.net/components/sortable-data-table)、[tree-table](https://ui.orabit.net/components/tree-table)、[tree-view](https://ui.orabit.net/components/tree-view)、[reorderable-list](https://ui.orabit.net/components/reorderable-list)、[filter-toolbar](https://ui.orabit.net/components/filter-toolbar)、[code-block](https://ui.orabit.net/components/code-block)、[json-viewer](https://ui.orabit.net/components/json-viewer) |
| 活动 | [timeline](https://ui.orabit.net/components/timeline)、[comment-thread](https://ui.orabit.net/components/comment-thread)、[chat-thread](https://ui.orabit.net/components/chat-thread) |
| 媒体 | [image-compare](https://ui.orabit.net/components/image-compare)、[carousel](https://ui.orabit.net/components/carousel)、[card-stack](https://ui.orabit.net/components/card-stack) |
| 文本效果 | [in-view-title](https://ui.orabit.net/components/in-view-title)、[text-reveal](https://ui.orabit.net/components/text-reveal)、[text-morph](https://ui.orabit.net/components/text-morph)、[text-shimmer](https://ui.orabit.net/components/text-shimmer)、[wave-text](https://ui.orabit.net/components/wave-text) |

另有 24 个区块（认证 10、设置 9、媒体 1、应用外壳 4）不在上表：安装名同样是 `@uiora/<name>`，见 [Blocks](https://ui.orabit.net/blocks)。区块自带的 `.data.ts` 是演示数据，会随区块一起复制，组件通过相对 import 引用它；替换成真实数据后，可以合并或删除该文件，并移除对应 import。`settings-page` 的保存快捷键同时支持 `Ctrl+S`（Windows / Linux）与 `Cmd+S`（macOS），并会拦截浏览器的保存对话框。

## 仓库结构

```text
registry/
  registry.ts             注册表，分发内容的唯一事实来源
  uiora/
    foundation.css        全部设计 token、主题、焦点环
    lib/cx.ts             类名拼接工具
    lib/motion-tokens.ts  共享动效预设
    lib/use-copy-feedback.ts  复制反馈工具
    <name>/<name>.tsx     组件源码
    <name>/<name>.module.css  组件样式
scripts/
  build-registry.mjs      生成 public/r/*.json
  check-registry.mjs      注册表与源码一致性校验
  test-install.mjs        安装冒烟：按 target 复制并验证 import
types/css.d.ts            CSS Modules 的最小类型声明
public/r/                 构建产物，已 gitignore
.github/assets/           README 的 banner 与展示图
```

## 本地开发

要求 Node.js 22.18 或更高版本（校验脚本使用原生 TypeScript 类型擦除）。

```bash
npm install
npm run check            # typecheck + lint + test + registry + install 冒烟
npm run registry:build   # 生成 public/r/*.json
npm run registry:clean   # 删除 public/r
```

单项命令：

```bash
npm run typecheck
npm run lint
npm run check:registry
npm run check:install
```

本仓库没有开发服务器：预览组件请使用 [uiora-web](https://github.com/OraBitNet/uiora-web)，它会从线上产物同步 `registry/` 后渲染。

## 分发产物

`npm run registry:build` 会把 `registry.ts` 声明的每个 item 展开成 `public/r/<name>.json`（文件内容内联），并生成索引 `public/r/registry.json`、`public/r/registry-meta.json` 与 `public/r/llms.txt`。这份产物以静态站点形式部署在 `registry.orabit.net`，既可以供 shadcn 逐项安装，也可以给 AI 客户端直接读取。

推送 `main` 后由 GitHub Actions 构建并发布到 Cloudflare Pages；`public/_headers` 提供 CORS 与缓存策略。

## 相关仓库

| 仓库 | 职责 |
| --- | --- |
| uiora（本仓库） | 组件源码、token、注册表声明与分发内容校验 |
| [uiora-web](https://github.com/OraBitNet/uiora-web) | 文档站、示例、Props 表与 `/r` 分发入口 |

## 贡献

- 先开 issue 对齐范围，再做实现
- 一个 PR 只做一件事；新增组件时同步 registry、文件清单与依赖声明
- 组件 API 变化会影响文档站，需在 uiora-web 同步 Props、可访问性与示例，并在 PR 中互相引用
- 提交前运行 `npm run check`
- 参与即表示同意遵守 [行为准则](./CODE_OF_CONDUCT.md)

开发约定见 [CLAUDE.md](./CLAUDE.md)，完整流程见 [docs/development-workflow.md](./docs/development-workflow.md)。

## 许可证

[MIT](./LICENSE) © 2026 uiora contributors
