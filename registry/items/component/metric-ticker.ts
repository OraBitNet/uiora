import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Metric Ticker",
  description:
    "Metric ticker: a readout strip that drifts automatically, loops seamlessly or scrolls horizontally when it does not fit, and reveals a sparkline with high and low values on hover, focus, or click.",
  descriptionZh:
    "指标带：一条会自动漂移的读数条，放不下时无缝循环或横向滚动；悬停、聚焦或点开时浮出折线与高低值。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Multiple live readouts across the top of a screen that do not all fit, such as latency, throughput, and error rate. Use `metric-card` for one or two fixed readouts; use an ordinary text list when readouts do not need continuous updates.",
  whenToUseZh:
    "一屏顶部的多条实时读数，宽度不够全部铺开，例如延迟、吞吐与错误率。只有一两个读数且位置固定时用 metric-card；读数不需要持续更新时用普通的文本列表。",
} satisfies ComponentDefinition;
