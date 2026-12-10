<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/banner-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./.github/assets/banner-light.svg">
    <img alt="uiora：基于语义 token 的 React 组件库，通过 shadcn 安装" src="./.github/assets/banner-light.svg" width="100%">
  </picture>
</p>

<p align="center">
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-111111?style=flat-square"></a>
  <a href="https://registry.orabit.net"><img alt="shadcn registry: @uiora" src="https://img.shields.io/badge/shadcn%20registry-%40uiora-111111?style=flat-square"></a>
  <img alt="101 components" src="https://img.shields.io/badge/components-101-7747ff?style=flat-square">
  <img alt="17 categories" src="https://img.shields.io/badge/categories-17-7747ff?style=flat-square">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-111111?style=flat-square">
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

要求 React 19；shadcn CLI 需要 Node.js 18 或更高版本。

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

共 101 项、17 个分类。每项的标题、说明、依赖与安装落点都在 `registry/registry.ts` 中声明，站点由它派生；下方每个名字都可以用 `npx shadcn@latest add @uiora/<name>` 安装。

| 分类 | 组件 |
| --- | --- |
| 基础 | `foundation`（token 层）、`cx`、`motion-tokens` |
| 按钮 | `button`、`action-button`、`split-button`、`button-group`、`floating-button-group`、`expanding-button-group`、`copy-button`、`confirm-morph`、`action-swap`、`icon-morph` |
| 手势 | `hold-to-confirm`、`swipe-actions`、`reactions` |
| 菜单 | `dropdown-menu`、`context-menu`、`user-menu` |
| 文本输入 | `input`、`textarea`、`password-field`、`password-strength`、`search-field`、`expanding-search`、`inline-edit`、`number-field`、`money-input`、`phone-input`、`scrub-input`、`tag-input`、`mention-input`、`shortcut-recorder` |
| 选择 | `select`、`combobox`、`multi-select`、`morph-select`、`chip-group` |
| 开关 | `switch`、`checkbox`、`radio-group`、`radio-cards`、`segmented-control`、`toggle-group`、`rating`、`billing-toggle` |
| 滑块 | `slider`、`elastic-slider`、`range-histogram-slider`、`ruler-slider`、`window-range`、`lens-range` |
| 选择器 | `calendar`、`date-picker`、`date-range-picker`、`time-picker`、`color-picker`、`emoji-picker` |
| 编辑 | `rich-text-editor`、`signature-pad`、`file-dropzone`、`avatar-upload` |
| 导航 | `tabs`、`breadcrumb`、`pagination`、`mega-menu-morph`、`toc-progress` |
| 展开 | `accordion`、`expandable-card`、`expandable-text`、`resizable-panels`、`scroll-area` |
| 浮层 | `dialog`、`drawer`、`bottom-sheet`、`popover`、`hover-card`、`tooltip`、`share-access`、`confirm-popover` |
| 消息 | `alert`、`toast`、`toast-stack`、`announcement-bar`、`cookie-consent`、`undo-toast` |
| 进度 | `progress`、`skeleton`、`stepper`、`countdown`、`usage-meter`、`onboarding-checklist` |
| 头像 | `avatar`、`avatar-group`、`badge`、`kbd`、`presence-stack` |
| 卡片 | `card`、`metric-card`、`empty-state`、`metric-ticker` |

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
npm run check            # typecheck + lint + registry + install 冒烟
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
| [uiora-web](https://github.com/OraBitNet/uiora-web) | 文档站、示例、Props 表与 `/r/[name]` 分发接口 |

## 贡献

- 先开 issue 对齐范围，再做实现
- 一个 PR 只做一件事；新增组件时同步 registry、文件清单与依赖声明
- 组件 API 变化会影响文档站，需在 uiora-web 同步 Props、可访问性与示例，并在 PR 中互相引用
- 提交前运行 `npm run check`
- 参与即表示同意遵守 [行为准则](./CODE_OF_CONDUCT.md)

开发约定见 [CLAUDE.md](./CLAUDE.md)，完整流程见 [docs/development-workflow.md](./docs/development-workflow.md)。

## 许可证

[MIT](./LICENSE) © 2026 uiora contributors

README 展示图取自 [uiarc](https://github.com/kuratlielia/uiarc)（MIT），用于呈现同类组件的视觉效果。