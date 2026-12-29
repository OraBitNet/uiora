import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Metric Card",
  description:
    "Metric card: digits roll place by place like an odometer, the delta rises from the direction the value moved, and the caption springs with width.",
  descriptionZh:
    "指标卡：数字像里程表一样逐位滚动，变化量从数值移动的方向升起，说明文字随宽度弹簧伸缩。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  extraFiles: ["animated-counter.tsx", "animated-counter.module.css"],
  whenToUse:
    "A single key readout at the top of a dashboard whose value keeps updating. Use `metric-ticker` for a whole row of readouts that keep refreshing; use `empty-state` to explain when there is no data.",
  whenToUseZh:
    "仪表盘顶部的单个关键读数，数值会持续更新。一整排会不断刷新的读数用 metric-ticker；没有数据时用 empty-state 说明原因。",
} satisfies ComponentDefinition;
