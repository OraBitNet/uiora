/**
 * SankeyFlow 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { SankeyFlow } from "../../registry/uiora/sankey-flow/sankey-flow";
import type {
  SankeyLink,
  SankeyNode,
} from "../../registry/uiora/sankey-flow/sankey-flow";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

interface Journey {
  nodes: SankeyNode[];
  links: SankeyLink[];
}

const journeys: Record<"q2" | "q3", Journey> = {
  q2: {
    nodes: [
      { id: "organic", label: "Organic search" },
      { id: "social", label: "Social" },
      { id: "referral", label: "Referral" },
      { id: "events", label: "Events" },
      { id: "signup", label: "Signed up" },
      { id: "workspace", label: "Workspace created" },
      { id: "invited", label: "Invited team" },
      { id: "free", label: "Free" },
      { id: "starter", label: "Starter" },
      { id: "scale", label: "Scale" },
      { id: "retained", label: "Retained" },
      { id: "expanded", label: "Expanded" },
      { id: "churned", label: "Churned" },
    ],
    links: [
      { source: "organic", target: "signup", value: 4200 },
      { source: "social", target: "signup", value: 1850 },
      { source: "referral", target: "signup", value: 1520 },
      { source: "events", target: "signup", value: 680 },
      { source: "signup", target: "workspace", value: 6110 },
      { source: "signup", target: "invited", value: 860 },
      { source: "workspace", target: "free", value: 3980 },
      { source: "workspace", target: "starter", value: 1540 },
      { source: "workspace", target: "scale", value: 590 },
      { source: "invited", target: "starter", value: 520 },
      { source: "invited", target: "scale", value: 340 },
      { source: "free", target: "retained", value: 2960 },
      { source: "free", target: "churned", value: 1020 },
      { source: "starter", target: "retained", value: 1710 },
      { source: "starter", target: "expanded", value: 350 },
      { source: "scale", target: "retained", value: 780 },
      { source: "scale", target: "expanded", value: 150 },
    ],
  },
  q3: {
    nodes: [
      { id: "organic", label: "Organic search" },
      { id: "social", label: "Social" },
      { id: "referral", label: "Referral" },
      { id: "events", label: "Events" },
      { id: "signup", label: "Signed up" },
      { id: "workspace", label: "Workspace created" },
      { id: "invited", label: "Invited team" },
      { id: "free", label: "Free" },
      { id: "starter", label: "Starter" },
      { id: "scale", label: "Scale" },
      { id: "retained", label: "Retained" },
      { id: "expanded", label: "Expanded" },
      { id: "churned", label: "Churned" },
    ],
    links: [
      { source: "organic", target: "signup", value: 5120 },
      { source: "social", target: "signup", value: 2240 },
      { source: "referral", target: "signup", value: 1980 },
      { source: "events", target: "signup", value: 940 },
      { source: "signup", target: "workspace", value: 7420 },
      { source: "signup", target: "invited", value: 1120 },
      { source: "workspace", target: "free", value: 4410 },
      { source: "workspace", target: "starter", value: 2090 },
      { source: "workspace", target: "scale", value: 920 },
      { source: "invited", target: "starter", value: 640 },
      { source: "invited", target: "scale", value: 480 },
      { source: "free", target: "retained", value: 3380 },
      { source: "free", target: "churned", value: 1030 },
      { source: "starter", target: "retained", value: 2310 },
      { source: "starter", target: "expanded", value: 420 },
      { source: "scale", target: "retained", value: 1180 },
      { source: "scale", target: "expanded", value: 220 },
    ],
  },
};

const columns = ["Source", "Activation", "Plan", "After 90 days"];

const periodOptions = [
  { value: "q2", label: "Q2" },
  { value: "q3", label: "Q3" },
];

const number = new Intl.NumberFormat("en-US");

export function SignupJourney() {
  const titleId = React.useId();
  const [period, setPeriod] = React.useState<"q2" | "q3">("q3");
  const journey = journeys[period];

  return (
    <section className="s-demo-card s-demo-card-sankey" aria-labelledby={titleId}>
      <div className="s-demo-top">
        <div className="s-demo-heading">
          <h3 id={titleId} className="s-demo-title">
            Signup journey
          </h3>
          <p className="s-demo-meta">
            {number.format(
              journey.nodes
                .filter((node) => ["organic", "social", "referral", "events"].includes(node.id))
                .reduce((sum, node) => {
                  const link = journey.links.find((item) => item.source === node.id);
                  return sum + (link?.value ?? 0);
                }, 0),
            )}{" "}
            visitors · {period.toUpperCase()}
          </p>
        </div>
        <SegmentedControl
          label="Quarter"
          options={periodOptions}
          value={period}
          onValueChange={(value) => setPeriod(value as "q2" | "q3")}
        />
      </div>
      <SankeyFlow
        nodes={journey.nodes}
        links={journey.links}
        columns={columns}
        label={`Signup journey, ${period.toUpperCase()}`}
        unit="visitors"
        totalLabel="all visitors"
        height={390}
        formatValue={(value) => number.format(value)}
        particleToggle
      />
    </section>
  );
}
