import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Celebrate Button",
  description:
    "Button that bursts confetti from its own edges on success while the label morphs to done.",
  descriptionZh:
    "成功时从按钮自身边缘喷出彩纸，同时标签形变为完成状态的按钮。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "A meaningful success such as publishing, sending, or completing a run where a short celebration is earned. Use `action-swap` for routine state changes and `confirm-morph` when the action needs confirmation first.",
  whenToUseZh:
    "发布、发送或完成一次运行等值得短暂庆祝的重要成功。日常状态切换用 action-swap；动作需要先确认时用 confirm-morph。",
} satisfies ComponentDefinition;
