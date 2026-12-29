import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Text Reveal",
  description:
    "Reveals a headline once on mount: each word rises out of its own clip and sharpens from a soft blur, in pure CSS on first paint.",
  descriptionZh:
    "标题挂载时逐词揭示的文本效果，每个词从裁剪区升起并由柔模糊变清晰，纯 CSS 在首帧即开始。",
  dependencies: [],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Above-the-fold hero headlines that animate on page load. For titles further down the page use `in-view-title`.",
  whenToUseZh:
    "首屏、随页面加载动画的标题。页面更下方的标题用 in-view-title。",
} satisfies ComponentDefinition;
