"use client";

import * as React from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  AlertTriangle,
  Bot,
  Check,
  ChevronDown,
  FileText,
  Globe2,
  PencilLine,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Zap,
} from "lucide-react";
import { CopyButton } from "../../copy-button/copy-button";
import {
  ClaudeMark,
  GeminiMark,
  OpenAIMark,
} from "../../lib/ai-marks";
import { cx } from "../../lib/cx";
import { motionTokens } from "../../lib/motion-tokens";
import { SegmentedControl } from "../../segmented-control/segmented-control";
import { TextShimmer } from "../../text-shimmer/text-shimmer";
import styles from "./agent-orchestrator.module.css";

export interface OrchestratorSubtask {
  id: string;
  title: string;
  instruction?: string;
  workerId?: string;
}

export interface OrchestratorWorker {
  id: string;
  name: string;
  mark?: React.ReactNode;
}

export type OrchestratorEvent =
  | { type: "plan"; subtask: OrchestratorSubtask }
  | { type: "dispatch"; subtaskId: string }
  | { type: "tool"; subtaskId: string; tool: string; target?: string }
  | { type: "toolResult"; subtaskId: string; result?: string }
  | { type: "output"; subtaskId: string; delta: string; newLine?: boolean }
  | { type: "usage"; subtaskId?: string; tokens: number; cost: number }
  | { type: "error"; subtaskId: string; message: string; retryInMs?: number }
  | { type: "retry"; subtaskId: string }
  | { type: "result"; subtaskId: string; text: string }
  | { type: "fail"; subtaskId: string; message: string }
  | { type: "summary"; delta: string }
  | { type: "done" };

export interface OrchestratorRunContext {
  goal: string;
  plan: OrchestratorSubtask[];
  workers: OrchestratorWorker[];
  concurrency: () => number;
  signal: AbortSignal;
}

export type OrchestratorRun = (
  context: OrchestratorRunContext,
) => AsyncIterable<OrchestratorEvent>;

export type OrchestratorLaneStatus =
  | "planned"
  | "queued"
  | "starting"
  | "running"
  | "retrying"
  | "returned"
  | "failed"
  | "stopped";

export interface OrchestratorLaneResult {
  subtask: OrchestratorSubtask;
  worker: OrchestratorWorker;
  status: OrchestratorLaneStatus;
  text: string;
  tokens: number;
  cost: number;
  timeMs: number;
}

export interface OrchestratorResult {
  summary: string;
  tokens: number;
  cost: number;
  wallMs: number;
  sequentialMs: number;
  speedup: number;
  lanes: OrchestratorLaneResult[];
}

export interface AgentOrchestratorProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  /** What the lead agent is asked to do. */
  goal?: string;
  /** Subtasks passed to the run hook. */
  plan?: OrchestratorSubtask[];
  /** Worker lanes in order. */
  workers?: OrchestratorWorker[];
  /** Lead agent shown above the flow and on the summary. */
  lead?: { name: string; mark?: React.ReactNode };
  /** Async event source. Defaults to the built-in simulation. */
  run?: OrchestratorRun;
  /** Controlled concurrency limit from 1 to 4. */
  concurrency?: number;
  /** Starting limit when uncontrolled. */
  defaultConcurrency?: number;
  onConcurrencyChange?: (value: number) => void;
  /** Starts the first run when the block scrolls into view. */
  autoStart?: boolean;
  onComplete?: (result: OrchestratorResult) => void;
  className?: string;
}

interface LaneState {
  subtask: OrchestratorSubtask;
  worker: OrchestratorWorker;
  status: OrchestratorLaneStatus;
  tool?: string;
  target?: string;
  output: string;
  result?: string;
  error?: string;
  retryInMs?: number;
  tokens: number;
  cost: number;
  startedAt?: number;
  finishedAt?: number;
  planVisible: boolean;
  toolStartedAt?: number;
  retryUntil?: number;
  transcript: LaneTranscriptEntry[];
}

interface LaneTranscriptEntry {
  id: string;
  kind: "tool" | "result" | "error" | "retry";
  text: string;
  target?: string;
  detail?: string;
  durationMs?: number;
}

type RunStatus = "idle" | "running" | "done" | "stopped" | "error";

interface RunState {
  status: RunStatus;
  lanes: LaneState[];
  summary: string;
  tokens: number;
  cost: number;
  startedAt?: number;
  finishedAt?: number;
  error?: string;
}

type RunAction =
  | {
      type: "start";
      lanes: LaneState[];
      at: number;
    }
  | {
      type: "event";
      event: OrchestratorEvent;
      at: number;
    }
  | {
      type: "stop";
      at: number;
    }
  | {
      type: "fail";
      message: string;
      at: number;
    };

const samplePlan: OrchestratorSubtask[] = [
  {
    id: "notewise",
    title: "Notewise seat pricing",
    instruction: "Compare Notewise seat pricing and limits with our Team plan",
    workerId: "sonnet",
  },
  {
    id: "paperlane",
    title: "Paperlane free tier",
    instruction: "Check what the Paperlane free tier includes and caps",
    workerId: "haiku",
  },
  {
    id: "quillstack",
    title: "Quillstack discounts",
    instruction: "Find the Quillstack annual discount and trial terms",
    workerId: "gemini",
  },
  {
    id: "driftboard",
    title: "Driftboard add-ons",
    instruction: "Map the Driftboard business tier and its paid add-ons",
    workerId: "luna",
  },
];

const sampleWorkers: OrchestratorWorker[] = [
  { id: "sonnet", name: "Claude Sonnet 5.5" },
  { id: "haiku", name: "Claude Haiku 5.5" },
  { id: "gemini", name: "Gemini 3.8 Flash" },
  { id: "luna", name: "GPT-6 Luna" },
];

const sampleSummary =
  "We charge more than Notewise and Quillstack for a smaller package, and our free plan is the tightest of the five. Three changes would close the gap: cut Team to $10 per seat on yearly billing, raise the free plan from 3 to 5 members, and sell SSO as a paid add-on.";

function clampConcurrency(value: number) {
  return Math.min(4, Math.max(1, Math.round(value)));
}

function abortError() {
  return new DOMException("The run was stopped.", "AbortError");
}

function wait(milliseconds: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    const timer = window.setTimeout(resolve, milliseconds);
    const abort = () => {
      window.clearTimeout(timer);
      reject(abortError());
    };
    signal?.addEventListener("abort", abort, { once: true });
  });
}

function words(text: string) {
  return text.match(/\S+\s*/g) ?? [];
}

/**
 * The built-in orchestration used when no run hook is supplied. It plans four
 * subtasks, obeys the live concurrency limit, retries one failed fetch and
 * streams the lead summary after every lane returns.
 */
