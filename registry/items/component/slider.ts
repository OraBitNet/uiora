import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Slider",
  description:
    "Drag along a track to pick a value or range, with the thumb following the pointer, bouncing at bounds, and a rolling number bubble while dragging.",
  descriptionZh:
    "拖动滑块选择单个数值或区间，滑钮跟手、越界回弹，拖动时浮出滚动数字气泡。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Scenarios that need one or a pair of values such as volume, brightness, or filter thresholds, where the process of picking should be perceptible. Use `number-field` when users enter precise values; use `segmented-control` for a few discrete options.",
  whenToUseZh:
    "音量、亮度、筛选阈值等需要一个或一对数值的场景，取值过程本身需要可感知。精确数值由用户输入时用 number-field；离散的少量选项用 segmented-control。",
} satisfies ComponentDefinition;
