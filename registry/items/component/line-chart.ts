import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Line Chart",
  description:
    "Line chart: smooth or straight series with an optional area fill, a synced readout column, a draggable crosshair, keyboard stepping, and a legend that toggles series.",
  descriptionZh:
    "折线图：平滑或直线序列，可选的面积填充，右侧同步读数栏，可拖动的十字线，键盘逐点浏览，图例可切换序列显隐。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Comparing one to four series over ordered time, where the shape of change matters more than individual values. Use `bar-chart` for discrete period totals; use `sparkline` when there is no room for axes or labels.",
  whenToUseZh:
    "按时间比较一到四个序列，关注变化趋势而非单点数值。按周期汇总用 bar-chart；没有轴与标签空间时用 sparkline。",
} satisfies ComponentDefinition;
