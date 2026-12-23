/**
 * Sunburst 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Sunburst } from "../../registry/uiora/sunburst/sunburst";
import type { SunburstNode } from "../../registry/uiora/sunburst/sunburst";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const spend: Record<"aug" | "sep", SunburstNode> = {
  aug: {
    id: "cloud",
    label: "Cloud spend",
    children: [
      {
        id: "compute",
        label: "Compute",
        children: [
          {
            id: "instances",
            label: "Instances",
            children: [
              { id: "instances-web", label: "Web tier", value: 48200 },
              { id: "instances-api", label: "API tier", value: 61900 },
              { id: "instances-batch", label: "Batch", value: 27400 },
            ],
          },
          {
            id: "kubernetes",
            label: "Kubernetes",
            children: [
              { id: "kubernetes-prod", label: "Production", value: 55100 },
              { id: "kubernetes-dev", label: "Development", value: 18900 },
            ],
          },
          { id: "functions", label: "Functions", value: 12800 },
        ],
      },
      {
        id: "storage",
        label: "Storage",
        children: [
          {
            id: "object",
            label: "Object storage",
            children: [
              { id: "object-media", label: "Media", value: 24600 },
              { id: "object-backups", label: "Backups", value: 17400 },
            ],
          },
          { id: "block", label: "Block volumes", value: 21900 },
          { id: "archive", label: "Archives", value: 7400 },
        ],
      },
      {
        id: "data",
        label: "Data",
        children: [
          {
            id: "warehouse",
            label: "Warehouse",
            children: [
              { id: "warehouse-analytics", label: "Analytics", value: 31500 },
              { id: "warehouse-ml", label: "ML features", value: 14200 },
            ],
          },
          { id: "streaming", label: "Streaming", value: 9800 },
          { id: "cache", label: "Cache", value: 6100 },
        ],
      },
      {
        id: "network",
        label: "Network",
        children: [
          {
            id: "egress",
            label: "Egress",
            children: [
              { id: "egress-web", label: "Web traffic", value: 15400 },
              { id: "egress-api", label: "API traffic", value: 8600 },
            ],
          },
          { id: "cdn", label: "CDN", value: 11200 },
          { id: "dns", label: "DNS", value: 2100 },
        ],
      },
    ],
  },
  sep: {
    id: "cloud",
    label: "Cloud spend",
    children: [
      {
        id: "compute",
        label: "Compute",
        children: [
          {
            id: "instances",
            label: "Instances",
            children: [
              { id: "instances-web", label: "Web tier", value: 49800 },
              { id: "instances-api", label: "API tier", value: 67400 },
              { id: "instances-batch", label: "Batch", value: 24600 },
            ],
          },
          {
            id: "kubernetes",
            label: "Kubernetes",
            children: [
              { id: "kubernetes-prod", label: "Production", value: 58900 },
              { id: "kubernetes-dev", label: "Development", value: 17300 },
            ],
          },
          { id: "functions", label: "Functions", value: 13600 },
        ],
      },
      {
        id: "storage",
        label: "Storage",
        children: [
          {
            id: "object",
            label: "Object storage",
            children: [
              { id: "object-media", label: "Media", value: 26800 },
              { id: "object-backups", label: "Backups", value: 18100 },
            ],
          },
          { id: "block", label: "Block volumes", value: 20400 },
          { id: "archive", label: "Archives", value: 7900 },
        ],
      },
      {
        id: "data",
        label: "Data",
        children: [
          {
            id: "warehouse",
            label: "Warehouse",
            children: [
              { id: "warehouse-analytics", label: "Analytics", value: 34100 },
              { id: "warehouse-ml", label: "ML features", value: 16800 },
            ],
          },
          { id: "streaming", label: "Streaming", value: 10900 },
          { id: "cache", label: "Cache", value: 5700 },
        ],
      },
      {
        id: "network",
        label: "Network",
        children: [
          {
            id: "egress",
            label: "Egress",
            children: [
              { id: "egress-web", label: "Web traffic", value: 16200 },
              { id: "egress-api", label: "API traffic", value: 9300 },
            ],
          },
          { id: "cdn", label: "CDN", value: 10500 },
          { id: "dns", label: "DNS", value: 2200 },
        ],
      },
    ],
  },
};

const periodOptions = [
  { value: "aug", label: "Aug" },
  { value: "sep", label: "Sep" },
];

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export function CloudSpend() {
  const titleId = React.useId();
  const [period, setPeriod] = React.useState<"aug" | "sep">("sep");

  return (
    <section className="s-demo-card s-demo-card-sunburst" aria-labelledby={titleId}>
      <div className="s-demo-top">
        <div className="s-demo-heading">
          <h3 id={titleId} className="s-demo-title">
            Cloud spend
          </h3>
          <p className="s-demo-meta">By service and account · {period.toUpperCase()}</p>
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
        label={`Cloud spend, ${period.toUpperCase()}`}
        depth={3}
        size={380}
        defaultFocus="cloud"
        formatValue={(value) => currency.format(value)}
        legend
      />
    </section>
  );
}
