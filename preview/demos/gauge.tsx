/**
 * Gauge 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "../../registry/uiora/button/button";
import { Gauge } from "../../registry/uiora/gauge/gauge";

const gaugeThresholds = [
  { from: 0, tone: "danger" as const, label: "At risk" },
  { from: 40, tone: "warning" as const, label: "Needs attention" },
  { from: 70, tone: "success" as const, label: "Healthy" },
];

export function WorkspaceHealth() {
  const [value, setValue] = React.useState(72);
  const step = (delta: number) =>
    setValue((current) => Math.min(100, Math.max(0, current + delta)));

  return (
    <div className="s-demo-gauge">
      <Gauge
        value={value}
        label="Workspace health"
        detail={`${Math.round(value / 5)} of 20 checks passing`}
        thresholds={gaugeThresholds}
      />
      <div className="s-demo-gauge-controls">
        <Button
          size="sm"
          variant="secondary"
          aria-label="Lower workspace health"
          disabled={value <= 0}
          onClick={() => step(-12)}
        >
          <Minus size={16} strokeWidth={1.75} />
        </Button>
        <Button
          size="sm"
          variant="secondary"
          aria-label="Raise workspace health"
          disabled={value >= 100}
          onClick={() => step(12)}
        >
          <Plus size={16} strokeWidth={1.75} />
        </Button>
      </div>
    </div>
  );
}
