import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Dot Matrix Loader",
  description:
    "Dot grid loaders that play a pattern while waiting, fill in their own order as progress arrives, and resolve into a check or cross drawn in dots.",
  descriptionZh:
    "点阵加载器：等待时播放图案，收到进度后按图案自身顺序填充，结束时用点阵画出勾或叉。",
  preview: { strategy: "isolated" },
  dependencies: ["motion"],
  registryDependencies: ["@uiora/cx"],
  whenToUse:
    "A compact loading state on an upload, export, sync, or device card where a generic spinner feels flat and the result should land in place. Use `progress` for a plain bar and `skeleton` for content placeholders.",
  whenToUseZh:
    "上传、导出、同步或设备卡片上的紧凑加载状态，通用转圈显得平淡且结果需要原地落位时使用。普通进度条用 progress；内容占位用 skeleton。",
} satisfies ComponentDefinition;
