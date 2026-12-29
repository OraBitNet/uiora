import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Animated Counter",
  description:
    "Animated counter: a number whose digits roll column by column when the value changes, optionally starting when it scrolls into view.",
  descriptionZh:
    "动态计数器：数值变化时逐位滚动，可选在进入视口时开始滚动。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "A single headline figure that updates in place, such as a fund total or a live count. Use `metric-ticker` for several readouts in a strip.",
  whenToUseZh:
    "原地更新的单个头条数字，例如筹款总额或实时计数。一条包含多个读数时用 metric-ticker。",
} satisfies ComponentDefinition;
