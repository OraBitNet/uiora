"use client";

import { useState } from "react";
import { AgentCursor } from "../../registry/uiora/ai/agent-cursor/agent-cursor";
import "./agent-cursor.demo.css";

type Scenario = "success" | "error";

function waitForFailure(signal: AbortSignal) {
  return new Promise<never>((_resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error("Could not reach the agent."));
    }, 900);
    signal.addEventListener(
      "abort",
      () => {
        window.clearTimeout(timer);
        reject(new Error("The run was stopped."));
      },
      { once: true },
    );
  });
}

export function AgentCursorDemo() {
  const [scenario, setScenario] = useState<Scenario>("success");
  const [run, setRun] = useState(0);

  return (
    <div className="agent-cursor-demo">
      <AgentCursor
        key={`${scenario}-${run}`}
        run={scenario === "error" ? waitForFailure : undefined}
        loop={scenario === "success"}
        simulated
        collaborator={{
          name: "Emma Collins",
          avatar: "/preview/media/people/emma-collins.svg",
        }}
        meta="Emma Collins · Target Nov 18, 2026"
      />
      <fieldset className="agent-cursor-scenario">
        <legend className="agent-cursor-scenario-label">Run outcome</legend>
        {(["success", "error"] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={scenario === value}
            onClick={() => {
              setScenario(value);
              setRun((current) => current + 1);
            }}
          >
            {value === "success" ? "Success" : "Connection error"}
          </button>
        ))}
      </fieldset>
    </div>
  );
}

export function AgentCursorStopped() {
  return (
    <div className="agent-cursor-demo">
      <AgentCursor
        autoPlay={false}
        loop={false}
        collaborator={{
          name: "Emma Collins",
          avatar: "/preview/media/people/emma-collins.svg",
        }}
      />
    </div>
  );
}

