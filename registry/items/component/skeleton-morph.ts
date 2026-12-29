import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Skeleton Morph",
  description:
    "Measured placeholders resolve into their content in reading order while the surrounding layout resizes.",
  descriptionZh:
    "骨架按阅读顺序伸展至内容实测尺寸并淡出，外框高度随之过渡。",
  status: "stable",
  preview: { strategy: "inline" },
  dependencies: ["motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Load a multi-part card with a known layout. Use skeleton for a simple placeholder and progress for a measured task.",
  whenToUseZh:
    "适合布局已知、内容分块加载的卡片。简单占位用 skeleton，确定进度用 progress。",
} satisfies ComponentDefinition;
