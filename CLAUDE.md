# CLAUDE.md

本文件是 uiora 仓库的开发约定，面向在该仓库中工作的 AI 与人类贡献者。开始修改前先读完本文。

## 项目概览

uiora 是一套通过公开 shadcn registry 分发的开源 React 组件库。维护工作覆盖以下内容。

- `registry/uiora/` 下的可安装源码、CSS Modules 与设计 token
- `registry/items/<kind>/<name>.ts` 中的条目声明，由 `registry/registry.ts` 自动汇总
- `preview/demos/` 下的预览演示，以及构建和校验脚本

用户执行 `npx shadcn@latest add @uiora/button` 时，shadcn 从 `registry.orabit.net` 读取单项 JSON，按声明安装依赖并将文件复制到 `components/uiora/button/` 等目标路径。文档站和 MCP 由 **uiora-web** 提供。

技术栈：

| 项 | 版本 / 选择 |
| --- | --- |
| UI | React 19.2+、TypeScript 7（strict） |
| 无头组件 | Radix UI（dropdown-menu / popover / slot / tooltip） |
| 图标 | lucide-react |
| 动效 | Motion 与 CSS transition / animation |
| 样式 | 原生 CSS + CSS Modules + CSS 变量，**不使用 Tailwind** |
| 类名拼接 | 自研 `cx`（`registry/uiora/lib/cx.ts`） |
| Lint | Biome（只启用 lint，不启用格式化） |

`package.json` 管理仓库的开发与构建依赖。用户安装时需要的 npm 包由条目的 `dependencies` 声明，其他注册条目由 `registryDependencies` 声明。

## 常用命令

使用 Node.js 24 或更高版本。在 `uiora/` 目录中运行命令。

```bash
npm run check            # 运行完整 CI 检查，包含下面的测试、校验和两类构建
npm run typecheck        # TypeScript 类型检查
npm run lint             # Biome lint
npm run test             # Vitest
npm run check:registry   # 双向核对声明、文件、依赖与样式
npm run check:install    # 按单项及其递归依赖验证导入
npm run check:validate   # 构建注册表并运行 shadcn registry validate
npm run registry:build   # 单独生成 public/r/ 和 public/llms.txt
npm run preview:build    # 单独生成 public/preview/
npm run check:artifacts  # 在两类构建后核对条目、文件、哈希与预览
npm run migrate:shadcn   # 迁移 shadcn/ui 项目，默认 dry-run
npm run registry:clean   # 清理 public/r/、public/preview/ 和 public/llms.txt
```

本仓库没有 `dev` / `build` 脚本，也没有 Next.js：组件预览走 uiora-web。不要为了“看效果”在本仓库引入框架依赖。

## 目录结构

```text
registry/
  registry.ts             自动发现和汇总声明，注册表唯一入口
  core.ts                 公共类型、查询、交付形态和依赖层级
  helpers.ts              标准文件、额外文件、安装路径与默认值
  items/<kind>/<name>.ts  每个条目一份声明
  uiora/
    foundation.css        全部设计 token、主题、焦点环
    lib/cx.ts             类名拼接工具
    lib/motion-tokens.ts  共享动效预设
    lib/use-copy-feedback.ts  复制反馈工具
    <name>/<name>.tsx     组件源码
    <name>/<name>.module.css  组件样式
preview/demos/<name>.tsx  演示源码，供预览构建与站点示例生成使用
scripts/
  build-registry.mjs      生成 public/r/*.json 和 public/llms.txt
  build-preview.mjs       生成预览包与索引
  check-public-artifacts.mjs  校验分发产物和预览索引
  check-registry.mjs      注册表一致性校验
  test-install.mjs        安装冒烟测试
  migrate-from-shadcn.mjs shadcn/ui 迁移 CLI（默认 dry-run）
  lib/shadcn-migration.mjs 迁移映射与 Tailwind 提示
types/css.d.ts            CSS Modules 的最小类型声明（仅供 typecheck）
public/r/                 构建产物，已 gitignore
```

## 心智模型

开发时遵循以下约定。

