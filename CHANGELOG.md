# Changelog

本文件记录所有值得注意的变更，按日期归档。项目采用滚动发布，不设版本号。

## 未发布

### Registry 与 MCP 接口迁移

- 注册声明迁入 `registry/items/<kind>/<name>.ts`，目录和文件名决定类型及安装名。`catalog.json` 删除 `category` 字段，客户端改读 `kind`。
- MCP 的 `list_components` 改用 `kind`，支持 `component`、`block`、`screen` 和 `ai`。主题词传给 `search_components` 的 `query`。基础条目支持精确查询与安装。
- 修复 `rich-text-editor`、`signature-pad`、`file-dropzone`、`avatar-upload`、`tabs`、`mega-menu-morph`、`toc-progress` 和 `settings-command` 缺少的 `@uiora/cx` 依赖。已安装且缺少 `lib/cx.ts` 的项目可运行 `npx shadcn@latest add @uiora/cx`。

### Changed

- 文档站、示例展示、Props 表、只读 MCP 与 Skill 包由 `uiora-web` 维护。组件 JSON、索引和预览由本仓库构建，发布到 `registry.orabit.net`。
- `package.json` 移除 `dev` / `build` / `start` 与 Next.js 依赖，运行时依赖降为 `devDependencies`（仅供 typecheck 与校验）
- `check:registry` 不再校验站点的 Props、可访问性与示例条目，改由 `uiora-web` 的 `check:content` 负责
- 新增 `types/css.d.ts`，让 registry 源码在没有 Next.js 类型注入时可独立 typecheck

## 2026-12-29

### Added

- 新增 10 个交互组件，包括 Photo Grid、Prize Wheel、Product Gallery、Referral Card、Sand Text、Share Sheet、Sheet Stack、Skeleton Morph、Slide to Confirm 和 Social Proof Toast。
- 每个组件均提供独立安装入口、交互演示、键盘操作与可访问性测试。

## 2026-12-24

### Added

- 十三个交互与动效组件：Action Morph、Activity Rings、Booking Pill、Branch Graph、Card Mirror Form、Card to Article、Celebrate Button、Code Magic Move、Control Center、Cover Flow、Cursor Trail Draw、Data Flow、Date Reel
- 对应预览演示与可复制完整示例，覆盖浅色、深色、390px、键盘与 reduced motion

### Added

- 十个按钮组件：Action Button、Split Button、Button Group、Floating Button Group、Expanding Button Group、Copy Button、Confirm Morph、Hold to Confirm、Action Swap、Icon Morph
- 两个手势组件：Swipe Actions、Reactions
- 共享 motion tokens 与 `motion` 动效依赖
- 文档站新增按钮与手势分类，以及十二组交互示例

### Changed

- 新增 `@radix-ui/react-popover` 依赖，Reactions 的回应面板使用它
- Hold to Confirm 从按钮归入手势分类
- 面板圆角 `--radius-panel` 从 26px 收紧到 20px，列表、菜单与文档面板同步变紧
- Button 升级为带按压弹簧、标签宽度形变与 loading 焦点保留的实现；primary 改为前景色填充，danger 改为描边
- 共享设计 token 对齐目标设计：字体栈、字号阶、间距阶、圆角、中性色、状态色、阴影、缓动与焦点环
- `foundation.css` 补充 duration / ease 动效 token 与 icon-morph 颜色 token

### Fixed

- Button 的 `asChild` 链接恢复与普通按钮一致的按压缩放

## 2026-12-23

### Changed

- 更新 8 个图表的布局、数据提示和键盘交互，统一桌面与触屏下的演示样式。
- Data Grid 支持自定义单元格渲染，修复编辑提交与取消行为。
- Cart Fly 和 Quantity Morph 更新加购、计数与移除反馈，演示同步商品明细与合计。

## 2026-12-07

### Added

- 八个基础组件：Button、Input、Switch、Badge、Card、Tabs、Select、Dialog
- `foundation.css` 语义 token：颜色、字体、间距、圆角、阴影、动效与焦点环
- 浅色/深色主题与八种强调色
- 基于 shadcn registry 的分发：动态 `/r/[name]` 与构建期 `public/r/*.json`
- 文档站：安装、设计 token、主题、可访问性、组件详情与示例
- `check:registry` 与 `check:install` 校验脚本
- Biome lint 与 GitHub Actions CI

### Changed

- Button 的 loading 状态改用 `aria-disabled`，提交过程中不再丢失键盘焦点

### Fixed

- 组件样式中的颜色混合从 `color-mix(in oklch, ...)` 改为 `in oklab`，避免生产构建偏色
- AccentPicker 使用 `fieldset` 替代 `div role="group"`，补齐语义
