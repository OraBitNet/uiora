"use client";

import * as React from "react";

const ACCENTS = [
  { id: "neutral", label: "中性", swatch: "oklch(30% 0.008 265)" },
  { id: "violet", label: "紫", swatch: "oklch(52% 0.2 292)" },
  { id: "blue", label: "蓝", swatch: "oklch(52% 0.19 258)" },
  { id: "green", label: "绿", swatch: "oklch(52% 0.16 152)" },
  { id: "amber", label: "琥珀", swatch: "oklch(62% 0.14 78)" },
  { id: "orange", label: "橙", swatch: "oklch(60% 0.17 52)" },
  { id: "coral", label: "珊瑚", swatch: "oklch(60% 0.17 28)" },
  { id: "rose", label: "玫瑰", swatch: "oklch(58% 0.18 8)" },
];

export function AccentPicker() {
  const [accent, setAccent] = React.useState("neutral");

  React.useEffect(() => {
    const stored = localStorage.getItem("uiora-accent");
    if (stored) {
      setAccent(stored);
      document.documentElement.dataset.accent = stored;
    }
  }, []);

  function select(id: string) {
    setAccent(id);
    document.documentElement.dataset.accent = id;
    localStorage.setItem("uiora-accent", id);
  }

  return (
    <fieldset className="s-accent-row" aria-label="强调色">
      {ACCENTS.map((item) => (
        <button
          key={item.id}
          type="button"
          className="s-accent"
          data-selected={accent === item.id ? "" : undefined}
          aria-pressed={accent === item.id}
          onClick={() => select(item.id)}
        >
          <span
            aria-hidden="true"
            className="s-accent-dot"
            style={{ backgroundColor: item.swatch }}
          />
          {item.label}
        </button>
      ))}
    </fieldset>
  );
}
