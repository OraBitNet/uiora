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

const groups: ChordGroup[] = [
  { id: "product", label: "Product", category: "product" },
  { id: "design", label: "Design", category: "product" },
  { id: "engineering", label: "Engineering", category: "product" },
  { id: "data", label: "Data", category: "operations" },
  { id: "sales", label: "Sales", category: "market" },
  { id: "support", label: "Support", category: "market" },
];

const categories: ChordCategory[] = [
  { id: "product", label: "Product" },
  { id: "market", label: "Go to market" },
  { id: "operations", label: "Operations" },
];

const matrices: Record<"q2" | "q3", number[][]> = {
  q2: [
    [0, 18, 34, 10, 8, 6],
    [14, 0, 28, 2, 1, 3],
    [22, 9, 0, 17, 4, 12],
    [16, 3, 12, 0, 9, 5],
    [12, 2, 3, 6, 0, 22],
    [20, 1, 9, 4, 14, 0],
  ],
  q3: [
    [0, 24, 41, 16, 7, 5],
    [19, 0, 33, 4, 2, 4],
    [29, 12, 0, 24, 5, 15],
    [21, 5, 18, 0, 12, 7],
    [15, 3, 4, 9, 0, 26],
    [25, 2, 13, 6, 18, 0],
  ],
};

const periodOptions = [
  { value: "q2", label: "Q2" },
  { value: "q3", label: "Q3" },
];

const handoffs = new Intl.NumberFormat("en-US");

export function TeamHandoffs() {
  const titleId = React.useId();
  const [period, setPeriod] = React.useState<"q2" | "q3">("q3");

  return (
    <section className="s-demo-card s-demo-card-chord" aria-labelledby={titleId}>
      <div className="s-demo-top">
        <div className="s-demo-heading">
          <h3 id={titleId} className="s-demo-title">Team handoffs</h3>
          <p className="s-demo-meta">Cross-team work routed through the quarter.</p>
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
        label={`Team handoffs, ${period.toUpperCase()}`}
        formatValue={(value) => `${handoffs.format(value)} handoffs`}
        defaultActive="product"
        legend
      />
    </section>
  );
}
