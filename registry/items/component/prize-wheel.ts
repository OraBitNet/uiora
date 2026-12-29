import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Prize Wheel",
  description:
    "A weighted prize wheel with flick and hold gestures, a ticking pointer and a copyable reward.",
  descriptionZh:
    "支持甩动和长按蓄力的加权抽奖转盘，带弹性指针和可复制的奖励码。",
  status: "stable",
  preview: { strategy: "inline" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens", "@uiora/copy-button"],
  whenToUse:
    "Reveal a promotional reward with a deliberate spin. Use a static card for an already known benefit.",
  whenToUseZh:
    "适合活动抽奖、邀请奖励揭晓。直接展示已有权益时用 card。",
} satisfies ComponentDefinition;
