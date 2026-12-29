import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Waffle Chart",
  description:
    "Waffle chart: a square grid where each cell is an equal share of the total, with a category legend, keyboard traversal, and a hovered share readout.",
  descriptionZh:
    "华夫图：方格网格中每格代表总量的等份，配分类图例、键盘遍历与悬停份额读数。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Part-to-whole with countable units, such as a ten by ten grid of one hundred. Use `donut-chart` for proportional composition with fewer categories.",
  whenToUseZh:
    "以可数单位表达部分与整体，例如 10×10 的百分格。分类更少、只看比例时用 donut-chart。",
} satisfies ComponentDefinition;
