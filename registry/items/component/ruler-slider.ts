import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Ruler Slider",
  description:
    "Single-value slider where the ruler moves under a fixed pointer, with inertia, snapping, and a large rolling readout.",
  descriptionZh:
    "刻度尺在固定指针下滑动的单值滑块，带惯性、吸附与大号滚动读数。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Values that need precision to a single tick, such as height, duration, or amounts, where the readout itself is important. Use `slider` for coarse adjustment; use `lens-range` for ranges.",
  whenToUseZh:
    "身高、时长、额度等需要精细到单个刻度的取值，读数本身就是重要信息。粗略调节用 slider；区间用 lens-range。",
} satisfies ComponentDefinition;
