import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "In-view Title",
  description:
    "A section title that reveals itself once it scrolls into view, with word, line, blur, tracking, and wipe reveal styles.",
  descriptionZh:
    "滚动进入视口时自我揭示的区块标题，支持逐词、整行、模糊、字距与柔边擦除五种揭示样式。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Section headings that animate once as they scroll into view. Use `text-reveal` for above-the-fold hero copy and `text-shimmer` for status lines.",
  whenToUseZh:
    "滚动进入视口时播放一次的区块标题。首屏大标题用 text-reveal，状态行用 text-shimmer。",
} satisfies ComponentDefinition;
