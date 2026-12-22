import * as React from "react";
import { StatusDot } from "../../registry/uiora/status-dot/status-dot";
import type { StatusDotStatus } from "../../registry/uiora/status-dot/status-dot";

const presence: StatusDotStatus[] = ["online", "busy", "away", "degraded", "offline"];

export function Presence() {
  return (
    <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "center" }}>
      {presence.map((status) => (
        <StatusDot key={status} status={status} />
      ))}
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
