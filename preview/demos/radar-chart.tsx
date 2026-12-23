/**
 * RadarChart 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { RadarChart } from "../../registry/uiora/radar-chart/radar-chart";
import type {
  RadarAxis,
  RadarSeries,
} from "../../registry/uiora/radar-chart/radar-chart";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const axes: RadarAxis[] = [
  { key: "cost", label: "Cost of living" },
  { key: "climate", label: "Climate" },
  { key: "food", label: "Food" },
  { key: "transit", label: "Transit" },
  { key: "safety", label: "Safety" },
  { key: "culture", label: "Culture" },
];

const cityValues: Record<string, Record<string, number>> = {
  lisbon: { cost: 78, climate: 92, food: 88, transit: 74, safety: 84, culture: 90 },
  berlin: { cost: 68, climate: 62, food: 80, transit: 92, safety: 76, culture: 96 },
  toronto: { cost: 52, climate: 55, food: 74, transit: 70, safety: 82, culture: 78 },
  austin: { cost: 60, climate: 72, food: 86, transit: 50, safety: 70, culture: 81 },
};

const comparisonOptions = [
  { value: "berlin", label: "Berlin" },
  { value: "toronto", label: "Toronto" },
  { value: "austin", label: "Austin" },
];

export function CityCompare() {
  const titleId = React.useId();
  const [comparison, setComparison] = React.useState("berlin");
  const series: RadarSeries[] = [
    { key: "lisbon", label: "Lisbon", values: cityValues.lisbon ?? {} },
    {
      key: comparison,
      label: comparison.charAt(0).toUpperCase() + comparison.slice(1),
      values: cityValues[comparison] ?? {},
    },
  ];

  return (
    <section className="s-demo-card s-demo-card-radar" aria-labelledby={titleId}>
      <div className="s-demo-top">
        <div className="s-demo-heading">
          <h3 id={titleId} className="s-demo-title">
            Compare Lisbon with
          </h3>
          <p className="s-demo-meta">Normalized livability scores, 0–100</p>
        </div>
        <SegmentedControl
          label="Comparison city"
          options={comparisonOptions}
          value={comparison}
          onValueChange={setComparison}
        />
      </div>
      <RadarChart
        axes={axes}
        series={series}
        label={`Lisbon compared with ${series[1]?.label ?? "another city"}`}
        max={100}
        legend
        formatValue={(value) => `${Math.round(value)} / 100`}
      />
    </section>
  );
}
