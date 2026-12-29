import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Split Bar",
  description:
    "Split bar: one full-width strip divided by segment, with hover expansion, inline or guided labels, a crossfading readout, and a legend that can switch segments off.",
  descriptionZh:
    "分段条：一条全宽横条按分段划分，悬停扩张，内嵌或引导标签，读数交叉淡入，图例可关闭分段。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/chart-primitives"],
  whenToUse:
    "The composition of one total where segments must stay comparable at a glance, such as a budget split. Use `donut-chart` when shape matters more than width.",
  whenToUseZh:
    "一个总量中各分段需要一眼可比，例如预算分配。更看重形状而非宽度时用 donut-chart。",
} satisfies ComponentDefinition;
