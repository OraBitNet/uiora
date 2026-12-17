/**
 * BillingOverview 演示
 * ---------------------------------------------------------------------------
 * 预览专用：只随 public/preview 发布，不进 registry 的 files。
 */
import { BillingOverview } from "../../registry/uiora/blocks/billing-overview/billing-overview";

export function Default() {
  return (
    <div style={{ display: "grid", minHeight: "100vh", placeItems: "center", padding: 24, boxSizing: "border-box" }}>
      <BillingOverview />
    </div>
  );
}
