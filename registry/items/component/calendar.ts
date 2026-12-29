import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Calendar",
  description:
    "Inline month calendar with arrow month switching, a sliding selection mark, and dates disabled by range and rules.",
  descriptionZh:
    "内联月历：箭头切换月份、滑动的选中标记，可按范围与规则禁用日期。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  sharedFiles: ["use-today.ts"],
  whenToUse:
    "Scenarios such as booking or scheduling that need the whole month visible at all times. Use `date-picker` to pick one date inside a popover; use `date-range-picker` for a start and end range.",
  whenToUseZh:
    "预订、排期等需要始终看到整月的场景。只在弹层里挑一个日期用 date-picker；要选起止区间用 date-range-picker。",
} satisfies ComponentDefinition;
