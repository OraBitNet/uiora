/**
 * DonutChart 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { DonutChart } from "../../registry/uiora/donut-chart/donut-chart";
import type { DonutChartDatum } from "../../registry/uiora/donut-chart/donut-chart";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const donutRanges: Record<
  "week" | "month" | "year",
  { period: string; data: DonutChartDatum[] }
> = {
  week: {
    period: "Sep 15–21, 2026",
    data: [
      { key: "search", label: "Search", value: 4210 },
      { key: "direct", label: "Direct", value: 2380 },
      { key: "newsletter", label: "Newsletter", value: 1940 },
      { key: "referrals", label: "Referrals", value: 1120 },
      { key: "social", label: "Social", value: 310 },
      { key: "podcasts", label: "Podcasts", value: 180 },
      { key: "partners", label: "Partners", value: 95 },
    ],
  },
  month: {
    period: "Aug 23 – Sep 21, 2026",
    data: [
      { key: "search", label: "Search", value: 16840 },
      { key: "direct", label: "Direct", value: 8120 },
      { key: "newsletter", label: "Newsletter", value: 5260 },
      { key: "referrals", label: "Referrals", value: 6430 },
      { key: "social", label: "Social", value: 2910 },
      { key: "podcasts", label: "Podcasts", value: 640 },
      { key: "partners", label: "Partners", value: 410 },
    ],
  },
  year: {
    period: "Oct 2025 – Sep 2026",
    data: [
      { key: "search", label: "Search", value: 168300 },
      { key: "direct", label: "Direct", value: 71900 },
      { key: "newsletter", label: "Newsletter", value: 38400 },
      { key: "referrals", label: "Referrals", value: 52700 },
      { key: "social", label: "Social", value: 41200 },
      { key: "podcasts", label: "Podcasts", value: 19600 },
      { key: "partners", label: "Partners", value: 6900 },
    ],
  },
};

const donutRangeOptions = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
];

const donutCompact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const donutFull = new Intl.NumberFormat("en-US");
const donutFormat = (value: number) =>
  value >= 1e5 ? donutCompact.format(value) : donutFull.format(value);

export function VisitsBySource() {
  const labelId = React.useId();
  const [range, setRange] = React.useState<"week" | "month" | "year">("month");
  const { period, data } = donutRanges[range];

  return (
    <section
      className="s-demo-card s-demo-card-donut"
      aria-labelledby={labelId}
    >
      <div className="s-demo-top">
        <div className="s-demo-heading">
          <h3 id={labelId} className="s-demo-title">
            Visits by source
          </h3>
          <p className="s-demo-period">{period}</p>
        </div>
        <SegmentedControl
          label="Period"
          options={donutRangeOptions}
          value={range}
          onValueChange={(next) =>
            setRange(next as "week" | "month" | "year")
          }
        />
      </div>
      <DonutChart
        data={data}
        label={`Visits by source, ${period}`}
        totalLabel="Visits"
        formatValue={donutFormat}
      />
    </section>
  );
}
