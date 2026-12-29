import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Image Trail",
  description:
    "Moving the pointer leaves a curated trail of photos that pop in, lean, and fade away.",
  descriptionZh:
    "指针移动时留下一串精心排序的照片，照片弹入、倾斜并逐渐淡出。",
  preview: { strategy: "isolated" },
  dependencies: ["motion"],
  registryDependencies: ["@uiora/cx"],
  whenToUse:
    "A portfolio, travel, or studio hero where photos are the story and the first pointer move should surprise. Use `cover-flow` or a grid when every photo must be inspected.",
  whenToUseZh:
    "作品集、旅行或工作室首屏，照片就是叙事且第一次移动指针就应带来惊喜时使用。每张照片都需要仔细查看时用 cover-flow 或网格。",
} satisfies ComponentDefinition;
