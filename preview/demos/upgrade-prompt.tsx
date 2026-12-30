import { UpgradePrompt } from "../../registry/uiora/upgrade-prompt/upgrade-prompt";

export function FeatureLimit() {
  return (
    <div style={{ display: "grid", width: "100%", placeItems: "center", padding: "var(--space-2) 0" }}>
      <UpgradePrompt used={50} limit={50} unit="exports" resetsOn="Nov 1" />
    </div>
  );
}
