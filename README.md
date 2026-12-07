# uiora

一套以 shadcn registry 分发的开源 React 组件库。组件由语义 token 与 CSS Modules 驱动，安装后源码归你所有，可以直接修改，不受上游版本绑架。

源码与 issue：[github.com/OraBitNet/uiora](https://github.com/OraBitNet/uiora)

- **语义 token**：颜色、字体、间距、圆角、阴影与动效都写在 `foundation.css`
- **两种主题、八种强调色**：`data-theme` 与 `data-accent` 切换，组件无需改动
- **可访问性优先**：键盘焦点、屏幕阅读器名称、加载态焦点与 reduced motion 都有约定
- **无 Tailwind**：原生 CSS + CSS Modules，零样式运行时
- **Next.js 与 Vite**：两种项目的安装步骤都写在文档里

## 快速开始

先在 `components.json` 里登记 registry：

```json
{
  "registries": {
    "@uiora": "https://uiora.dev/r/{name}.json"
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

完整步骤见 [安装文档](https://uiora.dev/docs)，包括 Vite 别名、字体与主题切换。

## 组件

| 组件 | 分类 | 说明 |
| --- | --- | --- |
| Button | 按钮 | 触发一个动作，带按压反馈与标签宽度形变 |
| Action Button | 按钮 | 异步动作，在按钮内显示 pending 与成功 |
| Split Button | 按钮 | 主操作加一个相近动作的下拉菜单 |
| Button Group | 按钮 | 相关动作合并在一个表面，带共享高亮 |
| Floating Button Group | 按钮 | 浮动工具条，共享高亮在按钮间移动 |
| Expanding Button Group | 按钮 | 紧凑图标组，悬停或聚焦时展开标签 |
| Copy Button | 按钮 | 复制文本并在原位确认 |
| Confirm Morph | 按钮 | 破坏性操作在原位确认、执行并提供 Undo |
| Hold to Confirm | 手势 | 按住才提交，提前松开回退 |
| Action Swap | 按钮 | 在多个长期状态之间循环 |
| Icon Morph | 按钮 | 八个双状态图标，用形变代替切换 |
| Swipe Actions | 手势 | 列表行横向滑动露出操作，并保留同名的更多操作菜单 |
| Reactions | 手势 | 带计数的回应条，点按切换，加号打开回应面板 |
| Input | 表单 | 单行文本输入，可带前置图标与后缀插槽 |
| Switch | 表单 | 立即生效的开关，带可点击标签与说明 |
| Badge | 数据展示 | 状态与强调标记，颜色只在有含义时出现 |
| Card | 数据展示 | 有真实边界的容器，包含标题、描述、内容与页脚 |
| Tabs | 数据展示 | 同一对象的并列面板，键盘方向键切换 |
| Select | 表单 | 从较长列表里选一项，支持分组与键盘定位 |
| Dialog | 浮层 | 必须打断当前流程的决策浮层，焦点限制在内部 |

## 本地开发

要求 Node.js 22.18 或更高版本（registry 校验脚本使用原生 TypeScript 类型擦除）。

```bash
npm install
npm run dev        # http://localhost:3000
npm run check      # typecheck + lint + registry + install smoke
npm run build      # 生成 public/r/*.json 并构建文档站
```

常用的单项命令：

```bash
npm run typecheck
npm run lint
npm run check:registry   # registry 声明与实际文件是否一致
npm run check:install    # 按 target 复制到临时目录，验证安装后 import 可解析
npm run registry:build   # 生成静态 registry JSON
npm run registry:clean   # 删除 public/r，开发时使用动态路由
```

## 项目结构

```text
app/                    文档站（Next.js App Router）
components/site/        文档站专用组件，不对外分发
content/                Props、可访问性说明与示例数据
docs/                   开发流程规范
registry/
  registry.ts           分发内容的唯一事实来源
  uiora/                组件源码、CSS Modules 与 foundation.css
scripts/                registry 构建、校验与安装冒烟
```

开发约定见 [CLAUDE.md](./CLAUDE.md)，完整开发流程见 [docs/development-workflow.md](./docs/development-workflow.md)，贡献入口见 [CONTRIBUTING.md](./CONTRIBUTING.md)。

## 贡献

- 先开 issue 对齐范围，再做实现
- 一个 PR 只做一件事，新增组件时同步 registry、Props、示例与可访问性说明
- 提交前运行 `npm run check`
- 参与即表示同意遵守 [行为准则](./CODE_OF_CONDUCT.md)

## 许可证

[MIT](./LICENSE) © 2026 uiora contributors
