/**
 * CancelFlow 演示
 * ---------------------------------------------------------------------------
 * 预览专用：只随 public/preview 发布，不进 registry 的 files。
 */
import { CancelFlow } from "../../registry/uiora/blocks/cancel-flow/cancel-flow";

export function Default() {
  return (
    <div style={{ display: "grid", minHeight: "100vh", placeItems: "center", padding: 24, boxSizing: "border-box" }}>
      <CancelFlow />
    </div>
  );
}
