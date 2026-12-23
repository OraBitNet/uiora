/**
 * RaceBarChart 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { RaceBarChart } from "../../registry/uiora/race-bar-chart/race-bar-chart";
import type {
  RaceBarFrame,
  RaceBarGroup,
  RaceBarItem,
} from "../../registry/uiora/race-bar-chart/race-bar-chart";
import "./chart.demo.css";

const groups: RaceBarGroup[] = [
  { id: "furniture", label: "Furniture" },
  { id: "lighting", label: "Lighting" },
  { id: "textiles", label: "Textiles" },
  { id: "tableware", label: "Tableware" },
];

const items: (RaceBarItem & { revenue: number[] })[] = [
  { id: "chair", label: "Oak lounge chair", group: "furniture", revenue: [14, 30, 52, 86, 138, 208, 296, 400, 520, 658, 814, 992] },
  { id: "throw", label: "Linen throw", group: "textiles", revenue: [92, 170, 222, 256, 280, 296, 310, 326, 352, 400, 480, 598] },
  { id: "mushroom", label: "Mushroom lamp", group: "lighting", revenue: [66, 128, 186, 240, 291, 339, 385, 435, 492, 560, 638, 728] },
  { id: "carafe", label: "Glass carafe", group: "tableware", revenue: [10, 22, 40, 70, 122, 206, 304, 394, 448, 474, 492, 522] },
  { id: "cups", label: "Stoneware cups", group: "tableware", revenue: [44, 86, 130, 171, 213, 253, 291, 331, 373, 418, 470, 540] },
  { id: "bowls", label: "Stacked bowls", group: "tableware", revenue: [27, 53, 81, 110, 137, 165, 191, 218, 247, 277, 313, 360] },
  { id: "ceramic", label: "Ceramic lamp", group: "lighting", revenue: [18, 38, 59, 79, 101, 122, 144, 168, 194, 222, 253, 287] },
  { id: "sideboard", label: "Walnut sideboard", group: "furniture", revenue: [75, 138, 195, 246, 291, 330, 366, 399, 438, 483, 534, 588] },
  { id: "pillow", label: "Striped pillow", group: "textiles", revenue: [10, 21, 34, 50, 67, 85, 104, 121, 137, 153, 171, 194] },
  { id: "rug", label: "Wool rug", group: "textiles", revenue: [40, 74, 102, 122, 137, 148, 157, 168, 186, 216, 256, 306] },
];

const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const frames: RaceBarFrame[] = months.map((period, index) => ({
  period,
  values: Object.fromEntries(items.map((item) => [item.id, item.revenue[index] * 1000])),
}));

function usd(value: number) {
  return value >= 1000000
    ? `$${(value / 1000000).toFixed(2)}M`
    : `$${Math.round(value / 1000)}K`;
}

export function RevenueByProduct() {
  const titleId = React.useId();
  return (
    <section className="uiora-example-card uiora-example-card-race" aria-labelledby={titleId}>
      <div className="uiora-example-heading">
        <h3 id={titleId} className="uiora-example-title">Revenue by product</h3>
        <p className="uiora-example-meta">Year to date, 2025</p>
      </div>
      <RaceBarChart
        items={items}
        frames={frames}
        groups={groups}
        label="Revenue by product, year to date 2025"
        formatValue={usd}
        formatTick={usd}
        bars={6}
        highlight="chair"
        frameDuration={1500}
        autoPlay
      />
    </section>
  );
}
