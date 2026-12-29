import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Sunburst",
  description:
    "Sunburst: a hierarchy in concentric rings, with click or keyboard drill-down, arcs that swing to center the selected branch, breadcrumbs, and an accessible hierarchy table.",
  descriptionZh:
    "旭日图：以同心圆环呈现层级，点击或键盘下钻，选中分支时弧段旋转到中心，带面包屑与可访问的层级数据表。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/chart-primitives", "@uiora/cx"],
  whenToUse:
    "Exploring two or more levels of a hierarchy by share, such as cloud spend by service and account. Use `treemap` when rectangle area is easier to compare; use `donut-chart` for a flat set of categories.",
  whenToUseZh:
    "按份额探索两层以上的层级，例如按服务与账户查看云支出。矩形面积更易比较时用 treemap；扁平分类用 donut-chart。",
} satisfies ComponentDefinition;
