import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Slope Chart",
  description:
    "Slope chart: two columns of values joined by lines that show direction and rank change between two points in time.",
  descriptionZh:
    "斜率图：两列数值由斜线相连，展示两个时间点之间的方向与名次变化。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Comparing the same set of items between two moments, especially who overtook whom. Use `bar-chart` when each moment is read on its own.",
  whenToUseZh:
    "比较同一组项目在两个时点的变化，尤其是谁反超了谁。每个时点独立阅读时用 bar-chart。",
} satisfies ComponentDefinition;
