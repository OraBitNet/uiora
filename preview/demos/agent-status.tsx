"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ClipboardList,
  FilePen,
  FileSearch,
  FileText,
  Files,
  FlaskConical,
  Globe,
  RotateCcw,
  Scale,
  Search,
  Terminal,
} from "lucide-react";
import {
  AgentStatus,
  type AgentStatusActivity,
  type AgentStatusIcon,
  type AgentStatusState,
  type AgentStatusStep,
} from "../../registry/uiora/ai/agent-status/agent-status";
import {
  ClaudeMark,
  GeminiMark,
} from "../../registry/uiora/lib/ai-marks";
import "./agent-status.demo.css";

type ScenarioId = "coding" | "research";
type SimulationMode = "run" | "approved" | "retried";

interface ScriptStep {
  id: string;
  icon: AgentStatusIcon;
  activeLabel: string;
  doneLabel: string;
  durationMs: number;
  progress?: { total: number; prefix: string; startAt?: number };
  interaction?: "approval" | "retry";
  waitingLabel?: string;
  failedLabel?: string;
  preDurationMs?: number;
  resumeDurationMs?: number;
}

interface Scenario {
  agent: string;
  resultLabel: string;
  steps: ScriptStep[];
}

interface SimulationState {
  runId: number;
  status: AgentStatusState;
  index: number;
  elapsedMs: number;
  mode: SimulationMode;
  startedAt?: number;
  stepStartedAt?: number;
}

const scenarios: Record<ScenarioId, Scenario> = {
  coding: {
    agent: "Claude Sonnet 5.5",
    resultLabel: "6 files changed",
    steps: [
      {
        id: "read",
        icon: FileSearch,
        activeLabel: "Reading 12 files",
        doneLabel: "Read 12 files",
        durationMs: 1500,
      },
      {
        id: "search",
        icon: Search,
        activeLabel: "Searching for prorateInvoice",
        doneLabel: "Found 4 call sites",
        durationMs: 1700,
      },
      {
        id: "edit",
        icon: FilePen,
        activeLabel: "Editing src/billing/invoice.ts",
        doneLabel: "Edited src/billing/invoice.ts",
        durationMs: 2400,
      },
      {
        id: "files",
        icon: Files,
        activeLabel: "Updating 5 test files",
        doneLabel: "Updated 5 test files",
        durationMs: 1800,
      },
      {
        id: "tests",
        icon: FlaskConical,
        activeLabel: "Running tests",
        doneLabel: "Passed 12 of 12 tests",
        durationMs: 3200,
        progress: { prefix: "Running tests", total: 12 },
      },
      {
        id: "push",
        icon: Terminal,
        activeLabel: "Pushing fix/proration-rounding",
        doneLabel: "Pushed fix/proration-rounding",
        waitingLabel: "Waiting for approval to run git push",
        interaction: "approval",
        preDurationMs: 900,
        resumeDurationMs: 1400,
        durationMs: 1400,
      },
    ],
  },
  research: {
    agent: "Gemini 4 Argon",
    resultLabel: "5 sources cited",
    steps: [
      {
        id: "plan",
        icon: ClipboardList,
        activeLabel: "Planning 4 research questions",
        doneLabel: "Planned 4 questions",
        durationMs: 1400,
      },
      {
        id: "search",
        icon: Search,
        activeLabel: "Searching the web",
        doneLabel: "Found 18 results",
        durationMs: 1900,
      },
      {
        id: "read",
        icon: Globe,
        activeLabel: "Reading sources",
        doneLabel: "Read 9 sources",
        failedLabel: "2 sources timed out",
        interaction: "retry",
        preDurationMs: 1700,
        resumeDurationMs: 1500,
        durationMs: 1500,
        progress: {
          prefix: "Reading sources",
          total: 9,
          startAt: 5,
        },
      },
      {
        id: "compare",
        icon: Scale,
        activeLabel: "Comparing vendor pricing",
        doneLabel: "Compared 3 vendors",
        durationMs: 1800,
      },
      {
        id: "recommend",
        icon: FileText,
        activeLabel: "Drafting a recommendation",
        doneLabel: "Wrote recommendation",
        durationMs: 1600,
      },
    ],
  },
};

const initialState: SimulationState = {
  runId: 0,
  status: "idle",
  index: 0,
  elapsedMs: 0,
  mode: "run",
};

function activeDuration(step: ScriptStep, mode: SimulationMode) {
  if (mode === "approved" || mode === "retried") {
    return step.resumeDurationMs ?? step.durationMs;
  }
  return step.preDurationMs ?? step.durationMs;
}

