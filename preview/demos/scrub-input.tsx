/**
 * ScrubInput 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Blend, RotateCcw, RotateCw, SquareRoundCorner } from "lucide-react";
import { Button } from "../../registry/uiora/button/button";
import { ScrubInput } from "../../registry/uiora/scrub-input/scrub-input";

export function FrameProperties() {
  const [x, setX] = React.useState(0);
  const [y, setY] = React.useState(0);
  const [width, setWidth] = React.useState(176);
  const [height, setHeight] = React.useState(132);
  const [rotation, setRotation] = React.useState(0);
  const [corner, setCorner] = React.useState(18);
  const [cornerUnit, setCornerUnit] = React.useState("px");
  const [opacity, setOpacity] = React.useState(100);
  const drag = React.useRef<{ pointerX: number; pointerY: number; x: number; y: number } | null>(null);

  const isDefault =
    x === 0 &&
    y === 0 &&
    width === 176 &&
    height === 132 &&
    rotation === 0 &&
    corner === 18 &&
    cornerUnit === "px" &&
    opacity === 100;

  function reset() {
    setX(0);
    setY(0);
    setWidth(176);
    setHeight(132);
    setRotation(0);
    setCorner(18);
    setCornerUnit("px");
    setOpacity(100);
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointerX: event.clientX, pointerY: event.clientY, x, y };
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start) return;
    setX(Math.max(-240, Math.min(240, start.x + event.clientX - start.pointerX)));
    setY(Math.max(-160, Math.min(160, start.y + event.clientY - start.pointerY)));
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  return (
    <div className="s-scrub-demo">
      <div className="s-scrub-layout">
        <div className="s-scrub-stage">
          <div className="s-scrub-origin">
            <div
              className="s-scrub-frame"
              role="img"
              aria-label={`Wavy terracotta walls rising toward a blue sky. ${width} by ${height} px, rotated ${rotation} degrees`}
              style={{
                width,
                height,
                borderRadius: cornerUnit === "%" ? `${corner}%` : `${corner}px`,
                opacity: opacity / 100,
                transform: `translate3d(${x}px, ${y}px, 0) rotate(${rotation}deg)`,
              }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
            >
              <img
                className="s-scrub-art"
                src="/media/photos/terracotta-waves.jpg"
                alt=""
                draggable={false}
              />
            </div>
          </div>
          <div className="s-scrub-readout">
            {width} × {height}
          </div>
        </div>
        <fieldset className="s-scrub-panel" aria-label="Frame properties">
          <div className="s-scrub-row">
            <ScrubInput
              label="X"
              aria-label="X"
              value={x}
              onValueChange={setX}
              min={-240}
              max={240}
              unit="px"
              resetValue={0}
            />
            <ScrubInput
              label="Y"
              aria-label="Y"
              value={y}
              onValueChange={setY}
              min={-160}
              max={160}
              unit="px"
              resetValue={0}
            />
          </div>
          <div className="s-scrub-row">
            <ScrubInput
              label="W"
              aria-label="Width"
              value={width}
              onValueChange={setWidth}
              min={24}
              max={260}
              unit="px"
              resetValue={176}
            />
            <ScrubInput
              label="H"
              aria-label="Height"
              value={height}
              onValueChange={setHeight}
              min={24}
              max={220}
              unit="px"
              resetValue={132}
            />
          </div>
          <div className="s-scrub-row">
            <ScrubInput
              label={<RotateCw size={16} strokeWidth={1.75} aria-hidden="true" />}
              aria-label="Rotation"
              value={rotation}
              onValueChange={setRotation}
              min={0}
              max={360}
              unit="°"
              wrap
              resetValue={0}
            />
            <ScrubInput
              label={<SquareRoundCorner size={16} strokeWidth={1.75} aria-hidden="true" />}
              aria-label="Corner radius"
              value={corner}
              onValueChange={setCorner}
              min={0}
              max={120}
              unit={cornerUnit}
              units={["px", "%"]}
              onUnitChange={setCornerUnit}
              resetValue={18}
            />
          </div>
          <ScrubInput
            label={<Blend size={16} strokeWidth={1.75} aria-hidden="true" />}
            aria-label="Opacity"
            value={opacity}
            onValueChange={setOpacity}
            min={0}
            max={100}
            unit="%"
            resetValue={100}
          />
          <footer className="s-scrub-footer">
            <p className="s-scrub-hint" role="status">
              Drag a label to scrub, or type math like 120/2. Shift moves in tens, Alt in tenths.
            </p>
            <Button variant="secondary" size="sm" onClick={reset} disabled={isDefault}>
              <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
              Reset frame
            </Button>
          </footer>
        </fieldset>
      </div>
    </div>
  );
}
