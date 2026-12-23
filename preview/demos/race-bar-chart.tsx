/**
 * RaceBarChart 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { RaceBarChart } from "../../registry/uiora/race-bar-chart/race-bar-chart";
import type {
  RaceBarFrame,
  RaceBarGroup,
  RaceBarItem,
} from "../../registry/uiora/race-bar-chart/race-bar-chart";

const items: RaceBarItem[] = [
  { id: "atlas", label: "Atlas", group: "platform" },
  { id: "beacon", label: "Beacon", group: "platform" },
  { id: "canvas", label: "Canvas", group: "platform" },
  { id: "drift", label: "Drift", group: "apps" },
  { id: "ember", label: "Ember", group: "apps" },
  { id: "form", label: "Form", group: "services" },
  { id: "grove", label: "Grove", group: "services" },
];

const groups: RaceBarGroup[] = [
  { id: "platform", label: "Platform" },
  { id: "apps", label: "Apps" },
  { id: "services", label: "Services" },
];

const history: Record<string, number[]> = {
  atlas: [28400, 31200, 34800, 39700, 45100, 52200, 60800, 70400],
  beacon: [24800, 27600, 30100, 32900, 36600, 40200, 44100, 48300],
  canvas: [41200, 39800, 42600, 45900, 48100, 47600, 50200, 53900],
  drift: [18600, 22400, 26900, 32800, 39700, 46900, 55400, 65100],
  ember: [15200, 18100, 21700, 25800, 30200, 35900, 42100, 49600],
  form: [32800, 34100, 35400, 36800, 38200, 39900, 41100, 42600],
  grove: [9400, 11600, 14300, 17800, 22100, 27600, 34100, 41700],
};

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug"];

const frames: RaceBarFrame[] = months.map((period, index) => ({
  period: `${period} 2026`,
  values: Object.fromEntries(
    items.map((item) => [item.id, history[item.id]?.[index] ?? 0]),
  ),
}));

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 0,
});

export function RevenueByProduct() {
  const titleId = React.useId();

  return (
    <section className="s-demo-card s-demo-card-race" aria-labelledby={titleId}>
      <div className="s-demo-heading">
        <h3 id={titleId} className="s-demo-title">
          Revenue by product
        </h3>
        <p className="s-demo-meta">Monthly recurring revenue · January to August</p>
      </div>
      <RaceBarChart
        items={items}
        frames={frames}
        groups={groups}
        label="Revenue by product"
        formatValue={(value) => usd.format(value)}
        formatTick={(value) => usd.format(value)}
        bars={6}
        defaultFrame={6}
        frameDuration={1500}
        autoPlay
        loop
      />
    </section>
  );
}
