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
import "./chart.demo.css";

const nodes: SankeyNode[] = [
  { id: "organic", label: "Organic" },
  { id: "paid", label: "Paid" },
  { id: "referral", label: "Referral" },
  { id: "active", label: "Activated" },
  { id: "inactive", label: "Not activated" },
  { id: "free", label: "Free" },
  { id: "pro", label: "Pro" },
  { id: "team", label: "Team" },
  { id: "retained", label: "Retained" },
  { id: "churned", label: "Churned" },
];

const journeys = [
  { source: "organic", target: "active", q2: 2860, q3: 3380 },
  { source: "paid", target: "active", q2: 1420, q3: 1990 },
  { source: "referral", target: "active", q2: 1120, q3: 1640 },
  { source: "organic", target: "inactive", q2: 1740, q3: 1820 },
  { source: "paid", target: "inactive", q2: 2080, q3: 1910 },
  { source: "referral", target: "inactive", q2: 380, q3: 460 },
  { source: "active", target: "free", q2: 3310, q3: 3860 },
  { source: "active", target: "pro", q2: 1560, q3: 2310 },
  { source: "active", target: "team", q2: 530, q3: 840 },
  { source: "free", target: "retained", q2: 1690, q3: 2120 },
  { source: "pro", target: "retained", q2: 1240, q3: 1960 },
  { source: "team", target: "retained", q2: 480, q3: 790 },
  { source: "free", target: "churned", q2: 1620, q3: 1740 },
  { source: "pro", target: "churned", q2: 320, q3: 350 },
  { source: "team", target: "churned", q2: 50, q3: 50 },
];

const columns = ["Source", "Activation", "Plan", "90 days"];
const periodOptions = [
  { value: "q2", label: "Q2" },
  { value: "q3", label: "Q3" },
];
const number = new Intl.NumberFormat("en-US");

export function SignupJourney() {
  const titleId = React.useId();
  const [period, setPeriod] = React.useState<"q2" | "q3">("q3");
  const links: SankeyLink[] = journeys.map((journey) => ({
    source: journey.source,
    target: journey.target,
    value: journey[period],
  }));
  const total = links
    .filter((link) => link.target === "active" || link.target === "inactive")
    .reduce((sum, link) => sum + link.value, 0);

  return (
    <section className="uiora-example-card uiora-example-card-sankey" aria-labelledby={titleId}>
      <div className="uiora-example-top">
        <div className="uiora-example-heading">
          <h3 id={titleId} className="uiora-example-title">Signup journey</h3>
          <p className="uiora-example-meta">{number.format(total)} signups</p>
        </div>
        <SegmentedControl
          label="Quarter"
          options={periodOptions}
          value={period}
          onValueChange={(value) => setPeriod(value === "q2" ? "q2" : "q3")}
        />
      </div>
      <SankeyFlow
        nodes={nodes}
        links={links}
        columns={columns}
        label={`Signup journey, ${period === "q2" ? "Apr to Jun" : "Jul to Sep"} 2026`}
        unit="people"
        totalLabel="signups"
        height={340}
        particleToggle
      />
    </section>
  );
}