export async function* simulateOrchestration({
  goal,
  plan,
  workers,
  concurrency,
  signal,
}: OrchestratorRunContext): AsyncIterable<OrchestratorEvent> {
  void goal;
  void workers;
  const subtasks = plan.length ? plan : samplePlan;
  const events: OrchestratorEvent[] = [];
  let notify: (() => void) | null = null;
  let active = 0;
  let next = 0;
  let finished = 0;
  let stopped = false;

  const emit = (event: OrchestratorEvent) => {
    if (stopped) return;
    events.push(event);
    notify?.();
    notify = null;
  };

  const laneScripts = [
    {
      calls: [
        {
          tool: "web search",
          target: "notewise pricing per seat 2026",
          result: "6 results",
        },
        {
          tool: "fetch page",
          target: "notewise.io/pricing",
          result: "Read 3,140 words",
        },
        {
          tool: "read file",
          target: "docs/pricing.md",
          result: "Read 212 lines",
        },
        { tool: "write findings", target: "notewise.md", result: "Saved" },
      ],
      output:
        "Notewise undercuts our Team plan by $2 per seat and adds unlimited guests.",
      tokens: 31_200,
      cost: 0.079,
    },
    {
      calls: [
        {
          tool: "web search",
          target: "paperlane free plan members",
          result: "5 results",
        },
        {
          tool: "fetch page",
          target: "paperlane.com/pricing",
          result: "6 results",
        },
        {
          tool: "fetch page",
          target: "paperlane.com/free",
          result: "Read 2,840 words",
        },
        {
          tool: "read file",
          target: "docs/plans.md",
          result: "Read 168 lines",
        },
        { tool: "write findings", target: "paperlane.md", result: "Saved" },
      ],
      output:
        "Paperlane fits 5 members on its free plan where ours stops at 3.",
      tokens: 19_500,
      cost: 0.002,
    },
    {
      calls: [
        {
          tool: "web search",
          target: "quillstack annual discount trial",
          result: "7 results",
        },
        {
          tool: "fetch page",
          target: "quillstack.com/pricing",
          result: "Read 2,610 words",
        },
        {
          tool: "read file",
          target: "competitors/quillstack.md",
          result: "Read 194 lines",
        },
        { tool: "write findings", target: "quillstack.md", result: "Saved" },
      ],
      output:
        "Annual billing saves 20 percent and the trial runs for 14 days.",
      tokens: 26_000,
      cost: 0.01,
    },
    {
      calls: [
        {
          tool: "web search",
          target: "driftboard business plan sso",
          result: "6 results",
        },
        {
          tool: "fetch page",
          target: "driftboard.app/pricing",
          result: "Read 2,710 words",
        },
        {
          tool: "read file",
          target: "docs/add-ons.md",
          result: "Read 156 lines",
        },
        { tool: "write findings", target: "driftboard.md", result: "Saved" },
      ],
      output:
        "Driftboard sells SSO as a $4 add-on, while ours needs a sales call.",
      tokens: 24_700,
      cost: 0.012,
    },
  ] as const;

  const startLane = (
    subtask: OrchestratorSubtask,
    index: number,
    dispatchDelay: number,
  ) => {
    active += 1;
    void (async () => {
      const script = laneScripts[index % laneScripts.length] ?? laneScripts[0];
      let retried = false;
      try {
        if (dispatchDelay > 0) await wait(dispatchDelay, signal);
        if (stopped || signal.aborted) return;
        emit({ type: "dispatch", subtaskId: subtask.id });
        for (const [callIndex, call] of script.calls.entries()) {
          await wait(
            callIndex === 0 ? 1_050 + index * 60 : 620,
            signal,
          );
          emit({
            type: "tool",
            subtaskId: subtask.id,
            tool: call.tool,
            target: call.target,
          });
          await wait(1_050, signal);

          if (index === 1 && callIndex === 1 && !retried) {
            retried = true;
            emit({
              type: "error",
              subtaskId: subtask.id,
              message: "The page returned 503 Service Unavailable",
              retryInMs: 2_000,
            });
            await wait(2_000, signal);
            emit({ type: "retry", subtaskId: subtask.id });
            await wait(220, signal);
            emit({
              type: "tool",
              subtaskId: subtask.id,
              tool: "fetch page",
              target: "paperlane.com/free",
            });
            await wait(900, signal);
            emit({
              type: "toolResult",
              subtaskId: subtask.id,
              result: "Read 2,840 words",
            });
          } else {
            emit({
              type: "toolResult",
              subtaskId: subtask.id,
              result: call.result,
            });
          }

          if (callIndex === 1) {
            emit({
              type: "usage",
              subtaskId: subtask.id,
              tokens: Math.round(script.tokens * 0.55),
              cost: Number((script.cost * 0.55).toFixed(4)),
            });
          }
        }
        await wait(720, signal);
        for (const chunk of words(script.output)) {
          emit({
            type: "output",
            subtaskId: subtask.id,
            delta: chunk,
          });
          await wait(34, signal);
        }
        await wait(1_050, signal);
        emit({
          type: "usage",
          subtaskId: subtask.id,
          tokens: script.tokens - Math.round(script.tokens * 0.55),
          cost: Number((script.cost * 0.45).toFixed(4)),
        });
        emit({ type: "result", subtaskId: subtask.id, text: script.output });
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          emit({
            type: "fail",
            subtaskId: subtask.id,
            message:
              error instanceof Error ? error.message : "The worker stopped.",
          });
        }
      } finally {
        active -= 1;
        finished += 1;
        startAvailable();
      }
    })();
  };

  function startAvailable() {
    if (stopped || signal.aborted) return;
    const limit = clampConcurrency(concurrency());
    let wave = 0;
    while (next < subtasks.length && active < limit) {
      const subtask = subtasks[next];
      next += 1;
      if (subtask) {
        startLane(subtask, next - 1, wave * 120);
        wave += 1;
      }
    }
  }

  const onAbort = () => {
    stopped = true;
    notify?.();
    notify = null;
  };
  signal.addEventListener("abort", onAbort, { once: true });

  try {
    for (const subtask of subtasks) {
      await wait(210, signal);
      yield { type: "plan", subtask };
    }
    startAvailable();

    while (finished < subtasks.length || active > 0) {
      if (signal.aborted) throw abortError();
      startAvailable();
      const event = events.shift();
      if (event) {
        yield event;
        continue;
      }
      await wait(32, signal);
    }

    while (events.length) {
      const event = events.shift();
      if (event) yield event;
    }
    for (const chunk of words(sampleSummary)) {
      await wait(34, signal);
      yield { type: "summary", delta: chunk };
    }
    yield { type: "usage", tokens: 18_300, cost: 0.087 };
    yield { type: "done" };
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
}

function workerFor(
  subtask: OrchestratorSubtask,
  index: number,
  workers: OrchestratorWorker[],
) {
  return (
    workers.find((worker) => worker.id === subtask.workerId) ??
    workers[index % Math.max(1, workers.length)] ??
    sampleWorkers[index % sampleWorkers.length] ??
    sampleWorkers[0]!
  );
}

function initialLanes(
  plan: OrchestratorSubtask[],
  workers: OrchestratorWorker[],
): LaneState[] {
  return plan.map((subtask, index) => ({
    subtask,
    worker: workerFor(subtask, index, workers),
    status: "planned",
    planVisible: false,
    output: "",
    tokens: 0,
    cost: 0,
    transcript: [],
  }));
}

function appendTranscript(
  lane: LaneState,
  kind: LaneTranscriptEntry["kind"],
  text: string,
  details?: Pick<LaneTranscriptEntry, "target" | "detail">,
) {
  return [
    ...lane.transcript,
    {
      id: `${lane.subtask.id}-${kind}-${lane.transcript.length}`,
      kind,
      text,
      ...details,
    },
  ].slice(-24);
}

