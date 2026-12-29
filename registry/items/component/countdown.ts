import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Countdown",
  description:
    "Countdown to a target moment: digits roll per place, a callback fires at zero, units can be trimmed, and a compact inline form is supported.",
  descriptionZh:
    "目标时刻倒计时：数字按位滚动、到点触发回调，可按单位裁剪并支持紧凑行内形态。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Countdowns to a fixed moment before a release, sale, or event starts. Use `toc-progress` for rough estimates such as remaining reading time; use `progress` to show completion; use `skeleton` for loading waits.",
  whenToUseZh:
    "发布、开售或活动开始前的固定时刻倒计时。只需要剩余阅读时间等粗略估计时用 toc-progress；展示已完成度用 progress；加载等待用 skeleton。",
} satisfies ComponentDefinition;
