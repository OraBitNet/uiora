import {
  AiInsightCard,
  type InsightMetric,
} from "../../registry/uiora/ai/ai-insight-card/ai-insight-card";

const metric: InsightMetric = {
  label: "Net revenue",
  period: "Oct 20 to 26",
  value: 482100,
  previous: 515000,
  comparisonLabel: "vs last week",
  series: [469, 448, 433, 458, 468, 451, 468, 424, 440],
  previousSeries: [462, 472, 476, 474, 468, 459, 447, 428, 428],
  points: [
    "Mon, Oct 20",
    "Tue, Oct 21",
    "Wed, Oct 22",
    "Thu, Oct 23",
    "Thu, 8 PM",
    "Fri, Oct 24",
    "Sat, Oct 25",
    "Sun, 8 AM",
    "Sun, Oct 26",
  ],
  legend: { current: "This week", previous: "Last week" },
  format: (value) => `$${(value / 1000).toFixed(1)}k`,
};

export function AiInsightCardDemo() {
  return <AiInsightCard metric={metric} autoPlay />;
}
