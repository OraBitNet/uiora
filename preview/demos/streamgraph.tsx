/**
 * Streamgraph 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";
import { Streamgraph } from "../../registry/uiora/streamgraph/streamgraph";
import type { StreamgraphDatum, StreamgraphSeries } from "../../registry/uiora/streamgraph/streamgraph";

const dateFormat = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options });

const monthShort = dateFormat({ month: "short" });
const monthDay = dateFormat({ month: "short", day: "numeric" });
const monthDayYear = dateFormat({
  month: "short",
  day: "numeric",
  year: "numeric",
});

const streamBase = Date.UTC(2025, 8, 22);

const streamSeries: StreamgraphSeries[] = [
  { key: "bugs", label: "Bugs" },
  { key: "billing", label: "Billing" },
  { key: "integrations", label: "Integrations" },
  { key: "onboarding", label: "Onboarding" },
  { key: "access", label: "Account access" },
  { key: "requests", label: "Feature requests" },
];

const bell = (value: number, center: number, width: number) =>
  Math.exp(-(((value - center) / width) ** 2));

function streamJitter(week: number, series: number) {
  const raw = 43758.5453 * Math.sin(127.1 * (7 * week + series) + 311.7);
  return 1 + ((raw - Math.floor(raw) - 0.5) * 0.18);
}

function buildStreamWeeks(count: number): StreamgraphDatum[] {
  return Array.from({ length: count }, (_, index) => {
    const week = 52 - count + index;
    const date = new Date(streamBase + 6048e5 * week);
    const axisLabel =
      count <= 12
        ? index % 2 === 0
          ? monthDay.format(date)
          : undefined
        : date.getUTCDate() <= 7
          ? monthShort.format(date)
          : undefined;
    const envelope = 1 - 0.42 * bell(week, 13.5, 1.1);

    return {
      key: date.toISOString().slice(0, 10),
      label: `Week of ${monthDayYear.format(date)}`,
      axisLabel,
      values: {
        bugs: Math.round(
          (118 + 22 * Math.sin(week / 4.2) + 96 * bell(week, 39, 1.3)) *
            envelope *
            streamJitter(week, 1),
        ),
        billing: Math.round(
          (74 +
            150 * bell(week, 28.4, 1.6) +
            30 * bell(week, 41, 3)) *
            envelope *
            streamJitter(week, 2),
        ),
        integrations: Math.round(
          (34 +
            1.1 * week +
            70 * bell(week, 38.6, 2.2) * (week > 37 ? 1 : 0.3)) *
            envelope *
            streamJitter(week, 3),
        ),
        onboarding: Math.round(
          (52 + 120 * bell(week, 16.5, 2.4) + 18 * Math.sin(week / 6)) *
            envelope *
            streamJitter(week, 4),
        ),
        access: Math.round(
          (44 + 8 * Math.cos(week / 3)) * envelope * streamJitter(week, 5),
        ),
        requests: Math.round(
          (46 + 0.5 * week + 12 * Math.sin(week / 7.5 + 1)) *
            envelope *
            streamJitter(week, 6),
        ),
      },
    };
  });
}

const streamRanges = {
  "12w": buildStreamWeeks(12),
  "26w": buildStreamWeeks(26),
  "52w": buildStreamWeeks(52),
};

const streamRangeOptions = [
  { value: "12w", label: "3M" },
  { value: "26w", label: "6M" },
  { value: "52w", label: "1Y" },
];

const streamCountFormat = new Intl.NumberFormat("en-US");

export function SupportTickets() {
  const labelId = React.useId();
  const [range, setRange] = React.useState<"12w" | "26w" | "52w">("52w");
  const data = streamRanges[range];
  const total = data.reduce(
    (sum, week) =>
      sum +
      Object.values(week.values).reduce<number>(
        (weekSum, value) => weekSum + (value ?? 0),
        0,
      ),
    0,
  );

  return (
    <section
      className="s-demo-card s-demo-card-streamgraph"
      aria-labelledby={labelId}
    >
      <div className="s-demo-top s-demo-top-start">
        <div className="s-demo-heading">
          <h3 id={labelId} className="s-demo-title">
            Support tickets by topic
          </h3>
          <p className="s-demo-meta">
            {streamCountFormat.format(total)} tickets
          </p>
        </div>
        <SegmentedControl
          label="Range"
          options={streamRangeOptions}
          value={range}
          onValueChange={(next) =>
            setRange(next as "12w" | "26w" | "52w")
          }
        />
      </div>
      <Streamgraph
        data={data}
        series={streamSeries}
        label="Support tickets by topic"
        unit="tickets"
        categoryLabel="Week"
      />
    </section>
  );
}
