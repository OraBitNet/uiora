/**
 * LogoMarquee 演示
 * ---------------------------------------------------------------------------
 * 预览专用：只随 public/preview 发布，不进 registry 的 files。
 */
import { LogoMarquee } from "../../registry/uiora/blocks/logo-marquee/logo-marquee";

export function Default() {
  return (
    <div style={{ display: "grid", minHeight: "100vh", placeItems: "center", padding: 24, boxSizing: "border-box" }}>
      <div style={{ width: "100%", maxWidth: 1120 }}>
        <LogoMarquee />
      </div>
    </div>
  );
}
