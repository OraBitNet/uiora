/**
 * FilterToolbar 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { FilterToolbar } from "../../registry/uiora/filter-toolbar/filter-toolbar";
import type { FilterChip, FilterField } from "../../registry/uiora/filter-toolbar/filter-toolbar";

const filterFields: FilterField[] = [
  { id: "status", label: "Status", options: ["Open", "In review", "Closed"] },
  { id: "owner", label: "Owner", options: ["Emma Collins", "Maya Chen", "Leo Park"] },
  { id: "priority", label: "Priority", options: ["Low", "Medium", "High"] },
];

export function FilterBar() {
  const [filters, setFilters] = React.useState<FilterChip[]>([
    { id: "status", label: "Status", value: "In review" },
    { id: "owner", label: "Owner", value: "Emma Collins" },
  ]);

  return (
    <div className="s-tables-toolbar">
      <FilterToolbar
        filters={filters}
        onRemove={(id) => setFilters((current) => current.filter((filter) => filter.id !== id))}
        onClearAll={() => setFilters([])}
        addFilter={{
          fields: filterFields,
          onAdd: (chip) =>
            setFilters((current) => [...current.filter((filter) => filter.id !== chip.id), chip]),
        }}
      />
    </div>
  );
}
