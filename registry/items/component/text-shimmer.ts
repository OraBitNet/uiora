import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Text Shimmer",
  description:
    "A calm light sweep across a short status line to show ongoing work, settling to solid when the work finishes.",
  descriptionZh:
    "在短状态行上扫过一道柔和光带表示进行中，结束时过渡为实色。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "AI thinking or loading labels such as Generating summary. Use `skeleton` for content placeholders and `progress` for measurable progress.",
  whenToUseZh:
    "AI 思考或加载标签，如 Generating summary。内容占位用 skeleton，可度量进度用 progress。",
} satisfies ComponentDefinition;
