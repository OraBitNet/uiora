/**
 * PageHeader 演示
 * ---------------------------------------------------------------------------
 * 预览专用：只随 public/preview 发布，不进 registry 的 files。
 */
import { PageHeader } from "../../registry/uiora/blocks/page-header/page-header";

export function Default() {
  return (
    <div style={{ display: "grid", minHeight: "100vh", placeItems: "center", padding: 24, boxSizing: "border-box" }}>
      <PageHeader />
    </div>
  );
}
