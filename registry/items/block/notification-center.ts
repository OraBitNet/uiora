import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Notification Center",
  description:
    "A bell-triggered notification popover with unread state, expandable rows, and bulk actions.",
  descriptionZh:
    "铃铛触发的通知浮层，带未读状态、可展开行与批量操作。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["@radix-ui/react-popover", "motion", "lucide-react"],
  registryDependencies: ["@uiora/avatar", "@uiora/motion-tokens"],
  whenToUse:
    "A persistent inbox of product updates behind a header bell, with read state and dismissal. Use toast-stack for transient messages and inbox-triage for a full-page inbox.",
  whenToUseZh:
    "顶栏铃铛后的持久产品更新收件箱，需要有已读与忽略状态。短暂消息用 toast-stack；整页收件箱用 inbox-triage。",
} satisfies BlockDefinition;
