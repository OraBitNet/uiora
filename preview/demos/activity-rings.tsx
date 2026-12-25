/** Preview-only demo for ActivityRings; not part of the registry files. */
import * as React from "react";
import { ActivityRings } from "../../registry/uiora/activity-rings/activity-rings";
import type {
  ActivityRingDay,
  ActivityRingMetric,
} from "../../registry/uiora/activity-rings/activity-rings";
import "./activity-rings.demo.css";

const metrics: ActivityRingMetric[] = [
  { id: "deep-work", label: "Deep work", unit: "min", goal: 180, color: "var(--tone-sky)" },
  { id: "writing", label: "Writing", unit: "words", goal: 1200, color: "var(--tone-amber)" },
  { id: "reading", label: "Reading", unit: "pages", goal: 40, color: "var(--tone-green)" },
];

const days: ActivityRingDay[] = [
  {
    id: "mon",
    label: "Monday, September 14",
    short: "Mon",
    values: { "deep-work": 140, writing: 860, reading: 28 },
  },
  {
    id: "tue",
    label: "Tuesday, September 15",
    short: "Tue",
    values: { "deep-work": 195, writing: 1320, reading: 44 },
  },
  {
    id: "wed",
    label: "Wednesday, September 16",
    short: "Wed",
    values: { "deep-work": 165, writing: 1080, reading: 32 },
  },
  {
    id: "thu",
    label: "Thursday, September 17",
    short: "Thu",
    values: { "deep-work": 120, writing: 940, reading: 22 },
  },
  {
    id: "fri",
    label: "Friday, September 18",
    short: "Fri",
    values: { "deep-work": 205, writing: 1480, reading: 51 },
  },
  {
    id: "sat",
    label: "Saturday, September 19",
    short: "Sat",
    values: { "deep-work": 88, writing: 620, reading: 16 },
  },
  {
    id: "sun",
    label: "Sunday, September 20",
    short: "Sun",
    values: { "deep-work": 130, writing: 940, reading: 22 },
  },
];

export function WeeklyActivity() {
  const [celebrated, setCelebrated] = React.useState<string[]>([]);
  return (
    <div className="activity-rings-demo">
      <ActivityRings
        metrics={metrics}
        days={days}
        defaultDay="sun"
        label="Maya's activity"
        onRingClose={(metric, day) => {
          setCelebrated((current) =>
            [...new Set([...current, `${metric}:${day}`])].slice(-4),
          );
        }}
      />
      <p className="activity-rings-demo-note" aria-live="polite">
        {celebrated.length ? `Goals reached: ${celebrated.join(", ")}` : ""}
      </p>
    </div>
  );
}
