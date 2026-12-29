import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Funnel Chart",
  description:
    "Funnel chart: a tapered conversion path with step-to-step drop-off, a segment split that morphs the bands, flow connectors, keyboard inspection, and a compact total view.",
  descriptionZh:
    "漏斗图：逐步收窄的转化路径，显示相邻步骤流失，分段切换时色带形变，流动连接线，键盘查看与紧凑总量视图。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/chart-primitives", "@uiora/cx"],
  whenToUse:
    "A fixed sequence where people or items can drop out between steps, such as checkout or onboarding. Use `sankey-flow` when paths branch and merge; use `bar-chart` when each stage is independent.",
  whenToUseZh:
    "固定顺序、步骤之间可能流失的流程，例如结账或引导。路径会分叉与合流时用 sankey-flow；各阶段彼此独立时用 bar-chart。",
} satisfies ComponentDefinition;
