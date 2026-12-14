/**
 * RulerSlider 演示（预览专用，不进 registry files）。
 */
import { RulerSlider } from "../../registry/uiora/ruler-slider/ruler-slider";

export function Unit() {
  return (
    <div className="s-stack-tight" style={{ width: "100%", maxWidth: 360 }}>
      <RulerSlider label="身高" min={120} max={220} defaultValue={172} unit="cm" />
    </div>
  );
}

export function Dense() {
  return (
    <div className="s-stack-tight" style={{ width: "100%", maxWidth: 360 }}>
      <RulerSlider
        label="专注时长"
        min={0}
        max={60}
        majorEvery={5}
        spacing={14}
        defaultValue={25}
        unit="分钟"
      />
    </div>
  );
}
