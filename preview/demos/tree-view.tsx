/**
 * TreeView 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { TreeView } from "../../registry/uiora/tree-view/tree-view";
import type { TreeNode } from "../../registry/uiora/tree-view/tree-view";

const treeNodes: TreeNode[] = [
  {
    id: "app",
    label: "app",
    children: [
      { id: "app/page", label: "page.tsx" },
      { id: "app/layout", label: "layout.tsx" },
    ],
  },
  {
    id: "components",
    label: "components",
    children: [
      { id: "components/button", label: "button.tsx" },
      { id: "components/table", label: "data-table.tsx" },
    ],
  },
  { id: "readme", label: "README.md" },
];

export function ProjectTreeView() {
  return (
    <div className="s-tables-tree">
      <TreeView
        nodes={treeNodes}
        defaultExpandedIds={["app", "components"]}
        aria-label="Project files"
      />
    </div>
  );
}
