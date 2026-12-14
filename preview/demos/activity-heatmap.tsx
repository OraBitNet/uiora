/**
 * ActivityHeatmap 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { ActivityHeatmap } from "../../registry/uiora/activity-heatmap/activity-heatmap";
import type { ActivityDay } from "../../registry/uiora/activity-heatmap/activity-heatmap";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const DAY = 864e5;

const heatmapYears = ["2025", "2024", "2023"];
const heatmapThresholds: [number, number, number] = [3, 6, 10];
const heatmapRepositories = [
  "atlas-web",
  "billing-api",
  "design-tokens",
  "atlas-web",
];

function buildHeatmapDays(year: number): ActivityDay[] {
  let seed = 7919 * year;
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 0x100000000;
  };

  const releases = [
    Date.UTC(year, 2, 18 + (year % 3)),
    Date.UTC(year, 5, 24 - (year % 4)),
    Date.UTC(year, 9, 8 + (year % 5)),
  ];
  const holidaysStart = Date.UTC(year, 7, 4 + (year % 3) * 3);
  const days: ActivityDay[] = [];

  for (
    let date = Date.UTC(year, 0, 1);
    date <= Date.UTC(year, 11, 31);
    date += DAY
  ) {
    const weekday = new Date(date).getUTCDay();
    const weekend = weekday === 0 || weekday === 6;
    const holiday =
      (date >= holidaysStart && date < holidaysStart + 10368e5) ||
      date >= Date.UTC(year, 11, 22);
    const release = releases.some(
      (moment) => date <= moment && moment - date < 13824e5,
    );
    const probability = holiday
      ? 0.05
      : release
        ? weekend
          ? 0.45
          : 0.98
        : weekend
          ? 0.16
          : 0.8;
    const intensity =
      (release ? 8.5 : 4.4) * (0.35 + random() ** 1.7 * 1.5) +
      Number(weekday === 2 || weekday === 3);
    days.push({
      date: new Date(date).toISOString().slice(0, 10),
      count:
        random() < probability ? Math.max(1, Math.round(intensity)) : 0,
    });
  }

  return days;
}

const heatmapDays: Record<string, ActivityDay[]> = {
  "2025": buildHeatmapDays(2025),
  "2024": buildHeatmapDays(2024),
  "2023": buildHeatmapDays(2023),
};

const heatmapYearOptions = heatmapYears.map((year) => ({
  value: year,
  label: year,
}));

const heatmapDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  weekday: "long",
  month: "long",
  day: "numeric",
});

const counted = (count: number, one: string, other: string) =>
  `${count} ${count === 1 ? one : other}`;

function heatmapDetail(date: string, days: ActivityDay[]) {
  if (!date) {
    return "Select a day to see what was shipped.";
  }

  const count = days.find((day) => day.date === date)?.count ?? 0;
  const label = heatmapDate.format(new Date(`${date}T00:00:00Z`));

  if (!count) {
    return `${label}: no contributions.`;
  }

  const hash = [...date].reduce(
    (total, character) => (31 * total + character.charCodeAt(0)) % 9973,
    7,
  );
  const pulls = Math.round(count * (0.12 + (hash % 5) * 0.03));
  const reviews = Math.round(count * (0.14 + (pulls % 7) * 0.02));
  const commits = Math.max(0, count - pulls - reviews);
  const repository =
    heatmapRepositories[commits % heatmapRepositories.length];
  const parts = [
    commits && counted(commits, "commit", "commits"),
    pulls && counted(pulls, "pull request", "pull requests"),
    reviews && counted(reviews, "review", "reviews"),
  ].filter((part): part is string => Boolean(part));
  const summary =
    parts.length > 1
      ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`
      : parts[0];

  return `${label}: ${summary}, mostly in ${repository}.`;
}

function remapSelectedDate(date: string, year: string) {
  const [, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(Number(year), month - 1, day));
  return next.getUTCMonth() === month - 1
    ? next.toISOString().slice(0, 10)
    : `${year}-02-28`;
}

export function ContributionCalendar() {
  const [year, setYear] = React.useState("2025");
  const [selectedDate, setSelectedDate] = React.useState("2025-03-18");
  const days = heatmapDays[year];

  return (
    <section
      className="s-demo-card s-demo-card-heatmap"
      aria-label="Emma Collins's contributions"
    >
      <ActivityHeatmap
        days={days}
        label={`Emma Collins's contributions in ${year}`}
        period={year}
        thresholds={heatmapThresholds}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        actions={
          <SegmentedControl
            label="Year"
            options={heatmapYearOptions}
            value={year}
            onValueChange={(next) => {
              setYear(next);
              setSelectedDate((current) => remapSelectedDate(current, next));
            }}
          />
        }
      />
      <p className="s-demo-detail" aria-live="polite">
        {heatmapDetail(selectedDate, days)}
      </p>
    </section>
  );
}
