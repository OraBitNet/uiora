import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Activity Heatmap",
  description:
    "Activity heatmap: a year of daily activity as a weekday grid, with month labels, an intensity legend, hover details, and date selection.",
  descriptionZh:
    "活动热力图：以星期网格呈现全年每日活动，带月份标签、强度图例、悬停详情与日期选择。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Daily contribution or activity across a long range, where streaks and gaps are the story. Use `bar-chart` when a short period needs exact values.",
  whenToUseZh:
    "较长时间里的每日贡献或活动，连续记录与空档本身就是信息。短周期需要精确数值时用 bar-chart。",
} satisfies ComponentDefinition;
