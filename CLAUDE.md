# CLAUDE.md

本文件是 uiora 仓库的开发约定，面向在该仓库中工作的 AI 与人类贡献者。开始修改前先读完本文。

## 项目概览

uiora 是一套开源 React 组件库，以 **shadcn registry** 的形式分发。本仓库只包含**会被用户安装的内容**：

- `registry/uiora/` 下的组件源码、CSS Modules 与设计 token
- `registry/registry.ts` 中的分发声明（name、文件清单、依赖、分类、建议）
- 校验与打包脚本

文档站（组件页、Props、示例、安装指南）与 `/r` 分发入口在独立仓库 **uiora-web**，不在本仓库。用户执行 `npx shadcn@latest add @uiora/button` 时，由发布在 `registry.orabit.net` 的产物把 `registry/uiora/button/` 下的文件内容内联返回，并复制到用户项目的 `components/uiora/button/`。因此 **库源码是会被用户直接拥有和修改的代码**，不是内部实现。

技术栈：

| 项 | 版本 / 选择 |
| --- | --- |
| UI | React 19.2+ + TypeScript 7（strict） |
| 无头组件 | Radix UI（dropdown-menu / popover / slot / tooltip） |
| 图标 | lucide-react |
| 动效 | Motion（按钮族）+ CSS transition / animation（其他组件） |
| 样式 | 原生 CSS + CSS Modules + CSS 变量，**不使用 Tailwind** |
| 类名拼接 | 自研 `cx`（`registry/uiora/lib/cx.ts`） |
| Lint | Biome（只启用 lint，不启用格式化） |

依赖只装在 `devDependencies`：它们用于 typecheck 与校验，用户的实际依赖由每个 registry item 的 `dependencies` 字段声明。

## 常用命令

```bash
npm run typecheck        # tsc --noEmit（覆盖 registry/ 下全部源码）
npm run lint             # Biome lint
npm run check:registry   # 注册表声明与实际文件是否一致
npm run check:install    # 安装冒烟：按 target 复制并验证 import
npm run check:artifacts  # 公开产物断言：只含 free、catalog 无源码、manifest 哈希一致
npm run check:validate  # 构建产物并执行 shadcn registry validate
npm run check            # 以上串联，提交前必须通过
npm run registry:build   # 生成静态 registry JSON 到 public/r（含版本目录、签名与 changelog）
npm run preview:build    # 生成预编译预览产物到 public/preview
npm run release:diff     # 对比两个版本产物，生成 releases/<version>.draft.json
npm run migrate:shadcn   # 扫描并迁移 shadcn/ui 项目；默认 dry-run
npm run registry:clean   # 删除 public/r
```

本仓库没有 `dev` / `build` 脚本，也没有 Next.js：组件预览走 uiora-web。不要为了“看效果”在本仓库引入框架依赖。

## 目录结构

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
  check-registry.mjs      注册表一致性校验
  test-install.mjs        安装冒烟测试
  migrate-from-shadcn.mjs shadcn/ui 迁移 CLI（默认 dry-run）
  lib/shadcn-migration.mjs 迁移映射与 Tailwind 提示
