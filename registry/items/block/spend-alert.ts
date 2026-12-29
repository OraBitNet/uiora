import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Spend Alert",
  description:
    "A spend alert editor with a snapping threshold slider, period controls, budget input, email, Slack, and PagerDuty destinations, a hard stop, and a live message preview.",
  descriptionZh:
    "支出告警编辑器：可吸附的阈值滑杆、周期控制、预算输入、Email / Slack / PagerDuty 目标、硬性停止与实时消息预览。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/button", "@uiora/switch"],
  whenToUse:
    "A single spend threshold with notification destinations and an optional hard stop. Use `usage-billing` for the full usage and invoice picture; use `billing-overview` for subscription plans.",
  whenToUseZh:
    "带通知目标与可选硬性停止的单一支出阈值。完整用量与发票用 usage-billing；订阅套餐用 billing-overview。",
} satisfies BlockDefinition;
