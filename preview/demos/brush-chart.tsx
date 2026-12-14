/**
 * BrushChart 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { BrushChart } from "../../registry/uiora/brush-chart/brush-chart";
import type { BrushChartAnnotation, BrushChartDatum } from "../../registry/uiora/brush-chart/brush-chart";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const DAY = 864e5;

const brushStart = Date.UTC(2024, 8, 21);
const brushEnd = Date.UTC(2026, 8, 20);

const brushBell = (value: number, center: number, width: number) =>
  Math.exp(-(((value - center) / width) ** 2));
const brushDay = (year: number, month: number, date: number) =>
  Math.round((Date.UTC(year, month, date) - brushStart) / DAY);

const brushLaunch = brushDay(2025, 1, 11);
const brushOutage = brushDay(2025, 6, 8);
const brushPricing = brushDay(2025, 10, 3);
const brushV2 = brushDay(2026, 2, 24);
const brushKeynote = brushDay(2026, 5, 9);

const brushData: BrushChartDatum[] = Array.from(
  { length: Math.round((brushEnd - brushStart) / DAY) + 1 },
  (_, index) => {
    const date = brushStart + DAY * index;
    const weekday = new Date(date).getUTCDay();
    const jitter = 43758.5453 * Math.sin(91.7 * index + 17.3);
    const value = Math.round(
      (4200 +
        9.5 * index +
        (index > brushLaunch
          ? 3600 * (1 - Math.exp(-(index - brushLaunch) / 30))
          : 0) +
        (index > brushV2
          ? 5200 * (1 - Math.exp(-(index - brushV2) / 60))
          : 0)) *
        (1 -
          0.08 * brushBell(index % 365, 318, 14) -
          0.06 * brushBell(index % 365, 300, 30)) *
        (weekday === 0 || weekday === 6 ? 0.74 : 1) *
        (1 +
          1.1 * brushBell(index, brushLaunch, 2.2) -
          0.58 * brushBell(index, brushOutage, 0.6) -
          0.07 * brushBell(index, brushPricing, 5) +
          0.5 * brushBell(index, brushV2, 2) +
          0.35 * brushBell(index, brushKeynote, 1.4)) *
        (1 + (jitter - Math.floor(jitter) - 0.5) * 0.07),
    );
    return { date, value };
  },
);

const brushAnnotations: BrushChartAnnotation[] = [
  {
    date: brushStart + DAY * brushLaunch,
    label: "Launch",
    description: "Opened sign ups to everyone",
  },
  {
    date: brushStart + DAY * brushOutage,
    label: "Outage",
    description: "Sync was down for 3 hours",
  },
  {
    date: brushStart + DAY * brushPricing,
    label: "Pricing",
    description: "Free plan limited to 3 devices",
  },
  {
    date: brushStart + DAY * brushV2,
    label: "v2",
    description: "Offline mode and shared spaces",
  },
  {
    date: brushStart + DAY * brushKeynote,
    label: "Keynote",
    description: "Featured at a design conference",
  },
];

const brushRanges: Record<string, [number, number]> = {
  "30d": [brushEnd - 25056e5, brushEnd],
  "90d": [brushEnd - 76896e5, brushEnd],
  "1y": [brushEnd - 314496e5, brushEnd],
  all: [brushStart, brushEnd],
};

const brushRangeOptions = [
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "1y", label: "1Y" },
  { value: "all", label: "All" },
];

const brushDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  year: "numeric",
});
const brushCount = new Intl.NumberFormat("en-US");

export function DailyActiveUsersBrush() {
  const labelId = React.useId();
  const [range, setRange] = React.useState<[number, number]>(
    brushRanges["90d"],
  );

  const preset =
    Object.entries(brushRanges).find(
      ([, value]) =>
        432e5 > Math.abs(value[0] - range[0]) &&
        432e5 > Math.abs(value[1] - range[1]),
    )?.[0] ?? "";

  const at = (date: Date | number) =>
    typeof date === "number" ? date : date.getTime();
  const window = brushData.filter(
    (datum) => at(datum.date) >= range[0] - 432e5 && at(datum.date) <= range[1] + 432e5,
  );
  const average = window.length
    ? window.reduce((total, datum) => total + datum.value, 0) / window.length
    : 0;
  const meta = `${brushCount.format(Math.round(average))} a day, ${brushDate.format(range[0])} to ${brushDate.format(range[1])}`;

  return (
    <section
      className="s-demo-card s-demo-card-brush"
      aria-labelledby={labelId}
    >
      <div className="s-demo-top s-demo-top-start">
        <div className="s-demo-heading">
          <h3 id={labelId} className="s-demo-title">
            Daily active users
          </h3>
          <p className="s-demo-meta">{meta}</p>
        </div>
        <SegmentedControl
          label="Range"
          options={brushRangeOptions}
          value={preset}
          onValueChange={(next) => setRange(brushRanges[next])}
        />
      </div>
      <BrushChart
        data={brushData}
        label="Daily active users"
        unit="users"
        annotations={brushAnnotations}
        range={range}
        onRangeChange={setRange}
      />
    </section>
  );
}
