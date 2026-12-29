import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Ridgeline",
  description:
    "Ridgeline: overlapping density curves, one per category, that lift on hover with a median marker and a shared value axis.",
  descriptionZh:
    "山脊图：每个分类一条重叠的密度曲线，悬停时抬起并显示中位数标记，共用一条数值轴。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Comparing the distribution of many categories at once, such as latency by region. Use `bar-chart` when only the average or total matters.",
  whenToUseZh:
    "一次性比较多个分类的分布，例如各地区延迟。只关心均值或总量时用 bar-chart。",
} satisfies ComponentDefinition;
