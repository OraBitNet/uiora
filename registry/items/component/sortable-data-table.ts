import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Sortable Data Table",
  description:
    "Sortable table: header clicks sort with an arrow that rolls, rows glide to their new order, the count strip scrolls as selection changes, and rows fold into two lines on narrow screens.",
  descriptionZh:
    "可排序表格：点击表头排序，箭头滚动；行平滑滑到新顺序，选择数变化时计数条滚动；窄屏下每行折成两行。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Comparing records across a few columns, with sorting and optional multi-select, up to a few hundred rows. Use `tree-table` when rows nest into a hierarchy; pair a plain table with `pagination` when the set is too large for one screen.",
  whenToUseZh:
    "在少量列之间比较记录，需要排序与可选的多选，行数在几百以内。行有层级嵌套时用 tree-table；数据量一屏放不下时配合 pagination 使用普通表格。",
} satisfies ComponentDefinition;
