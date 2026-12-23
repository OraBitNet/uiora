/**
 * DataGrid 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { DataGrid } from "../../registry/uiora/data-grid/data-grid";
import type {
  DataGridColumn,
  DataGridRow,
} from "../../registry/uiora/data-grid/data-grid";

const columns: DataGridColumn[] = [
  { key: "client", header: "Client", width: 190, pinned: "left", aggregate: "count" },
  { key: "owner", header: "Owner", width: 142 },
  {
    key: "region",
    header: "Region",
    type: "select",
    width: 132,
    options: [
      { value: "na", label: "North America" },
      { value: "eu", label: "Europe" },
      { value: "apac", label: "Asia Pacific" },
    ],
  },
  {
    key: "stage",
    header: "Stage",
    type: "select",
    width: 138,
    options: [
      { value: "review", label: "In review" },
      { value: "legal", label: "Legal" },
      { value: "signature", label: "Signature" },
      { value: "won", label: "Won" },
    ],
  },
  {
    key: "value",
    header: "ARR",
    type: "currency",
    currency: "USD",
    decimals: 0,
    width: 118,
    pinned: "right",
    aggregate: "sum",
  },
  { key: "renewal", header: "Renewal", type: "date", width: 142 },
  { key: "seats", header: "Seats", type: "number", width: 92, aggregate: "sum" },
  { key: "note", header: "Next step", width: 210, editable: false },
];

const rows: DataGridRow[] = [
  { id: "northstar", client: "Northstar Labs", owner: "Maya Chen", region: "na", stage: "signature", value: 84200, renewal: "2026-10-14", seats: 92, note: "Countersignature due Friday" },
  { id: "fieldwork", client: "Fieldwork Studio", owner: "Leo Park", region: "eu", stage: "legal", value: 31800, renewal: "2026-09-28", seats: 28, note: "DPA redlines with counsel" },
  { id: "harbor", client: "Harbor Health", owner: "Sofia Ramirez", region: "na", stage: "review", value: 126500, renewal: "2026-11-02", seats: 118, note: "Security questionnaire returned" },
  { id: "lumen", client: "Lumen Works", owner: "Ines Duarte", region: "apac", stage: "won", value: 68400, renewal: "2026-09-21", seats: 34, note: "Kickoff booked for Monday" },
  { id: "orbit", client: "Orbit Freight", owner: "Ravi Menon", region: "eu", stage: "signature", value: 97200, renewal: "2026-10-19", seats: 101, note: "Waiting on procurement" },
  { id: "monument", client: "Monument Data", owner: "Noah Weber", region: "na", stage: "review", value: 73100, renewal: "2026-10-30", seats: 87, note: "Pricing approval in progress" },
  { id: "kite", client: "Kite & Compass", owner: "Ava Mitchell", region: "apac", stage: "legal", value: 45600, renewal: "2026-11-08", seats: 45, note: "Local entity details needed" },
  { id: "meridian", client: "Meridian Rail", owner: "Jasmine Brooks", region: "eu", stage: "won", value: 148900, renewal: "2026-09-18", seats: 126, note: "Expansion added to order" },
  { id: "tandem", client: "Tandem Legal", owner: "Marcus Johnson", region: "na", stage: "signature", value: 52900, renewal: "2026-10-25", seats: 31, note: "Final signer out until Tuesday" },
  { id: "verdant", client: "Verdant Food", owner: "Chloe Nguyen", region: "eu", stage: "review", value: 28400, renewal: "2026-10-07", seats: 22, note: "Needs updated order form" },
  { id: "sora", client: "Sora Systems", owner: "Mateo Alvarez", region: "apac", stage: "won", value: 81500, renewal: "2026-09-24", seats: 74, note: "Invoice sent to finance" },
  { id: "civic", client: "Civic Thread", owner: "Jordan Reyes", region: "na", stage: "legal", value: 39400, renewal: "2026-11-15", seats: 41, note: "Reviewing data residency clause" },
];

export function Renewals() {
  const titleId = React.useId();

  return (
    <section className="s-demo-card s-demo-card-grid" aria-labelledby={titleId}>
      <div className="s-demo-heading">
        <h3 id={titleId} className="s-demo-title">
          Renewals
        </h3>
        <p className="s-demo-meta">
          Edit cells, drag the fill handle, or paste a range from a spreadsheet.
        </p>
      </div>
      <DataGrid
        columns={columns}
        defaultRows={rows}
        label="Renewal pipeline"
        defaultGroupBy="stage"
        defaultSort={[{ key: "renewal", direction: "asc" }]}
        defaultSelectedIds={["northstar", "orbit"]}
        exportFileName="renewal-pipeline"
        maxHeight={430}
      />
    </section>
  );
}
