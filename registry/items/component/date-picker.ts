import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Date Picker",
  description:
    "Field-style date selection that expands into a month calendar, with date readouts rolling segment by segment.",
  descriptionZh:
    "字段样式的日期选择：展开月历，日期读数逐段滚动。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/calendar"],
  whenToUse:
    "Start or due dates in forms that need localized formats and optional range limits. Use `calendar` when the whole month should stay visible; use `date-range-picker` for a start and end range.",
  whenToUseZh:
    "表单里的开始日期、截止日期，需要本地化格式与可选范围限制。需要常驻整月用 calendar；起止区间用 date-range-picker。",
} satisfies ComponentDefinition;
