/**
 * InkFluid 演示（预览专用，不进 registry files）。
 */
import { InkFluid } from "../../registry/uiora/ink-fluid/ink-fluid";
import "./ink-fluid.demo.css";

export function InkHero() {
  return (
    <InkFluid className="if-demo" intensity={1} tint={1} force={0.5} quality="medium">
      <div className="if-demo-copy">
        <h2 className="if-demo-title">Ink, in motion</h2>
        <p className="if-demo-hint">Drag to stir</p>
      </div>
    </InkFluid>
  );
}
