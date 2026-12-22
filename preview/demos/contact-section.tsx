/**
 * ContactSection 演示
 * ---------------------------------------------------------------------------
 * 预览专用：只随 public/preview 发布，不进 registry 的 files。
 */
import { ContactSectionBlock } from "../../registry/uiora/blocks/contact-section/contact-section";

export function Default() {
  return (
    <div style={{ display: "grid", minHeight: "100vh", placeItems: "center", padding: 24, boxSizing: "border-box" }}>
      <div style={{ width: "100%", maxWidth: 1120 }}>
        <ContactSectionBlock />
      </div>
    </div>
  );
}
