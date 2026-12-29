import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Social Proof Toast",
  description:
    "A timed stack of recent activity with verification labels, hover expansion and individual dismissal.",
  descriptionZh:
    "定时轮播近期活动的通知堆栈，支持认证标记、悬停展开和逐条关闭。",
  status: "stable",
  preview: { strategy: "inline" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Show recent customer activity on a landing page. Use toast-stack for application feedback.",
  whenToUseZh:
    "适合在落地页展示客户近期动态。应用操作反馈用 toast-stack。",
} satisfies ComponentDefinition;
