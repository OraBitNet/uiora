# uiora

一套以 shadcn registry 分发的开源 React 组件库。组件由语义 token 与 CSS Modules 驱动，安装后源码归你所有，可以直接修改，不受上游版本绑架。

本仓库只包含**会被分发给用户的内容**：组件源码、CSS Modules、设计 token 与注册表声明。文档站在独立仓库 [uiora-web](https://github.com/OraBitNet/uiora-web)，`https://ui.orabit.net/r/{name}.json` 由它提供。

- **语义 token**：颜色、字体、间距、圆角、阴影与动效都写在 `foundation.css`
- **两种主题、八种强调色**：`data-theme` 与 `data-accent` 切换，组件无需改动
- **可访问性优先**：键盘焦点、屏幕阅读器名称、加载态焦点与 reduced motion 都有约定
- **无 Tailwind**：原生 CSS + CSS Modules，零样式运行时
- **Next.js 与 Vite**：两种项目的安装步骤都写在文档站里

## 快速开始

先在 `components.json` 里登记 registry：

```json
{
  "registries": {
    "@uiora": "https://ui.orabit.net/r/{name}.json"
  }
}
```

安装 token 层与一个组件：

```bash
npx shadcn@latest add @uiora/foundation
npx shadcn@latest add @uiora/button
```

在根布局或全局样式里导入 token：

```tsx
import "@/components/uiora/foundation.css";
```

然后像使用本地组件一样导入：

```tsx
import { Button } from "@/components/uiora/button/button";

export function Actions() {
  return <Button>保存更改</Button>;
}
```

完整步骤见[安装文档](https://ui.orabit.net/docs)，包括 Vite 别名、字体与主题切换。

## 组件

| 分类 | 组件 |
| --- | --- |
| 基础 | `foundation`（token 层）、`cx`、`motion-tokens` |
| 按钮 | `button`、`action-button`、`split-button`、`button-group`、`floating-button-group`、`expanding-button-group`、`copy-button`、`confirm-morph`、`action-swap`、`icon-morph` |
| 手势 | `hold-to-confirm`、`swipe-actions`、`reactions` |
| 菜单 | `dropdown-menu`、`context-menu`、`user-menu` |
| 文本输入 | `input`、`textarea`、`password-field`、`password-strength`、`search-field`、`expanding-search`、`inline-edit`、`number-field`、`money-input`、`phone-input`、`scrub-input`、`tag-input`、`mention-input`、`shortcut-recorder` |
| 选择 | `select`、`combobox`、`multi-select`、`morph-select`、`chip-group` |
| 选择器 | `calendar`、`date-picker`、`date-range-picker`、`time-picker`、`color-picker`、`emoji-picker` |

每项的标题、说明、依赖与安装落点都在 `registry/registry.ts` 中声明，文档站的组件页由它派生。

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
```

## 本地开发

要求 Node.js 22.18 或更高版本（校验脚本使用原生 TypeScript 类型擦除）。

```bash
npm install
npm run check            # typecheck + lint + registry + install smoke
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

本仓库没有开发服务器：预览组件请使用 [uiora-web](https://github.com/OraBitNet/uiora-web)，它会把 `registry/` 同步过去渲染。

## 分发产物

`npm run registry:build` 会把 `registry.ts` 声明的每个 item 展开成 `public/r/<name>.json`（文件内容内联），并生成索引 `public/r/registry.json`。这份产物可以直接静态托管，也可以用 `npx shadcn add <url>` 逐项安装。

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
