import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Gauge",
  description:
    "Gauge: a 270 degree arc that fills to the current value, with threshold bands, a rolling center percentage, and a range label.",
  descriptionZh:
    "仪表盘：270° 圆弧填充到当前值，带阈值色带、中心滚动百分比与区间标签。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "A single bounded reading against a known maximum, such as disk usage or a health score. Use `progress` for task completion; use `metric-card` when no range is defined.",
  whenToUseZh:
    "单个有界读数与已知上限比较，例如磁盘占用或健康分。任务进度用 progress；没有区间定义时用 metric-card。",
} satisfies ComponentDefinition;