1. **`registry/registry.ts` 是唯一注册表入口。** 每个条目在 `registry/items/<kind>/<name>.ts` 中具名导出 `item`。索引、目录、文档、MCP 和预览均从注册表派生。
2. **演示与站点分工。** 交互演示放在 `preview/demos/`，随预览包发布。文档页、展示布局、说明和站点样式在 uiora-web 维护。
3. **组件只消费语义 token。** 颜色、字号、间距、圆角、动效一律引用 `foundation.css` 中的变量，禁止十六进制颜色、禁止任意字号、禁止渐变。改外观先改 token。
4. **没有构建魔法。** 样式就是 CSS Modules，类名拼接就是 `cx`。不要引入 Tailwind、CSS-in-JS、`tailwind-merge`、`class-variance-authority` 等新方案。
5. **安装后的代码属于用户。** registry 源码里的 import 必须是相对路径（如 `../lib/cx`），不能使用 `@/` 别名，否则文件被复制到用户项目后会解析失败。

## 组件开发规范

### 文件与命名

- 目录与文件同名、全小写；多词组件用 kebab-case（如 `radio-group`），并保证 registry `name`、目录名、URL 完全一致：`registry/uiora/<name>/<name>.tsx` 与 `<name>.module.css`。
- 一个目录只放一个组件家族；同家族的多个导出（`Card`、`CardHeader`、`CardContent`）放在同一个文件里。
- CSS Modules 的类名使用 camelCase 或与变体值同名的短名（`primary`、`sm`、`field`），保证可以写 `styles[variant]`。

### 代码骨架

```tsx
"use client"; // 仅当组件使用 state / effect / 事件 / Radix 时添加

import * as React from "react";
import { cx } from "../lib/cx";
import styles from "./thing.module.css";

export type ThingTone = "neutral" | "accent";

export interface ThingProps extends React.HTMLAttributes<HTMLDivElement> {
  /** 一句话说明用途，写在 props 上而不是实现里。 */
  tone?: ThingTone;
}

export const Thing = React.forwardRef<HTMLDivElement, ThingProps>(
  function Thing({ className, tone = "neutral", ...props }, ref) {
    return (
      <div
        ref={ref}
        className={cx(styles.thing, styles[tone], className)}
        {...props}
      />
    );
  },
);
```

约定：

- 库组件使用**具名导出**，不使用默认导出。
- 库组件一律 `React.forwardRef`，内部函数保持具名（`function Thing(...)`），便于 DevTools 与错误栈。
- 继承原生属性时直接 `extends React.XxxHTMLAttributes<T>`；与原生属性冲突时用 `Omit`（参考 `Input` 对 `size` 的处理）。
- 包装 Radix 时使用 `React.ComponentRef<typeof Primitive>` 与 `React.ComponentPropsWithoutRef<typeof Primitive>`。
- 需要把样式交给子元素时提供 `asChild`，用 `motion.create(Slot)` 保留按压缩放。
- 状态相关样式用 `data-*` 表达（`data-loading`、`data-size`、`data-leading`），不要拼动态类名字符串。
- 只加 `"use client"` 到真正需要交互的文件；纯展示组件保持服务端可用。
- 受控与非受控都要能用：有 `value/onValueChange` 时透传给底层，没有时由 Radix 或内部 state 维护。

### 可访问性（硬性要求）

- 图标按钮必须有 `aria-label`；纯装饰图标加 `aria-hidden="true"`。
- 表单错误用 `aria-invalid`，加载用 `aria-busy`，Dialog 必须有 `DialogTitle`。
- 加载态不要靠 `disabled` 把键盘焦点丢回 body。用 `aria-disabled` 标记不可用，并在 click 中 `preventDefault`。
- 键盘焦点由 `foundation.css` 的 `:focus-visible` 统一提供。不要给可聚焦控件加 `outline: none`；只有 Radix 列表项这类已有 `data-highlighted` 等替代焦点表达的节点才允许。
- 动效必须尊重 `prefers-reduced-motion`；现有组件通过媒体查询缩短 transition 与动画。
- 颜色不能是唯一的信息载体：状态同时要有文字或形状。