types/css.d.ts            CSS Modules 的最小类型声明（仅供 typecheck）
public/r/                 构建产物，已 gitignore
```

## 心智模型

写任何代码前先接受这四条：

1. **`registry/registry.ts` 是唯一事实来源。** 新增或修改组件时，元数据、文件清单、依赖、分类、`whenToUse` 都写在这里。文档站的侧边栏、组件总览、详情页与 `/r` 分发入口都从它派生，不要另建平行配置。
2. **本仓库不承载站点。** 任何展示、文案、示例、路由、样式类名都不属于这里。站点改动去 uiora-web 提交；本仓库只保证“用户拿到什么”。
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
- 变体/尺寸写成独立类，叠加在基础类上；交互选择器统一用 `.x:not(:disabled):hover` 形式。避免 `!important`，只有 `button` 与 `expanding-button-group` 的浮层触发保护与 SSR 水合宽度在 `check:registry` 白名单中例外。
- 深色模式与强调色只通过 token 生效：`html[data-theme="dark"]`、`html[data-accent="violet"]`。组件里不要写主题分支。

### 动效

- 按钮族使用 `motion` + `registry/uiora/lib/motion-tokens.ts`；其余组件使用 CSS transition / animation。
- CSS 时长与缓动来自 `--duration-*` / `--ease-*`；Motion 使用 `motionTokens`，不写魔法数字。
- 每个动画必须有 `prefers-reduced-motion: reduce` 分支：去掉位移、缩放与循环，只保留必要的淡入 / 淡出。
- 不做布局抖动，不做纯装饰的无限循环动画（loading 指示除外）。
- 不新增第二套动画库。新增带动画的组件时，在 `dependencies` 声明 `motion` 并复用 `motionTokens`。

## 注册表与分发

`RegistryItem` 字段含义：

| 字段 | 要求 |
| --- | --- |
| `name` | 全小写，多词用 kebab-case，与目录名一致；`registry` 是索引路由的保留名，不能占用 |
| `title` | 展示名，如 `Button` |
| `description` | 一句英文，说明它做什么；分发产物默认字段，AI 客户端直接读取 |
| `descriptionZh` | 上面对应的一句中文，只供文档站展示 |
| `type` | `registry:ui` / `registry:block` / `registry:file` / `registry:lib` |
| `kind` | 交付形态：`component` / `special` / `block` / `screen`，缺省 `component`；与 `category` 正交 |
| `tier` | 授权层级：`free` / `pro`，缺省 `free`；公开产物只允许 `free` |
| `sampleData` | `block` / `screen` 必填，列出示例数据文件，避免安装后空白 |
| `category` | 只能是 `基础`、`选择`、`选择器`、`滑块`、`开关`、`文本输入`、`编辑`、`按钮`、`手势`、`菜单`、`导航`、`进度`、`卡片`、`表格` |
| `dependencies` | 源码实际 import 的 npm 包，如 `@radix-ui/react-slot`、`lucide-react` |
| `registryDependencies` | 其他 registry 项，组件通常包含 `@uiora/cx`；`foundation` 不在这里声明，由用户主动安装一次 |
| `files` | `path` 是仓库内路径，`target` 是用户项目中的落点 |
| `whenToUse` | 展示在详情页的选择建议（英文），必须写清“什么时候不用它” |
| `whenToUseZh` | `whenToUse` 的中文副本，只供文档站展示 |

文件路径约定：

```ts
// component
path:   `registry/uiora/${name}/${name}.tsx`
target: `components/uiora/${name}/${name}.tsx`

