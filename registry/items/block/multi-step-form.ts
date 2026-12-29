import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Multi-step Form",
  description:
    "A guided form that presents one decision at a time with a progress list, Back and Continue actions, and a success state.",
  descriptionZh:
    "一次只呈现一个决定的引导表单，带进度列表、返回与继续操作以及成功状态。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Onboarding or intake flows split into a few short steps that need Back and Continue, progress, and a success state. Use `stepper` for only the progress indicator and `onboarding-checklist` for tasks done outside a form.",
  whenToUseZh:
    "拆成几个短步骤的引导或信息采集流程，需要返回、继续、进度与成功状态。只展示进度用 stepper；表单之外的任务用 onboarding-checklist。",
} satisfies BlockDefinition;
