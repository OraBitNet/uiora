import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Chord Diagram",
  description:
    "Chord diagram: directed flows between groups as ribbons around a ring, with hover isolation, keyboard group selection, value tooltips, and a readable legend.",
  descriptionZh:
    "弦图：组与组之间的有向流量以环绕圆环的带状连廊呈现，悬停隔离关系，键盘选择分组，显示数值提示与可读图例。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/chart-primitives", "@uiora/cx"],
  whenToUse:
    "Pairwise exchange between a small set of groups, such as handoffs or trade, where both directions of each relationship matter. Use `sankey-flow` when movement has ordered stages; use `donut-chart` for plain composition.",
  whenToUseZh:
    "少量分组之间的两两交换，例如交接或贸易，并且每个关系的两个方向都重要。流动有明确先后阶段时用 sankey-flow；普通构成用 donut-chart。",
} satisfies ComponentDefinition;
