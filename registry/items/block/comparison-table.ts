import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Comparison Table",
  description:
    "A responsive comparison table that pins a highlighted column, collapses to a stacked layout when narrow, and lets the reader pick which columns to show.",
  descriptionZh:
    "响应式对比表格：高亮列固定、变窄时折叠为堆叠布局，并允许读者选择显示哪些列。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/button", "@uiora/motion-tokens"],
  whenToUse:
    "Comparing several products, plans, or competitors across many attributes. Use `plan-comparison` for two tiers with prices and `data-table` for sortable records.",
  whenToUseZh:
    "在多个属性上比较若干产品、套餐或竞品。两个带价格的套餐用 plan-comparison；可排序记录用 data-table。",
} satisfies BlockDefinition;
