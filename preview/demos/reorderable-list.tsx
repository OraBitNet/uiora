/**
 * ReorderableList 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { ReorderableList } from "../../registry/uiora/reorderable-list/reorderable-list";
import type { ReorderableItem } from "../../registry/uiora/reorderable-list/reorderable-list";

export function PriorityList() {
  const [items, setItems] = React.useState<ReorderableItem[]>([
    { id: "pricing", title: "Ship pricing page", detail: "Due Friday" },
    { id: "login", title: "Fix login redirect" },
    { id: "changelog", title: "Write changelog" },
  ]);

  return (
    <div className="s-tables-list">
      <ReorderableList items={items} onReorder={setItems} />
    </div>
  );
}
