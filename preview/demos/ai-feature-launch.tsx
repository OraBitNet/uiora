import { AiFeatureLaunch } from "../../registry/uiora/ai/ai-feature-launch/ai-feature-launch";

async function saveSetting() {
  await Promise.resolve();
}

export function AiFeatureLaunchDemo() {
  return (
    <AiFeatureLaunch
      autoPlay
      stepDuration={6400}
      workspaceName="Northstar"
      onEnabledChange={saveSetting}
    />
  );
}
