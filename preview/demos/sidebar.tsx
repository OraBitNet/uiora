"use client";

import { useState } from "react";
import { DocsSidebar } from "../../registry/uiora/blocks/sidebar/docs-sidebar";
import { InboxSidebar } from "../../registry/uiora/blocks/sidebar/inbox-sidebar";
import { SidebarRail } from "../../registry/uiora/blocks/sidebar/sidebar-rail";
import { WorkspaceSidebar } from "../../registry/uiora/blocks/sidebar/workspace-sidebar";

const variants = [
  { id: "rail", label: "App rail" },
  { id: "workspace", label: "Workspace" },
  { id: "inbox", label: "Inbox" },
  { id: "docs", label: "Docs" },
] as const;

export function Default() {
  const [variant, setVariant] = useState<(typeof variants)[number]["id"]>("rail");

  return (
    <div
      style={{
        display: "grid",
        width: "100%",
        gridTemplateColumns: "minmax(0, 1fr)",
        minHeight: "var(--preview-min-height, 100vh)",
        placeItems: "center",
        gap: 16,
        padding: "var(--preview-padding, 24px)",
        boxSizing: "border-box",
      }}
    >
      <div
        role="tablist"
        aria-label="Sidebar variants"
        style={{
          display: "inline-flex",
          gap: 2,
          padding: 3,
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-control)",
          background: "var(--surface-muted)",
        }}
      >
        {variants.map((option) => (
          <button
            type="button"
            role="tab"
            aria-selected={variant === option.id}
            key={option.id}
            onClick={() => setVariant(option.id)}
            style={{
              minHeight: 30,
              padding: "0 12px",
              border: 0,
              borderRadius: "calc(var(--radius-control) - 4px)",
              background: variant === option.id ? "var(--surface)" : "transparent",
              boxShadow: variant === option.id ? "var(--shadow-resting)" : "none",
              color: variant === option.id ? "var(--foreground)" : "var(--text-muted)",
              font: "inherit",
              fontSize: "var(--text-sm)",
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            {option.label}
          </button>
        ))}
      </div>
      {variant === "rail" ? <SidebarRail /> : null}
      {variant === "workspace" ? <WorkspaceSidebar /> : null}
      {variant === "inbox" ? <InboxSidebar /> : null}
      {variant === "docs" ? <DocsSidebar /> : null}
    </div>
  );
}
