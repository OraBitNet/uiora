/**
 * SplitBar 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";
import { SplitBar } from "../../registry/uiora/split-bar/split-bar";
import type { SplitSegment } from "../../registry/uiora/split-bar/split-bar";

const splitBarRanges: Record<"7d" | "30d" | "90d", SplitSegment[]> = {
  "7d": [
    { id: "organic", label: "Organic search", value: 41280 },
    { id: "direct", label: "Direct", value: 24630 },
    { id: "paid", label: "Paid search", value: 18940 },
    { id: "social", label: "Social", value: 9870 },
    { id: "referral", label: "Referral", value: 3120 },
    { id: "other", label: "Other", value: 1460 },
  ],
  "30d": [
    { id: "organic", label: "Organic search", value: 168420 },
    { id: "direct", label: "Direct", value: 88910 },
    { id: "paid", label: "Paid search", value: 97350 },
    { id: "social", label: "Social", value: 51240 },
    { id: "referral", label: "Referral", value: 9870 },
    { id: "other", label: "Other", value: 5310 },
  ],
  "90d": [
    { id: "organic", label: "Organic search", value: 462900 },
    { id: "direct", label: "Direct", value: 301450 },
    { id: "paid", label: "Paid search", value: 214880 },
    { id: "social", label: "Social", value: 93700 },
    { id: "referral", label: "Referral", value: 38260 },
    { id: "other", label: "Other", value: 12940 },
  ],
};

const splitBarRangeOptions = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
];

export function TrafficSources() {
  const [range, setRange] = React.useState<"7d" | "30d" | "90d">("7d");

  return (
    <div className="s-chart-demo">
      <SegmentedControl
        label="Period"
        options={splitBarRangeOptions}
        value={range}
        onValueChange={(next) => setRange(next as "7d" | "30d" | "90d")}
      />
      <SplitBar
        segments={splitBarRanges[range]}
        title="Traffic by source"
        description="Sessions on northwind.shop"
        unit="sessions"
        totalLabel="Total"
      />
    </div>
  );
}
