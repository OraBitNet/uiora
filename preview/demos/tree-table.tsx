/**
 * TreeTable 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { TreeTable } from "../../registry/uiora/tree-table/tree-table";
import type { TreeTableColumn, TreeTableRow } from "../../registry/uiora/tree-table/tree-table";

type FileEntry = { name: string; size: number; owner: string };

/** 目录行没有大小，用短横占位，列宽因此不会跳动。 */
const sizeLabel = (bytes: number) => (bytes ? `${Math.round(bytes / 1024)} KB` : "–");

const files: TreeTableRow<FileEntry>[] = [
  {
    id: "design",
    data: { name: "design", size: 0, owner: "Maya Chen" },
    children: [
      { id: "design/tokens", data: { name: "tokens.json", size: 18432, owner: "Maya Chen" } },
      { id: "design/buttons", data: { name: "button.module.css", size: 6210, owner: "Leo Park" } },
      { id: "design/palette", data: { name: "palette.ts", size: 3408, owner: "Maya Chen" } },
      { id: "design/icons", data: { name: "iconography.svg", size: 9241, owner: "Sofia Ramirez" } },
    ],
  },
  { id: "readme", data: { name: "README.md", size: 5130, owner: "Sofia Ramirez" } },
  { id: "package", data: { name: "package.json", size: 1876, owner: "Leo Park" } },
  { id: "tsconfig", data: { name: "tsconfig.json", size: 742, owner: "Leo Park" } },
];

const fileColumns: TreeTableColumn<FileEntry>[] = [
  { id: "name", header: "Name", cell: (data) => data.name },
  { id: "size", header: "Size", width: "96px", align: "end", cell: (data) => sizeLabel(data.size) },
  { id: "owner", header: "Owner", hideBelow: 520, cell: (data) => data.owner },
];

export function FileTreeTable() {
  return (
    <TreeTable
      rows={files}
      columns={fileColumns}
      label="Project files"
      selectable
      rowLabel={(data) => data.name}
      defaultExpanded={["design"]}
      maxHeight={360}
    />
  );
}
