import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Time Picker",
  description:
    "List of times at fixed minute steps, with the time on the trigger rolling like a clock.",
  descriptionZh:
    "按固定分钟步长的时刻列表，触发器上的时间像时钟一样滚动。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Specific times within a day for meetings or reminders, stored as 24-hour HH:mm values. Use `date-picker` when a date is needed; use `input` when any time text is allowed.",
  whenToUseZh:
    "会议、提醒等一天内的具体时刻，值以 24 小时 HH:mm 保存。需要日期用 date-picker；允许任意时间输入时用 input。",
} satisfies ComponentDefinition;
