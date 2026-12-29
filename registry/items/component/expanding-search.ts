import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Expanding Search",
  description:
    "Icon expands into a search box that shows grouped results, suggestions, and a sliding highlight below while typing.",
  descriptionZh:
    "图标展开成搜索框，输入时在下方展示分组结果、建议与滑动高亮。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Page headers or toolbars with tight space that still need result previews and quick jumps. Use `search-field` to filter the current list in place; use a command palette for cross-app command search.",
  whenToUseZh:
    "页头或工具栏空间紧张，但需要结果预览与快速跳转。就地过滤当前列表用 search-field；跨应用命令搜索用命令面板。",
} satisfies ComponentDefinition;
