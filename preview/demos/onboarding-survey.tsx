/**
 * OnboardingSurvey 演示
 * ---------------------------------------------------------------------------
 * 预览专用：只随 public/preview 发布，不进 registry 的 files。
 */
import { OnboardingSurvey } from "../../registry/uiora/blocks/onboarding-survey/onboarding-survey";

export function Default() {
  return (
    <div style={{ display: "grid", minHeight: "100vh", placeItems: "center", padding: 24, boxSizing: "border-box" }}>
      <OnboardingSurvey />
    </div>
  );
}
