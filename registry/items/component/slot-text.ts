import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Slot Text",
  description:
    "Text and numbers that spin into their new value on staggered slot machine reels.",
  descriptionZh:
    "文字与数字像老虎机滚轮一样依次滚动到新值。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "Prices, stats and launch moments where a number or short label changes and deserves a beat. Use `animated-counter` for a figure that rolls when scrolled into view; use plain text when nothing changes.",
  whenToUseZh:
    "价格、统计与发布时刻，数值或短标签变化时值得给一拍。进入视口才滚动的数字用 animated-counter；内容不变时用普通文本。",
} satisfies ComponentDefinition;
