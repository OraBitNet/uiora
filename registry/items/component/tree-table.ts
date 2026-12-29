import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Tree Table",
  description:
    "Tree table: expandable rows with per-level sorting, tri-state selection that cascades to children, lazy child loading with a retry row, a sticky header, and column priorities for narrow screens.",
  descriptionZh:
    "树形表格：可展开的行按层级排序，三态选择向下级联，子级懒加载失败可重试，表头固定，窄屏按优先级隐藏列。",
  dependencies: ["motion", "lucide-react", "@radix-ui/react-checkbox"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx", "@uiora/checkbox"],
  whenToUse:
    "Records that nest into a hierarchy and still need columns, such as folders with size and owner. Use `tree-view` when only names and nesting matter; use `sortable-data-table` when the list is flat.",
  whenToUseZh:
    "既有层级嵌套又需要列信息的记录，例如带大小与负责人的文件夹。只关心名称与层级时用 tree-view；列表是平面结构时用 sortable-data-table。",
} satisfies ComponentDefinition;
