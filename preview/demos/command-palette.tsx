"use client";

import { useState } from "react";
import { CommandPalette } from "../../registry/uiora/blocks/command-palette/command-palette";
import { commandPaletteItems } from "../../registry/uiora/blocks/command-palette/command-palette.data";

export function Default() {
  const [open, setOpen] = useState(false);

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
      {open ? (
        <div style={{ width: "min(100%, 560px)" }}>
          <CommandPalette
            items={[...commandPaletteItems]}
            autoFocus
            onClose={() => setOpen(false)}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          style={{
            minHeight: 38,
            padding: "0 16px",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-pill)",
            background: "var(--surface-raised)",
            boxShadow: "var(--shadow-resting)",
            color: "var(--foreground)",
            font: "inherit",
            fontSize: "var(--text-sm)",
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          Open command palette
        </button>
      )}
    </div>
  );
}
