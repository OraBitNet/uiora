import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Streamgraph",
  description:
    "Streamgraph: layered flowing bands with direct labels, a centered stack offset, and a legend that isolates a series.",
  descriptionZh:
    "流图：分层的流动色带，层内直接标签，堆叠居中，图例可隔离单个序列。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "How several categories rise and fall together across many periods, where the overall silhouette matters. Use `line-chart` when exact values at each date need to be compared.",
  whenToUseZh:
    "多个分类在较长时间里共同起伏，整体轮廓比单点数值更重要。需要逐日比较精确值用 line-chart。",
} satisfies ComponentDefinition;
