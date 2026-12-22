/**
 * PlanComparison 演示
 * ---------------------------------------------------------------------------
 * 预览专用：只随 public/preview 发布，不进 registry 的 files。
 */
import { PlanComparison } from "../../registry/uiora/blocks/plan-comparison/plan-comparison";

export function Default() {
  return (
    <div style={{ display: "grid", minHeight: "100vh", placeItems: "center", padding: 24, boxSizing: "border-box" }}>
      <div style={{ width: "100%", maxWidth: 1060 }}>
        <PlanComparison />
      </div>
    </div>
  );
}
