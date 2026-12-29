import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Sparkline",
  description:
    "Sparkline: a compact trend line with an optional soft area, an end dot, and pointer plus keyboard readout of individual points.",
  descriptionZh:
    "迷你趋势线：紧凑的折线，可选的淡面积与末点，支持指针拖动与键盘逐点读数。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "A small trend beside a KPI value inside a card, table row, or toolbar. Use `line-chart` when axes, multiple series, or reading across time are needed.",
  whenToUseZh:
    "卡片、表格行或工具栏中 KPI 数值旁的小趋势。需要坐标轴、多序列或跨时间读数时用 line-chart。",
} satisfies ComponentDefinition;
