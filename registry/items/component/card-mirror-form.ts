import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Card Mirror Form",
  description:
    "Payment form that mirrors typing onto a realistic tilting card, flips for the security code, and wipes in each card brand.",
  descriptionZh:
    "支付表单：输入实时映射到可倾斜的拟真卡片，聚焦安全码时翻面，并按卡组织切换材质。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "A consumer checkout, subscription upgrade, or add-payment-method screen where a memorable, tactile card entry builds trust. Use hosted fields when PCI scope must stay off the page and `checkout-summary` for a full order review.",
  whenToUseZh:
    "消费级结账、订阅升级或添加支付方式页面，需要可记忆的触感式卡输入来建立信任。必须把 PCI 范围留在页面之外时用支付服务商的托管字段；完整订单复核对账用 checkout-summary。",
} satisfies ComponentDefinition;
