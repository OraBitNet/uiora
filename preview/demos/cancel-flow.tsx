/**
 * CancelFlow 演示
 * ---------------------------------------------------------------------------
 * 预览专用：只随 public/preview 发布，不进 registry 的 files。
 */
import { CancelFlow } from "../../registry/uiora/blocks/cancel-flow/cancel-flow";

export function Default() {
  return (
    <div style={{ display: "grid", width: "100%", gridTemplateColumns: "minmax(0, 1fr)", minHeight: "var(--preview-min-height, 100vh)", placeItems: "center", padding: "var(--preview-padding, 24px)", boxSizing: "border-box" }}>
      <CancelFlow />
    </div>
  );
}
