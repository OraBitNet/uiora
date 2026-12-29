import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Lens Range",
  description:
    "Dual-thumb range over dense ticks where ticks near a thumb magnify like a dock, presets form magnetic detents, and bubbles merge when they meet.",
  descriptionZh:
    "细密刻度组成的双滑钮区间，滑钮附近的刻度像 dock 一样放大，预设值形成磁吸卡点，气泡在相遇时合并。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Ranges such as salary or budget that must align with a few reference values. Use `slider` for ordinary single values or form-dense ranges; use `ruler-slider` for precise single values along a ruler.",
  whenToUseZh:
    "薪资、预算等区间需要与几个参考值对齐时。普通单值或表单密度高的区间用 slider；沿刻度尺精确取单值用 ruler-slider。",
} satisfies ComponentDefinition;
