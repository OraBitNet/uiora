import * as React from "react";
import { StatusDot } from "../../registry/uiora/status-dot/status-dot";
import type { StatusDotStatus } from "../../registry/uiora/status-dot/status-dot";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const presence: StatusDotStatus[] = ["online", "busy", "away", "degraded", "offline"];

const statusOptions = [
  { value: "online", label: "Online" },
  { value: "away", label: "Away" },
  { value: "busy", label: "Busy" },
  { value: "offline", label: "Offline" },
];

export function Presence() {
  const [status, setStatus] = React.useState<StatusDotStatus>("online");
  return (
    <div style={{ display: "grid", width: "100%", maxWidth: 360, marginInline: "auto", gap: "var(--space-4)" }}>
      <section
        aria-label="Presence"
        style={{
          display: "grid",
          gap: "var(--space-4)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-panel)",
          padding: 12,
          background: "var(--surface)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
          <span style={{ position: "relative", display: "inline-flex", width: 40, height: 40, flex: "none" }}>
            <img
              src="/media/people/chloe-nguyen.svg"
              alt=""
              width={40}
              height={40}
              style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }}
            />
            <StatusDot
              status={status}
              showLabel={false}
              style={{
                position: "absolute",
                right: -1,
                bottom: -1,
                padding: 2,
                borderRadius: "50%",
                background: "var(--surface)",
              }}
            />
          </span>
          <span style={{ display: "grid", minWidth: 0, gap: 2, justifyItems: "start" }}>
            <span style={{ color: "var(--foreground)", fontSize: "var(--text-sm)", fontWeight: 500 }}>
              Chloe Nguyen
            </span>
            <StatusDot status={status} size="sm" announce />
          </span>
        </div>
        <SegmentedControl
          options={statusOptions}
          value={status}
          onValueChange={(value) => setStatus(value as StatusDotStatus)}
          label="Set status"
          fullWidth
        />
      </section>
    </div>
  );
}

export function ServiceHealth() {
  const rows = [
    { name: "API", status: "online", label: "Operational" },
    { name: "Webhooks", status: "degraded", label: "Degraded" },
    { name: "Realtime", status: "offline", label: "Down" },
  ] as const;
  return (
    <ul style={{ display: "grid", gap: 10, margin: 0, padding: 0, listStyle: "none" }}>
      {rows.map((row) => (
        <li
          key={row.name}
          style={{ display: "flex", justifyContent: "space-between", gap: 24, alignItems: "center" }}
        >
          <span>{row.name}</span>
          <StatusDot status={row.status} label={row.label} announce />
        </li>
      ))}
    </ul>
  );
}

export function Switching() {
  const [index, setIndex] = React.useState(0);
  const next = () => setIndex((value) => (value + 1) % presence.length);
  return (
    <div style={{ display: "grid", gap: 14, justifyItems: "start" }}>
      <StatusDot status={presence[index]!} announce />
      <button type="button" onClick={next}>
        Next status
      </button>
    </div>
  );
}
