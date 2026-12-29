import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Sankey Flow",
  description:
    "Sankey flow: staged movement as weighted ribbons, with node and link isolation, drifting particles, value readouts, direction-aware layout, and full keyboard navigation.",
  descriptionZh:
    "桑基图：以带权重的带状连廊呈现阶段流动，节点与连线可隔离，粒子漂移，显示数值读数，按方向布局，并提供完整键盘导航。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/chart-primitives", "@uiora/cx"],
  whenToUse:
    "Movement through ordered stages that can branch and merge, such as a signup journey or budget flow. Use `funnel-chart` for a single narrowing path; use `chord-diagram` for bidirectional relationships without stages.",
  whenToUseZh:
    "经过有序阶段且会分叉、合流的流动，例如注册旅程或预算流向。单一收窄路径用 funnel-chart；没有阶段的双向关系用 chord-diagram。",
} satisfies ComponentDefinition;
