import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Window Range",
  description:
    "Time window over an area chart: drag either end to zoom, drag the middle to pan, fling for inertial glide, with date readouts rolling.",
  descriptionZh:
    "面积图上的时间窗口：拖动两端缩放、拖动中间平移、甩动后惯性滑行，日期读数滚动更新。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Selecting a time window in analytics reports while seeing the data shape. Use the date picker to pick exact dates from a calendar; use `slider` when there is no data curve to show.",
  whenToUseZh:
    "分析报表里选择时间窗口，同时需要看到数据形状的场景。按日历挑选精确日期用日期选择器；没有数据曲线可展示时用 slider。",
} satisfies ComponentDefinition;
