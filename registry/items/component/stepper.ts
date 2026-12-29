import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Stepper",
  description:
    "Multi-step flow indicator: the current step enlarges, completed steps check off, connector lines fill with progress, and horizontal, vertical, and jump-back modes are supported.",
  descriptionZh:
    "多步流程指示器：当前步放大、完成步打勾、连接线随进度填充，支持横向与纵向以及回跳。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Sign-up, checkout, or wizard flows with a clear order that allow reviewing and jumping back to completed steps. Use `progress` to only show an overall percentage; use `accordion` for expandable sectioned content; use `tabs` for peer view switching.",
  whenToUseZh:
    "顺序明确的注册、结账或向导，且允许查看与回跳已完成步骤。只需展示整体百分比的用 progress；可展开阅读的分段内容用 accordion；对等视图切换用 tabs。",
} satisfies ComponentDefinition;
