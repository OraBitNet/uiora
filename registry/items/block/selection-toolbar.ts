import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Selection Toolbar",
  description:
    "A floating bulk action bar with a rolling selection count, inline actions and a clear control.",
  descriptionZh:
    "带滚动计数、批量操作与清除按钮的悬浮选择工具条。",
  contract: "contracts/selection-toolbar.contract.json",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Bulk actions for checkbox-selectable tables and grids. Show it only while items are selected and place it near the collection, for example fixed at the bottom center.",
  whenToUseZh:
    "复选框可选的表格与网格的批量操作。仅在有选中项时显示，并靠近集合放置，例如固定在底部居中。",
} satisfies BlockDefinition;
