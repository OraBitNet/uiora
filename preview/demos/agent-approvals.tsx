import { AgentApprovals } from "../../registry/uiora/ai/agent-approvals/agent-approvals";
import "./agent-approvals.demo.css";

export function AgentApprovalsDemo() {
  return (
    <div className="agent-approvals-demo">
      <AgentApprovals />
    </div>
  );
}

export function AgentApprovalsDeliveryError() {
  return (
    <div className="agent-approvals-demo">
      <AgentApprovals
        onDecision={() => {
          throw new Error("The agent did not get your decision. Nothing ran.");
        }}
      />
    </div>
  );
}

