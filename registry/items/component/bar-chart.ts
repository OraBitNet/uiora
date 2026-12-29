import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Bar Chart",
  description:
    "Bar chart: rounded columns with an average reference line, a headline total that swaps to the hovered column, keyboard traversal, and a hidden data table.",
  descriptionZh:
    "柱状图：圆角柱体配均值参考线，头条合计会切换为当前柱的读数，支持键盘遍历，并附带隐藏数据表。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Period totals where each bucket is a whole unit, such as daily active minutes. Use `line-chart` for continuous change across many points; use `split-bar` for the composition of a single total.",
  whenToUseZh:
    "每个分桶都是完整单位的周期汇总，例如每日活跃分钟数。连续变化用 line-chart；单个总量的构成用 split-bar。",
} satisfies ComponentDefinition;
