import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Time Dial",
  description:
    "A 24-hour world-clock dial for choosing a time across two to five cities. Every city rides the dial at its own local time, while a shaded band marks shared working hours.",
  descriptionZh:
    "用于在 2–5 个城市间挑选会议时间的 24 小时世界时钟表盘。每个城市按当地时间落在表盘上，工作时段以弧形色带标出。",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Planning a call, release, or handover across two to five offices, especially when people need to see who is inside working hours at a glance. Use `time-picker` for one local time, and `date-reel` when the date and time must be chosen together.",
  whenToUseZh:
    "跨 2–5 个办公室安排通话、发布或交接，并希望一眼看出谁仍在工作时段内。只选择一个本地时间时使用 time-picker；日期和时间需要一起选择时使用 date-reel。",
} satisfies ComponentDefinition;
