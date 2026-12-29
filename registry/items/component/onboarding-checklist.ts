import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Onboarding Checklist",
  description:
    "Onboarding checklist: the ring and count update with each check, completed items strike through and fold into a collapsible completed row, and the flow advances to the next step automatically.",
  descriptionZh:
    "新手引导清单：圆环与计数随每项勾选更新，完成项划掉后折入可再次展开的已完成行，并自动推进到下一步。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "One-time setup of three to eight steps for a new account or workspace, with loose ordering between steps. Use `stepper` for strictly ordered form flows; use `progress` for overall tasks with percentages; use `toast` or `alert` for a single guidance hint.",
  whenToUseZh:
    "新账号或新工作区三到八步的一次性设置，步骤之间顺序宽松。顺序严格的表单流程用 stepper；带百分比的整体任务用 progress；单条引导提示用 toast 或 alert。",
} satisfies ComponentDefinition;
