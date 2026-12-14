/**
 * MetricCard 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { MetricCard } from "../../registry/uiora/metric-card/metric-card";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const metricRanges: Record<string, { context: string; value: number; change: string }> = {
  "7d": { context: "Compared with the last 7 days", value: 2486, change: "+18.4%" },
  "30d": { context: "Compared with the last 30 days", value: 10248, change: "+24.6%" },
  "90d": { context: "Compared with the last 90 days", value: 27412, change: "+41.2%" },
};

export function WeeklyActiveUsers() {
  const [range, setRange] = React.useState("7d");
  const set = metricRanges[range];

  return (
    <div className="s-cards-metric">
      <div className="s-cards-metric-card">
        <MetricCard
          label="Weekly active users"
          value={set.value}
          change={set.change}
          context={set.context}
        />
      </div>
      <SegmentedControl
        label="Metric range"
        options={[
          { value: "7d", label: "7D" },
          { value: "30d", label: "30D" },
          { value: "90d", label: "90D" },
        ]}
        value={range}
        onValueChange={setRange}
      />
    </div>
  );
}
