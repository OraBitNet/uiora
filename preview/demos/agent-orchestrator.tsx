/** Parallel pricing review demo. Preview-only, not part of the registry files. */
import { AgentOrchestrator } from "../../registry/uiora/ai/agent-orchestrator/agent-orchestrator";

export function CompetitorReview() {
  return (
    <AgentOrchestrator
      goal="Compare pricing across four competitors"
      defaultConcurrency={4}
    />
  );
}

