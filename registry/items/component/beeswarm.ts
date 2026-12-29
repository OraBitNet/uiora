import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Beeswarm",
  description:
    "Beeswarm plot: every item becomes a packed dot that flows to a new position when the metric or grouping changes, with brush selection, category visibility, keyboard traversal, and a hidden data table.",
  descriptionZh:
    "蜂群图：每个项目是一枚无重叠的圆点，切换指标或分组时流向下一个位置；支持刷选、分类显隐、键盘遍历与隐藏数据表。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/chart-primitives", "@uiora/cx"],
  whenToUse:
    "Seeing every observation in a distribution rather than only its summary, especially when categories and density both matter. Use `ridgeline` for many smooth distributions; use `bar-chart` when only totals matter.",
  whenToUseZh:
    "需要看到分布里的每一个观察值，而不只是汇总，尤其是分类与密度都重要时。多条平滑分布用 ridgeline；只关心总量时用 bar-chart。",
} satisfies ComponentDefinition;
