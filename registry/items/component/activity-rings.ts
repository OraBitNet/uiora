import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Activity Rings",
  description:
    "Daily goals as concentric tick rings that sweep, count up, and trace a second lap past 100%.",
  descriptionZh:
    "每日目标以同心刻度环呈现，扫过、计数，并在超过 100% 后沿内缘再走一圈。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "Daily goals that fill up and can be exceeded, such as move, exercise, and stand, or habit dashboards with a week picker. Use `progress` or `gauge` for a single value and `activity-heatmap` for streaks across many weeks.",
  whenToUseZh:
    "会填满且可以超额完成的每日目标，如活动、锻炼与站立，或带周选择器的习惯面板。单个数值用 progress 或 gauge；跨多周的连续记录用 activity-heatmap。",
} satisfies ComponentDefinition;
