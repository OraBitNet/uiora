import * as React from "react";
import { Beeswarm } from "../../registry/uiora/beeswarm/beeswarm";
import type { BeeswarmItem, BeeswarmMetric } from "../../registry/uiora/beeswarm/beeswarm";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";
import "./chart.demo.css";

const categories = [
  { key: "self", label: "Self-serve", count: 186, revenue: 28913, spread: 0.61, months: 5.5, maxMonths: 44 },
  { key: "mid", label: "Mid-market", count: 79, revenue: 194481, spread: 0.4, months: 8.5, maxMonths: 48 },
  { key: "enterprise", label: "Enterprise", count: 35, revenue: 657014, spread: 0.42, months: 15.5, maxMonths: 72 },
];
const regions = ["North America", "Europe", "Asia Pacific"];
const prefixes = ["Aspen", "Bright", "Meadow", "North", "Iron", "Summit", "Cedar", "Silver", "Copper", "Paper", "Clear", "Oak", "Wave", "Atlas", "Green", "Elm", "Stone", "Blue", "River", "Field"];
const industries = ["Analytics", "Health", "Bio", "Robotics", "Studio", "Media", "Labs", "Energy", "Cloud", "Design", "Capital", "Foods", "Works", "Data", "Systems"];

function makeCustomers(): BeeswarmItem[] {
  let seed = 83;
  let nextId = 0;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return categories.flatMap((plan, planIndex) => {
    const weights = Array.from({ length: plan.count }, () => {
      const normal = Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
      const low = plan.key === "mid" ? -2 : -2.7;
      const high = plan.key === "enterprise" ? 1.65 : 2.55;
      return Math.exp(Math.max(low, Math.min(high, normal)) * plan.spread);
    }).sort((first, second) => first - second);
    const sum = weights.reduce((total, value) => total + value, 0);
    let remaining = plan.revenue;
    return weights.map((weight, index) => {
      const id = nextId++;
      const region = (id * 137) % 300;
      const mrr = index === plan.count - 1 ? remaining : Math.round(plan.revenue * weight / sum);
      remaining -= mrr;
      return {
        id: String(id),
        label: `${prefixes[id % prefixes.length]} ${industries[(id + Math.floor(id / 60)) % industries.length]}`,
        category: plan.key,
        values: {
          mrr,
          seats: Math.max(1, Math.round(mrr / (18 + planIndex * 9 + random() * 20))),
          tenure: Math.min(plan.maxMonths, Math.round(2 + planIndex - Math.log(random() * random()) * plan.months)),
        },
        groups: { plan: plan.label, region: regions[region < 129 ? 0 : region < 234 ? 1 : 2] },
      };
    });
  });
}

const customers = makeCustomers();
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const metrics: BeeswarmMetric[] = [
  { key: "mrr", label: "MRR", scale: "log", format: (value) => `$${value.toLocaleString("en-US")}`, formatTick: (value) => `$${compact.format(value)}` },
  { key: "seats", label: "Seats", scale: "log", formatTick: String },
  { key: "tenure", label: "Months", formatTick: String },
];
const metricOptions = metrics.map(({ key, label }) => ({ value: key, label: key === "tenure" ? "Tenure" : label }));
const groupOptions = [
  { value: "all", label: "All" },
  { value: "plan", label: "Plan" },
  { value: "region", label: "Region" },
];
const groupOrder = { plan: categories.map((plan) => plan.label).reverse(), region: regions };

export function CustomerSpread() {
  const titleId = React.useId();
  const [metric, setMetric] = React.useState("mrr");
  const [group, setGroup] = React.useState("all");

  return (
    <section className="uiora-example-card uiora-example-card-beeswarm" aria-labelledby={titleId}>
      <div className="uiora-example-top">
        <h3 id={titleId} className="uiora-example-title">Customers</h3>
        <div className="uiora-example-controls uiora-example-controls-tight">
          <SegmentedControl label="Metric" options={metricOptions} value={metric} onValueChange={setMetric} />
          <SegmentedControl label="Rows" options={groupOptions} value={group} onValueChange={setGroup} />
        </div>
      </div>
      <Beeswarm
        data={customers}
        metrics={metrics}
        metric={metric}
        categories={categories}
        groupBy={group === "all" ? null : group}
        groupOrder={groupOrder}
        height={288}
        label={`Customers by ${metrics.find((entry) => entry.key === metric)?.label}`}
        summarize={(items, brushed) => {
          const mrr = items.reduce((sum, item) => sum + item.values.mrr, 0);
          return `${items.length} ${brushed ? "selected" : items.length === 1 ? "customer" : "customers"}, $${compact.format(mrr)} MRR`;
        }}
      />
    </section>
  );
}
