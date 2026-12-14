/**
 * Slider 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Slider } from "../../registry/uiora/slider/slider";

export function Single() {
  return (
    <div className="s-stack-tight" style={{ width: "100%", maxWidth: 360 }}>
      <Slider
        label="缩放"
        min={50}
        max={200}
        defaultValue={120}
        format={(value) => `${value}%`}
      />
    </div>
  );
}

export function Range() {
  const [value, setValue] = React.useState<[number, number]>([200, 800]);

  return (
    <div style={{ width: "100%", maxWidth: 360 }}>
      <Slider
        label="价格区间"
        min={0}
        max={1000}
        step={50}
        value={value}
        onValueChange={setValue}
        marks={[
          { value: 0, label: "¥0" },
          { value: 500, label: "¥500" },
          { value: 1000, label: "¥1k" },
        ]}
        format={(next) => `¥${next}`}
      />
    </div>
  );
}

export function Disabled() {
  return (
    <div className="s-stack-tight" style={{ width: "100%", maxWidth: 360 }}>
      <Slider label="已锁定" defaultValue={40} disabled />
    </div>
  );
}
