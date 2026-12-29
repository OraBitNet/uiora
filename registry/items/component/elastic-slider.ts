import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Elastic Slider",
  description:
    "Single-value slider whose track stretches like rubber past its bounds and springs back on release, with detents and a swinging value label.",
  descriptionZh:
    "越界时轨道像橡胶一样被拉长、松手回弹的单值滑块，带卡点与摆动的数值标签。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Single-value adjustment in settings panels where the feel should be the focus. Use `slider` when a range, tick labels, or tighter form density is needed; use `ruler-slider` for fine values along a scale.",
  whenToUseZh:
    "设置面板里希望手感成为主角的单值调节。需要区间、刻度标签或表单密度更高时用 slider；以刻度尺为主的精细取值用 ruler-slider。",
} satisfies ComponentDefinition;
