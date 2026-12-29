import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Treemap",
  description:
    "Treemap: nested rectangles sized by value, with a breadcrumb, drill-down by click or keyboard, and an optional color metric.",
  descriptionZh:
    "树图：按数值缩放的嵌套矩形，带面包屑，点击或键盘下钻，可选着色指标。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Hierarchical composition where area should track value across many items. Use `donut-chart` for a flat handful of categories.",
  whenToUseZh:
    "层级构成，面积需要对应众多项目的数值。扁平且分类很少时用 donut-chart。",
} satisfies ComponentDefinition;
