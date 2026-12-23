/**
 * Sunburst 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Sunburst } from "../../registry/uiora/sunburst/sunburst";
import type { SunburstNode } from "../../registry/uiora/sunburst/sunburst";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";
import "./chart.demo.css";

type Service = [name: string, august: number, september: number];

const teams: Record<string, Record<string, Service[]>> = {
  Platform: {
    Compute: [["api-cluster", 18240, 18930], ["batch-workers", 9420, 8170], ["edge-cache", 4080, 4300]],
    Storage: [["object-store", 6210, 6480], ["backups", 2130, 2200]],
    Network: [["load-balancers", 3330, 3340], ["egress", 5770, 6420]],
  },
  Data: {
    Warehouse: [["analytics-wh", 22500, 23880], ["etl-jobs", 7830, 7130]],
    Streaming: [["event-bus", 6430, 6870], ["connectors", 2910, 3040]],
    Lake: [["raw-zone", 5110, 5380], ["curated-zone", 3680, 3760]],
  },
  ML: {
    Training: [["gpu-train", 24600, 38910], ["experiments", 5220, 6870]],
    Inference: [["model-serving", 11340, 12050], ["embeddings", 3430, 3970]],
  },
  Product: {
    Web: [["web-app", 6130, 6260], ["previews", 2430, 1180]],
    Mobile: [["push-service", 1210, 1260], ["api-gateway", 3910, 4000]],
    Search: [["search-index", 4630, 4900]],
  },
  Security: {
    Logging: [["siem-logs", 5440, 5610], ["audit", 1120, 1140]],
    Scanning: [["code-scan", 1640, 1720], ["secrets", 420, 430]],
  },
};

function cloudSpend(month: "aug" | "sep"): SunburstNode {
  return {
    id: "cloud",
    label: "All teams",
    children: Object.entries(teams).map(([team, services]) => ({
      id: team,
      label: team,
      children: Object.entries(services).map(([service, accounts]) => ({
        id: service,
        label: service,
        children: accounts.map(([account, august, september]) => ({
          id: account,
          label: account,
          value: month === "aug" ? august : september,
        })),
      })),
    })),
  };
}

const spend = { aug: cloudSpend("aug"), sep: cloudSpend("sep") };
const periodOptions = [
  { value: "aug", label: "Aug" },
  { value: "sep", label: "Sep" },
];

function currency(value: number) {
  return value >= 1000 ? `$${(value / 1000).toFixed(1)}K` : `$${value}`;
}

export function CloudSpend() {
  const titleId = React.useId();
  const [period, setPeriod] = React.useState<"aug" | "sep">("sep");
  const month = period === "aug" ? "August 2026" : "September 2026";

  return (
    <section className="uiora-example-card uiora-example-card-sunburst" aria-labelledby={titleId}>
      <div className="uiora-example-top">
        <div className="uiora-example-heading">
          <h3 id={titleId} className="uiora-example-title">
            Cloud spend
          </h3>
          <p className="uiora-example-meta">{month}</p>
        </div>
        <SegmentedControl
          label="Month"
          options={periodOptions}
          value={period}
          onValueChange={(value) => setPeriod(value as "aug" | "sep")}
        />
      </div>
      <Sunburst
        data={spend[period]}
        label={`Cloud spend, ${month}`}
        depth={3}
        defaultFocus="cloud"
        formatValue={currency}
        legend
      />
    </section>
  );
}
