/**
 * Treemap 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";
import { Treemap } from "../../registry/uiora/treemap/treemap";
import type { TreemapNode } from "../../registry/uiora/treemap/treemap";

type RegionRow = [string, number, number, number, number];

const treemapRegions: Record<string, RegionRow[]> = {
  "North America": [
    ["United States", 18400, 4210, 24, 112],
    ["Canada", 2350, 690, 19, 108],
    ["Mexico", 610, 240, 41, 101],
  ],
  Europe: [
    ["Germany", 4120, 1180, 28, 114],
    ["United Kingdom", 3860, 1090, 17, 109],
    ["France", 2240, 720, 22, 106],
    ["Netherlands", 1310, 410, 31, 115],
    ["Nordics", 1580, 430, 26, 117],
    ["Spain", 890, 330, 36, 103],
  ],
  "Asia Pacific": [
    ["Japan", 2760, 520, 33, 111],
    ["Australia", 1690, 510, 21, 107],
    ["India", 980, 610, 58, 99],
    ["Singapore", 720, 190, 29, 110],
    ["South Korea", 840, 230, 45, 104],
  ],
  "Latin America": [
    ["Brazil", 1240, 560, 49, 102],
    ["Chile", 330, 140, 27, 100],
    ["Colombia", 290, 150, 52, 98],
    ["Argentina", 260, 130, 12, 95],
  ],
};

const treemapPlans = [
  { id: "team", label: "Team", arr: 0.22, customers: 0.62, growth: -4, retention: -9 },
  { id: "business", label: "Business", arr: 0.38, customers: 0.3, growth: 1, retention: 0 },
  { id: "enterprise", label: "Enterprise", arr: 0.4, customers: 0.08, growth: 6, retention: 8 },
];

const treemapSlug = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const treemapSizeOptions = [
  { value: "arr", label: "ARR" },
  { value: "customers", label: "Customers" },
];

const treemapShadeOptions = [
  { value: "growth", label: "Growth" },
  { value: "retention", label: "Retention" },
];

const treemapMoney = (value: number) =>
  value >= 1e3 ? `$${(value / 1e3).toFixed(1)}M` : `$${Math.round(value)}K`;
const treemapCustomers = (value: number) =>
  value >= 1e3 ? `${(value / 1e3).toFixed(1)}K` : `${Math.round(value)}`;

export function BookOfBusiness() {
  const labelId = React.useId();
  const [size, setSize] = React.useState<"arr" | "customers">("arr");
  const [shade, setShade] = React.useState<"growth" | "retention">("growth");

  const data = React.useMemo<TreemapNode>(
    () => ({
      id: "all",
      label: "All regions",
      children: Object.entries(treemapRegions).map(([region, rows]) => ({
        id: treemapSlug(region),
        label: region,
        children: rows.map(([country, arr, customers, growth, retention]) => ({
          id: `${treemapSlug(region)}/${treemapSlug(country)}`,
          label: country,
          children: treemapPlans.map((plan) => ({
            id: `${treemapSlug(region)}/${treemapSlug(country)}/${plan.id}`,
            label: plan.label,
            value:
              Math.round(
                (size === "arr"
                  ? arr * plan.arr
                  : customers * plan.customers) * 10,
              ) / 10,
            color:
              shade === "growth"
                ? growth + plan.growth
                : retention + plan.retention,
          })),
        })),
      })),
    }),
    [size, shade],
  );

  return (
    <section
      className="s-demo-card s-demo-card-treemap"
      aria-labelledby={labelId}
    >
      <div className="s-demo-top">
        <div className="s-demo-heading">
          <h3 id={labelId} className="s-demo-title">
            Book of business
          </h3>
          <p className="s-demo-meta">By region, country, and plan</p>
        </div>
        <div className="s-demo-controls s-demo-controls-tight">
          <SegmentedControl
            label="Size by"
            options={treemapSizeOptions}
            value={size}
            onValueChange={(next) => setSize(next as "arr" | "customers")}
          />
          <SegmentedControl
            label="Shade by"
            options={treemapShadeOptions}
            value={shade}
            onValueChange={(next) =>
              setShade(next as "growth" | "retention")
            }
          />
        </div>
      </div>
      <Treemap
        data={data}
        label={size === "arr" ? "Annual recurring revenue" : "Customers"}
        formatValue={size === "arr" ? treemapMoney : treemapCustomers}
        colorLabel={shade === "growth" ? "Growth" : "Net retention"}
        formatColor={(value) =>
          shade === "growth"
            ? `${value > 0 ? "+" : ""}${Math.round(value)}%`
            : `${Math.round(value)}%`
        }
      />
    </section>
  );
}
