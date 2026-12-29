import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Morph Loader",
  description:
    "A compact SVG loader whose four strokes morph between shapes and fold into a check or cross when work finishes.",
  descriptionZh:
    "紧凑的 SVG 加载器，四条笔画可在不同形态间连续变形，并在结束时折叠成勾或叉。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "An upload, sync, or short task that needs a compact animated status and an inline success or failure result. Use `progress` when exact completion matters and `skeleton` for content placeholders.",
  whenToUseZh:
    "上传、同步或短任务需要紧凑动态状态与原位成功或失败结果时使用。需要精确完成度用 progress；内容占位用 skeleton。",
} satisfies ComponentDefinition;
