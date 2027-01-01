/** Preview-only demos for AgentConsole; not part of the registry files. */
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AgentConsole,
  type AgentConsoleStep,
} from "../../registry/uiora/ai/agent-console/agent-console";
import {
  GitHubMark,
  LinearMark,
  SnowflakeMark,
  StripeMark,
} from "../../registry/uiora/lib/ai-marks";
import "./agent-console.demo.css";

const tokens = [12_480, 21_760, 32_240, 41_870, 52_480, 58_920];
const costs = [0.08, 0.16, 0.25, 0.33, 0.42, 0.48];

function liveSteps(tick: number): AgentConsoleStep[] {
  const steps: AgentConsoleStep[] = [
    {
      id: "thought-1",
      type: "thought",
      text: "Refunds by day first, to see if this is one event or a trend.",
    },
  ];

  if (tick >= 0) {
    steps.push({
      id: "stripe-refunds",
      type: "tool",
      name: "List refunds",
      source: "Stripe",
      mark: <StripeMark className="agentConsoleStripe" />,
      state: tick >= 1 ? "done" : "running",
      result: "412 refunds",
      input: "created >= 2026-12-14",
      output:
        "Dec 15       61\nDec 16      293\nDec 17       58\n\nTotal       412",
    });
  }

  if (tick >= 1) {
    steps.push(
      {
        id: "thought-2",
        type: "thought",
        text: "One day. Next, which plans they came from.",
      },
      {
        id: "snowflake-plans",
        type: "tool",
        name: "Query refunds by plan",
        source: "Snowflake",
        mark: <SnowflakeMark className="agentConsoleSnowflake" />,
        state: tick >= 2 ? "done" : "running",
        result: "95% annual",
        input: "select plan, count(*) from refunds group by plan",
        output:
          "annual       391\nmonthly       21\n\n95% of refunds came from annual plans.",
      },
    );
  }

  if (tick >= 2) {
    steps.push(
      {
        id: "thought-3",
        type: "thought",
        text: "Nearly all annual, so something changed for those renewals just before.",
      },
      {
        id: "github-pulls",
        type: "tool",
        name: "Search merged pull requests",
        source: "GitHub",
        mark: <GitHubMark className="agentConsoleGithub" />,
        state: tick >= 3 ? "done" : "running",
        result: "#4182",
        input: "path:billing merged:2026-12-15",
        output: "#4182  Raise annual price to $276",
      },
    );
  }

  if (tick >= 3) {
    steps.push({
      id: "linear-issue",
      type: "tool",
      name: "Create issue",
      source: "Linear",
      mark: <LinearMark className="agentConsoleLinear" />,
      state: tick >= 4 ? "done" : "running",
      result: "BIL-214",
      input: "team=BIL title=Hold renewals while pricing is reviewed",
      output: "BIL-214 created\nAssignee: Maya Chen\nPriority: Urgent",
    });
  }

  if (tick >= 4) {
    steps.push({
      id: "answer",
      type: "answer",
      text: "Annual plans renewed on Dec 16 at the new price without notice, which explains 279 of the 293 refunds. Renewals are on hold in BIL-214 until the pricing copy is corrected.",
    });
  }

  return steps;
}

export function AgentConsoleDemo() {
  const [tick, setTick] = useState(2);
  const [runId, setRunId] = useState(0);
  const [status, setStatus] = useState<"running" | "stopped" | "done">("running");

  useEffect(() => {
    if (status !== "running" || tick >= 5) {
      if (tick >= 5) setStatus("done");
      return;
    }
    const timer = window.setTimeout(
      () => setTick((value) => Math.min(5, value + 1)),
      2_400,
    );
    return () => window.clearTimeout(timer);
  }, [status, tick]);

  const steps = useMemo(() => liveSteps(tick), [tick]);

  return (
    <AgentConsole
      title="Why did refunds spike?"
      runId={runId}
      steps={steps}
      status={status}
      tokens={tokens[tick]}
      cost={costs[tick]}
      onStop={() => setStatus("stopped")}
      onResume={() => setStatus("running")}
      onRestart={() => {
        setTick(0);
        setRunId((value) => value + 1);
        setStatus("running");
      }}
    />
  );
}

const finishedSteps: AgentConsoleStep[] = [
  {
    id: "done-thought",
    type: "thought",
    text: "Check which exports failed before blaming the queue.",
  },
  {
    id: "done-stripe",
    type: "tool",
    name: "List refunds",
    source: "Stripe",
    mark: <StripeMark className="agentConsoleStripe" />,
    state: "done",
    result: "354 refunds",
    input: "created >= 2026-12-14",
    output: "Dec 16      293\nDec 17       61",
  },
  {
    id: "done-snowflake",
    type: "tool",
    name: "Query refunds by plan",
    source: "Snowflake",
    mark: <SnowflakeMark className="agentConsoleSnowflake" />,
    state: "done",
    result: "94% annual",
    input: "select plan, count(*) from refunds group by plan",
    output: "annual       333\nmonthly       21",
  },
  {
    id: "done-github",
    type: "tool",
    name: "Search merged pull requests",
    source: "GitHub",
    mark: <GitHubMark className="agentConsoleGithub" />,
    state: "done",
    result: "#4182",
    input: "renewal pricing",
  },
  {
    id: "done-answer",
    type: "answer",
    text: "Refunds jumped when annual plans renewed at the new price. The pricing change shipped without the renewal copy fix in #4182.",
  },
];

export function FinishedRun() {
  return (
    <AgentConsole
      title="Why did refunds spike?"
      steps={finishedSteps}
      status="done"
      tokens={48_212}
      cost={0.38}
      onRestart={() => undefined}
    />
  );
}

