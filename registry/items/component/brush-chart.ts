import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Brush Chart",
  description:
    "Brush chart: a line over time with an overview strip whose window pans and resizes, annotated events, a mean line for wide windows, and full keyboard control.",
  descriptionZh:
    "区间刷选图：时间折线配概览条，窗口可平移与缩放，支持事件注释，宽区间显示均值线，并提供完整键盘操作。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Exploring a long series where people need to zoom into a window and read the selected dates. Use `line-chart` when the whole range fits and no window selection is needed.",
  whenToUseZh:
    "探索长时间序列，需要缩放到某个窗口并读日期范围。整段能放下、不需要选窗时用 line-chart。",
} satisfies ComponentDefinition;
