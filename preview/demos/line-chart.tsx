/**
 * LineChart 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { AnimatedCounter } from "../../registry/uiora/animated-counter/animated-counter";
import { LineChart } from "../../registry/uiora/line-chart/line-chart";
import type { LineChartDatum, LineChartSeries } from "../../registry/uiora/line-chart/line-chart";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const DAY = 864e5;

const dateFormat = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options });

const weekdayMonthDay = dateFormat({
  weekday: "short",
  month: "short",
  day: "numeric",
});

const monthDay = dateFormat({ month: "short", day: "numeric" });

const lineBase = Date.UTC(2026, 8, 21);

function lineValue(daysAgo: number, previous: boolean) {
  const weekend = [0, 6].includes(
    new Date(lineBase - DAY * daysAgo).getUTCDay(),
  )
    ? 0.62
    : 1;
  const holiday =
    previous || daysAgo !== 12
      ? previous || daysAgo !== 11
        ? 1
        : 1.45
      : 2.1;
  const jitter =
    1 +
    0.16 *
      ((43758.5453 * Math.sin(12.9898 * (daysAgo + 400 * Number(previous)))) %
        1);
  return Math.round(
    (previous ? 212 - 0.35 * daysAgo : 248 - 0.7 * daysAgo) *
      weekend *
      holiday *
      jitter,
  );
}

function buildLineDays(count: number): LineChartDatum[] {
  return Array.from({ length: count }, (_, index) => {
    const daysAgo = count - 1 - index;
    const date = new Date(lineBase - DAY * daysAgo);
    const showAxis =
      count <= 7 ||
      (count <= 30
        ? date.getUTCDay() === 1
        : date.getUTCDate() === 1 || date.getUTCDate() === 15);
    return {
      key: date.toISOString().slice(0, 10),
      label: daysAgo === 0 ? "Today, Sep 21" : weekdayMonthDay.format(date),
      axisLabel: showAxis ? monthDay.format(date) : undefined,
      values: {
        current: lineValue(daysAgo, false),
        previous: lineValue(daysAgo, true),
      },
    };
  });
}

const lineRanges: Record<string, LineChartDatum[]> = {
  "7d": buildLineDays(7),
  "30d": buildLineDays(30),
  "90d": buildLineDays(90),
};

const lineRangeOptions = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
];

const lineSeries: LineChartSeries[] = [
  { key: "current", label: "This period" },
  { key: "previous", label: "Previous period", dashed: true },
];

const lineTotal = (data: LineChartDatum[], key: string) =>
  data.reduce((total, datum) => total + (datum.values[key] ?? 0), 0);

export function TrialSignups() {
  const labelId = React.useId();
  const [range, setRange] = React.useState("30d");
  const [shown, setShown] = React.useState("30d");
  const [active, setActive] = React.useState<LineChartDatum | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  const data = lineRanges[shown];
  const current = lineTotal(data, "current");
  const previous = lineTotal(data, "previous");
  const change = (current - previous) / previous;
  const total = active ? (active.values.current ?? 0) : current;
  const note = active
    ? `${active.values.previous ?? 0} in the previous period`
    : `${change >= 0 ? "+" : "−"}${Math.abs(change * 100).toFixed(1)}% vs previous ${data.length} days`;

  return (
    <section className="s-demo-card" aria-labelledby={labelId}>
      <div className="s-demo-top">
        <h3 id={labelId} className="s-demo-title">
          Trial signups
        </h3>
        <SegmentedControl
          label="Range"
          options={lineRangeOptions}
          value={range}
          onValueChange={(next) => {
            setRange(next);
            if (timer.current) {
              clearTimeout(timer.current);
            }
            timer.current = setTimeout(() => setShown(next), 480);
          }}
        />
      </div>
      <div className="s-demo-readout">
        <AnimatedCounter
          value={total}
          label={active ? active.label : "Total signups"}
        />
        <p className="s-demo-note" data-up={(!active && change >= 0) || undefined}>
          {note}
        </p>
      </div>
      <LineChart
        data={data}
        series={lineSeries}
        label="Trial signups"
        loading={range !== shown}
        onActiveChange={(_, datum) => setActive(datum)}
      />
    </section>
  );
}
