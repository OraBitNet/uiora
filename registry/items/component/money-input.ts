import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Money Input",
  description:
    "Money input with live thousands separators, stable width, and rolling digits that outputs minor currency units.",
  descriptionZh:
    "金额输入：实时千分位、稳定宽度、滚动数字，输出最小货币单位。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Amounts typed by users for payment, transfer, or budget, especially when switching currency or adding quick amounts. Use `number-field` for non-currency numbers; use a slider to pick a price from a range.",
  whenToUseZh:
    "支付、转账、预算等由用户手输的金额，尤其需要切换币种或快捷加数。非货币数字用 number-field；从区间挑选价格用滑块。",
} satisfies ComponentDefinition;
