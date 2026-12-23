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
import "./chart.demo.css";

const axes: RadarAxis[] = [
  { key: "talent", label: "Talent pool" },
  { key: "cost", label: "Affordability" },
  { key: "transit", label: "Transit" },
  { key: "time", label: "Time zone fit" },
  { key: "quality", label: "Quality of life" },
  { key: "tax", label: "Tax climate" },
];

const cityValues: Record<string, Record<string, number>> = {
  lisbon: { talent: 64, cost: 78, transit: 71, time: 88, quality: 86, tax: 66 },
  berlin: { talent: 86, cost: 58, transit: 92, time: 80, quality: 78, tax: 46 },
  toronto: { talent: 81, cost: 42, transit: 64, time: 72, quality: 82, tax: 55 },
  austin: { talent: 74, cost: 54, transit: 26, time: 60, quality: 71, tax: 84 },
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
    <section className="uiora-example-card uiora-example-card-radar" aria-labelledby={titleId}>
      <div className="uiora-example-top uiora-example-top-start">
        <h3 id={titleId} className="uiora-example-title">Compare Lisbon with</h3>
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
        label={`Office locations, Lisbon and ${series[1]?.label ?? "another city"}`}
        max={100}
        legend
      />
    </section>
  );
}
