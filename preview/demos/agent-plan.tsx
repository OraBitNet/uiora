import { AgentPlan } from "../../registry/uiora/ai/agent-plan/agent-plan";
import "./agent-plan.demo.css";

export function AgentPlanDemo() {
  return (
    <div className="agent-plan-demo">
      <AgentPlan />
    </div>
  );
}

export function AgentPlanRunning() {
  return (
    <div className="agent-plan-demo">
      <AgentPlan
        status="running"
        steps={[
          {
            id: "routes",
            title: "Map public API routes",
            state: "done",
            duration: 34,
          },
          {
            id: "limiter",
            title: "Add a sliding window limiter",
            state: "done",
            duration: 51,
          },
          {
            id: "redis",
            title: "Store counts in Redis",
            state: "active",
            substeps: ["Read lib/redis.ts", "Ran 6 tests"],
          },
          { id: "retry", title: "Set retry headers on 429s", state: "pending" },
          { id: "tests", title: "Test bursts and resets", state: "pending" },
          { id: "docs", title: "Update the API reference", state: "pending" },
        ]}
      />
    </div>
  );
}

