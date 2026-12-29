import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Donut Chart",
  description:
    "Donut chart: a ring split into up to six segments plus Other, with a hover preview, a center share readout, and a legend that can toggle or pin segments.",
  descriptionZh:
    "环形图：最多六个分段加“其他”，悬停预览，中心显示份额读数，图例可切换显隐或固定分段。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "The composition of a total across a handful of categories. Use `waffle-chart` when countable units matter more than proportion; use `split-bar` when the total should read as one horizontal strip.",
  whenToUseZh:
    "少量分类构成一个总量的比例。关注可数的单位时用 waffle-chart；希望总量读起来是一条横条时用 split-bar。",
} satisfies ComponentDefinition;
