import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Race Bar Chart",
  description:
    "Race bar chart: a ranking that changes over time, with bars overtaking on springs, rolling values, direct labels, play and scrub controls, and keyboard frame stepping.",
  descriptionZh:
    "竞速条形图：随时间变化的排名，条形以弹簧相互超越，数值滚动，直接标签，播放与拖动时间轴，键盘逐帧查看。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/chart-primitives", "@uiora/cx"],
  whenToUse:
    "Rank order changes across several periods and the overtakes are the story. Use `slope-chart` for exactly two moments; use `bar-chart` when order does not change.",
  whenToUseZh:
    "多个周期里名次不断变化，并且超越过程本身就是重点。只看两个时点用 slope-chart；顺序不变时用 bar-chart。",
} satisfies ComponentDefinition;