### 状态完整性

交付一个组件前，至少确认这些状态有设计：默认、hover、focus-visible、active、disabled、loading、错误、空内容、超长文本、390px 宽度、深色模式。不要只做“正常路径”。

## 样式规范

- 所有取值来自 token：`--background`、`--surface`、`--border`、`--foreground`、`--text-secondary`、`--accent`、`--danger` 等。
- 间距只用 `--space-*`（4px 网格）；圆角只用 `--radius-*`；控件高度只用 `--control-height-*`。
- 字号只用 `--text-*`；正文行高与字距使用 `--leading-*` / `--tracking-*`。
- 过渡使用 `--duration-*` 与 `--ease-*`，不要写 `0.3s ease`。
- 混色统一用 `color-mix(in oklab, ...)`；不要用 `in oklch`，生产构建后色相会偏移。
- 允许的少量字面值：`1px` 边框、`transform: scale(...)`、`100%`、`0`。其余尺寸优先用 token；确实属于结构性常量（如图标尺寸、列表项高度）时才写像素，并确认没有对应 token。
- 变体/尺寸写成独立类，叠加在基础类上；交互选择器统一用 `.x:not(:disabled):hover` 形式。避免 `!important`，现有例外以 `scripts/check-registry.mjs` 的 `IMPORTANT_ALLOWLIST` 为准。
- 深色模式与强调色只通过 token 生效：`html[data-theme="dark"]`、`html[data-accent="violet"]`。组件里不要写主题分支。

### 动效

- 简单过渡使用 CSS transition / animation。使用 Motion 时复用 `registry/uiora/lib/motion-tokens.ts`。
- CSS 时长与缓动来自 `--duration-*` / `--ease-*`；Motion 使用 `motionTokens`，不写魔法数字。
- 每个动画必须有 `prefers-reduced-motion: reduce` 分支：去掉位移、缩放与循环，只保留必要的淡入 / 淡出。
- 不做布局抖动，不做纯装饰的无限循环动画（loading 指示除外）。
- 不新增第二套动画库。直接导入 Motion 时在 `dependencies` 声明 `motion`，使用共享预设时在 `registryDependencies` 声明 `@uiora/motion-tokens`。

## 注册表与分发

在 `registry/items/<kind>/<name>.ts` 中导出 `item`，使用 `satisfies` 检查声明类型。新增普通组件可直接参考 [button.ts](registry/items/component/button.ts)。每个条目只维护这一份声明。各目录平铺存放，唯一分类字段为 `kind`。注册入口会拒绝手填的 `name`、`kind`、`target` 和旧 `category` 字段。

| 目录 | 声明类型 | 源码根目录 | 分发类型 |
| --- | --- | --- | --- |
| `component` | `ComponentDefinition` | `registry/uiora/<name>/` | `registry:ui` |
| `block` | `BlockDefinition` | `registry/uiora/blocks/<name>/` | `registry:block` |
| `screen` | `ScreenDefinition` | `registry/uiora/screen/<name>/` | `registry:ui` |
| `ai` | `ComponentDefinition` | `registry/uiora/ai/<name>/` | `registry:ui` |

`kind` 由目录决定，展示顺序由 `KIND_ORDER` 定义为 `component`、`block`、`screen`、`ai`。每类按文件名去掉 `.ts` 后的安装名升序排列，使用全局唯一的小写 kebab-case 名称。保留名见 `RESERVED_NAMES`。基础文件及工具库放在 `component` 下，用 `AssetDefinition` 显式提供 `registry:file` 或 `registry:lib` 和相对 `registry/uiora/` 的文件清单。`registry` 包含全部可安装条目，`libraryItems` 仅含可浏览条目，`componentItems` 仅含普通 UI 组件。

