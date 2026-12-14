/**
 * WaveText 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";
import { WaveText } from "../../registry/uiora/wave-text/wave-text";
import type { WaveTextVariant } from "../../registry/uiora/wave-text/wave-text";

const motions: { value: WaveTextVariant; label: string }[] = [
  { value: "wave", label: "Wave" },
  { value: "bounce", label: "Bounce" },
  { value: "scatter", label: "Scatter" },
];

export function WaveHeading() {
  const [variant, setVariant] = React.useState<WaveTextVariant>("wave");

  return (
    <div className="s-text-demo s-text-demo-wave">
      <WaveText as="p" variant={variant} className="s-text-demo-wave-title">
        Ride the wave
      </WaveText>
      <SegmentedControl
        className="s-text-demo-wave-seg"
        label="Motion"
        options={motions}
        value={variant}
        onValueChange={value => setVariant(value as WaveTextVariant)}
      />
    </div>
  );
}
