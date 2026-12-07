# CLAUDE.md

本文件是 uiora 仓库的开发约定，面向在该仓库中工作的 AI 与人类贡献者。开始修改前先读完本文；涉及 Next.js API 时，先读 `node_modules/next/dist/docs/` 中对应章节。

## 项目概览

uiora 是一套开源 React 组件库，以 **shadcn registry** 的形式分发。仓库同时包含两件事：

1. **库本身**：`registry/uiora/` 下的组件源码、CSS Modules 与设计 token。
2. **文档站**：基于 Next.js App Router 的站点，用于展示组件、Props、示例与安装指南。

用户执行 `npx shadcn@latest add @uiora/button` 时，文档站的 `/r/button.json` 会把 `registry/uiora/button/` 下的文件内容内联返回，并复制到用户项目的 `components/uiora/button/`。因此 **库源码是会被用户直接拥有和修改的代码**，不是内部实现。

技术栈：

| 项 | 版本 / 选择 |
| --- | --- |
| 框架 | Next.js 16（App Router） |
| UI | React 19 + TypeScript 7（strict） |
| 无头组件 | Radix UI（dialog / select / slot / switch / tabs / dropdown-menu / tooltip） |
| 图标 | lucide-react |
| 动效 | Motion（按钮族）+ CSS transition / animation（其他组件） |
| 样式 | 原生 CSS + CSS Modules + CSS 变量，**不使用 Tailwind** |
| 类名拼接 | 自研 `cx`（`registry/uiora/lib/cx.ts`） |
| Lint | Biome（只启用 lint，不启用格式化） |

## 常用命令

```bash
npm run dev              # 启动文档站，http://localhost:3000
npm run build            # 生成 public/r 并构建
npm run start            # 运行构建产物
npm run typecheck        # tsc --noEmit
npm run lint             # Biome lint
npm run check:registry   # registry 声明与实际文件是否一致
npm run check:install    # 安装冒烟：按 target 复制并验证 import
npm run check            # 以上四项串联，提交前必须通过
npm run registry:build   # 生成静态 registry JSON
npm run registry:clean   # 删除 public/r，开发时使用动态路由
```

`npm run dev` 会先清空 `public/r`，让 `/r/[name]` 走动态路由；`npm run build` 会先生成 `public/r`，供静态托管与 shadcn CLI 使用。测试与 registry 校验之外的脚本不要凭空引入，`npm run check` 就是当前的质量门禁。

调试 registry 输出：

- 索引：`http://localhost:3000/r/registry.json`
- 单项：`http://localhost:3000/r/button.json`

## 目录结构

```text
app/
  layout.tsx              根布局：字体、主题脚本、页头页脚
  page.tsx                首页
  globals.css             全局入口：foundation.css + site.css
  site.css                文档站样式（s- 前缀，不进 registry）
  components/page.tsx     组件总览
  components/[slug]/page.tsx  组件详情页
  docs/page.tsx           安装指南（Next.js + Vite）
  docs/theming/page.tsx   主题与 token
  docs/accessibility/page.tsx  可访问性约定
  design/page.tsx         设计 token 展示
  r/[name]/route.ts       registry JSON 动态接口
components/site/          文档站专用组件，不对外分发
content/props.ts          各组件 Props 表格数据
content/a11y.ts           各组件可访问性说明
biome.json                lint 配置，只检查代码，不格式化
scripts/
  build-registry.mjs      生成 public/r/*.json
  check-registry.mjs      registry 一致性校验
  test-install.mjs        安装冒烟测试
public/r/                 构建产物，已 gitignore
.github/                  CI 与 Issue/PR 模板
registry/
  registry.ts             注册表，分发内容的唯一事实来源
  uiora/
    foundation.css        全部设计 token、主题、焦点环
    lib/cx.ts             cx 工具
    lib/motion-tokens.ts  共享动效预设
    lib/use-copy-feedback.ts  复制反馈工具
    <name>/<name>.tsx     组件源码
    <name>/<name>.module.css  组件样式
```

## 心智模型

写任何代码前先接受这五条：