function attachToolResult(lane: LaneState, detail: string, at: number) {
  const transcript = [...lane.transcript];
  for (let index = transcript.length - 1; index >= 0; index -= 1) {
    const entry = transcript[index];
    if (entry?.kind === "tool" && !entry.detail) {
      transcript[index] = {
        ...entry,
        detail,
        durationMs: lane.toolStartedAt
          ? Math.max(100, at - lane.toolStartedAt)
          : undefined,
      };
      return transcript;
    }
  }
  return appendTranscript(lane, "result", detail);
}

function runReducer(state: RunState, action: RunAction): RunState {
  if (action.type === "start") {
    return {
      status: "running",
      lanes: action.lanes,
      summary: "",
      tokens: 0,
      cost: 0,
      startedAt: action.at,
    };
  }
  if (action.type === "stop") {
    return {
      ...state,
      status: "stopped",
      finishedAt: action.at,
      lanes: state.lanes.map((lane) =>
        ["starting", "running", "retrying", "queued"].includes(lane.status)
          ? { ...lane, status: "stopped" }
          : lane,
      ),
    };
  }
  if (action.type === "fail") {
    return {
      ...state,
      status: "error",
      finishedAt: action.at,
      error: action.message,
    };
  }

  const { event, at } = action;
  if (event.type === "plan") {
    const index = state.lanes.findIndex(
      (lane) => lane.subtask.id === event.subtask.id,
    );
    if (index >= 0) {
      const lanes = [...state.lanes];
      const current = lanes[index];
      if (current) {
        lanes[index] = {
          ...current,
          subtask: event.subtask,
          planVisible: true,
        };
      }
      return { ...state, lanes };
    }
    return {
      ...state,
      lanes: [
        ...state.lanes,
        {
          subtask: event.subtask,
          worker: workerFor(event.subtask, state.lanes.length, sampleWorkers),
          status: "planned",
          planVisible: true,
          output: "",
          tokens: 0,
          cost: 0,
          transcript: [],
        },
      ],
    };
  }
  if (event.type === "done") {
    return {
      ...state,
      status: "done",
      finishedAt: at,
    };
  }
  if (event.type === "summary") {
    return { ...state, summary: `${state.summary}${event.delta}` };
  }
  if (event.type === "usage") {
    return {
      ...state,
      tokens: state.tokens + event.tokens,
      cost: state.cost + event.cost,
      lanes: event.subtaskId
        ? state.lanes.map((lane) =>
            lane.subtask.id === event.subtaskId
              ? {
                  ...lane,
                  tokens: lane.tokens + event.tokens,
                  cost: lane.cost + event.cost,
                }
              : lane,
          )
        : state.lanes,
    };
  }

  const subtaskId = event.subtaskId;
  return {
    ...state,
    lanes: state.lanes.map((lane) => {
      if (lane.subtask.id === subtaskId && event.type === "dispatch") {
        return { ...lane, status: "starting", startedAt: at };
      }
      if (lane.subtask.id !== subtaskId) {
        return event.type === "dispatch" && lane.status === "planned"
          ? { ...lane, status: "queued" }
          : lane;
      }
      if (event.type === "tool") {
        return {
          ...lane,
          status: "running",
          tool: event.tool,
          target: event.target,
          toolStartedAt: at,
          transcript: appendTranscript(
            lane,
            "tool",
            event.tool,
            { target: event.target },
          ),
        };
      }
      if (event.type === "toolResult") {
        return {
          ...lane,
          toolStartedAt: undefined,
          transcript: attachToolResult(
            lane,
            event.result ?? "Tool finished",
            at,
          ),
        };
      }
      if (event.type === "output") {
        return {
          ...lane,
          status: "running",
          output: event.newLine ? event.delta : `${lane.output}${event.delta}`,
        };
      }
      if (event.type === "error") {
        return {
          ...lane,
          status: "retrying",
          error: event.message,
          retryInMs: event.retryInMs,
          retryUntil: event.retryInMs ? at + event.retryInMs : undefined,
          transcript: appendTranscript(lane, "error", event.message),
        };
      }
      if (event.type === "retry") {
        return {
          ...lane,
          status: "starting",
          error: undefined,
          retryInMs: undefined,
          retryUntil: undefined,
          toolStartedAt: at,
          transcript: appendTranscript(lane, "retry", "Retrying now"),
        };
      }
      if (event.type === "result") {
        return {
          ...lane,
          status: "returned",
          result: event.text,
          output: event.text,
          finishedAt: at,
          toolStartedAt: undefined,
          transcript: appendTranscript(lane, "result", event.text),
        };
      }
      if (event.type === "fail") {
        return {
          ...lane,
          status: "failed",
          error: event.message,
          finishedAt: at,
          transcript: appendTranscript(lane, "error", event.message),
        };
      }
      return lane;
    }),
  };
}

function defaultWorkerMark(name: string) {
  if (/gemini/i.test(name)) return <GeminiMark size={16} />;
  if (/gpt|openai/i.test(name)) return <OpenAIMark size={16} />;
  if (/claude|anthropic/i.test(name)) return <ClaudeMark size={16} />;
  return <Bot size={16} aria-hidden="true" />;
}

function workerBrand(name: string) {
  if (/gemini|google/i.test(name)) return "google";
  if (/gpt|openai/i.test(name)) return "openai";
  return "anthropic";
}

function leadMark() {
  return <ClaudeMark size={17} />;
}

function ToolGlyph({ tool }: { tool?: string }) {
  if (/search/i.test(tool ?? "")) return <Search size={14} strokeWidth={1.8} />;
  if (/fetch|browse|web/i.test(tool ?? "")) return <Globe2 size={14} strokeWidth={1.8} />;
  if (/read|file/i.test(tool ?? "")) return <FileText size={14} strokeWidth={1.8} />;
  if (/write|edit/i.test(tool ?? "")) return <PencilLine size={14} strokeWidth={1.8} />;
  return <Sparkles size={14} strokeWidth={1.8} />;
}

function StatusGlyph({ status }: { status: OrchestratorLaneStatus }) {
  if (status === "returned") return <Check size={14} strokeWidth={2} />;
  if (status === "failed") return <AlertTriangle size={14} strokeWidth={1.8} />;
  if (status === "retrying") return <RotateCcw size={14} strokeWidth={1.8} />;
  if (status === "starting" || status === "running") {
    return <LoadingGlyph />;
  }
  if (status === "queued") return <IdleGlyph queued />;
  if (status === "stopped") {
    return <Square size={11} fill="currentColor" strokeWidth={1.5} />;
  }
  return <IdleGlyph />;
}

function IdleGlyph({ queued = false }: { queued?: boolean }) {
  return (
    <svg className={styles.ringGlyph} viewBox="0 0 16 16" aria-hidden="true">
      <circle
        className={queued ? styles.queuedRing : styles.idleRing}
        cx="8"
        cy="8"
        r="6.25"
      />
    </svg>
  );
}

