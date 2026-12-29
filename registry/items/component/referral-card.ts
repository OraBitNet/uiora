import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Referral Card",
  description:
    "A referral program with link sharing, email invitations, conversion stages and milestone rewards.",
  descriptionZh:
    "邀请奖励卡，支持分享链接、批量邮件邀请、转化跟踪和里程碑奖励。",
  status: "stable",
  preview: { strategy: "inline" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: [
    "@uiora/cx",
    "@uiora/motion-tokens",
    "@uiora/copy-button",
    "@uiora/animated-counter",
  ],
  whenToUse:
    "Help members invite friends and track their credit. Use share-sheet for sharing a single document.",
  whenToUseZh:
    "适合用户邀请好友并跟踪转化和奖励。单个文件分享用 share-sheet。",
} satisfies ComponentDefinition;
