# 组件质量审计清单

这是一份工作单，不是规范。审计只**记录**发现，不改 `registry/` 里的组件源码；站点示例（uiora-web 的 `components/site/examples/**`）可以顺手调整。

> 本表是 2026-12-10 的审计基线，覆盖当时的 101 项。之后 registry 已扩展到 154 项（131 个 UI 组件 + 19 个区块 + 4 个基础条目）；新增条目按同一分级标准滚动补审，实际范围以 `registry/registry.ts` 为准。

两个容易混淆的概念：

- **审计优先级 P0/P1/P2**（本文）：决定"先查谁"，按使用频率与故障传播面排序。
- **缺陷严重度 P0/P1/P2**（见 [`development-workflow.md`](./development-workflow.md#3-工作项类型与优先级)）：决定"发现问题后怎么处理"，按影响范围排序。

两者独立：P0 组件里的小问题可能是 P2 缺陷；P2 组件里的安装失败仍然是 P0 缺陷。

## 1. 范围与基准

| 项 | 内容 |
| --- | --- |
| 范围 | `registry.ts` 基线 101 项（2026-12-10），含 `foundation`、`cx`、`motion-tokens` 三个基础项 |
| 基准 | `CLAUDE.md`：只用语义 token、相对 import、焦点可见、reduced motion、深色与 390px |
| 环境 | uiora-web `npm run dev`，逐个访问 `/components/<name>`；截图 1280×900 与 390×844，light / dark 各一份 |
| 不做 | 视觉回归基线、axe 自动化（两者都在 `development-workflow.md` §6 的计划项里）；单人审计不下"全部通过"的结论，只记"已查 / 有发现" |
| 产出 | 本文 §10 的发现表；每条发现附复现步骤与证据（截图、DOM 片段或录屏） |

## 2. 分级标准

| 级别 | 含义 | 判据 |
| --- | --- | --- |
| P0 | 每次发布前都必须过一遍 | 基础层，或被绝大多数界面直接使用的核心控件；坏掉的传播面最大 |
| P1 | 常用但不在骨架上 | 特定场景反复出现，坏了会卡住一条完整流程 |
| P2 | 专项或演示型 | 使用频率低、形态特殊，按用户反馈驱动 |

分级只看"用得多不多、坏了传多远"，不看实现复杂度。复杂度高的组件如果没人用，也不进 P0。

## 3. 全量分组

### 3.1 P0（24 项）

| 组件 | 分类 | 为什么是 P0 |
| --- | --- | --- |
| foundation | 基础 | 所有 token、主题、焦点环的源头；它错，全部组件一起错 |
| cx | 基础 | 每个组件的 className 拼接依赖 |
| motion-tokens | 基础 | 按钮族与大部分动效组件的共享预设 |
| button | 按钮 | 一切动作的入口，几乎每个页面都有 |
| input | 文本输入 | 表单最基础的单行取值 |
| textarea | 文本输入 | 多行输入的标准控件 |
| password-field | 文本输入 | 登录与注册必经 |
| search-field | 文本输入 | 列表、导航、命令面板的入口 |
| select | 选择 | 下拉取值的默认方案 |
| checkbox | 开关 | 表单与列表选择的默认方案 |
| switch | 开关 | 设置项的事实标准 |
| radio-group | 开关 | 少量互斥选项的默认方案 |
| dropdown-menu | 菜单 | 行与卡片操作的标准载体 |
| dialog | 浮层 | 阻断式确认与表单的主容器 |
| popover | 浮层 | 轻量浮层的底座，被多个组件复用 |
| tooltip | 浮层 | 图标按钮的可读性依赖它 |
| alert | 消息 | 页面级提示与错误呈现 |
| toast | 消息 | 异步结果的主要反馈通道 |
| tabs | 导航 | 内容分区的默认结构 |
| card | 卡片 | 信息容器的事实标准 |
| badge | 头像 | 状态与计数的通用标记（分类挂在"头像"下） |
| avatar | 头像 | 身份呈现，加载失败也会被看到 |
| progress | 进度 | 长任务反馈 |
| skeleton | 进度 | 首屏与列表占位 |

### 3.2 P1（54 项）

- 按钮（9）：`action-button`、`split-button`、`button-group`、`floating-button-group`、`expanding-button-group`、`copy-button`、`confirm-morph`、`action-swap`、`icon-morph`
- 手势（3）：`hold-to-confirm`、`swipe-actions`、`reactions`
- 菜单（2）：`context-menu`、`user-menu`
- 文本输入（6）：`password-strength`、`expanding-search`、`inline-edit`、`number-field`、`money-input`、`phone-input`
- 选择（3）：`combobox`、`multi-select`、`chip-group`
- 开关（5）：`radio-cards`、`segmented-control`、`toggle-group`、`rating`、`billing-toggle`
- 滑块（1）：`slider`
- 选择器（3）：`calendar`、`date-picker`、`date-range-picker`
- 导航（2）：`breadcrumb`、`pagination`
- 展开（4）：`accordion`、`expandable-card`、`expandable-text`、`scroll-area`
- 浮层（5）：`drawer`、`bottom-sheet`、`hover-card`、`share-access`、`confirm-popover`
- 消息（4）：`toast-stack`、`announcement-bar`、`cookie-consent`、`undo-toast`
- 进度（3）：`stepper`、`countdown`、`usage-meter`
- 头像（2）：`avatar-group`、`kbd`
- 卡片（2）：`metric-card`、`empty-state`

### 3.3 P2（23 项）

- 文本输入（4）：`scrub-input`、`tag-input`、`mention-input`、`shortcut-recorder`
- 选择（1）：`morph-select`
- 滑块（5）：`elastic-slider`、`range-histogram-slider`、`ruler-slider`、`window-range`、`lens-range`
- 选择器（3）：`time-picker`、`color-picker`、`emoji-picker`
- 编辑（4）：`rich-text-editor`、`signature-pad`、`file-dropzone`、`avatar-upload`
- 导航（2）：`mega-menu-morph`、`toc-progress`
- 展开（1）：`resizable-panels`
- 进度（1）：`onboarding-checklist`
- 头像（1）：`presence-stack`
- 卡片（1）：`metric-ticker`

## 4. P0 状态矩阵

图例：

- **A**：可用脚本或静态规则判定存在性（token 使用、`:focus-visible` / `:disabled` / `prefers-reduced-motion` 或 `useReducedMotion` 分支、`files` 与依赖声明）。"存在"不等于"正确"，视觉正确性仍要人看。
- **M**：必须人工（浏览器交互、拖拽、键盘、截图对比）。
- **—**：该组件不涉及这个状态。

矩阵描述的是**要查什么**，不是当前结果；初始全部视为未验证。

| 组件 | 默认 | hover | focus | disabled | 加载 | 错误 | 空 | 长文本 | 深色 | 390px | 键盘 | 减动效 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| foundation | — | — | A | — | — | — | — | — | A | — | — | — |
| cx | — | — | — | — | — | — | — | — | — | — | — | — |
| motion-tokens | — | — | — | — | — | — | — | — | — | — | — | A |
| button | M | A | A | A | — | — | — | M | A | M | M | A |
| input | M | A | A | A | — | M | M | M | A | M | M | A |
| textarea | M | A | A | A | — | M | M | M | A | M | M | A |
| password-field | M | A | A | A | — | M | — | M | A | M | M | A |
| search-field | M | A | A | A | — | M | M | M | A | M | M | A |
| select | M | A | A | A | — | M | M | M | A | M | M | A |
| checkbox | M | A | A | A | — | M | M | M | A | M | M | A |
| switch | M | A | A | A | — | — | — | M | A | M | M | A |
| radio-group | M | A | A | A | — | M | — | M | A | M | M | A |
| dropdown-menu | M | A | A | — | — | — | M | M | A | M | M | A |
| dialog | M | — | A | — | — | — | — | M | A | M | M | A |
| popover | M | — | A | — | — | — | — | M | A | M | M | A |
| tooltip | M | A | A | — | — | — | — | M | A | M | M | A |
| alert | M | — | A | — | — | — | — | M | A | M | M | A |
| toast | M | — | A | — | — | — | — | M | A | M | M | A |
| tabs | M | A | A | A | — | — | M | M | A | M | M | A |
| card | M | A | A | — | — | — | — | M | A | M | M | A |
| badge | M | — | — | — | — | — | — | M | A | — | — | — |
| avatar | M | — | A | — | — | M | M | M | A | M | — | A |
| progress | M | — | — | — | — | — | M | — | A | M | — | A |
| skeleton | M | — | — | — | — | — | — | — | A | M | — | A |

## 5. P0 逐项检查要点

- **foundation**：深色下 surface / text / border / accent / danger 的成对对比度；accent 各色相下 focus ring 与背景的可辨识度（≥3:1）；`html[data-theme="dark"]` 与 `data-accent` 是否覆盖全部被引用的变量；390px 下基础字号与行高。
- **cx**：纯函数，只看参数顺序语义与假值过滤，没有视觉状态。
- **motion-tokens**：预设与 `useReducedMotion` 的配合是否一致（reduced 时是否回落到 0 时长），组件里有没有绕过预设的裸时长。
- **button**：每个变体的 disabled 可读性；长标签是否撑破容器；Space / Enter 是否只触发一次；loading 时焦点是否仍在按钮上。
- **input / textarea**：label 关联与 `aria-invalid` + 错误文案；字数统计的 0 与超限；iOS 上聚焦不缩放（16px）；长文本滚动与换行。
- **password-field**：显隐切换后焦点回到输入框；错误态；长密码与移动端键盘位置。
- **search-field**：清空按钮是否可键盘触达；空查询与无结果两种空态；Esc 是否清空。
- **select**：Radix 面板在 390px 的翻转与滚动；type-ahead；无可选项的空态；受控值同步。
- **checkbox / switch / radio-group**：Space 切换；checkbox 的 indeterminate；radio-group 组内方向键与 roving tabindex；整行 label 点击热区；长 label 折行。
- **dropdown-menu**：方向键 / Home / End / Esc / type-ahead；长菜单滚动；禁用项被跳过；390px 贴边不溢出。
- **dialog**：焦点陷阱、Esc 关闭、外部点击策略、关闭后焦点归还；390px 全高滚动与标题固定。
- **popover / tooltip**：碰撞翻转；tooltip 在键盘聚焦时可显示且可 Esc 关闭、不进 tab 顺序；长文案换行；触屏不常驻。
- **alert / toast**：长文案折行与关闭按钮名称；`role` / `aria-live` 合适；toast 在 390px 不遮挡主要操作；连续触发时的堆叠与替换。
- **tabs**：方向键切换、指示器与溢出滚动的对齐；无内容面板时的空态；长标签截断策略。
- **card / badge / avatar**：card 可点态与焦点环；badge 超长文本截断；avatar 图片加载失败的 fallback、无 `src` 时的首字母、各尺寸下的一致性。
- **progress / skeleton**：`aria-valuenow` 缺失时的 indeterminate 语义；0% 与 100%；skeleton 在 reduced motion 下从 shimmer 变静态。

## 6. 检查方法

| 层 | 手段 | 覆盖矩阵里的 |
| --- | --- | --- |
| 已具备 | `npm run check`（registry 声明、`files`、依赖、硬编码颜色/字号/时长）、`check:install` | 分发正确性 |
| 一次性脚本 | 在 `uiora/` 用 node 批量扫描各 item 文件里的 `:focus-visible`、`:disabled`、`prefers-reduced-motion` / `useReducedMotion`，只做存在性判定 | A 列 |
| 半自动 | uiora-web dev + Playwright：1280×900 与 390×844 × light/dark 四张截图，按组件归档后人工比对 | 默认、深色、390px |
| 人工 | 真实浏览器键盘操作、拖动/滑动、焦点顺序、屏幕阅读器抽查 | M 列 |

临时脚本不落进仓库：它和 `check:registry` 的职责重叠，审计结束后结论进本文即可。

## 7. 静态初筛结果（2026-12-10）

对基线中的 101 项文件逐个扫描，得到三点，用于校正矩阵里的默认假设：

1. **减动效**：98 项源码含 `prefers-reduced-motion` 或 `useReducedMotion`。缺的 3 项是 `foundation`、`cx`、`motion-tokens`——基础层自身不驱动动效，不构成缺陷；代价是"基础层没有全局减动效兜底"，减动效责任落在每个组件。
2. **焦点环**：`foundation.css` 用一条全局规则 `:where(a, button, input, select, textarea, summary, [tabindex]):focus-visible` 提供焦点环。62 个组件的样式文件里没有自己的 `:focus-visible`，属预期。于是 focus 列的查法改为：**自定义控件是否用被该选择器覆盖的原生元素或 `[tabindex]`**，而不是 `div` + `onClick`。
3. **disabled**：52 个组件的样式文件里没有 `:disabled` 相关规则，其中多数是纯展示组件（`progress`、`skeleton`、`card`、`badge`）。逐项判断"是否可能被禁用"：不可能的直接把 disabled 列当不适用跳过，避免把不适用记成缺陷。

## 8. 记录格式

每条发现一个二级标题，字段固定，便于后续批量转 issue：

```markdown
### [缺陷 P1] toast — 390px 下遮住底部主按钮

- 组件：toast（P0 审计项）
- 状态：390px / 深色
- 现象：连续两条 toast 时，第二条与底部固定操作条重叠，按钮不可点
- 复现：/components/toast，宽度 390，连点两次触发
- 判据：违反 CLAUDE.md "390px 与深色必须验证" + 可点击区域被遮挡
- 证据：390px-dark-toast-stack.png
- 建议：仅记录，修复另开 issue
```

严重度用 `development-workflow.md` 的定义；"审计项级别"写在组件后面，两者一起看才知道该不该在本轮处理。

## 9. 执行顺序

| 轮次 | 内容 | 产出 |
| --- | --- | --- |
| 0 | 静态初筛（已完成，见 §7） | 矩阵 A 列的默认假设 |
| 1 | P0 24 项 × 深色 + 390px 截图批扫 | 每项四张截图 + 首轮发现 |
| 2 | P0 24 项 × 键盘、焦点、减动效 | 焦点与键盘发现 |
| 3 | P1 54 项 × 深色 + 390px 快扫，异常即升级 | P1 发现，问题多的升到 P0 复核 |
| 4 | P2 23 项按需（有用户反馈或改动时顺带） | 按需 |

进度只在本文件维护：

- [x] 第 0 轮 静态初筛
- [ ] 第 1 轮 P0 × 深色 + 390px
- [ ] 第 2 轮 P0 × 键盘 / 焦点 / 减动效
- [ ] 第 3 轮 P1 快扫
- [ ] 第 4 轮 P2 按需

## 10. 发现记录

| 日期 | 组件 | 审计级别 | 缺陷严重度 | 状态 | 现象 | 证据 |
| --- | --- | --- | --- | --- | --- | --- |
| — | — | — | — | — | 待开始 | — |

> 记录只描述问题与证据；修复在独立 issue / PR 里做，遵守 `development-workflow.md` 的提交与文档同步要求。