| 声明字段 | 维护方式 |
| --- | --- |
| `title`、`description`、`descriptionZh` | 展示标题、英文描述、中文描述。用自然语言说明用途，便于搜索。 |
| `whenToUse`、`whenToUseZh` | 可浏览条目需要双语选型建议，写清适用场景与替代选择。 |
| `dependencies`、`registryDependencies` | 声明 npm 包以及 `@uiora/<name>` 依赖。项目单独安装一次 `foundation`。 |
| `extraFiles`、`sharedFiles` | 额外源码相对条目目录，共享文件相对 `registry/uiora/lib/`。 |
| `sampleData` | 相对条目目录。区块默认使用 `<name>.data.ts`，屏幕显式列出示例文件。 |
| `contract` | 指向仓库根目录下的契约，如 `contracts/sidebar.contract.json`。 |
| `status`、`preview` | 默认成熟度为 `beta`，可声明成熟度及预览策略。 |

`helpers.ts` 生成标准 TSX、CSS Modules、示例数据及安装路径。安装时 `registry/uiora/` 映射到 `components/uiora/`。

- 区块和屏幕至少声明两项注册依赖，并携带示例数据。可参考 [sidebar.ts](registry/items/block/sidebar.ts) 和 [crm-contacts.ts](registry/items/screen/crm-contacts.ts)。
- 标记为 `stable` 的条目须在 `tests/<name>.test.tsx` 中覆盖 axe 和键盘交互。
- 每个条目只可依赖同层或更低层的条目。依赖层级按 `component(0)`、`ai(1)`、`block(2)`、`screen(3)` 递增。

`npm run check:registry` 双向核对声明与磁盘文件，校验路径、依赖层级、循环、契约、文案和样式。`npm run check:install` 按每个条目及其递归依赖范围解析安装后的导入。

`npm run check` 包含注册表和预览构建、shadcn 校验与产物检查。`public/r/` 包含单项 JSON、索引、目录、文件哈希、签名、独立 TypeScript 快照与变更记录。`public/preview/index.json` 和 `public/llms.txt` 只列可浏览条目。

站点侧的文档覆盖（Props、可访问性、示例）由 uiora-web 的 `check:content` 校验，本仓库不再检查 `content/` 与 `components/site/`。

## 跨仓库文档同步

组件的公开 API 一旦变化，必须同时完成两边：

1. 本仓库更新源码和对应的 `registry/items/<kind>/<name>.ts`，运行 `npm run check`。
2. uiora-web 在 `components/uiora/` 安装消费端源码，使用 `npm run generate:registry` 与 `npm run generate:docs` 同步生成物。按需更新 `content/props.data.ts`、`content/a11y.ts` 和示例。

两边 PR 互相引用。站点只消费分发产物，禁止在站点建立 `registry/` 源码镜像。

`migrate-from-shadcn` Skill 内的 `scripts/migrate-from-shadcn.mjs` 与 `scripts/lib/shadcn-migration.mjs` 是本仓库对应文件的镜像。改迁移规则或 CLI 行为时，两边必须同一批更新，否则用户安装的 Skill 会与本仓库的 `npm run migrate:shadcn` 不一致。

## 开发流程

完整的角色、需求就绪、评审、发布与回滚规范见 `docs/development-workflow.md`；组件审计优先级、P0 状态矩阵与执行顺序见 `docs/quality-audit.md`（2026-12-10 的 101 项审计基线；当前条目数从 `registry` 和 `libraryItems` 计算）。日常实现相关的部分：

1. **Issue**：Bug 用 `bug_report.yml`，新组件用 `component_request.yml`；较大改动先对齐范围与验收标准。
2. **分支**：`feat/<name>`、`fix/<topic>`、`docs/<topic>`、`chore/<topic>`。
3. **实现**：先改 `registry/uiora/`，再更新 `registry/items/` 下对应声明，最后去 uiora-web 补文档与示例；一个 PR 只做一个组件或一件事。
4. **自检** 运行 `npm run check`，涉及分发时抽查生成的 `public/r/` 和 `public/preview/index.json`。
5. **PR**：写清改了什么、为什么改、如何验证；界面改动附浅色与深色截图（截图来自 uiora-web）。
6. **评审**：重点看 API、可访问性、token 使用、窄屏与文档一致性。
7. **合并**：Squash merge，提交信息使用 Conventional Commits（`feat(button): ...`）。
8. **发布**：更新 `CHANGELOG.md` 与 `releases/<date>.json`，推送 `main`；不设置版本号、不创建 Git tag，以发布 commit SHA 作为追溯依据，并确认 uiora-web 已同步到该提交。