function LoadingGlyph() {
  return (
    <svg className={styles.loadingGlyph} viewBox="0 0 16 16" aria-hidden="true">
      <circle className={styles.loadingTrack} cx="8" cy="8" r="6.25" />
      <path
        className={styles.loadingArc}
        d="M8 1.75a6.25 6.25 0 0 1 6.25 6.25"
      />
    </svg>
  );
}

function ActivityStatus({
  label,
  icon,
  tone,
  shimmer = false,
  reduced,
  tool = false,
}: {
  label: string;
  icon: React.ReactNode;
  tone?: "active" | "success" | "danger";
  shimmer?: boolean;
  reduced: boolean;
  tool?: boolean;
}) {
  return (
    <span className={styles.statusSwap}>
      <AnimatePresence initial={false}>
        <motion.span
          key={label}
          className={styles.statusItem}
          data-tone={tone}
          data-tool={tool || undefined}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 2 }}
          animate={{ opacity: 1, y: 0 }}
          exit={
            reduced
              ? { opacity: 0, transition: { duration: 0 } }
              : {
                  opacity: 0,
                  transition: {
                    duration: motionTokens.duration.fast,
                    ease: [...motionTokens.ease.standard],
                  },
                }
          }
          transition={{
            duration: reduced ? 0 : motionTokens.duration.standard,
            ease: [...motionTokens.ease.enter],
          }}
        >
          <span className={styles.activityIcon}>{icon}</span>
          {shimmer ? (
            <TextShimmer active className={styles.shimmer}>
              {label}
            </TextShimmer>
          ) : (
            <span className={styles.activityLabel}>{label}</span>
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function LaneTitle({ title, reduced }: { title: string; reduced: boolean }) {
  return (
    <span className={styles.laneTitle}>
      <AnimatePresence initial={false}>
        <motion.span
          key={title || "waiting"}
          className={styles.laneTitleText}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 2 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0 }}
          transition={{
            duration: reduced ? 0 : motionTokens.duration.fast,
            ease: [...motionTokens.ease.enter],
          }}
        >
          {title}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function PlanText({ text, reduced }: { text: string; reduced: boolean }) {
  const chunks = React.useMemo(() => {
    const words = text.match(/\S+\s*/g) ?? [];
    const result: string[] = [];
    for (let index = 0; index < words.length; index += 3) {
      result.push(words.slice(index, index + 3).join(""));
    }
    return result;
  }, [text]);

  if (reduced) return <>{text}</>;

  return (
    <>
      {chunks.map((chunk, index) => (
        <motion.span
          key={`${chunk}-${index}`}
          className={styles.planChunk}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{
            duration: motionTokens.duration.fast,
            ease: [...motionTokens.ease.enter],
            delay: Math.min(index * 0.045, 0.22),
          }}
        >
          {chunk}
        </motion.span>
      ))}
    </>
  );
}

function DispatchPulse({ path }: { path: string }) {
  const move = React.useRef<SVGAnimateMotionElement>(null);
  const fade = React.useRef<SVGAnimateElement>(null);

  React.useEffect(() => {
    move.current?.beginElement?.();
    fade.current?.beginElement?.();
  }, []);

  return (
    <circle className={styles.packet} r={2.8} opacity="0">
      <animateMotion
        ref={move}
        begin="indefinite"
        dur="580ms"
        path={path}
        fill="freeze"
      />
      <animate
        ref={fade}
        attributeName="opacity"
        begin="indefinite"
        dur="580ms"
        values="0;1;1;0"
        keyTimes="0;0.06;0.86;1"
        fill="freeze"
      />
    </circle>
  );
}

function sentenceCase(value: string) {
  const text = value.trim();
  return text ? `${text.charAt(0).toUpperCase()}${text.slice(1)}` : text;
}

function toolCallCount(lane: LaneState) {
  return lane.transcript.filter((entry) => entry.kind === "tool").length;
}

function statusText(lane: LaneState, clock: number, queuePosition?: number) {
  if (lane.status === "planned") {
    return lane.planVisible ? "Planned" : "Waiting";
  }
  if (lane.status === "queued") {
    return queuePosition ? `Queued · ${queuePosition} in line` : "Queued";
  }
  if (lane.status === "starting") return "Starting";
  if (lane.status === "running") {
    return lane.tool
      ? `${sentenceCase(lane.tool)}${lane.target ? ` · ${lane.target}` : ""}`
      : "Working";
  }
  if (lane.status === "retrying") {
    return lane.retryUntil
      ? `Retrying in ${Math.max(0, Math.ceil((lane.retryUntil - clock) / 1000))}s`
      : "Retrying";
  }
  if (lane.status === "returned") {
    const count = toolCallCount(lane);
    return count > 1 ? `Returned after ${count} tool calls` : "Returned";
  }
  if (lane.status === "failed") return "Gave up";
  return "Stopped";
}

function lanePhase(lane: LaneState) {
  if (lane.status === "planned" && !lane.planVisible) return "waiting";
  if (lane.status === "planned") return "planned";
  if (lane.status === "running") return "working";
  if (lane.status === "returned") return "done";
  if (lane.status === "failed") return "error";
  return lane.status;
}

function elapsed(lane: LaneState, clock: number) {
  if (!lane.startedAt) return 0;
  return Math.max(0, (lane.finishedAt ?? clock) - lane.startedAt);
}

function formatSeconds(milliseconds: number) {
  return `${(milliseconds / 1000).toFixed(1)}s`;
}

function formatMoney(value: number) {
  return value < 0.01
    ? `$${value.toFixed(3)}`
    : `$${value.toFixed(2)}`;
}

function formatCompact(value: number) {
  if (value < 1_000) return String(Math.round(value));
  const compact = value / 1_000;
  return `${compact.toFixed(1).replace(/\.0$/, "")}k`;
}

type LaneStyle = React.CSSProperties & { "--lane": string };

function laneStyle(index: number): LaneStyle {
  return {
    "--lane": `var(--series-${(index % 4) + 1})`,
  } as LaneStyle;
}

interface ConnectorGeometry {
  width: number;
  height: number;
  trunk: string;
  branches: Array<{
    id: string;
    index: number;
    path: string;
    dotX: number;
    dotY: number;
    packetPath: string;
  }>;
  merge?: {
    bus: string;
    feed: string;
    drops: Array<{
      id: string;
      index: number;
      path: string;
      dotX: number;
      dotY: number;
    }>;
  };
}

function useConnectors(
  flowRef: React.RefObject<HTMLDivElement | null>,
  leadRef: React.RefObject<HTMLElement | null>,
  markRef: React.RefObject<HTMLSpanElement | null>,
  summaryRef: React.RefObject<HTMLElement | null>,
  laneRefs: React.RefObject<Map<string, HTMLElement>>,
  laneIdsKey: string,
  expandedKey: string,
) {
  const [geometry, setGeometry] = React.useState<ConnectorGeometry | null>(null);

  React.useLayoutEffect(() => {
    const flow = flowRef.current;
    const lead = leadRef.current;
    const mark = markRef.current;
    const summary = summaryRef.current;
    if (!flow || !lead || !mark || !summary) return;
    let frame = 0;

    const measure = () => {
      frame = 0;
      const flowRect = flow.getBoundingClientRect();
      const leadRect = lead.getBoundingClientRect();
      const markRect = mark.getBoundingClientRect();
      const summaryRect = summary.getBoundingClientRect();
      const leadCenter =
        markRect.left - flowRect.left + markRect.width / 2;
      const leadBottom = leadRect.bottom - flowRect.top;
      const wide = flow.clientWidth >= 800;
      const busY = leadBottom + 20;
      const boxes = laneIdsKey
        .split("|")
        .filter(Boolean)
        .map((id, index) => {
          const node = laneRefs.current?.get(id);
          if (!node) return null;
          const rect = node.getBoundingClientRect();
          return {
            id,
            index,
            x: rect.left - flowRect.left + rect.width / 2,
            left: rect.left - flowRect.left,
            top: rect.top - flowRect.top,
            bottom: rect.bottom - flowRect.top,
          };
        })
        .filter((box): box is {
          id: string;
          index: number;
          x: number;
          left: number;
          top: number;
          bottom: number;
        } => Boolean(box));
      if (!boxes.length) {
        setGeometry(null);
        return;
      }
      const minX = Math.min(leadCenter, ...boxes.map((box) => box.x));
      const maxX = Math.max(leadCenter, ...boxes.map((box) => box.x));
      const laneLeft = boxes[0]?.left ?? 0;
      const trunkX = leadCenter;
      const trunkStart = markRect.bottom - flowRect.top;
      const summaryTop = summaryRect.top - flowRect.top;
      const trunk = wide
        ? `M ${leadCenter.toFixed(2)} ${trunkStart.toFixed(2)} V ${busY.toFixed(2)} M ${minX.toFixed(2)} ${busY.toFixed(2)} H ${maxX.toFixed(2)}`
        : `M ${trunkX.toFixed(2)} ${trunkStart.toFixed(2)} V ${summaryTop.toFixed(2)}`;
      const branches = boxes.map((box) => {
        const branchY = box.top + 24;
        return {
          id: box.id,
          index: box.index,
          path: wide
            ? `M ${box.x.toFixed(2)} ${busY.toFixed(2)} V ${(box.top - 5).toFixed(2)}`
            : `M ${trunkX.toFixed(2)} ${branchY.toFixed(2)} H ${laneLeft.toFixed(2)}`,
          dotX: wide ? box.x : laneLeft,
          dotY: wide ? box.top - 5 : branchY,
          packetPath: wide
            ? `M ${trunkX.toFixed(2)} ${trunkStart.toFixed(2)} V ${busY.toFixed(2)} H ${box.x.toFixed(2)} V ${(box.top - 5).toFixed(2)}`
            : `M ${trunkX.toFixed(2)} ${trunkStart.toFixed(2)} V ${branchY.toFixed(2)} H ${laneLeft.toFixed(2)}`,
        };
      });
      const mergeY = summaryTop - 20;
      const mergeRight = Math.max(...boxes.map((box) => box.x));
      const merge = wide
        ? {
            bus: `M ${trunkX.toFixed(2)} ${mergeY.toFixed(2)} H ${mergeRight.toFixed(2)}`,
            feed: `M ${trunkX.toFixed(2)} ${mergeY.toFixed(2)} V ${summaryTop.toFixed(2)}`,
            drops: boxes.map((box) => ({
              id: box.id,
              index: box.index,
              path: `M ${box.x.toFixed(2)} ${box.bottom.toFixed(2)} V ${mergeY.toFixed(2)}`,
              dotX: box.x,
              dotY: box.bottom,
            })),
          }
        : undefined;
      setGeometry({
        width: flow.clientWidth,
        height: flow.clientHeight,
        trunk,
        branches,
        merge,
      });
    };

    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(measure);
    };

    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    observer?.observe(flow);
    observer?.observe(lead);
    observer?.observe(mark);
    observer?.observe(summary);
    laneRefs.current?.forEach((node) => {
      observer?.observe(node);
    });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, [
    expandedKey,
    flowRef,
    laneIdsKey,
    laneRefs,
    leadRef,
    markRef,
    summaryRef,
  ]);

  return geometry;
}

export const AgentOrchestrator = React.forwardRef<
  HTMLElement,
  AgentOrchestratorProps
>(function AgentOrchestrator(
  {
    goal = "Compare our pricing page with four competitors and suggest changes",
    plan,
    workers,
    lead = { name: "Claude Opus 5.5", mark: leadMark() },
    run = simulateOrchestration,
    concurrency: controlledConcurrency,
    defaultConcurrency,
    onConcurrencyChange,
    autoStart = true,
    onComplete,
    className,
    ...props
  },
  forwardedRef,
) {
  const reduced = useReducedMotion() ?? false;
  const rootRef = React.useRef<HTMLElement>(null);
  const flowRef = React.useRef<HTMLDivElement>(null);
  const leadRef = React.useRef<HTMLElement>(null);
  const leadMarkRef = React.useRef<HTMLSpanElement>(null);
  const summaryRef = React.useRef<HTMLElement>(null);
  const laneRefs = React.useRef(new Map<string, HTMLElement>());
  const abortRef = React.useRef<AbortController | null>(null);
  const runTokenRef = React.useRef(0);
  const startedOnceRef = React.useRef(false);
  const reportedRef = React.useRef(false);
  const concurrencyRef = React.useRef(1);
  const [concurrencyState, setConcurrencyState] = React.useState(() =>
    clampConcurrency(
      defaultConcurrency ??
        Math.min(4, Math.max(1, (workers ?? sampleWorkers).length)),
    ),
  );
  const resolvedWorkers = workers?.length ? workers : sampleWorkers;
  const resolvedPlan = plan?.length ? plan : samplePlan;
  const [state, dispatch] = React.useReducer(runReducer, {
    status: "idle",
    lanes: initialLanes(resolvedPlan, resolvedWorkers),
    summary: "",
    tokens: 0,
    cost: 0,
  });
  const [expandedLanes, setExpandedLanes] = React.useState<Set<string>>(
    () => new Set(),
  );
  const [clock, setClock] = React.useState(0);
  const [announcement, setAnnouncement] = React.useState(
    "Ready to orchestrate. The default run is a simulation.",
  );
  const currentConcurrency =
    controlledConcurrency === undefined
      ? concurrencyState
      : clampConcurrency(controlledConcurrency);
  concurrencyRef.current = currentConcurrency;

  const setRootRef = React.useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node;
      if (typeof forwardedRef === "function") forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef],
  );

  const setLaneRef = React.useCallback(
    (id: string, node: HTMLElement | null) => {
      if (node) laneRefs.current.set(id, node);
      else laneRefs.current.delete(id);
    },
    [],
  );

  const activeLanes = state.lanes.filter((lane) =>
    ["starting", "running", "retrying"].includes(lane.status),
  );
  const doneCount = state.lanes.filter((lane) =>
    ["returned", "failed", "stopped"].includes(lane.status),
  ).length;
  const wallMs =
    state.startedAt === undefined
      ? 0
      : Math.max(0, (state.finishedAt ?? clock) - state.startedAt);
  const leadElapsed =
    state.startedAt === undefined
      ? 0
      : Math.max(0, (state.finishedAt ?? clock) - state.startedAt);
  const workerMarks = React.useMemo(
    () =>
      new Map(
        resolvedWorkers.map((worker) => [
          worker.id,
          worker.mark ?? defaultWorkerMark(worker.name),
        ]),
      ),
    [resolvedWorkers],
  );
  const connectorGeometry = useConnectors(
    flowRef,
    leadRef,
    leadMarkRef,
    summaryRef,
    laneRefs,
    state.lanes.map((lane) => lane.subtask.id).join("|"),
    [...expandedLanes].sort().join("|"),
  );

  React.useEffect(() => {
    if (state.status !== "running") return;
    setClock(Date.now());
    const timer = window.setInterval(() => setClock(Date.now()), 100);
    return () => window.clearInterval(timer);
  }, [state.status]);

  const finishResult = React.useCallback((): OrchestratorResult => {
    const lanes = state.lanes.map<OrchestratorLaneResult>((lane) => ({
      subtask: lane.subtask,
      worker: lane.worker,
      status: lane.status,
      text: lane.result ?? lane.error ?? lane.output,
      tokens: lane.tokens,
      cost: lane.cost,
      timeMs: elapsed(lane, state.finishedAt ?? clock),
    }));
    const sequentialMs = lanes.reduce((total, lane) => total + lane.timeMs, 0);
    const measuredWall = Math.max(
      1,
      wallMs,
      ...lanes.map((lane) => lane.timeMs),
    );
    return {
      summary: state.summary,
      tokens: state.tokens,
      cost: state.cost,
      wallMs: measuredWall,
      sequentialMs,
      speedup: sequentialMs > 0 ? sequentialMs / measuredWall : 1,
      lanes,
    };
  }, [clock, state.finishedAt, state.lanes, state.summary, state.tokens, state.cost, wallMs]);

  React.useEffect(() => {
    if (state.status !== "done" || reportedRef.current) return;
    reportedRef.current = true;
    onComplete?.(finishResult());
    setAnnouncement(
      `Run complete. ${state.lanes.length} lanes returned. ${formatMoney(state.cost)} and ${state.tokens.toLocaleString("en-US")} tokens.`,
    );
  }, [finishResult, onComplete, state.cost, state.lanes.length, state.status, state.tokens]);

  React.useEffect(() => {
    if (state.status === "stopped") {
      setAnnouncement("Run stopped.");
    } else if (state.status === "error") {
      setAnnouncement(state.error ?? "The orchestration failed.");
    }
  }, [state.error, state.status]);

  const start = React.useCallback(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const token = runTokenRef.current + 1;
    runTokenRef.current = token;
    reportedRef.current = false;
    startedOnceRef.current = true;
    setExpandedLanes(new Set());
    dispatch({
      type: "start",
      lanes: initialLanes(resolvedPlan, resolvedWorkers),
      at: Date.now(),
    });
    setAnnouncement(
      run === simulateOrchestration
        ? "Planning started. This run is simulated."
        : "Planning started.",
    );
    void (async () => {
      try {
        const events = run({
          goal,
          plan: resolvedPlan,
          workers: resolvedWorkers,
          concurrency: () => concurrencyRef.current,
          signal: controller.signal,
        });
        let sawDone = false;
        for await (const event of events) {
          if (token !== runTokenRef.current) return;
          if (event.type === "done") sawDone = true;
          dispatch({ type: "event", event, at: Date.now() });
          if (event.type === "plan") {
            setAnnouncement(`Planned ${event.subtask.title}.`);
          } else if (event.type === "error") {
            setAnnouncement(`${event.message} A retry is scheduled.`);
          } else if (event.type === "retry") {
            setAnnouncement("Retrying the failed tool call.");
          } else if (event.type === "result") {
            setAnnouncement(`A worker returned. ${event.text}`);
          } else if (event.type === "summary") {
            setAnnouncement("The lead is writing the summary.");
          }
        }
        if (token === runTokenRef.current && !sawDone && !controller.signal.aborted) {
          dispatch({ type: "event", event: { type: "done" }, at: Date.now() });
        }
      } catch (error) {
        if (token !== runTokenRef.current) return;
        if (controller.signal.aborted) {
          dispatch({ type: "stop", at: Date.now() });
          return;
        }
        dispatch({
          type: "fail",
          message:
            error instanceof Error
              ? error.message
              : "The orchestration could not start.",
          at: Date.now(),
        });
      }
    })();
  }, [goal, resolvedPlan, resolvedWorkers, run]);

  const stop = React.useCallback(() => {
    runTokenRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    dispatch({ type: "stop", at: Date.now() });
  }, []);

  React.useEffect(() => {
    if (!autoStart || reduced || startedOnceRef.current) return;
    const root = rootRef.current;
    if (!root) return;
    if (typeof IntersectionObserver === "undefined") {
      start();
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !startedOnceRef.current) {
          observer.disconnect();
          start();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, [autoStart, reduced, start]);

  React.useEffect(
    () => () => {
      runTokenRef.current += 1;
      abortRef.current?.abort();
    },
    [],
  );

  const changeConcurrency = (nextValue: number) => {
    const next = clampConcurrency(nextValue);
    if (controlledConcurrency === undefined) setConcurrencyState(next);
    concurrencyRef.current = next;
    onConcurrencyChange?.(next);
    setAnnouncement(`Concurrency set to ${next}.`);
  };

  const runButtonLabel =
    state.status === "running"
      ? "Stop"
      : state.status === "done" || state.status === "stopped" || state.status === "error"
        ? "Run again"
        : "Run";
  const runButtonIcon =
    state.status === "running" ? (
      <Square size={12} fill="currentColor" strokeWidth={1.6} aria-hidden="true" />
    ) : state.status === "done" ||
      state.status === "stopped" ||
      state.status === "error" ? (
      <RotateCcw size={14} strokeWidth={1.8} aria-hidden="true" />
    ) : (
      <Play size={13} fill="currentColor" strokeWidth={1.6} aria-hidden="true" />
    );
  const result = state.status === "done" ? finishResult() : null;
  const allReturned =
    state.lanes.length > 0 && doneCount === state.lanes.length;
  const leadStatus =
    state.status === "idle"
      ? "Ready"
      : state.status === "running"
        ? state.summary
          ? "Writing summary"
          : allReturned
            ? "Merging results"
            : activeLanes.length
              ? `${activeLanes.length} working`
              : "Planning"
        : state.status === "done"
          ? "Done"
          : state.status === "stopped"
            ? "Stopped"
            : "Run failed";
  const summaryStatus =
    state.status === "idle"
      ? `Waits for ${state.lanes.length} results`
      : state.status === "running"
        ? state.summary
          ? `Merging ${state.lanes.length} results`
          : activeLanes.length === 0 && doneCount === 0
            ? `Waits for ${state.lanes.length} results`
            : `${doneCount} of ${state.lanes.length} returned`
        : state.status === "done"
          ? `Merged ${state.lanes.length} results`
          : state.status === "stopped"
            ? "Stopped"
            : "Merge failed";
  const leadShimmer =
    state.status === "running" &&
    (leadStatus === "Planning" ||
      leadStatus === "Merging results" ||
      leadStatus === "Writing summary");
  const summaryShimmer =
    state.status === "running" && state.summary.length > 0;
  const leadGlyph: OrchestratorLaneStatus =
    state.status === "done"
      ? "returned"
      : state.status === "running"
        ? "running"
        : state.status === "stopped"
          ? "stopped"
          : state.status === "error"
            ? "failed"
            : "planned";
  const summaryGlyph: OrchestratorLaneStatus =
    state.status === "done"
      ? "returned"
      : state.status === "running"
        ? "running"
        : state.status === "stopped"
          ? "stopped"
          : state.status === "error"
            ? "failed"
            : "planned";

  return (
    <section
      {...props}
      ref={setRootRef}
      className={cx(styles.frame, className)}
      aria-label={goal}
      aria-busy={state.status === "running" || undefined}
      data-reduced={reduced || undefined}
      data-status={state.status}
      data-lanes={Math.min(4, state.lanes.length)}
    >
      <header className={styles.header}>
        <h3 className={styles.goal}>{goal}</h3>
        <div className={styles.toolbar}>
          <div className={styles.limit}>
            <span className={styles.limitLabel} aria-hidden="true">
              Concurrency
            </span>
            <SegmentedControl
              className={styles.segmented}
              label="Concurrency limit"
              options={[1, 2, 3, 4].map((value) => ({
                value: String(value),
                label: String(value),
              }))}
              value={String(currentConcurrency)}
              onValueChange={(value) =>
                changeConcurrency(Number.parseInt(value, 10))
              }
            />
          </div>
          <button
            type="button"
            className={styles.runButton}
            data-running={state.status === "running" || undefined}
            onClick={state.status === "running" ? stop : start}
          >
            {runButtonIcon}
            {runButtonLabel}
          </button>
        </div>
      </header>

      <div ref={flowRef} className={styles.flow}>
        {connectorGeometry ? (
          <svg
            className={styles.connectors}
            width={connectorGeometry.width}
            height={connectorGeometry.height}
            viewBox={`0 0 ${connectorGeometry.width} ${connectorGeometry.height}`}
            aria-hidden="true"
          >
            <path className={styles.trunkPath} d={connectorGeometry.trunk} />
            {connectorGeometry.branches.map((branch) => {
              const lane = state.lanes.find(
                (entry) => entry.subtask.id === branch.id,
              );
              const active = lane?.startedAt !== undefined;
              return (
                <g key={branch.id} style={laneStyle(branch.index)}>
                  <path
                    className={styles.branchPath}
                    d={branch.path}
                    data-on={active || undefined}
                  />
                  <circle
                    className={styles.branchDot}
                    cx={branch.dotX}
                    cy={branch.dotY}
                    r={3.5}
                    data-on={active || undefined}
                  />
                  {lane?.status === "starting" && !reduced ? (
                    <DispatchPulse path={branch.packetPath} />
                  ) : null}
                </g>
              );
            })}
            {connectorGeometry.merge ? (
              <>
                <path
                  className={styles.mergeBus}
                  d={connectorGeometry.merge.bus}
                />
                <path
                  className={styles.mergeFeed}
                  d={connectorGeometry.merge.feed}
                />
                {connectorGeometry.merge.drops.map((drop) => (
                  <g key={drop.id} style={laneStyle(drop.index)}>
                    <path className={styles.resultPath} d={drop.path} />
                    <circle
                      className={styles.resultDot}
                      cx={drop.dotX}
                      cy={drop.dotY}
                      r={3.5}
                    />
                  </g>
                ))}
              </>
            ) : null}
          </svg>
        ) : null}

        <section
          ref={leadRef}
          className={styles.node}
          aria-label={`Lead agent ${lead.name}`}
        >
          <div className={styles.nodeRow}>
            <span
              ref={leadMarkRef}
              className={styles.nodeMark}
              data-brand="anthropic"
            >
              {lead.mark ?? leadMark()}
            </span>
            <span className={styles.nodeName}>
              {lead.name}
              <span className={styles.nodeRole}>Lead</span>
            </span>
            <span className={styles.nodeStatus}>
              <ActivityStatus
                label={leadStatus}
                icon={<StatusGlyph status={leadGlyph} />}
                tone={
                  state.status === "running"
                    ? "active"
                    : state.status === "done"
                      ? "success"
                      : state.status === "error"
                        ? "danger"
                        : undefined
                }
                shimmer={leadShimmer}
                reduced={reduced}
              />
              {state.startedAt ? (
                <span className={styles.nodeTime}>
                  {formatSeconds(leadElapsed)}
                </span>
              ) : null}
            </span>
          </div>
          <div className={styles.nodeBody}>
            <ol className={styles.plan} aria-label="Plan">
              {state.lanes.filter((lane) => lane.planVisible).map((lane, index) => (
                <motion.li
                  key={lane.subtask.id}
                  className={styles.planItem}
                  style={laneStyle(index)}
                  initial={reduced ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : motionTokens.spring.smooth
                  }
                >
                  <span className={styles.planDot} aria-hidden="true" />
                  <span className={styles.planText}>
                    <PlanText
                      text={lane.subtask.instruction ?? lane.subtask.title}
                      reduced={reduced}
                    />
                  </span>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        <div
          className={styles.lanes}
          data-count={Math.min(4, state.lanes.length)}
          style={{
            "--count": Math.min(4, Math.max(1, state.lanes.length)),
          } as React.CSSProperties}
          data-run-status={state.status}
        >
          {state.lanes.map((lane, index) => {
            const queuePosition =
              lane.status === "queued"
                ? state.lanes
                    .filter((entry) => entry.status === "queued")
                    .findIndex((entry) => entry.subtask.id === lane.subtask.id) +
                  1
                : undefined;
            const isExpanded = expandedLanes.has(lane.subtask.id);
            const laneTime = elapsed(lane, clock);
            const transcriptId = `orchestrator-transcript-${lane.subtask.id}`;
            const laneStateText = statusText(lane, clock, queuePosition);
            const isMoving = ["starting", "running", "retrying"].includes(
              lane.status,
            );
            return (
              <article
                key={lane.subtask.id}
                ref={(node) => setLaneRef(lane.subtask.id, node)}
                className={styles.lane}
                data-phase={lanePhase(lane)}
                style={laneStyle(index)}
              >
                <button
                  type="button"
                  className={styles.laneButton}
                  aria-expanded={isExpanded}
                  aria-controls={transcriptId}
                  aria-label={`${lane.planVisible ? lane.subtask.title : "Unplanned subtask"}, ${lane.worker.name}. ${laneStateText}. ${isExpanded ? "Hide" : "Show"} transcript`}
                  onClick={() =>
                    setExpandedLanes((current) => {
                      const next = new Set(current);
                      if (next.has(lane.subtask.id)) next.delete(lane.subtask.id);
                      else next.add(lane.subtask.id);
                      return next;
                    })
                  }
                >
                  <span className={styles.laneHead}>
                    <span
                      className={styles.laneMark}
                      data-brand={workerBrand(lane.worker.name)}
                      aria-hidden="true"
                    >
                      {workerMarks.get(lane.worker.id) ??
                        lane.worker.mark ??
                        defaultWorkerMark(lane.worker.name)}
                    </span>
                    <span className={styles.laneModel}>{lane.worker.name}</span>
                    <span className={styles.laneTime}>
                      {formatSeconds(laneTime)}
                    </span>
                  </span>
                  <LaneTitle
                    title={lane.planVisible ? lane.subtask.title : ""}
                    reduced={reduced}
                  />
                  <ActivityStatus
                    label={laneStateText}
                    icon={
                      lane.status === "running" && lane.tool ? (
                        <ToolGlyph tool={lane.tool} />
                      ) : (
                        <StatusGlyph status={lane.status} />
                      )
                    }
                    tone={
                      lane.status === "returned"
                        ? "success"
                        : lane.status === "failed" || lane.status === "retrying"
                          ? "danger"
                          : lane.status === "starting" ||
                              (lane.status === "running" && !lane.tool)
                            ? "active"
                            : undefined
                    }
                    shimmer={isMoving}
                    reduced={reduced}
                    tool={lane.status === "running" && Boolean(lane.tool)}
                  />
                  <span
                    className={styles.output}
                    data-tone={
                      lane.status === "failed" || lane.status === "retrying"
                        ? "danger"
                        : lane.output
                          ? "normal"
                          : "muted"
                    }
                    title={lane.output || lane.error}
                  >
                    {lane.output || lane.error || ""}
                  </span>
                  <span className={styles.laneFoot}>
                    <span className={styles.laneMetrics}>
                      <span>{formatCompact(lane.tokens)} tokens</span>
                      <span className={styles.metricDot} aria-hidden="true" />
                      <span>{formatMoney(lane.cost)}</span>
                    </span>
                    <ChevronDown
                      className={styles.chevron}
                      data-open={isExpanded || undefined}
                      size={14}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </span>
                </button>
                <motion.div
                  id={transcriptId}
                  className={styles.collapse}
                  initial={false}
                  animate={
                    isExpanded
                      ? { height: "auto", opacity: 1 }
                      : { height: 0, opacity: 0 }
                  }
                  transition={
                    reduced ? { duration: 0 } : motionTokens.spring.smooth
                  }
                  style={{ overflow: "hidden" }}
                  inert={!isExpanded || undefined}
                  aria-hidden={!isExpanded || undefined}
                >
                  <div className={styles.transcript}>
                    {lane.transcript.length ? (
                      <ol className={styles.log}>
                        {lane.transcript.map((entry) => {
                              const transcriptTitle =
                                entry.kind === "tool"
                                  ? sentenceCase(entry.text)
                                  : entry.kind === "result"
                                    ? "Returned to the lead"
                                    : entry.kind === "retry"
                                      ? "Retrying now"
                                      : "Tool failed";
                              const transcriptDetail =
                                entry.kind === "tool"
                                  ? entry.detail
                                  : entry.text.trim();
                              return (
                                <li
                                  key={entry.id}
                                  className={styles.logRow}
                                  data-tone={
                                    entry.kind === "result"
                                      ? "success"
                                      : entry.kind === "error"
                                        ? "danger"
                                        : entry.kind === "retry"
                                          ? "warning"
                                          : undefined
                                  }
                                >
                                  <span className={styles.logIcon}>
                                    {entry.kind === "error" ? (
                                      <AlertTriangle
                                        size={14}
                                        strokeWidth={1.8}
                                        aria-hidden="true"
                                      />
                                    ) : entry.kind === "retry" ? (
                                      <RotateCcw
                                        size={14}
                                        strokeWidth={1.8}
                                        aria-hidden="true"
                                      />
                                    ) : entry.kind === "tool" ? (
                                      <ToolGlyph tool={entry.text} />
                                    ) : (
                                      <Check
                                        size={14}
                                        strokeWidth={1.9}
                                        aria-hidden="true"
                                      />
                                    )}
                                  </span>
                                  <span className={styles.logMain}>
                                    <span className={styles.logTitle}>
                                      {transcriptTitle}
                                      {entry.kind === "tool" && entry.target ? (
                                        <span className={styles.logTarget}>
                                          {" "}
                                          {entry.target}
                                        </span>
                                      ) : null}
                                    </span>
                                    {transcriptDetail ? (
                                      <span className={styles.logDetail}>
                                        {transcriptDetail}
                                      </span>
                                    ) : null}
                                  </span>
                                  <span className={styles.logTime}>
                                    {entry.durationMs
                                      ? formatSeconds(entry.durationMs)
                                      : ""}
                                  </span>
                                </li>
                              );
                        })}
                      </ol>
                    ) : (
                      <p className={styles.logEmpty}>No activity yet.</p>
                    )}
                  </div>
                </motion.div>
              </article>
            );
          })}
        </div>

        {state.lanes.length ? (
          <motion.section
            ref={summaryRef}
            className={cx(styles.node, styles.summary)}
            aria-label="Summary"
            initial={reduced ? false : { opacity: 0, y: 7 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
          >
            <div className={styles.nodeRow}>
              <span className={styles.nodeMark} data-brand="anthropic">
                {lead.mark ?? leadMark()}
              </span>
              <span className={styles.nodeName}>Summary</span>
              <span className={styles.nodeStatus}>
                <ActivityStatus
                  label={summaryStatus}
                  icon={<StatusGlyph status={summaryGlyph} />}
                  tone={
                    state.status === "running"
                      ? "active"
                      : state.status === "done"
                        ? "success"
                        : state.status === "error"
                          ? "danger"
                          : undefined
                  }
                  shimmer={summaryShimmer}
                  reduced={reduced}
                />
              </span>
            </div>
            <div className={styles.nodeBody}>
              {state.summary ? (
                <p className={styles.summaryText}>
                  {state.summary}
                  {state.status === "running" ? (
                    <span className={styles.caret} aria-hidden="true" />
                  ) : null}
                </p>
              ) : null}

              {result ? (
                <div className={styles.totals}>
                  <dl className={styles.stats} aria-label="Run totals">
                    <div>
                      <dt>Tokens</dt>
                      <dd>{formatCompact(result.tokens)}</dd>
                    </div>
                    <div>
                      <dt>Cost</dt>
                      <dd>{formatMoney(result.cost)}</dd>
                    </div>
                    <div>
                      <dt>Wall time</dt>
                      <dd>{formatSeconds(result.wallMs)}</dd>
                    </div>
                    <div>
                      <dt>In sequence</dt>
                      <dd>{formatSeconds(result.sequentialMs)}</dd>
                    </div>
                  </dl>
                  <div className={styles.speedRow}>
                    <span className={styles.speed}>
                      <Zap size={14} strokeWidth={1.8} aria-hidden="true" />
                      {result.speedup.toFixed(1)}x faster than running in sequence
                    </span>
                    <CopyButton
                      value={result.summary}
                      label="Copy summary"
                      variant="plain"
                      className={styles.copy}
                      onCopied={() => setAnnouncement("Summary copied.")}
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </motion.section>
        ) : null}
      </div>

      {state.status === "error" && state.error ? (
        <div className={styles.error} role="alert">
          <AlertTriangle size={15} strokeWidth={1.8} aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      ) : null}

      <span className={styles.srOnly} role="status" aria-live="polite">
        {announcement}
        {run === simulateOrchestration
          ? " Simulated, nothing ran outside this preview."
          : ""}
      </span>
    </section>
  );
});

AgentOrchestrator.displayName = "AgentOrchestrator";