function progressValue(
  step: ScriptStep,
  elapsedMs: number,
  mode: SimulationMode,
) {
  if (!step.progress) return undefined;
  const duration = activeDuration(step, mode);
  const startAt =
    mode === "retried" ? (step.progress.startAt ?? 0) : (step.progress.startAt ?? 0);
  const ratio = duration === 0 ? 1 : Math.min(1, elapsedMs / duration);
  return Math.max(
    mode === "retried" ? startAt + 1 : 1,
    Math.min(
      step.progress.total,
      Math.ceil(startAt + (step.progress.total - startAt) * ratio),
    ),
  );
}

function currentLabel(
  step: ScriptStep,
  elapsedMs: number,
  mode: SimulationMode,
) {
  if (step.progress) {
    return `${step.progress.prefix} ${progressValue(step, elapsedMs, mode)} of ${step.progress.total}`;
  }
  return step.activeLabel;
}

export function AgentStatusDemo() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>("coding");
  const [simulation, setSimulation] =
    useState<SimulationState>(initialState);
  const [expanded, setExpanded] = useState(false);
  const scenario = scenarios[scenarioId];

  function resetSimulation(nextScenario?: ScenarioId) {
    if (nextScenario) setScenarioId(nextScenario);
    setSimulation((current) => ({
      ...initialState,
      runId: current.runId + 1,
    }));
    setExpanded(false);
  }

  useEffect(() => {
    if (simulation.status !== "idle") return;
    const runId = simulation.runId;
    const timer = window.setTimeout(() => {
      setSimulation((current) => {
        if (current.status !== "idle" || current.runId !== runId) {
          return current;
        }
        const now = Date.now();
        return {
          ...current,
          status: "working",
          startedAt: now,
          stepStartedAt: now,
        };
      });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [simulation.runId, simulation.status]);

  useEffect(() => {
    if (simulation.status !== "working") return;
    let previous = performance.now();
    const timer = window.setInterval(() => {
      const currentTime = performance.now();
      const delta = Math.min(250, currentTime - previous);
      previous = currentTime;
      setSimulation((current) => {
        if (current.status !== "working") return current;
        const step = scenario.steps[current.index];
        if (!step) return current;
        const nextElapsed = current.elapsedMs + delta;
        const duration = activeDuration(step, current.mode);

        if (nextElapsed < duration) {
          return { ...current, elapsedMs: nextElapsed };
        }

        if (current.mode === "run" && step.interaction === "approval") {
          return {
            ...current,
            status: "needs-input",
            elapsedMs: duration,
          };
        }

        if (current.mode === "run" && step.interaction === "retry") {
          return {
            ...current,
            status: "failed",
            elapsedMs: duration,
          };
        }

        if (current.index + 1 >= scenario.steps.length) {
          return {
            ...current,
            status: "done",
            elapsedMs: duration,
          };
        }

        return {
          ...current,
          index: current.index + 1,
          elapsedMs: 0,
          mode: "run",
          stepStartedAt: Date.now(),
        };
      });
    }, 80);
    return () => window.clearInterval(timer);
  }, [
    scenario.steps,
    simulation.status,
  ]);

  const steps = useMemo<AgentStatusStep[]>(() => {
    return scenario.steps.map((step, index): AgentStatusStep => {
      if (simulation.status === "done" || index < simulation.index) {
        return {
          id: step.id,
          label: step.doneLabel,
          icon: step.icon,
          status: "done",
          durationMs: step.durationMs,
        };
      }

      if (index > simulation.index || simulation.status === "idle") {
        return {
          id: step.id,
          label: step.activeLabel,
          icon: step.icon,
          status: "pending",
        };
      }

      if (simulation.status === "needs-input") {
        return {
          id: step.id,
          label: step.waitingLabel ?? step.activeLabel,
          icon: step.icon,
          status: "waiting",
          startedAt: simulation.stepStartedAt,
          durationMs: activeDuration(step, simulation.mode),
        };
      }

      if (simulation.status === "failed") {
        return {
          id: step.id,
          label: step.failedLabel ?? step.doneLabel,
          icon: step.icon,
          status: "failed",
          durationMs: simulation.elapsedMs,
        };
      }

      if (simulation.status === "stopped") {
        return {
          id: step.id,
          label: "Stopped by you",
          icon: step.icon,
          status: "skipped",
          durationMs: Math.max(1, simulation.elapsedMs),
        };
      }

      return {
        id: step.id,
        label: currentLabel(
          step,
          simulation.elapsedMs,
          simulation.mode,
        ),
        icon: step.icon,
        status: "active",
        startedAt: simulation.stepStartedAt,
        durationMs: activeDuration(step, simulation.mode),
      };
    });
  }, [
    scenario.steps,
    simulation.elapsedMs,
    simulation.index,
    simulation.mode,
    simulation.status,
    simulation.stepStartedAt,
  ]);

  const activity = useMemo<AgentStatusActivity | undefined>(() => {
    const step = scenario.steps[simulation.index];
    if (!step || simulation.status === "idle") return undefined;
    if (simulation.status === "paused") {
      return { label: "Paused", icon: step.icon };
    }
    if (simulation.status === "needs-input") {
      return {
        label: "Needs your approval to run git push",
        icon: Terminal,
      };
    }
    if (simulation.status === "failed") {
      return {
        label: step.failedLabel ?? "Run failed",
      };
    }
    if (simulation.status === "done") {
      return { label: scenario.resultLabel };
    }
    if (simulation.status === "stopped") {
      return { label: "Stopped", icon: step.icon };
    }
    if (step.progress) {
      return {
        label: step.progress.prefix,
        icon: step.icon,
        progress: {
          value: progressValue(
            step,
            simulation.elapsedMs,
            simulation.mode,
          ) ?? 1,
          total: step.progress.total,
        },
      };
    }
    return {
      label: currentLabel(
        step,
        simulation.elapsedMs,
        simulation.mode,
      ),
      icon: step.icon,
    };
  }, [
    scenario.resultLabel,
    scenario.steps,
    simulation.elapsedMs,
    simulation.index,
    simulation.mode,
    simulation.status,
  ]);

  const agent = useMemo(
    () => ({
      name: scenario.agent,
      mark:
        scenarioId === "coding" ? (
          <ClaudeMark
            size={12}
            style={{ color: "var(--tone-claude)" }}
          />
        ) : (
          <GeminiMark size={12} style={{ color: "var(--accent)" }} />
        ),
    }),
    [scenario.agent, scenarioId],
  );

  function pause() {
    setSimulation((current) =>
      current.status === "working"
        ? { ...current, status: "paused" }
        : current,
    );
  }

  function resume() {
    setSimulation((current) =>
      current.status === "paused"
        ? {
            ...current,
            status: "working",
            stepStartedAt: Date.now() - current.elapsedMs,
          }
        : current,
    );
  }

  function stop() {
    setSimulation((current) =>
      current.status === "working" || current.status === "paused"
        ? { ...current, status: "stopped" }
        : current,
    );
  }

  function approve() {
    setSimulation((current) =>
      current.status === "needs-input"
        ? {
            ...current,
            mode: "approved",
            status: "working",
            elapsedMs: 0,
            stepStartedAt: Date.now(),
          }
        : current,
    );
  }

  function deny() {
    setSimulation((current) =>
      current.status === "needs-input"
        ? { ...current, status: "stopped" }
        : current,
    );
  }

  function retry() {
    setSimulation((current) =>
      current.status === "failed"
        ? {
            ...current,
            mode: "retried",
            status: "working",
            elapsedMs: 0,
            stepStartedAt: Date.now(),
          }
        : current,
    );
  }

  return (
    <div className="agent-status-demo">
      <div className="agent-status-stage">
        <AgentStatus
          status={simulation.status}
          activity={activity}
          steps={steps}
          startedAt={simulation.startedAt}
          agent={agent}
          settleAfter={null}
          expanded={expanded}
          onExpandedChange={setExpanded}
          onPause={pause}
          onResume={resume}
          onStop={stop}
          onApprove={approve}
          onDeny={deny}
          onRetry={retry}
          onOpenRun={() => undefined}
        />
      </div>

      <div className="agent-status-controls">
        <fieldset
          className="agent-status-segmented"
        >
          <legend className="agent-status-sr-only">Scenario</legend>
          {(["coding", "research"] as const).map((id) => (
            <button
              key={id}
              type="button"
              className="agent-status-segment-button"
              data-selected={scenarioId === id || undefined}
              aria-pressed={scenarioId === id}
              onClick={() => {
                if (scenarioId !== id) resetSimulation(id);
              }}
            >
              <span className="agent-status-segment-selection" />
              <span>{id === "coding" ? "Coding" : "Research"}</span>
            </button>
          ))}
        </fieldset>

        <button
          type="button"
          className="agent-status-replay"
          onClick={() => resetSimulation()}
        >
          <RotateCcw size={16} strokeWidth={1.7} aria-hidden="true" />
          Replay
        </button>
      </div>
    </div>
  );
}
