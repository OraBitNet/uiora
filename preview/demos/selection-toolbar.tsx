"use client";

import { useState } from "react";
import { Archive, Trash2 } from "lucide-react";
import { SelectionToolbar } from "../../registry/uiora/blocks/selection-toolbar/selection-toolbar";
import { selectionToolbarItems } from "../../registry/uiora/blocks/selection-toolbar/selection-toolbar.data";

export function Default() {
  const [selected, setSelected] = useState<string[]>(
    selectionToolbarItems.slice(0, 2).map((item) => item.id),
  );

  return (
    <div
      style={{
        display: "grid",
        width: "100%",
        gridTemplateColumns: "minmax(0, 1fr)",
        minHeight: "var(--preview-min-height, 100vh)",
        placeItems: "center",
        padding: "var(--preview-padding, 24px)",
        boxSizing: "border-box",
      }}
    >
      <div style={{ display: "grid", width: "100%", maxWidth: 860, gap: 16 }}>
        <ul
          style={{
            display: "grid",
            margin: 0,
            padding: 0,
            overflow: "hidden",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-panel)",
            background: "var(--surface)",
            listStyle: "none",
          }}
        >
          {selectionToolbarItems.map((item) => {
            const checked = selected.includes(item.id);
            return (
              <li
                key={item.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "20px minmax(0, 1fr)",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 16px",
                  borderTop: "1px solid var(--border-subtle)",
                }}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  aria-label={`Select ${item.name}`}
                  onChange={() =>
                    setSelected((current) =>
                      current.includes(item.id)
                        ? current.filter((id) => id !== item.id)
                        : [...current, item.id],
                    )
                  }
                  style={{ width: 16, height: 16, accentColor: "var(--control-on)" }}
                />
                <span style={{ display: "grid", minWidth: 0 }}>
                  <span style={{ fontSize: "var(--text-sm)", fontWeight: 500 }}>
                    {item.name}
                  </span>
                  <span style={{ color: "var(--text-muted)", fontSize: "var(--text-xs)" }}>
                    {item.meta}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
        <div style={{ display: "flex", justifyContent: "center", minHeight: 46 }}>
          <SelectionToolbar
            count={selected.length}
            noun="project"
            onClear={() => setSelected([])}
            actions={[
              {
                label: "Archive",
                icon: <Archive size={16} strokeWidth={1.75} />,
                onClick: () => setSelected([]),
              },
              {
                label: "Delete",
                icon: <Trash2 size={16} strokeWidth={1.75} />,
                onClick: () => setSelected([]),
                destructive: true,
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
