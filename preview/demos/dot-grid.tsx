/**
 * DotGrid 演示（预览专用，不进 registry files）。
 */
import { useState } from "react";
import { DotGrid } from "../../registry/uiora/dot-grid/dot-grid";
import "./dot-grid.demo.css";

const densities = [
  { id: "dense", label: "Dense", gap: 16 },
  { id: "default", label: "Default", gap: 22 },
  { id: "loose", label: "Loose", gap: 30 },
] as const;

export function DotFieldDemo() {
  const [density, setDensity] = useState<(typeof densities)[number]["id"]>("default");
  const gap = densities.find((item) => item.id === density)?.gap ?? 22;
  return (
    <div className="dg-demo">
      <DotGrid className="dg-demo-field" gap={gap} strength={15} radius={150}>
        <span className="dg-demo-caption">Move the pointer. Click to ripple.</span>
      </DotGrid>
      <fieldset className="dg-demo-controls" aria-label="Dot density">
        {densities.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={density === item.id}
            className="dg-demo-option"
            onClick={() => setDensity(item.id)}
          >
            {item.label}
          </button>
        ))}
      </fieldset>
    </div>
  );
}
