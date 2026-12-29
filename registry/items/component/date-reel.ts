import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Date Reel",
  description:
    "3D wheel date and time picker with momentum scrolling, snapping, curved perspective, presets, and full keyboard support.",
  descriptionZh:
    "3D 滚轮日期时间选择器：惯性滚动、吸附、弯曲透视、预设与完整键盘支持。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "Scheduling a send, reminder, or post where a phone-style wheel is familiar and faster than a calendar grid, and birthdays far from today. Use `date-picker` or `date-range-picker` when a whole month or a range must be visible, and `time-picker` for a compact field in a dense form.",
  whenToUseZh:
    "安排发送、提醒或发布时，手机式滚轮比日历网格更熟悉也更快速；也适合与今天相距很远的生日。需要看到整月或选择范围时用 date-picker 或 date-range-picker；密集表单中的紧凑时间字段用 time-picker。",
} satisfies ComponentDefinition;
