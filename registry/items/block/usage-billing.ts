import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Usage & Billing",
  description:
    "A usage and billing page with a projected spend chart, service meters, alert editing, invoice downloads, and a prorated upgrade sheet.",
  descriptionZh:
    "用量与账单页：预测支出图、服务计量、告警编辑、发票下载与按比例计费的升级面板。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: [
    "@uiora/animated-counter",
    "@uiora/button",
    "@uiora/text-morph",
    "@uiora/motion-tokens",
  ],
  whenToUse:
    "A metered product's usage and billing page with a spend projection, service limits, alerts, invoices, and plan upgrades. Use `billing-overview` for a simpler subscription page; use `spend-alert` for one threshold rule.",
  whenToUseZh:
    "计量产品的用量与账单页，包含支出预测、服务限额、告警、发票与套餐升级。更简单的订阅页用 billing-overview；单条阈值规则用 spend-alert。",
} satisfies BlockDefinition;
