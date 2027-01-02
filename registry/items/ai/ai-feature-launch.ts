import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "AI Feature Launch",
  description:
    "An in-product AI feature tour with a looping time-driven demo, fixed-height steps, benefit rows, an admin-aware workspace switch, progress dots and launch actions.",
  descriptionZh:
    "产品内 AI 功能导览，包含时间驱动的循环演示、固定高度步骤、收益列表、权限感知的工作区开关、进度圆点和启用操作。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: [
    "@uiora/button",
    "@uiora/switch",
    "@uiora/text-shimmer",
  ],
  sharedFiles: ["ai-stream.tsx"],
  whenToUse:
    "Use when announcing an AI feature inside a dialog, popover or launch page, with a short visual tour and a workspace setting that may take time to save.",
  whenToUseZh:
    "需要在对话框、浮层或发布页中介绍 AI 功能，用简短演示说明能力，并允许管理员异步启用工作区设置时使用。",
} satisfies ComponentDefinition;
