"use client";

import { ArrowUpRight } from "lucide-react";
import { SpotlightCard } from "../../registry/uiora/spotlight-card/spotlight-card";

const cards = [
  {
    eyebrow: "Case study",
    title: "A calmer workspace for Northwind",
    description:
      "How a distributed product team replaced twelve disconnected tools with one shared surface.",
    tone: "accent" as const,
  },
  {
    eyebrow: "Release",
    title: "Spring collection",
    description:
      "A focused set of surfaces for teams that want the details to feel considered, not loud.",
    tone: "neutral" as const,
  },
];

export function Default() {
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
      <div
        style={{
          display: "grid",
          width: "min(760px, 100%)",
          gap: 16,
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
        }}
      >
        {cards.map((card) => (
          <SpotlightCard key={card.title} tone={card.tone}>
            <div style={{ display: "grid", gap: 12 }}>
              <span style={{ color: "var(--text-secondary)", fontSize: "var(--text-xs)" }}>
                {card.eyebrow}
              </span>
              <strong style={{ fontSize: "var(--text-lg)" }}>{card.title}</strong>
              <p style={{ color: "var(--text-secondary)", margin: 0 }}>{card.description}</p>
              <span
                style={{
                  alignItems: "center",
                  display: "inline-flex",
                  gap: 6,
                  marginTop: 4,
                }}
              >
                Read the story
                <ArrowUpRight aria-hidden="true" size={14} strokeWidth={1.75} />
              </span>
            </div>
          </SpotlightCard>
        ))}
      </div>
    </div>
  );
}
