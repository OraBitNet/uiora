/**
 * Sparkline 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";
import { Sparkline } from "../../registry/uiora/sparkline/sparkline";

const sparkLabels = (month: string, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => `${month} ${from + index}`);

const sparkRanges = {
  "1W": {
    data: [2318, 2402, 2376, 2451, 2433, 2390, 2486],
    labels: sparkLabels("Sep", 15, 21),
  },
  "1M": {
    data: [
      2540, 2522, 2497, 2468, 2431, 2412, 2385, 2371, 2352, 2330, 2306, 2291,
      2284, 2302, 2279, 2268, 2295, 2311, 2287, 2304, 2336, 2329, 2297, 2318,
      2402, 2376, 2451, 2433, 2390, 2486,
    ],
    labels: [...sparkLabels("Aug", 23, 31), ...sparkLabels("Sep", 1, 21)],
  },
  "1Y": {
    data: [
      1612, 1688, 1654, 1731, 1802, 1869, 1948, 2012, 2098, 2187, 2301, 2486,
    ],
    labels: [
      "Oct 2025",
      "Nov 2025",
      "Dec 2025",
      "Jan 2026",
      "Feb 2026",
      "Mar 2026",
      "Apr 2026",
      "May 2026",
      "Jun 2026",
      "Jul 2026",
      "Aug 2026",
      "Sep 2026",
    ],
  },
};

const sparkRangeOptions = [
  { value: "1W", label: "1W" },
  { value: "1M", label: "1M" },
  { value: "1Y", label: "1Y" },
];

export function DailyActiveUsers() {
  const [range, setRange] = React.useState<"1W" | "1M" | "1Y">("1W");
  const { data, labels } = sparkRanges[range];
  const change = ((data[data.length - 1] - data[0]) / data[0]) * 100;

  return (
    <div className="s-demo-spark">
      <Sparkline
        data={data}
        labels={labels}
        label="Daily active users"
        value="2,486"
        change={`${change < 0 ? "−" : "+"}${Math.abs(change).toFixed(1)}%`}
        tone={change < 0 ? "danger" : "success"}
        width={340}
        height={96}
      />
      <SegmentedControl
        label="Chart range"
        options={sparkRangeOptions}
        value={range}
        onValueChange={(next) => setRange(next as "1W" | "1M" | "1Y")}
      />
    </div>
  );
}
