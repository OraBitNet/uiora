import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Infinite Moodboard",
  description:
    "An endless board of photos you can throw around with momentum, where a click grows any photo to fill the frame.",
  descriptionZh:
    "可以带惯性甩动的无限照片板，点击任意照片会从原位放大并铺满画框。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Inspiration boards, portfolios, and brand galleries meant to be explored rather than counted. Use `carousel` when the order matters and a plain grid when the wheel must scroll the page.",
  whenToUseZh:
    "以探索为主、不需要计数的灵感板、作品集与品牌图库。顺序重要时用 carousel；滚轮必须用于页面滚动时用普通网格。",
} satisfies ComponentDefinition;