// special / block / screen
path:   `registry/uiora/${kind}/${name}/${name}.tsx`
target: `components/uiora/${kind}/${name}/${name}.tsx`
```

依赖只能单向：`component(0) → special(1) → block(2) → screen(3)`，禁止引用更高层级，禁止循环依赖。`blocks` / `screens` / `special` / `lib` 是保留目录名。

产物结构（`npm run registry:build`）：`public/r/<name>.json` 指向最新，`public/r/<version>/<name>.json` 是不可变快照，另有 `registry.json`、`catalog.json`（无源码）、`manifest.json`（含文件哈希）、`signatures.json`（Props 签名快照）、`changelog.json`。`npm run preview:build` 生成 `public/preview/`，供文档站按需加载，站点不再编译组件源码。

**新增文件（例如 hooks、子组件、额外的 css）时，必须同步加入该 item 的 `files`，否则用户安装后缺文件。** `scripts/build-registry.mjs` 会按 `files[].path` 读取源码并把 `content` 内联进 `public/r/<name>.json`；uiora-web 的 `/r` 分发入口直接消费这份产物，两处的数据结构必须保持一致。

`npm run check:registry` 会校验文件是否存在、`target` 是否与安装路径对应、源码是否使用 `@/`、依赖是否声明、组件样式是否出现十六进制色 / `!important` / `color-mix(in oklch)`，以及 registry:ui 是否齐备 tsx 与 module.css。`foundation.css` 是 token 定义处，允许十六进制；两个水合/浮层保护文件允许 `!important`。`npm run check:install` 会按 `target` 复制到临时目录，验证安装后的 import 仍可解析。调整注册表规则时同步更新这些脚本。

站点侧的文档覆盖（Props、可访问性、示例）由 uiora-web 的 `check:content` 校验，本仓库不再检查 `content/` 与 `components/site/`。

## 跨仓库文档同步

组件的公开 API 一旦变化，必须同时完成两边：

1. 本仓库：`registry.ts` 的说明、`whenToUse`、`files`、`dependencies`
2. uiora-web：`content/props.ts` 的 Props 表、`content/a11y.ts` 的可访问性说明、`components/site/examples.tsx` 的示例与代码字符串

两边 PR 互相引用；只改一边视为未完成。uiora-web 的 `registry/` 是同步生成的副本，**不要在那里直接改组件源码**。

`migrate-from-shadcn` Skill 内的 `scripts/migrate-from-shadcn.mjs` 与 `scripts/lib/shadcn-migration.mjs` 是本仓库对应文件的镜像。改迁移规则或 CLI 行为时，两边必须同一批更新，否则用户安装的 Skill 会与本仓库的 `npm run migrate:shadcn` 不一致。

## 开发流程

完整的角色、需求就绪、评审、发布与回滚规范见 `docs/development-workflow.md`；组件审计优先级、P0 状态矩阵与执行顺序见 `docs/quality-audit.md`（2026-12-10 的 101 项审计基线；当前条目数以下文 `registry/registry.ts` 为准）。日常实现相关的部分：

1. **Issue**：Bug 用 `bug_report.yml`，新组件用 `component_request.yml`；较大改动先对齐范围与验收标准。
2. **分支**：`feat/<name>`、`fix/<topic>`、`docs/<topic>`、`chore/<topic>`。
3. **实现**：先改 `registry/`，再更新 `registry.ts`，最后去 uiora-web 补文档与示例；一个 PR 只做一个组件或一件事。
4. **自检**：`npm run check`；涉及分发产物时再跑 `npm run registry:build` 并抽查 `public/r`。
5. **PR**：写清改了什么、为什么改、如何验证；界面改动附浅色与深色截图（截图来自 uiora-web）。
6. **评审**：重点看 API、可访问性、token 使用、窄屏与文档一致性。
7. **合并**：Squash merge，提交信息使用 Conventional Commits（`feat(button): ...`）。
8. **发布**：更新 `CHANGELOG.md` 与版本号，创建 tag，并确认 uiora-web 已同步到该提交。

### 完成定义（DoD）

- `npm run check` 通过，必要时 `npm run registry:build` 通过
- registry 声明、文件清单、依赖三者一致
- uiora-web 的 Props、可访问性、示例已同步
- 浅色 / 深色 / 390px / 键盘 / reduced motion 都验证过（在 uiora-web 中验证）
- 没有提交 `public/r`、`cache` 等生成物

## 新增组件检查清单

1. 新建 `registry/uiora/<name>/<name>.tsx` 与 `<name>.module.css`，只使用相对 import 与 token。
2. 在 `registry/registry.ts` 增加条目：分类、英文描述与 `descriptionZh`、`dependencies`、`registryDependencies: ["@uiora/cx"]`、`files`、`whenToUse` 与 `whenToUseZh`。
3. 运行 `npm run check`，确认 registry 与安装冒烟都通过。
4. 切换到 uiora-web：用 `npx shadcn@latest add @uiora/<name>` 安装，运行 `npm run generate:registry`，补 `content/props.ts`、`content/a11y.ts`、`examples.tsx`，运行 `npm run check` 与 `npm run dev`。
5. 在 uiora-web 中检查 `/components/<name>` 与 `/r/<name>.json` 均正常。
6. 手动走一遍：深色模式、390px 宽度、键盘 Tab 焦点、disabled / loading / 错误态。

## 代码风格

- TypeScript strict，禁止 `any`、`@ts-ignore`、非空断言滥用；类型不确定时先收窄。
- 双引号、分号、2 空格缩进、尾随逗号；与现有文件保持一致（Biome 只做 lint，不启用格式化，排版靠人工统一）。
- import 顺序：`react` → 第三方 → 内部相对导入；类型导入用 `import type`。
- 库源码的注释用英文，解释“为什么”而不是“做了什么”；registry 元数据用中文。
- 不新增依赖。确需新增时先确认它会被打进用户安装物，并同步该 item 的 `dependencies` 与本仓库的 `devDependencies`（后者仅供 typecheck）。
- 不提交 `public/r`、`tsconfig.tsbuildinfo` 等生成物。
- Biome 对 `registry/uiora/**` 的动效组件放宽了五类规则：hook 依赖、`void` 联合类型、语义角色（含 `ul` 上的 `role="list"`）、位置索引 key 检查，以及让画布类组件自行管理 Tab 停点（`noNoninteractiveTabindex`）。这些豁免只服务测量、列表语义、可聚焦画布与动画实现，不要扩大到其他目录或新写代码。

## 常见陷阱

- 在 registry 源码里写 `@/registry/...`：安装后路径失效。必须相对导入。
- 加了文件却忘了更新 `files`：`/r/<name>.json` 缺内容，用户安装不完整。
- 在组件里写 `#fff`、`13px`、`0.2s`：破坏主题切换与一致性。
- 把 `color-mix` 写成 `in oklch`：生产构建后会偏色，`check:registry` 会直接失败。
- 一个界面放两个 `primary` 按钮，或用 `success/warning/danger` 做装饰。
- 给可聚焦控件加 `outline: none` 却不提供替代焦点样式。
- 用 Tailwind 类或新增样式方案，与现有 CSS Modules 体系冲突。
- 只写默认态，漏掉 loading、错误、禁用、长文本与窄屏。
- 改了 Props 却不同步 uiora-web 的 `content/props.ts`、`content/a11y.ts` 与 `examples.tsx`。
- 在本仓库新增页面、路由或站点样式：站点不属于这个仓库。
- 提交 `public/r`、`cache` 等生成物。

## 与其他文件的关系

- 本文件 `CLAUDE.md` 是产品与代码规范的权威来源；`README.md` 面向使用者，`CONTRIBUTING.md` 面向贡献者，三者描述冲突时以本文件为准。
- 站点侧约定见 uiora-web 仓库的 `CLAUDE.md`。
