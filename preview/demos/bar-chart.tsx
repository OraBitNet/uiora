/**
 * BarChart 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { BarChart } from "../../registry/uiora/bar-chart/bar-chart";
import type { BarChartDatum } from "../../registry/uiora/bar-chart/bar-chart";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const DAY = 864e5;

const dateFormat = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options });

const weekdayMonthDay = dateFormat({
  weekday: "short",
  month: "short",
  day: "numeric",
});
const weekdayNarrow = dateFormat({ weekday: "narrow" });
const monthDay = dateFormat({ month: "short", day: "numeric" });

const barValues = [
  42, 38, 30, 22, 38, 33, 52, 34, 29, 34, 31, 12, 36, 118, 44, 48, 44, 38, 36,
  27, 64, 49, 31, 46, 58, 24, 41, 86, 67, 18,
];

const barStart = Date.UTC(2026, 7, 23);

const barDays: BarChartDatum[] = barValues.map((value, index) => {
  const date = new Date(barStart + DAY * index);
  const isToday = index === barValues.length - 1;
  return {
    key: date.toISOString().slice(0, 10),
    label: isToday ? "Today, Sep 21" : weekdayMonthDay.format(date),
    axisLabel: date.getUTCDay() === 1 ? monthDay.format(date) : undefined,
    value,
  };
});

const barWeek = barDays.slice(-7).map((datum) => ({
  ...datum,
  axisLabel: weekdayNarrow.format(new Date(`${datum.key}T00:00:00Z`)),
}));

const barRangeOptions = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

const barPeriods = {
  week: "Sep 15–21, 2026",
  month: "Aug 23 – Sep 21, 2026",
};

export function ActiveMinutes() {
  const labelId = React.useId();
  const [range, setRange] = React.useState<"week" | "month">("week");

  return (
    <section className="s-demo-card s-demo-card-bar" aria-labelledby={labelId}>
      <div className="s-demo-top">
        <h3 id={labelId} className="s-demo-title">
          Active minutes
        </h3>
        <SegmentedControl
          label="Range"
          options={barRangeOptions}
          value={range}
          onValueChange={(next) => setRange(next as "week" | "month")}
        />
      </div>
      <BarChart
        data={range === "week" ? barWeek : barDays}
        label="Active minutes"
        unit="min"
        period={barPeriods[range]}
      />
    </section>
  );
}
