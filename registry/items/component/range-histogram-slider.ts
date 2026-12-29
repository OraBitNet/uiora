import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Range Histogram Slider",
  description:
    "Price range slider layered over a data histogram, with bars inside the range highlighted and release snapping to bar edges.",
  descriptionZh:
    "叠在数据直方图上的价格区间滑块，区间内的柱子高亮，松手落在柱体边缘。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Range filtering with real distribution data such as price or area, where users need to see where the data clusters. Use `slider` without distribution data; use `window-range` for time windows.",
  whenToUseZh:
    "价格、面积等有真实分布数据的区间筛选，用户需要看到数据集中在哪。没有分布数据时用 slider；时间窗口用 window-range。",
} satisfies ComponentDefinition;
