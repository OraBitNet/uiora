# 开发流程规范

本文件定义 uiora 从需求到发布的完整协作流程。它面向维护者、贡献者与评审者，目标是让每一次改动都可追溯、可验证、可回滚。

相关文件：

- [CLAUDE.md](../CLAUDE.md)：代码、组件与注册表的实现规范
- [CONTRIBUTING.md](../CONTRIBUTING.md)：贡献者快速上手
- [CHANGELOG.md](../CHANGELOG.md)：版本变更记录
- [uiora-web](https://github.com/OraBitNet/uiora-web)：文档站与分发接口所在仓库，有独立的流程与门禁

## 1. 适用范围

适用于本仓库的所有改动：组件源码、registry、校验脚本、CI 与依赖升级。文档站、示例与 Props 表在 uiora-web 提交，走它自己的流程；涉及组件 API 的改动需要两个仓库各一个 PR 并互相引用。

## 2. 角色

| 角色 | 职责 |
| --- | --- |
| 维护者 | 处理 issue、评审 PR、合并、发布、维护 CI 与分支保护 |
| 贡献者 | 提出 issue、实现改动、完成自检、响应评审 |
| 评审者 | 检查 API、可访问性、token 使用、文档一致性与测试覆盖 |

单人维护阶段可以自己合并 PR，但仍必须先让 CI 通过，并按检查清单自查。分支保护开启后，`main` 不允许直接推送。

## 3. 工作项类型与优先级

| 类型 | Issue 模板 | 分支前缀 | 典型改动 |
| --- | --- | --- | --- |
| 缺陷 | `bug_report.yml` | `fix/` | 组件行为、样式、registry 输出错误 |
| 新组件 | `component_request.yml` | `feat/` | 新 item、Props、示例、可访问性说明 |
| 文档 | 可不开 issue | `docs/` | 安装、主题、可访问性、README |
| 工具链 | 可不开 issue | `chore/` | CI、脚本、依赖、配置 |

优先级：

- **P0**：安装失败、构建失败、安全漏洞、破坏性回归
- **P1**：影响主要流程的缺陷或缺失能力
- **P2**：体验改进、文档补充、非阻塞问题
- **P3**：想法与长期优化

## 4. 全流程

```text
Issue / 需求
  → 需求就绪（DoR）
  → 设计确认（API、token、状态矩阵）
  → 分支
  → 实现（registry/uiora 源码 + registry/items 声明）
  → 自检（npm run check / registry:build）
  → PR（文档改动在 uiora-web 同步开 PR）
  → Review
  → Squash Merge
  → 发布（CHANGELOG、同步站点）
  → 安装冒烟
```

## 5. 阶段规范

### 5.1 需求与 Issue

开工前必须能回答：

- 要解决的问题是什么，谁会遇到
- 验收标准是什么，如何验证
- 影响哪些组件、registry item 或文档页
- 是否涉及破坏性 API 变更
- 是否有未确定的设计决策

以上无法回答时，先讨论，不进入实现。较大的改动先在 issue 中对齐方案。

### 5.2 设计与决策

实现前先确定：

- 公开 API：属性名、默认值、受控/非受控、`asChild`
- 视觉：使用哪些 token，是否需要新 token
- 状态：默认、hover、focus-visible、active、disabled、loading、错误、空、长文本
- 可访问性：名称、键盘、焦点、屏幕阅读器、reduced motion
- 分发影响：`dependencies`、`registryDependencies`、`files`、`target`

涉及 token 重命名、组件删除、必填属性新增等破坏性变更时，在 issue 或 PR 中写明迁移方式。

### 5.3 分支

采用短生命周期的 trunk-based 流程：

- `main` 始终可发布，不设长期 `develop` 分支
- 一个分支只做一件事，合并后删除
- 分支命名：`feat/<name>`、`fix/<topic>`、`docs/<topic>`、`chore/<topic>`
- 合并前确保分支基于最新 `main`，冲突在本地解决

### 5.4 提交

使用 Conventional Commits，scope 优先使用组件名或模块名：

```text
feat(button): keep focus while loading
fix(registry): correct component target path
docs(theming): document accent hue override
chore(ci): run build on pull requests
```

常用类型：`feat`、`fix`、`docs`、`refactor`、`test`、`chore`、`perf`、`build`、`ci`、`revert`。

要求：

- 标题使用祈使句，说明做了什么，不写“update files”
- 一个提交表达一个逻辑变化，不混入格式化或无关重构
- 破坏性变更在提交正文写 `BREAKING CHANGE:` 并说明迁移方式

### 5.5 实现

- 先改 `registry/uiora/`，再更新 `registry/items/<kind>/<name>.ts`；需要同步文档时，在 uiora-web 更新 `content/props.ts`、`content/a11y.ts` 与 `components/site/examples.tsx`
- 组件源码只使用相对 import 与语义 token
- 不新增依赖；确需新增时在 PR 说明用途、体积与对安装产物的影响
- 不提交 `public/r`、`cache`
- 不顺手重构无关模块，不混入格式化改动

### 5.6 自检

提交 PR 前至少运行：

```bash
npm run check
npm run registry:build   # 涉及分发产物时
```

并手动确认（在 uiora-web 中）：

- 浅色与深色模式
- 390px 宽度
- 键盘 Tab 顺序与焦点环
- reduced motion
- disabled / loading / 错误 / 空 / 长文本

### 5.7 PR

PR 标题与最终 squash 提交一致。描述必须包含：

- 改了什么
- 为什么改
- 如何验证
- 界面改动的浅色与深色截图
- 依赖或破坏性变更说明

规模控制：一个 PR 只处理一个组件或一个关注点。diff 明显偏大时，说明原因或拆分。

草稿 PR 可用于提前获取反馈，但草稿状态不触发正式评审。

### 5.8 Review

评审重点按顺序：

1. 行为是否正确，边界与错误路径是否处理
2. API 是否与现有组件一致，是否引入不必要的复杂度
3. 可访问性：名称、键盘、焦点、reduced motion
4. token 使用：是否出现硬编码颜色、字号、动效
5. 分发：`files`、`target`、依赖是否完整
6. 文档：Props、可访问性、示例与代码字符串是否同步
7. 测试与 CI 是否通过

评审意见分阻塞与非阻塞。阻塞项必须解决；非阻塞建议可以另开 issue。

### 5.9 合并

- 使用 Squash Merge，一个 PR 对应一个提交
- 合并后删除分支
- `main` 必须保持绿色；合并后发现失败，优先回滚而不是在 `main` 上继续堆提交
- 不 force push `main`

## 6. 质量门禁

| 检查 | 状态 | 说明 |
| --- | --- | --- |
| `npm run typecheck` | 必须 | TypeScript strict |
| `npm run lint` | 必须 | Biome |
| `npm run check:registry` | 必须 | 文件、target、依赖、颜色、item 齐备 |
| `npm run check:install` | 必须 | 按单项及其递归依赖检查安装后的 import |
| `npm run registry:build`、`npm run preview:build`、`npm run check:artifacts` | 必须 | 检查注册清单、分发文件和预览的一致性 |
| 单元测试 | 计划 | 行为、受控/非受控、键盘 |
| 可访问性测试 | 计划 | axe 或等价检查 |
| 视觉回归 | 计划 | 浅色/深色 × 390/1280 |

[CI](../.github/workflows/ci.yml) 运行 `npm run check`，其中包含注册表和预览构建、公开产物校验。站点构建与文档校验由 uiora-web 的 CI 执行。

## 7. 发布

registry 采用滚动发布：`public/r/<name>.json` 永远指向最新内容，不设置版本号，也不生成版本目录。变更记录按日期归档到 `releases/<date>.json`。

发布步骤：

1. 确认 `main` 的 CI 全绿
2. 更新 `CHANGELOG.md` 与 `releases/<date>.json`
3. 运行 `npm run check` 与 `npm run registry:build`
4. 检查 `public/r/*.json` 的 item 数量与内容
5. 推送 `main`，记录本次发布的 commit SHA
6. 在 uiora-web 运行 `npm run generate:registry` 和 `npm run generate:docs`，用 `npm run check` 验证消费端生成物。
7. 在全新 Next.js 与 Vite 项目里各安装一次组件，确认真实安装路径
8. 发布说明引用 CHANGELOG

发布不使用 Git tag；追溯以 `releases/<date>.json` 与发布 commit SHA 为准。

### 回滚

- 线上或安装产物出问题时，先 `git revert` 对应提交，再走一次 patch 发布
- 不回退历史、不改写 `main`
- registry JSON 是构建产物，修复源码后重新构建即可，不手工编辑

### 热修复

- 从 `main` 开 `fix/<topic>`，走同样的 PR 与检查流程
- 严重问题可以先回滚恢复可用，再提交修复
- 安全问题的报告与披露遵循 [SECURITY.md](../SECURITY.md)

## 8. 文档同步矩阵

| 改动 | registry | props | a11y | examples | 文档页 | CHANGELOG |
| --- | --- | --- | --- | --- | --- | --- |
| 新组件 | 必须 | 必须 | 必须 | 必须 | 组件页自动生成 | 必须 |
| 新增/修改属性 | 说明 | 必须 | 视情况 | 通常需要 | 视情况 | 必须 |
| 仅样式修复 | — | — | — | — | — | patch 条目 |
| token 变更 | 说明 | — | — | — | 主题页 | 必须，破坏性需迁移说明 |
| 安装方式变化 | — | — | — | — | 安装页 | 必须 |

## 9. 完成定义（DoD）

一个改动只有满足以下条件才算完成：

- [ ] `npm run check` 通过，涉及分发时 `npm run registry:build` 通过
- [ ] registry 声明、文件清单与依赖一致
- [ ] uiora-web 的 Props、可访问性与示例已同步（需要时）
- [ ] 浅色、深色、390px、键盘、reduced motion 已验证（在 uiora-web 中）
- [ ] 没有提交生成物或本地产物
- [ ] 新增依赖有明确理由，并更新 registry 的 `dependencies`
- [ ] CHANGELOG 已按需更新
- [ ] PR 描述完整，界面改动附截图

## 10. 异常处理

| 情况 | 处理 |
| --- | --- |
| CI 偶发失败 | 重跑一次；仍失败则定位根因，不通过关闭检查绕过 |
| 依赖漏洞 | 评估影响范围，升级或替换；必要时发 patch |
| 破坏性变更 | 在 PR 中标注 `BREAKING CHANGE`，更新 CHANGELOG 与迁移说明 |
| 线上构建失败 | 先回滚，再修复；不在失败状态下继续合并 |
| 文档与实现不一致 | 以 CLAUDE.md 的规范为准，先修文档或代码中的错误一方，再合并 |

## 11. 流程落地状态

已具备：

- `main` 主分支与 GitHub 远程
- CI：`npm run check` + `npm run registry:build`，`main` 已开启分支保护与必需状态检查
- Issue / PR 模板、行为准则、安全政策、CHANGELOG
- registry 与安装冒烟脚本
- 与文档站分仓：本仓库只分发组件源码与注册表，站点在 uiora-web

待补齐：

- 单元测试、可访问性测试与视觉回归
- 发布自动化（changesets 或 release-please）
- 依赖更新自动化（Dependabot / Renovate）
- 文档站的正式部署地址与发布后冒烟（属 uiora-web）

## 12. 附：速查

分支：

```text
feat/<component>   新组件或新能力
fix/<topic>        缺陷修复
docs/<topic>       文档
chore/<topic>      工具链与杂项
```

提交：

```text
feat(button): keep focus while loading
fix(registry): correct component target path
docs(theming): document accent hue override
```

合并前：

```bash
npm run check
npm run registry:build
```