### 完成定义（DoD）

- `npm run check` 通过，注册表和预览产物已生成并核对
- registry 声明、文件清单、依赖三者一致
- uiora-web 的 Props、可访问性、示例已同步
- 浅色 / 深色 / 390px / 键盘 / reduced motion 都验证过（在 uiora-web 中验证）
- 没有提交 `public/r`、`cache` 等生成物

## 新增组件检查清单

1. 新建 `registry/uiora/<name>/<name>.tsx` 与 `<name>.module.css`，只使用相对 import 与 token。
2. 在 `registry/items/component/<name>.ts` 编写声明，确认双语文案、依赖与额外文件齐全。在 `preview/demos/<name>.tsx` 提供演示。
3. 运行 `npm run check`，确认注册、独立安装、预览与产物检查通过。
4. 在 uiora-web 运行 `npm run generate:registry` 和 `npm run generate:docs`，补充文档、可访问性与示例，再运行 `npm run check` 和 `npm run dev`。
5. 在 uiora-web 检查 `/components/<name>`。本地核对库侧 `public/r/<name>.json`，发布后核对 `https://registry.orabit.net/r/<name>.json`。
6. 手动走一遍：深色模式、390px 宽度、键盘 Tab 焦点、disabled / loading / 错误态。

## 代码风格

- TypeScript strict，禁止 `any`、`@ts-ignore`、非空断言滥用；类型不确定时先收窄。
- 双引号、分号、2 空格缩进、尾随逗号；与现有文件保持一致（Biome 只做 lint，不启用格式化，排版靠人工统一）。
- import 顺序：`react` → 第三方 → 内部相对导入；类型导入用 `import type`。
- 库源码的注释用英文，解释“为什么”而不是“做了什么”；注册表按字段要求提供双语文案。
- 不新增依赖。确需新增时先确认它会被打进用户安装物，并同步该 item 的 `dependencies` 与本仓库的 `devDependencies`（后者仅供 typecheck）。
- 不提交 `public/r`、`tsconfig.tsbuildinfo` 等生成物。
- Biome 对 `registry/uiora/**` 的动效组件放宽了五类规则：hook 依赖、`void` 联合类型、语义角色（含 `ul` 上的 `role="list"`）、位置索引 key 检查，以及让画布类组件自行管理 Tab 停点（`noNoninteractiveTabindex`）。这些豁免只服务测量、列表语义、可聚焦画布与动画实现，不要扩大到其他目录或新写代码。

## 常见陷阱

- 在 registry 源码里写 `@/registry/...`：安装后路径失效。必须相对导入。
- 加了文件却忘了更新 `extraFiles` 或 `sharedFiles`：`/r/<name>.json` 缺内容，用户安装不完整。
- 在组件里写 `#fff`、`13px`、`0.2s`：破坏主题切换与一致性。
- 把 `color-mix` 写成 `in oklch`：生产构建后会偏色，`check:registry` 会直接失败。
- 一个界面放两个 `primary` 按钮，或用 `success/warning/danger` 做装饰。
- 给可聚焦控件加 `outline: none` 却不提供替代焦点样式。
- 用 Tailwind 类或新增样式方案，与现有 CSS Modules 体系冲突。
- 只写默认态，漏掉 loading、错误、禁用、长文本与窄屏。
- 改了 Props 却不同步 uiora-web 的 `content/props.data.ts`、`content/a11y.ts` 与示例。
- 在本仓库新增页面、路由或站点样式：站点不属于这个仓库。
- 提交 `public/r`、`cache` 等生成物。

## 与其他文件的关系

- 本文件 `CLAUDE.md` 是产品与代码规范的权威来源；`README.md` 面向使用者，`CONTRIBUTING.md` 面向贡献者，三者描述冲突时以本文件为准。
- 站点侧约定见 uiora-web 仓库的 `CLAUDE.md`。
