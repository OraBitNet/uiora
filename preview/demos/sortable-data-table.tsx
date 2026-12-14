/**
 * SortableDataTable 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { SortableDataTable } from "../../registry/uiora/sortable-data-table/sortable-data-table";
import type { DataColumn } from "../../registry/uiora/sortable-data-table/sortable-data-table";

type Project = { id: string; name: string; owner: string; budget: number };

const projects: Project[] = [
  { id: "atlas", name: "Atlas onboarding", owner: "Maya Chen", budget: 128000 },
  { id: "billing", name: "Billing revamp", owner: "Leo Park", budget: 94200 },
  { id: "docs", name: "Docs search", owner: "Sofia Ramirez", budget: 45600 },
  { id: "invoice", name: "Invoice export", owner: "Noah Weber", budget: 210500 },
  { id: "mobile-nav", name: "Mobile navigation", owner: "Ines Duarte", budget: 73500 },
  { id: "pricing", name: "Pricing page", owner: "Ravi Menon", budget: 167800 },
];

const projectColumns: DataColumn<Project>[] = [
  { key: "name", label: "Name" },
  { key: "owner", label: "Owner" },
  {
    key: "budget",
    label: "Budget",
    render: (value) => `$${Number(value).toLocaleString("en-US")}`,
  },
];

export function ProjectTable() {
  return (
    <SortableDataTable
      rows={projects}
      columns={projectColumns}
      rowKey="id"
      caption="Projects"
      defaultSort={{ key: "name", direction: "asc" }}
      selectable
      itemName={{ one: "project", other: "projects" }}
    />
  );
}
