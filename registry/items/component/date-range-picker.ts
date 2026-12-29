import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Date Range Picker",
  description:
    "Range picker whose trigger expands into a two-month panel, with preset shortcuts and a stretched range highlight.",
  descriptionZh:
    "从触发器展开成双月面板的区间选择器，带预设快捷项与拉伸的区间高亮。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  sharedFiles: ["use-today.ts"],
  whenToUse:
    "Start and end dates in reports, filters, or booking. Use `date-picker` for a single day; use `calendar` when an inline persistent month view is needed.",
  whenToUseZh:
    "报表、筛选、预订里的起止日期。只选单日用 date-picker；需要内联常驻月历时用 calendar。",
} satisfies ComponentDefinition;
