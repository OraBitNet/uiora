/**
 * Beeswarm 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Beeswarm } from "../../registry/uiora/beeswarm/beeswarm";
import type {
  BeeswarmCategory,
  BeeswarmItem,
  BeeswarmMetric,
} from "../../registry/uiora/beeswarm/beeswarm";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const customers: BeeswarmItem[] = [
  { id: "northstar", label: "Northstar Labs", category: "scale", values: { mrr: 24800, seats: 92, tenure: 31 }, groups: { plan: "Scale", region: "North America" } },
  { id: "fieldwork", label: "Fieldwork Studio", category: "growth", values: { mrr: 6800, seats: 28, tenure: 19 }, groups: { plan: "Growth", region: "Europe" } },
  { id: "copper", label: "Copper & Pine", category: "starter", values: { mrr: 890, seats: 6, tenure: 8 }, groups: { plan: "Starter", region: "North America" } },
  { id: "harbor", label: "Harbor Health", category: "scale", values: { mrr: 31500, seats: 118, tenure: 42 }, groups: { plan: "Scale", region: "North America" } },
  { id: "lumen", label: "Lumen Works", category: "growth", values: { mrr: 9200, seats: 34, tenure: 23 }, groups: { plan: "Growth", region: "Asia Pacific" } },
  { id: "atelier", label: "Atelier Nine", category: "starter", values: { mrr: 640, seats: 4, tenure: 5 }, groups: { plan: "Starter", region: "Europe" } },
  { id: "civic", label: "Civic Thread", category: "growth", values: { mrr: 10400, seats: 41, tenure: 28 }, groups: { plan: "Growth", region: "North America" } },
  { id: "sora", label: "Sora Systems", category: "scale", values: { mrr: 18900, seats: 74, tenure: 35 }, groups: { plan: "Scale", region: "Asia Pacific" } },
  { id: "bright", label: "Bright Ledger", category: "starter", values: { mrr: 1220, seats: 9, tenure: 11 }, groups: { plan: "Starter", region: "North America" } },
  { id: "verdant", label: "Verdant Food", category: "growth", values: { mrr: 5900, seats: 22, tenure: 16 }, groups: { plan: "Growth", region: "Europe" } },
  { id: "orbit", label: "Orbit Freight", category: "scale", values: { mrr: 27600, seats: 101, tenure: 39 }, groups: { plan: "Scale", region: "Europe" } },
  { id: "paper", label: "Paper Kite", category: "starter", values: { mrr: 740, seats: 5, tenure: 6 }, groups: { plan: "Starter", region: "Asia Pacific" } },
  { id: "monument", label: "Monument Data", category: "scale", values: { mrr: 22300, seats: 87, tenure: 29 }, groups: { plan: "Scale", region: "North America" } },
  { id: "tandem", label: "Tandem Legal", category: "growth", values: { mrr: 7600, seats: 31, tenure: 21 }, groups: { plan: "Growth", region: "North America" } },
  { id: "sunday", label: "Sunday Market", category: "starter", values: { mrr: 980, seats: 8, tenure: 9 }, groups: { plan: "Starter", region: "Europe" } },
  { id: "kite", label: "Kite & Compass", category: "growth", values: { mrr: 11400, seats: 45, tenure: 26 }, groups: { plan: "Growth", region: "Asia Pacific" } },
  { id: "meridian", label: "Meridian Rail", category: "scale", values: { mrr: 34800, seats: 126, tenure: 47 }, groups: { plan: "Scale", region: "Europe" } },
  { id: "small", label: "Small Hours", category: "starter", values: { mrr: 520, seats: 3, tenure: 4 }, groups: { plan: "Starter", region: "North America" } },
  { id: "amber", label: "Amber Bank", category: "growth", values: { mrr: 8700, seats: 37, tenure: 24 }, groups: { plan: "Growth", region: "Asia Pacific" } },
  { id: "plains", label: "Plains Supply", category: "growth", values: { mrr: 6300, seats: 25, tenure: 18 }, groups: { plan: "Growth", region: "North America" } },
];

const categories: BeeswarmCategory[] = [
  { key: "starter", label: "Starter" },
  { key: "growth", label: "Growth" },
  { key: "scale", label: "Scale" },
];

const metrics: BeeswarmMetric[] = [
  { key: "mrr", label: "MRR", format: (value) => usd.format(value), formatTick: (value) => `$${Math.round(value / 1000)}k` },
  { key: "seats", label: "Seats", format: (value) => `${value} seats`, formatTick: (value) => `${value}` },
  { key: "tenure", label: "Tenure", format: (value) => `${value} months`, formatTick: (value) => `${value} mo` },
];

const metricOptions = metrics.map((metric) => ({ value: metric.key, label: metric.label }));
const groupOptions = [
  { value: "all", label: "All" },
  { value: "plan", label: "Plan" },
  { value: "region", label: "Region" },
];

export function CustomerSpread() {
  const titleId = React.useId();
  const [metric, setMetric] = React.useState("mrr");
  const [group, setGroup] = React.useState("all");
  const metricDefinition = metrics.find((item) => item.key === metric) ?? metrics[0];

  return (
    <section className="s-demo-card s-demo-card-beeswarm" aria-labelledby={titleId}>
      <div className="s-demo-top">
        <div className="s-demo-heading">
          <h3 id={titleId} className="s-demo-title">Customers</h3>
          <p className="s-demo-meta">Every active account, grouped by plan or region.</p>
        </div>
        <div className="s-demo-controls s-demo-controls-tight">
          <SegmentedControl label="Metric" options={metricOptions} value={metric} onValueChange={setMetric} />
          <SegmentedControl label="Grouping" options={groupOptions} value={group} onValueChange={setGroup} />
        </div>
      </div>
      <Beeswarm
        data={customers}
        metrics={metrics}
        metric={metric}
        categories={categories}
        groupBy={group === "all" ? null : group}
        groupOrder={{
          plan: ["Starter", "Growth", "Scale"],
          region: ["North America", "Europe", "Asia Pacific"],
        }}
        label={`Customers by ${metricDefinition?.label ?? "MRR"}`}
        summarize={(items, brushed) =>
          brushed
            ? `${items.length} accounts selected · ${usd.format(items.reduce((sum, item) => sum + item.values.mrr, 0))} MRR`
            : `${items.length} accounts · ${usd.format(items.reduce((sum, item) => sum + item.values.mrr, 0))} MRR`
        }
      />
    </section>
  );
}
