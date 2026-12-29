import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Sheet Stack",
  description:
    "Nested draggable sheets with depth, focus restoration and responsive dialog presentation.",
  descriptionZh:
    "可逐层下钻和拖动返回的面板栈，自动适配底部面板和居中对话框。",
  status: "stable",
  preview: { strategy: "inline" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Drill into a short sequence of related settings while retaining context. Use bottom-sheet for a single level.",
  whenToUseZh:
    "适合在一组相关设置中逐层深入并保留上层状态。单层移动面板用 bottom-sheet。",
} satisfies ComponentDefinition;
