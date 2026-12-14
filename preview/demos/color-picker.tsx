/**
 * ColorPicker 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { ColorPicker } from "../../registry/uiora/color-picker/color-picker";

const accentSwatches = [
  { id: "ink", color: "#1B1B1F" },
  { id: "blue", color: "#2F6BFF" },
  { id: "mint", color: "#12B886" },
  { id: "amber", color: "#F59F00" },
];

export function AccentColorPicker() {
  const [color, setColor] = React.useState("#2F6BFF");
  const [swatches, setSwatches] = React.useState(accentSwatches);

  return (
    <div style={{ width: 360 }}>
      <ColorPicker
        label="强调色"
        value={color}
        onValueChange={setColor}
        swatches={swatches}
        onSwatchesChange={setSwatches}
        maxSwatches={5}
      />
    </div>
  );
}
