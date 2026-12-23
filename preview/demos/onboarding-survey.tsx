/**
 * OnboardingSurvey 演示
 * ---------------------------------------------------------------------------
 * 预览专用：只随 public/preview 发布，不进 registry 的 files。
 */
import { OnboardingSurvey } from "../../registry/uiora/blocks/onboarding-survey/onboarding-survey";

export function Default() {
  return (
    <div style={{ display: "grid", width: "100%", gridTemplateColumns: "minmax(0, 1fr)", minHeight: "var(--preview-min-height, 100vh)", placeItems: "center", padding: "var(--preview-padding, 24px)", boxSizing: "border-box" }}>
      <OnboardingSurvey />
    </div>
  );
}
