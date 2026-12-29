import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Billing Toggle",
  description:
    "Monthly and yearly period toggle where price digits roll to the new amount.",
  descriptionZh:
    "按月与按年的周期切换，价格数字滚动到新金额。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Billing period switching on pricing pages, scrolling in sync with prices. Use `switch` for binary settings unrelated to price; use `segmented-control` for more than two periods.",
  whenToUseZh:
    "定价页的计费周期切换，并与价格同步滚动。与价格无关的二元设置用 switch；多于两个周期用 segmented-control。",
} satisfies ComponentDefinition;