1. **`registry/registry.ts` 是唯一事实来源。** 新增或修改组件时，元数据、文件清单、依赖、分类、`whenToUse` 都写在这里。路由、侧边栏、详情页都从这里派生，不要另建平行配置。
2. **库与文档站严格分离。** `components/site/**` 与 `app/site.css` 只服务文档站；`registry/uiora/**` 才会被用户安装。不要把站点逻辑写进库，也不要把库样式依赖到站点类名上。
3. **组件只消费语义 token。** 颜色、字号、间距、圆角、动效一律引用 `foundation.css` 中的变量，禁止十六进制颜色、禁止任意字号、禁止渐变。改外观先改 token。
4. **没有构建魔法。** 样式就是 CSS Modules，类名拼接就是 `cx`。不要引入 Tailwind、CSS-in-JS、`tailwind-merge`、`class-variance-authority` 等新方案。
5. **安装后的代码属于用户。** registry 源码里的 import 必须是相对路径（如 `../lib/cx`），不能使用 `@/` 别名，否则文件被复制到用户项目后会解析失败。

## 与上游 uiarc 的关系

本项目的 token 体系与组件风格参考了 [uiarc（Arc Library）](https://github.com/kuratlielia/uiarc)，但工程实现不同。参考上游时只取设计原则，不要照搬结构。

| 维度 | uiarc | 本项目 |
| --- | --- | --- |
| 注册表 | 根目录 `registry.json` + 预构建 `public/r/<id>.json`，由脚本校验 | `registry/registry.ts` + 动态 `/r/[name]`，构建时生成 `public/r` |
| 源码目录 | `registry/components/<id>/`、`registry/blocks/<id>/` | `registry/uiora/<name>/` |
| 源码 import | `@/`，CLI 安装时重写 | 相对路径，无重写步骤 |
| 动效 | `motion` + `lib/motion-tokens.ts` | 按钮族 Motion + 其他组件 CSS transition |
| 质量门禁 | typecheck + eslint + check:registry | typecheck + Biome + registry + install smoke |
| 文档 | 独立站点，仓库只放组件 | 文档站与库同仓 |

值得借鉴：语义 token、CSS Modules、不使用 Tailwind、每个动画都有 reduced-motion 分支、语义 HTML 与键盘可用、浅色/深色/窄屏三态检查。

不要照搬：uiarc 的根目录 `registry.json` 单一索引形态、`@/` 源码导入、`motion` 依赖、默认导出加 `displayName` 的导出形态、`registry/components|blocks` 的目录命名。本项目以 `registry.ts` 为源，构建期再生成 `public/r`。

## 组件开发规范

### 文件与命名

- 目录与文件同名、全小写；多词组件用 kebab-case（如 `radio-group`），并保证 registry `name`、目录名、URL、`EXAMPLES` 键完全一致：`registry/uiora/<name>/<name>.tsx` 与 `<name>.module.css`。
- 一个目录只放一个组件家族；同家族的多个导出（`Card`、`CardHeader`、`CardContent`）放在同一个文件里。
- CSS Modules 的类名使用 camelCase 或与变体值同名的短名（`primary`、`sm`、`field`），保证可以写 `styles[variant]`。
- 文档站组件用 kebab-case 文件名：`hero-preview.tsx`、`code-block.tsx`。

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

- 库组件使用**具名导出**；默认导出只用于 `app/` 下的 page / layout / route。
- 库组件一律 `React.forwardRef`，内部函数保持具名（`function Thing(...)`），便于 DevTools 与错误栈。
- 继承原生属性时直接 `extends React.XxxHTMLAttributes<T>`；与原生属性冲突时用 `Omit`（参考 `Input` 对 `size` 的处理）。
- 包装 Radix 时使用 `React.ComponentRef<typeof Primitive>` 与 `React.ComponentPropsWithoutRef<typeof Primitive>`。
- 需要把样式交给子元素时提供 `asChild`，用 `motion.create(Slot)` 保留按压缩放。
- 状态相关样式用 `data-*` 表达（`data-loading`、`data-size`、`data-leading`），不要拼动态类名字符串。
- 只加 `"use client"` 到真正需要交互的文件；纯展示组件（`badge`、`card`）保持服务端可用。
- 受控与非受控都要能用：有 `value/onValueChange` 时透传给底层，没有时由 Radix 或内部 state 维护。

### 可访问性（硬性要求）

- 图标按钮必须有 `aria-label`；纯装饰图标加 `aria-hidden="true"`。
- 表单错误用 `aria-invalid`，加载用 `aria-busy`，Dialog 必须有 `DialogTitle`。
- 加载态不要靠 `disabled` 把键盘焦点丢回 body。参考上游做法：用 `aria-disabled` 标记不可用，并在 click 中 `preventDefault`。
- 键盘焦点由 `foundation.css` 的 `:focus-visible` 统一提供。不要给可聚焦控件加 `outline: none`；只有 Radix 列表项这类已有 `data-highlighted` 等替代焦点表达的节点才允许（参考 `select.module.css`）。
- 动效必须尊重 `prefers-reduced-motion`；现有组件通过媒体查询缩短 transition 与动画。
- 颜色不能是唯一的信息载体：状态同时要有文字或形状。

### 状态完整性

交付一个组件前，至少确认这些状态有设计：默认、hover、focus-visible、active、disabled、loading、错误、空内容、超长文本、390px 宽度、深色模式。不要只做"正常路径"。

## 样式规范

- 所有取值来自 token：`--background`、`--surface`、`--border`、`--foreground`、`--text-secondary`、`--accent`、`--danger` 等。
- 间距只用 `--space-*`（4px 网格）；圆角只用 `--radius-*`；控件高度只用 `--control-height-*`。
- 字号只用 `--text-*`；正文行高与字距使用 `--leading-*` / `--tracking-*`。
- 过渡使用 `--duration-*` 与 `--ease-*`，不要写 `0.3s ease`。
- 混色统一用 `color-mix(in oklab, ...)`；不要用 `in oklch`，生产构建后色相会偏移（上游 uiarc 已确认这个坑）。
- 允许的少量字面值：`1px` 边框、`transform: scale(...)`、`100%`、`0`。其余尺寸优先用 token；确实属于结构性常量（如图标尺寸、列表项高度）时才写像素，并确认没有对应 token。
- 变体/尺寸写成独立类，叠加在基础类上；交互选择器统一用 `.x:not(:disabled):hover` 形式。避免 `!important`，只有 `button` 与 `expanding-button-group` 的浮层触发保护与 SSR 水合宽度在 `check:registry` 白名单中例外。
- 深色模式与强调色只通过 token 生效：`html[data-theme="dark"]`、`html[data-accent="violet"]`。组件里不要写主题分支。
- 文档站样式集中在 `app/site.css`，类名统一 `s-` 前缀；页面里尽量复用 `s-*` 类，内联 style 只用于一次性布局微调。
- 不引入 Tailwind 工具类。`components.json` 里的 tailwind 字段只是 shadcn CLI 的兼容元数据，不代表项目使用 Tailwind。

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
| `description` | 一句中文，说明它做什么 |
| `type` | `registry:ui` / `registry:file` / `registry:lib` |
| `category` | 只能是 `基础`、`文本输入`、`按钮`、`手势`、`菜单` |
| `dependencies` | 源码实际 import 的 npm 包，如 `@radix-ui/react-slot`、`lucide-react` |
| `registryDependencies` | 其他 registry 项，组件通常包含 `@uiora/cx`；`foundation` 不在这里声明，由用户主动安装一次 |
| `files` | `path` 是仓库内路径，`target` 是用户项目中的落点 |
| `whenToUse` | 展示在详情页的选择建议，必须写清"什么时候不用它" |

文件路径约定：

```ts
path:   `registry/uiora/${name}/${name}.tsx`
target: `components/uiora/${name}/${name}.tsx`
```

`app/r/[name]/route.ts` 会读取 `files[].path` 并把 `content` 内联进 JSON。**新增文件（例如 hooks、子组件、额外的 css）时，必须同步加入该 item 的 `files`，否则用户安装后缺文件。** 该路由读取磁盘，因此保持 `dynamic = "force-dynamic"`。`scripts/build-registry.mjs` 在构建期生成同样的内容到 `public/r`，两处的数据结构必须保持一致。

文档同步要求：组件的公开 API 一旦变化，必须同时更新 `registry/registry.ts` 的说明、`content/props.ts` 的 Props 表、`content/a11y.ts` 的可访问性说明，以及 `components/site/examples.tsx` 的示例与代码字符串。五者不一致视为未完成。

`npm run check:registry` 会校验文件是否存在、`target` 是否与安装路径对应、源码是否使用 `@/`、依赖是否声明、组件样式是否出现十六进制色 / `!important` / `color-mix(in oklch)`，以及组件是否缺少 Props、可访问性与示例条目。`foundation.css` 是 token 定义处，允许十六进制；两个水合/浮层保护文件允许 `!important`。`npm run check:install` 会按 `target` 复制到临时目录，验证安装后的 import 仍可解析。调整注册表规则时同步更新这些脚本。

## 开发流程

完整的角色、需求就绪、评审、发布与回滚规范见 `docs/development-workflow.md`。下面是与日常实现直接相关的部分。

1. **Issue**：Bug 用 `bug_report.yml`，新组件用 `component_request.yml`；较大改动先对齐范围与验收标准。
2. **分支**：`feat/<name>`、`fix/<topic>`、`docs/<topic>`、`chore/<topic>`。
3. **实现**：先改 `registry/`，再同步 props、a11y、examples 与文档；一个 PR 只做一个组件或一件事。
4. **自检**：`npm run check`，涉及构建产物时再跑 `npm run build`；按状态矩阵手动走一遍。
5. **PR**：写清改了什么、为什么改、如何验证；界面改动附浅色与深色截图。
6. **评审**：重点看 API、可访问性、token 使用、窄屏与文档一致性。
7. **合并**：Squash merge，提交信息使用 Conventional Commits（`feat(button): ...`）。
8. **发布**：更新 `CHANGELOG.md` 与版本号，部署文档站，并在全新项目中做一次安装冒烟。

### 完成定义（DoD）

- `npm run check` 与 `npm run build` 通过
- registry、Props、可访问性、示例与文档五处同步
- 浅色 / 深色 / 390px / 键盘 / reduced motion 都验证过
- 没有提交 `.next`、`public/r`、`cache`、`.screenshots` 等生成物
- 新增依赖有明确理由，并更新 registry 的 `dependencies`

## 新增组件检查清单

1. 新建 `registry/uiora/<name>/<name>.tsx` 与 `<name>.module.css`，只使用相对 import 与 token。
2. 在 `registry/registry.ts` 增加条目：分类、中文描述、`dependencies`、`registryDependencies: ["@uiora/cx"]`、`files`、`whenToUse`。
3. 在 `content/props.ts` 增加 `props.<name>` 行，覆盖每个公开属性和 `...props` 透传说明。
4. 在 `content/a11y.ts` 增加 `a11y.<name>`，写清焦点、键盘、屏幕阅读器与加载/错误态。
5. 在 `components/site/examples.tsx` 的 `EXAMPLES` 中增加示例；`code` 字符串必须与 `node` 实际渲染的代码一致。
6. 运行 `npm run dev`，检查 `/components/<name>` 与 `/r/<name>.json` 均正常。
7. 运行 `npm run check`，必要时 `npm run build`。
8. 手动走一遍：深色模式、390px 宽度、键盘 Tab 焦点、disabled / loading / 错误态。

## 文档站规范

- 默认使用服务端组件；只有需要 hooks、事件或浏览器 API 时加 `"use client"`（`theme-toggle`、`code-block`、`accent-picker`、`examples`）。
- 每个页面导出 `metadata`（title + description），详情页用 `generateMetadata`。
- 详情页通过 `generateStaticParams` 覆盖全部 `componentItems`；未知 slug 调用 `notFound()`。
- 文档分四类：安装（`/docs`）、主题（`/docs/theming`）、可访问性（`/docs/accessibility`）、组件详情；新增能力时补对应页面，并在页脚加入口。
- 文案统一中文、语气克制、句子完整；不使用 emoji，不使用营销式夸张表达。
- 代码示例优先用 `CodeBlock` / `InstallCommand` 渲染，保证可复制。
- 导航与分类从 `registry.ts` 派生，不要在 `side-nav.tsx` 里手写组件列表。
- 站点标题与正文使用 `app/site.css` 内的 `--site-text-*` 展示阶；组件预览仍使用 `foundation.css` 的 `--text-*` 紧凑尺度。不要把展示阶写进 registry，否则安装到用户项目后会破坏组件密度。

## Next.js 16 与 React 19 注意事项

- **`params` 与 `searchParams` 是 Promise**，必须 `await`。参考 `app/components/[slug]/page.tsx`。
- Route Handler 使用标准 `Response.json()`，不要套旧版 `NextResponse` 习惯。
- App Router 默认服务端组件；服务端代码不要 import 进客户端组件。
- 使用不熟悉的 API 前，先查 `node_modules/next/dist/docs/`，不要凭记忆写旧版本写法。
- `next dev` 会自动向 `AGENTS.md` 写入/重写 Next 提示块。这些块是工具产物，不要删除或与工具对抗。
- 项目统一使用 `React.forwardRef` 而非 React 19 的 ref-as-prop 新写法，保持全库一致。
- 上游 uiarc 开启 `noUncheckedIndexedAccess` 与 `verbatimModuleSyntax`，本仓库 tsconfig 尚未开启。写代码时按同等严格度自律：索引访问先判空，类型导入一律 `import type`。

## 代码风格

- TypeScript strict，禁止 `any`、`@ts-ignore`、非空断言滥用；类型不确定时先收窄。
- 双引号、分号、2 空格缩进、尾随逗号；与现有文件保持一致（Biome 只做 lint，不启用格式化，排版靠人工统一）。
- import 顺序：`react` → 第三方 → 内部相对导入；类型导入用 `import type`。
- 库源码的注释用英文，解释"为什么"而不是"做了什么"；registry 元数据与站点文案用中文。
- 不新增依赖。确需新增时先确认它会被打进用户安装物，并同步 `dependencies` 字段。
- 不提交 `package-lock.json` 的无意义变动，不提交 `.next`、`tsconfig.tsbuildinfo`、`next-env.d.ts`。
- Biome 对 `registry/uiora/**` 的动效组件放宽了四类规则：hook 依赖、`void` 联合类型、语义角色（含 `ul` 上的 `role="list"`）与位置索引 key 检查。这些豁免只服务测量、列表语义与动画实现，不要扩大到其他目录或新写代码。

## 常见陷阱

- 在 registry 源码里写 `@/registry/...`：安装后路径失效。必须相对导入。
- 加了文件却忘了更新 `files`：`/r/<name>.json` 缺内容，用户安装不完整。
- 在组件里写 `#fff`、`13px`、`0.2s`：破坏主题切换与一致性。
- 把 `color-mix` 写成 `in oklch`：生产构建后会偏色，`check:registry` 会直接失败。
- 一个界面放两个 `primary` 按钮，或用 `success/warning/danger` 做装饰。
- 给可聚焦控件加 `outline: none` 却不提供替代焦点样式。
- 用 Tailwind 类或新增样式方案，与现有 CSS Modules 体系冲突。
- 只写默认态，漏掉 loading、错误、禁用、长文本与窄屏。
- 改了 Props 却不同步 `content/props.ts`、`content/a11y.ts` 和 `examples.tsx`。
- 删除 `app/r/[name]/route.ts` 的 `force-dynamic`，导致构建期读不到源码。
- 提交 `.next`、`public/r`、`cache`、`.screenshots` 等生成物或本地产物。

## 与 AGENTS.md 的关系

- `AGENTS.md` 中的 Next.js 提示块由 `next dev` 维护，属于工具约定，不要手工删改。
- 本文件 `CLAUDE.md` 是产品与代码规范的权威来源；`README.md` 面向使用者，`CONTRIBUTING.md` 面向贡献者，三者描述冲突时以本文件为准。
- Next.js 版本行为以 `node_modules/next/dist/docs/` 为准。
