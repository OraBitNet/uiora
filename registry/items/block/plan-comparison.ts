import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Plan Comparison",
  description:
    "Two plans side by side with a billing switch, an animated feature count, a differences-only filter, and a selected-plan highlight.",
  descriptionZh:
    "并排展示两个套餐，带计费周期切换、特性数量动画、仅看差异筛选与选中套餐高亮。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: [
    "@uiora/button",
    "@uiora/segmented-control",
    "@uiora/switch",
    "@uiora/motion-tokens",
  ],
  whenToUse:
    "A pricing page comparing a couple of tiers feature by feature, with a monthly or yearly switch. Use `comparison-table` when many columns compete and `billing-toggle` for a standalone period switch.",
  whenToUseZh:
    "逐项对比两三个套餐的定价页，带按月或按年切换。多列竞争时用 comparison-table；独立的周期切换用 billing-toggle。",
} satisfies BlockDefinition;
