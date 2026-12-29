import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Realtime Stream",
  description:
    "Realtime stream: a live line that rolls with incoming readings, pauses for inspection, marks anomalies, keeps a fixed time window, and supports keyboard point reading.",
  descriptionZh:
    "实时流：随新读数持续滚动的实时折线，悬停或聚焦时暂停检查，标记异常，保持固定时间窗口，并支持键盘逐点读数。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/chart-primitives", "@uiora/cx"],
  whenToUse:
    "A metric that arrives continuously and is read at a glance, such as latency or throughput. Use `line-chart` for historical data that does not stream; use `sparkline` when no axes or pause controls are needed.",
  whenToUseZh:
    "持续到达、只需要一眼读取的指标，例如延迟或吞吐。历史且非流式的数据用 line-chart；不需要坐标轴与暂停控件时用 sparkline。",
} satisfies ComponentDefinition;
