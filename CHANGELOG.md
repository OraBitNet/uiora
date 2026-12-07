# Changelog

本文件记录所有值得注意的变更。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

## [0.1.0] - 2026-12-07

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
