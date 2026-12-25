/**
 * CursorTrailDraw 演示（预览专用，不进 registry files）。
 */
import { CursorTrailDraw } from "../../registry/uiora/cursor-trail-draw/cursor-trail-draw";

export function CursorTrailDrawDemo() {
  return (
    <div style={{ width: "100%" }}>
      <CursorTrailDraw
        label="Onboarding flow sketch"
        hint="Draw a circle, box or line."
        colors={[
          { id: "ink", label: "Ink", value: "var(--foreground)" },
          { id: "accent", label: "Accent", value: "var(--accent)" },
          { id: "red", label: "Red", value: "var(--danger)" },
        ]}
        onChange={() => undefined}
      />
    </div>
  );
}
