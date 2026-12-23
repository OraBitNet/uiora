/**
 * ChordDiagram 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { ChordDiagram } from "../../registry/uiora/chord-diagram/chord-diagram";
import type {
  ChordCategory,
  ChordGroup,
} from "../../registry/uiora/chord-diagram/chord-diagram";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";
import "./chart.demo.css";

const groups: ChordGroup[] = [
  { id: "design", label: "Design", category: "build" },
  { id: "product", label: "Product", category: "build" },
  { id: "engineering", label: "Engineering", category: "build" },
  { id: "qa", label: "QA", category: "build" },
  { id: "support", label: "Support", category: "market" },
  { id: "sales", label: "Sales", category: "market" },
  { id: "data", label: "Data", category: "insight" },
];

const categories: ChordCategory[] = [
  { id: "build", label: "Build" },
  { id: "market", label: "Go to market" },
  { id: "insight", label: "Insight" },
];

const matrices: Record<"q2" | "q3", number[][]> = {
  q2: [
    [0, 42, 118, 6, 4, 12, 8],
    [56, 0, 164, 18, 22, 30, 26],
    [38, 61, 0, 142, 20, 6, 34],
    [4, 12, 126, 0, 9, 0, 3],
    [8, 47, 88, 24, 0, 31, 12],
    [14, 72, 18, 0, 36, 0, 21],
    [6, 29, 40, 2, 5, 17, 0],
  ],
  q3: [
    [0, 48, 132, 8, 6, 10, 12],
    [61, 0, 181, 20, 30, 26, 38],
    [44, 70, 0, 168, 36, 8, 52],
    [5, 15, 149, 0, 14, 0, 4],
    [10, 66, 141, 39, 0, 44, 18],
    [12, 64, 20, 0, 52, 0, 26],
    [9, 44, 71, 3, 8, 24, 0],
  ],
};

const periodOptions = [
  { value: "q2", label: "Q2" },
  { value: "q3", label: "Q3" },
];

export function TeamHandoffs() {
  const titleId = React.useId();
  const [period, setPeriod] = React.useState<"q2" | "q3">("q3");
  const quarter = `${period.toUpperCase()} 2026`;

  return (
    <section className="uiora-example-card uiora-example-card-chord" aria-labelledby={titleId}>
      <div className="uiora-example-top">
        <div className="uiora-example-heading">
          <h3 id={titleId} className="uiora-example-title">Team handoffs</h3>
          <p className="uiora-example-meta">Tickets, {quarter}</p>
        </div>
        <SegmentedControl
          label="Quarter"
          options={periodOptions}
          value={period}
          onValueChange={(value) => setPeriod(value as "q2" | "q3")}
        />
      </div>
      <ChordDiagram
        groups={groups}
        matrix={matrices[period]}
        categories={categories}
        label={`Tickets handed between teams, ${quarter}`}
        legend
      />
    </section>
  );
}
