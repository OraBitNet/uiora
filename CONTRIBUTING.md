# 贡献指南

感谢你愿意改进 uiora。Bug 报告、可访问性修复、文档补充与组件建议都欢迎。

## 开始之前

- 较大的改动先开 issue，对齐范围与方案，再投入实现。
- 搜索已有 issue，避免重复。
- 一个 PR 只做一件事；新增或修改一个组件，不要顺手重构无关文件。
- 参与本项目即表示同意遵守 [行为准则](./CODE_OF_CONDUCT.md)。

完整的开发流程（需求就绪、设计确认、分支、评审、发布与回滚）见 [docs/development-workflow.md](./docs/development-workflow.md)。

## 两个仓库

| 仓库 | 负责 |
| --- | --- |
| uiora（本仓库） | 组件源码、CSS Modules、设计 token、`registry.ts` 声明与分发校验 |
| [uiora-web](https://github.com/OraBitNet/uiora-web) | 文档站、示例、Props 表、可访问性说明与 `/r` 分发入口 |

本仓库没有开发服务器。要预览组件，需要同时检出两个仓库：先在 uiora 构建产物并静态托管，再在 uiora-web 中执行 `UIORA_REGISTRY_URL=http://127.0.0.1:8081 npm run generate:registry`，然后 `npm run dev`。

## 开发环境

需要 Node.js 22.18 或更高版本。

```bash
npm install
npm run check
```

完整的规范、目录职责与代码约定见 [CLAUDE.md](./CLAUDE.md)。开始写代码前请至少读完“心智模型”“组件开发规范”“注册表与分发”三节。

## 分支与提交

分支：

```text
feat/<component>    新组件或新能力
fix/<topic>         缺陷修复
docs/<topic>        文档
chore/<topic>       工具链与杂项
```

提交信息使用 Conventional Commits：

```text
feat(button): keep focus while loading
fix(registry): correct target path
chore(ci): run registry build on pull requests
```

## 新增或修改组件

1. 在 `registry/uiora/<name>/` 下创建或修改 `<name>.tsx` 与 `<name>.module.css`
2. 在 `registry/registry.ts` 注册：分类、依赖、文件、`whenToUse`
3. 运行 `npm run check`
4. 切换到 uiora-web：用 `npx shadcn@latest add @uiora/<name>` 安装，运行 `npm run generate:registry`，补 `content/props.ts`、`content/a11y.ts`、`components/site/examples.tsx`，再运行 `npm run check` 与 `npm run dev`
5. 在两个仓库分别开 PR，并在描述里互相引用

详细清单见 [CLAUDE.md](./CLAUDE.md) 的“新增组件检查清单”。

## 代码约定

- 样式只用 `foundation.css` 的语义 token；不写十六进制颜色、任意字号与 `!important`
- 组件源码使用相对 import，不使用 `@/` 别名，因为安装后的文件会落在用户项目里
- 交互组件加 `"use client"`，纯展示组件保持服务端可用
- 图标按钮必须有 `aria-label`，装饰图标加 `aria-hidden`
- 每个动画都要有 `prefers-reduced-motion` 分支
- 文案使用中文、语气克制、句子完整，不使用 emoji
- 不新增依赖；确需新增时在 PR 中说明用途，并同步该 item 的 `dependencies`

## 提交前自检

```bash
npm run check
npm run registry:build   # 涉及分发产物时
```

- [ ] `npm run check` 全部通过
- [ ] `registry:build` 后 `public/r` 条目数与组件数一致（涉及分发时）
- [ ] uiora-web 已同步，浅色与深色模式都检查过
- [ ] 390px 宽度下没有横向滚动
- [ ] 只用键盘可以完成主要操作
- [ ] 开启 reduced motion 后没有位移或缩放动画
- [ ] Props、示例与可访问性说明已同步
- [ ] 没有提交 `public/r`、`cache` 等生成物

## Pull Request

PR 描述里写清三件事：改了什么、为什么改、如何验证。涉及界面的改动请附浅色与深色截图。维护者会重点检查 API 设计、可访问性、token 使用与文档一致性。

## 许可

你的贡献将以 [MIT](./LICENSE) 许可证发布。
