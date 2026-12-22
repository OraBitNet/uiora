import * as React from "react";
import { ChartLine } from "lucide-react";
import { SlotText } from "../../registry/uiora/special/slot-text/slot-text";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const periods = [
  { value: "today", label: "Today" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
];

const revenue = {
  today: { amount: 4280, growth: "+3.1%" },
  week: { amount: 31904, growth: "+12.4%" },
  month: { amount: 128540, growth: "+8.7%" },
  year: { amount: 1502300, growth: "+21.2%" },
} as const;

type Period = keyof typeof revenue;

export function Revenue() {
  const [period, setPeriod] = React.useState<Period>("week");
  const current = revenue[period];
  return (
    <div style={{ width: "100%", maxWidth: 340, marginInline: "auto" }}>
      <section
        aria-label="Revenue"
        style={{
          display: "grid",
          gap: "var(--space-3)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-panel)",
          background: "var(--surface)",
          padding: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "var(--space-3)",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              color: "var(--text-secondary)",
              fontSize: "var(--text-sm)",
              fontWeight: 500,
            }}
          >
            <ChartLine size={15} strokeWidth={1.75} aria-hidden="true" />
            Revenue
          </span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "2px 8px",
              borderRadius: 999,
              background: "var(--success-subtle)",
              color: "var(--success)",
              fontSize: "var(--text-xs)",
              fontWeight: 600,
            }}
          >
            {current.growth}
          </span>
        </div>
        <div
          style={{
            fontSize: "var(--text-3xl)",
            fontWeight: 600,
            letterSpacing: "-0.01em",
            color: "var(--foreground)",
          }}
        >
          <SlotText value={current.amount} format={(next) => `$${next.toLocaleString("en-US")}`} announce />
        </div>
        <SegmentedControl
          options={periods}
          value={period}
          onValueChange={(value) => setPeriod(value as Period)}
          label="Revenue period"
          fullWidth
        />
      </section>
    </div>
  );
}

export function Label() {
  const [live, setLive] = React.useState(false);
  return (
    <div style={{ display: "grid", gap: 16, justifyItems: "start" }}>
      <SlotText value={live ? "Live now" : "Coming soon"} spins={2} announce />
      <button type="button" onClick={() => setLive((current) => !current)}>
        Toggle state
      </button>
    </div>
  );
}
