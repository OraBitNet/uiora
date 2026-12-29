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

从 shadcn/ui + Tailwind 迁到 uiora，见文档站的 [迁移指南](https://ui.orabit.net/docs/ai#migration-skill)；需要 agent 代做时安装 `migrate-from-shadcn` Skill，它会带上映射、样式规则与机械替换 CLI。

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

使用 React 19.2 或更高版本。安装组件时请使用当前 shadcn CLI 支持的 Node.js 版本。参与本仓库开发需要 Node.js 24 或更高版本。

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

`foundation` 是必装项：它提供全部语义 token、主题与焦点环。shadcn 会按条目声明安装所需的依赖，包括用到的 `@uiora/cx`。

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

不想用 CLI 时，也可以在 `https://registry.orabit.net/r/<name>.json` 取到每一项的文件内容，按 `files[].target` 复制文件，安装 `dependencies` 中的 npm 包，并递归安装 `registryDependencies`。Next.js 与 Vite 的差异只在别名与导入位置，Vite 需要在 `vite.config` 里配置 `@` 指向项目根。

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

文档站从条目源码提取 Props，从演示生成示例代码，可访问性说明在站点仓库维护。[演示目录](./preview/demos) · [站点源码](https://github.com/OraBitNet/uiora-web)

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

设置 `data-theme="dark"` 可开启深色模式。强调色默认为 `blue`。`data-accent` 可选 `neutral`、`violet`、`blue`、`green`、`amber`、`orange`、`coral`、`rose`。

间距、圆角、控件高度、字号与动效同样是 token：`--space-*`、`--radius-*`、`--control-height-*`、`--text-*`、`--duration-*`、`--ease-*`。组件里的过渡与动画都走这些变量，并在 `prefers-reduced-motion: reduce` 下收敛为淡入淡出。

## 组件

按 `kind` 依次浏览[组件](https://ui.orabit.net/components)、[区块](https://ui.orabit.net/blocks)、[屏幕](https://ui.orabit.net/screens) 和 AI。每类按安装名升序排列。AI 入口在暂无条目时显示空状态。

MCP 的 `list_components` 按 `kind` 筛选，取值为 `component`、`block`、`screen` 或 `ai`。原先传给 `category` 的主题词改为传给 `search_components` 的 `query`。完整注册表还包含基础文件和工具库，支持通过 `get_component` 和 `get_install_command` 按名称查询。[完整注册表](https://registry.orabit.net/r/registry.json) · [MCP 与 Skill 接入指南](https://ui.orabit.net/docs/ai)

所有条目使用 `npx shadcn@latest add @uiora/<name>` 安装。区块自带的 `.data.ts` 是演示数据，会随区块一起复制，组件通过相对 import 引用它；替换成真实数据后，可以合并或删除该文件，并移除对应 import。`settings-page` 的保存快捷键同时支持 `Ctrl+S`（Windows / Linux）与 `Cmd+S`（macOS），并会拦截浏览器的保存对话框。

## 仓库结构

```text
registry/
  registry.ts             注册表唯一入口，自动发现四类声明
  core.ts                 公共类型与查询方法
  helpers.ts              文件清单与安装路径规则
  items/<kind>/<name>.ts  每个可安装条目一份声明
  uiora/
    foundation.css        全部设计 token、主题、焦点环
    lib/cx.ts             类名拼接工具
    lib/motion-tokens.ts  共享动效预设
    lib/use-copy-feedback.ts  复制反馈工具
    <name>/<name>.tsx     组件源码
    <name>/<name>.module.css  组件样式
preview/demos/<name>.tsx  预览和文档示例的演示源码
scripts/
  build-registry.mjs      生成 public/r/*.json 和 public/llms.txt
  build-preview.mjs       构建 public/preview/ 及其索引
  check-registry.mjs      注册表与源码一致性校验
  test-install.mjs        安装冒烟：按 target 复制并验证 import
types/css.d.ts            CSS Modules 的最小类型声明
public/r/                 构建产物，已 gitignore
.github/assets/           README 的 banner 与展示图
```

## 本地开发

使用 Node.js 24 或更高版本，在 `uiora/` 目录中执行以下命令。

```bash
npm ci
npm run check
```

完整检查包含类型检查、lint、测试、单项安装依赖检查、shadcn 校验、预览构建与产物校验。编辑声明时可以单独运行 `npm run check:registry` 和 `npm run check:install`。

1. 在 `registry/items/<kind>/<name>.ts` 中具名导出 `item`。目录决定 `kind`，文件名决定安装名。可参考[组件声明](./registry/items/component/button.ts)和[区块声明](./registry/items/block/sidebar.ts)。
2. 填写双语描述、使用建议和依赖。标准 TSX、CSS 和区块示例数据路径由系统生成。条目内的附加文件用 `extraFiles`，共享 Hook 用 `sharedFiles`，自定义示例数据用 `sampleData`。预览演示放在 `preview/demos/`。
3. 在库内运行 `npm run check`。到相邻的站点仓库依次运行 `npm run generate:registry`、`npm run generate:docs` 和 `npm run check`，最后用 `npm run dev` 启动站点。[站点仓库](https://github.com/OraBitNet/uiora-web)

## 分发产物

`npm run registry:build` 生成可独立安装的 `public/r/<name>.json`，并在 `public/r/` 下输出索引、目录、清单、签名、变更记录及独立 TypeScript 快照。可浏览条目索引位于 `public/llms.txt`。`npm run preview:build` 生成 `public/preview/`。两类构建完成后可运行 `npm run check:artifacts` 校验产物。`npm run registry:clean` 清理 `public/r/`、`public/preview/` 和 `public/llms.txt`。

推送 `main` 后由 GitHub Actions 构建并发布到 Cloudflare Pages；`public/_headers` 提供 CORS 与缓存策略。

## 相关仓库

| 仓库 | 职责 |
| --- | --- |
| uiora（本仓库） | 组件源码、token、注册表声明与分发内容校验 |
| [uiora-web](https://github.com/OraBitNet/uiora-web) | 文档、示例、Props 表、MCP 2026-07-28、Skills over MCP 与两个静态 Skill 安装包 |

## 贡献

- 先开 issue 对齐范围，再做实现
- 一个 PR 只做一件事；新增组件时同步 registry、文件清单与依赖声明
- 组件 API 变化会影响文档站，需在 uiora-web 同步 Props、可访问性与示例，并在 PR 中互相引用
- 提交前运行 `npm run check`
- 参与即表示同意遵守 [行为准则](./CODE_OF_CONDUCT.md)

开发约定见 [CLAUDE.md](./CLAUDE.md)，完整流程见 [docs/development-workflow.md](./docs/development-workflow.md)。

## 许可证

[MIT](./LICENSE) © 2026 uiora contributors
