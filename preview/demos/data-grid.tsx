import * as React from "react";
import { RotateCcw } from "lucide-react";
import { DataGrid } from "../../registry/uiora/data-grid/data-grid";
import type { DataGridColumn, DataGridRow } from "../../registry/uiora/data-grid/data-grid";
import "./data-grid.demo.css";

const owners = [
  ["Owen Park", "mateo-alvarez"], ["Tyler Hayes", "tyler-hayes"], ["Marcus Johnson", "marcus-johnson"],
  ["Daniel Kim", "daniel-kim"], ["Noah Bennett", "nathan-cole"], ["Emma Collins", "emma-collins"],
  ["Priya Raman", "jasmine-brooks"], ["Ryan Sullivan", "ryan-sullivan"], ["Hannah Walsh", "hannah-walsh"],
  ["Ava Mitchell", "ava-mitchell"],
];
const regions = ["Latin America", "Europe", "Asia Pacific", "North America"];
const stages = ["Closed won", "Proposal", "Committed", "Discovery", "Negotiation"];
const clients = ["Northwind", "Lumen", "Cedar", "Brightline", "Harbor", "Pinecrest", "Atlas", "Summit", "Fieldstone", "Marigold", "Keystone", "Redwood", "Bluebird", "Copper Creek"];
const options = (values: string[]) => values.map((value) => ({ value, label: value }));

const columns: DataGridColumn[] = [
  { key: "client", header: "Client", width: 188, pinned: "left" },
  {
    key: "owner", header: "Owner", type: "select", width: 172,
    options: options(owners.map(([name]) => name)),
    render: (value, _row, display) => {
      const face = owners.find(([name]) => name === value)?.[1];
      return (
        <span className="uiora-example-grid-owner">
          {face && <img src={`/media/people/${face}.svg`} alt="" />}
          {display}
        </span>
      );
    },
  },
  { key: "region", header: "Region", type: "select", width: 144, options: options(regions) },
  { key: "stage", header: "Stage", type: "select", width: 132, options: options(stages) },
  { key: "seats", header: "Seats", type: "number", width: 96, aggregate: "sum" },
  { key: "arr", header: "ARR", type: "currency", decimals: 0, width: 128, aggregate: "sum" },
  { key: "health", header: "Health", type: "percent", decimals: 0, width: 104, aggregate: "avg" },
  { key: "renews", header: "Renews", type: "date", width: 132 },
];

const accounts = [
  [0, 0, 0, 40, 240, 49, "2026-09-23"],
  [1, 1, 0, 105, 360, 90, "2027-08-28"],
  [1, 0, 1, 230, 420, 64, "2026-10-21"],
  [2, 2, 1, 115, 360, 78, "2026-09-23"],
  [3, 0, 2, 10, 420, 72, "2027-04-05"],
  [2, 1, 0, 470, 360, 72, "2027-03-25"],
  [4, 0, 3, 45, 360, 95, "2026-09-13"],
  [0, 2, 4, 255, 420, 93, "2026-10-05"],
  [2, 1, 3, 660, 360, 82, "2027-02-04"],
  [4, 1, 4, 175, 420, 44, "2027-03-10"],
  [5, 2, 3, 15, 300, 76, "2026-09-19"],
  [6, 3, 3, 230, 240, 89, "2026-12-21"],
  [0, 3, 4, 730, 300, 75, "2027-05-14"],
  [2, 3, 3, 140, 300, 80, "2026-10-20"],
] as const;

function makeRows(): DataGridRow[] {
  let seed = 2026;
  const random = (limit: number) => {
    seed = (seed * 16807) % 2147483647;
    return Math.floor(seed / 2147483647 * limit);
  };
  return Array.from({ length: 10_000 }, (_, index) => {
    const [owner, region, stage, seats, price, health, renews] = accounts[index] ?? [
      random(owners.length), random(regions.length), random(stages.length),
      5 * (1 + random(95)), 240 + 60 * random(4), 40 + random(60),
      new Date(Date.UTC(2026, 8, 1 + random(365))).toISOString().slice(0, 10),
    ];
    return {
      id: String(index),
      client: clients[index] ?? `${clients[index % clients.length]} ${Math.floor(index / clients.length) + 1}`,
      owner: owners[owner][0], region: regions[region], stage: stages[stage],
      seats, arr: seats * price, health: health / 100, renews,
    };
  });
}

const rows = makeRows();

export function Renewals() {
  const titleId = React.useId();
  const [revision, setRevision] = React.useState(0);
  const [dirty, setDirty] = React.useState(false);
  const markDirty = () => setDirty(true);

  return (
    <section className="uiora-example-card-grid" aria-labelledby={titleId}>
      <div className="uiora-example-top">
        <h3 id={titleId} className="uiora-example-title">Renewals</h3>
        <button
          className="uiora-example-grid-reset"
          type="button"
          disabled={!dirty}
          onClick={() => {
            setRevision((value) => value + 1);
            setDirty(false);
          }}
        >
          <RotateCcw size={16} strokeWidth={1.5} aria-hidden="true" />
          Reset
        </button>
      </div>
      <DataGrid
        key={revision}
        columns={columns}
        defaultRows={rows}
        defaultDensity="spacious"
        label="Renewals"
        onRowsChange={markDirty}
        onFiltersChange={markDirty}
        onSearchChange={markDirty}
        onSelectionChange={markDirty}
        onSortChange={markDirty}
        onPinnedColumnsChange={markDirty}
        onHiddenColumnsChange={markDirty}
        onGroupByChange={markDirty}
        onDensityChange={markDirty}
        maxHeight={440}
      />
    </section>
  );
}
