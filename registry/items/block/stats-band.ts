import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Stats Band",
  description:
    "A band of headline metrics that count up on scroll, with a switch between a plain row and an illustrated world map.",
  descriptionZh:
    "进入视口时数字滚动到位的亮眼指标带，可在纯数字行与插画世界地图之间切换。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/segmented-control", "@uiora/motion-tokens"],
  extraFiles: ["stats-band-world.ts"],
  whenToUse:
    "A strip of proof points on a landing page, such as totals or growth figures. Use `metric-card` for a single KPI with context and `animated-counter` for one standalone number.",
  whenToUseZh:
    "落地页上的佐证数据条，例如总量或增长数字。需要上下文的单一 KPI 用 metric-card；单独一个数字用 animated-counter。",
} satisfies BlockDefinition;
