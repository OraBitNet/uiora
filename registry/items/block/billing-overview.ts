import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Billing Overview",
  description:
    "A billing page with the current plan, usage meters, payment method, invoice history, and a plan picker that quotes proration before confirming.",
  descriptionZh:
    "账单页：当前套餐、用量计量、支付方式、发票历史，以及确认前计算按比例费用的套餐选择器。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: [
    "@uiora/animated-counter",
    "@uiora/avatar",
    "@uiora/badge",
    "@uiora/button",
    "@uiora/input",
    "@uiora/segmented-control",
  ],
  whenToUse:
    "A subscription billing page that combines plan, usage, payment method, and invoices. Use `usage-billing` when metered usage and spend alerts are the main story; use `spend-alert` for a single threshold rule.",
  whenToUseZh:
    "把套餐、用量、支付方式与发票合在一起的订阅账单页。计量用量与支出告警是重点时用 usage-billing；单个阈值规则用 spend-alert。",
} satisfies BlockDefinition;
