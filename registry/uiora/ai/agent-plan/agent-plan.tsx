"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  motion,
  Reorder,
  useDragControls,
  useReducedMotion,
} from "motion/react";
import {
  AlertCircle,
  Check,
  Circle,
  CircleMinus,
  FileText,
  Gauge,
  GripVertical,
  LoaderCircle,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  TerminalSquare,
  X,
} from "lucide-react";
import { ClaudeMark } from "../../lib/ai-marks";
import { cx } from "../../lib/cx";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./agent-plan.module.css";

export type AgentPlanStepState = "pending" | "active" | "done" | "failed" | "skipped";
export type AgentPlanStatus = "draft" | "running" | "paused" | "done";

export interface AgentPlanStep {
  id: string;
  title: string;
  state?: AgentPlanStepState;
  substeps?: string[];
  note?: string;
  error?: string;
  duration?: number;
}

export interface AgentPlanModel {
  name: string;
  mark?: ReactNode;
}

export interface AgentPlanStepAction {
  type: "retry" | "skip";
  step: AgentPlanStep;
}

export interface AgentPlanProps
  extends Omit<HTMLAttributes<HTMLElement>, "children" | "title" | "onChange"> {
  steps?: AgentPlanStep[];
  /** Controlled status. Omit it to run the built-in simulation. */
  status?: AgentPlanStatus;
  goal?: string;
  model?: AgentPlanModel;
  summary?: string;
  onApprove?: (steps: AgentPlanStep[]) => void;
  onChange?: (steps: AgentPlanStep[]) => void;
  onStepAction?: (action: AgentPlanStepAction) => void;
  onKeepPlanning?: () => void;
  onPauseChange?: (paused: boolean) => void;
}

const sampleSteps: AgentPlanStep[] = [
  { id: "routes", title: "Map public API routes", state: "pending" },
  { id: "limiter", title: "Add a sliding window limiter", state: "pending" },
  { id: "redis", title: "Store counts in Redis", state: "pending" },
  { id: "retry", title: "Set retry headers on 429s", state: "pending" },
  { id: "tests", title: "Test bursts and resets", state: "pending" },
  { id: "docs", title: "Update the API reference", state: "pending" },
];

const suggestions = [
  "Add a health check for the Redis limiter",
  "Document the 429 response headers",
  "Add a dashboard for rejected requests",
];

const activityByStep: Record<string, string[]> = {
  routes: ["Searched app/api", "Found 12 public routes"],
  limiter: ["Read middleware/index.ts", "Edited the request middleware"],
  redis: ["Created rate-limit.ts", "Ran 6 tests"],
  retry: ["Searched response helpers", "Edited API error responses"],
  fallback: ["Read lib/redis.ts", "Wired the fallback path"],
  tests: ["Created rate-limit.test.ts", "Ran 12 tests"],
  docs: ["Updated the API reference", "Ran 2 link checks"],
};

const sampleSummary =
  "Rate limiting is live for the public API with Redis-backed counters, retry headers, and coverage for burst resets.";

function stateOf(step: AgentPlanStep): AgentPlanStepState {
  return step.state ?? "pending";
}

function isTerminal(step: AgentPlanStep): boolean {
  const state = stateOf(step);
  return state === "done" || state === "skipped";
}

function normalizeForApproval(steps: AgentPlanStep[]): AgentPlanStep[] {
  return steps
    .map((step) => ({ ...step, title: step.title.trim(), state: "pending" as const }))
    .filter((step) => step.title.length > 0);
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${Math.max(0, Math.round(seconds))}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  return rest ? `${minutes}m ${rest}s` : `${minutes}m`;
}

function statusWord(state: AgentPlanStepState): string {
  if (state === "active") return "In progress";
  if (state === "failed") return "Failed";
  if (state === "done") return "Done";
  if (state === "skipped") return "Skipped";
  return "Pending";
}

function activityIcon(line: string) {
  const verb = line.trim().split(/\s+/)[0]?.toLowerCase();
  if (verb === "read" || verb === "found") return FileText;
  if (verb === "edited" || verb === "updated") return Pencil;
  if (verb === "created") return Plus;
  if (verb === "searched") return Search;
  if (verb === "ran" || verb === "measured") return verb === "measured" ? Gauge : TerminalSquare;
  return RefreshCw;
}

function StepGlyph({ state }: { state: AgentPlanStepState }) {
  if (state === "active") {
    return <LoaderCircle className={styles.stepSpinner} size={16} strokeWidth={1.8} aria-hidden="true" />;
  }
  if (state === "done") {
    return (
      <span className={styles.doneGlyph} aria-hidden="true">
        <Check size={14} strokeWidth={2.2} />
      </span>
    );
  }
  if (state === "failed") {
    return <AlertCircle className={styles.failedGlyph} size={16} strokeWidth={1.8} aria-hidden="true" />;
  }
  if (state === "skipped") {
    return <CircleMinus className={styles.skippedGlyph} size={16} strokeWidth={1.7} aria-hidden="true" />;
  }
  return <Circle className={styles.pendingGlyph} size={14} strokeWidth={1.5} aria-hidden="true" />;
}

interface DraftRowProps {
  step: AgentPlanStep;
  index: number;
  reduced: boolean;
  registerTitle: (id: string, node: HTMLTextAreaElement | null) => void;
  registerGrip: (id: string, node: HTMLButtonElement | null) => void;
  onCommitTitle: (id: string, title: string) => void;
  onRemove: (id: string, index: number) => void;
  onMove: (
    id: string,
    direction: -1 | 1,
    caret?: number,
    source?: "title" | "grip",
  ) => void;
  onDragEnd: (id: string) => void;
}

function DraftRow({
  step,
  index,
  reduced,
  registerTitle,
  registerGrip,
  onCommitTitle,
  onRemove,
  onMove,
  onDragEnd,
}: DraftRowProps) {
  const dragControls = useDragControls();
  const titleRef = useRef<HTMLTextAreaElement | null>(null);
  const [title, setTitle] = useState(step.title);
  const [lastTitle, setLastTitle] = useState(step.title);
  const [dragging, setDragging] = useState(false);
  if (lastTitle !== step.title) {
    setLastTitle(step.title);
    setTitle(step.title);
  }

  useLayoutEffect(() => {
    const node = titleRef.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${node.scrollHeight}px`;
  }, [title]);

  const commit = () => {
    const trimmed = title.trim();
    if (trimmed !== step.title) onCommitTitle(step.id, trimmed);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      commit();
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setTitle(step.title);
      return;
    }
    if (event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault();
      commit();
      onMove(
        step.id,
        event.key === "ArrowUp" ? -1 : 1,
        titleRef.current?.selectionStart ?? 0,
        "title",
      );
      return;
    }
    if (event.key === "Backspace" && title.length === 0) {
      event.preventDefault();
      onRemove(step.id, index);
    }
  };

  return (
    <Reorder.Item
      as="li"
      value={step}
      tabIndex={-1}
      dragListener={false}
      dragControls={dragControls}
      onDragStart={() => setDragging(true)}
      onDragEnd={() => {
        setDragging(false);
        onDragEnd(step.id);
      }}
      transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
      className={styles.stepRow}
      data-plan-step=""
      data-step-id={step.id}
      data-dragging={dragging || undefined}
    >
      <button
        ref={(node) => registerGrip(step.id, node)}
        type="button"
        className={styles.grip}
        aria-label={`Move step ${index + 1}: ${step.title || "empty step"}`}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.preventDefault();
          dragControls.start(event);
        }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
          event.preventDefault();
          onMove(step.id, event.key === "ArrowUp" ? -1 : 1, undefined, "grip");
        }}
      >
        <GripVertical size={16} strokeWidth={1.6} aria-hidden="true" />
      </button>
      <textarea
        ref={(node) => {
          titleRef.current = node;
          registerTitle(step.id, node);
        }}
        className={styles.titleField}
        rows={1}
        value={title}
        aria-label={`Step ${index + 1}`}
        aria-describedby={`${step.id}-hint`}
        onChange={(event) => {
          setTitle(event.target.value);
          const node = event.currentTarget;
          node.style.height = "auto";
          node.style.height = `${node.scrollHeight}px`;
        }}
        onBlur={commit}
        onKeyDown={onKeyDown}
      />
      <span id={`${step.id}-hint`} className={styles.srOnly}>
        Alt plus Arrow Up or Arrow Down moves this step. Escape undoes the rename. Enter saves.
        Backspace in an empty title removes the step.
      </span>
      <button
        type="button"
        className={styles.remove}
        aria-label={`Remove step ${index + 1}: ${step.title || "empty step"}`}
        onClick={() => onRemove(step.id, index)}
      >
        <X size={14} strokeWidth={1.6} aria-hidden="true" />
      </button>
    </Reorder.Item>
  );
}

export const AgentPlan = forwardRef<HTMLElement, AgentPlanProps>(
  function AgentPlan(
    {
      steps,
      status,
      goal = "Add rate limiting to the public API",
      model = { name: "Claude Opus 5.5" },
      summary,
      onApprove,
      onChange,
      onStepAction,
      onKeepPlanning,
      onPauseChange,
      className,
      style,
      ...props
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const rootRef = useRef<HTMLElement | null>(null);
    const titleRefs = useRef(new Map<string, HTMLTextAreaElement>());
    const gripRefs = useRef(new Map<string, HTMLButtonElement>());
    const focusRequest = useRef<{
      id: string;
      caret?: number;
      target: "title" | "grip";
    } | null>(null);
    const approveRef = useRef<HTMLButtonElement | null>(null);
    const pauseRef = useRef<HTMLButtonElement | null>(null);
    const retryRef = useRef<HTMLButtonElement | null>(null);
    const stepCounter = useRef(0);
    const suggestionIndex = useRef(0);
    const suggestionTimer = useRef<number | null>(null);
    const summaryStarted = useRef(false);
    const failedOnce = useRef(false);
    const insertedOnce = useRef(false);
    const controlled = status !== undefined;
    const sourceKey = steps ? steps.map((step) => `${step.id}:${step.title}:${stateOf(step)}`).join("\u0000") : null;
    const [lastSourceKey, setLastSourceKey] = useState(sourceKey);
    const [internalSteps, setInternalSteps] = useState<AgentPlanStep[]>(
      steps ? steps.map((step) => ({ ...step })) : sampleSteps.map((step) => ({ ...step })),
    );
    const [internalStatus, setInternalStatus] = useState<AgentPlanStatus>("draft");
    const [internalSummary, setInternalSummary] = useState("");
    const [announcement, setAnnouncement] = useState("Plan ready to edit.");
    const [suggesting, setSuggesting] = useState(false);
    const [addedId, setAddedId] = useState<string | null>(null);
    const planId = useId();

    if (!controlled && sourceKey !== lastSourceKey) {
      setLastSourceKey(sourceKey);
      if (internalStatus === "draft") {
        setInternalSteps(steps ? steps.map((step) => ({ ...step })) : sampleSteps.map((step) => ({ ...step })));
      }
    }

    const effectiveSteps = controlled && steps ? steps : internalSteps;
    const effectiveStatus = status ?? internalStatus;
    const finishedCount = effectiveSteps.filter(isTerminal).length;
    const settledCount = effectiveSteps.filter((step) => stateOf(step) !== "pending").length;
    const failedStepIndex = effectiveSteps.findIndex((step) => stateOf(step) === "failed");
    const failedStep = failedStepIndex >= 0 ? effectiveSteps[failedStepIndex] : undefined;
    const totalSeconds = effectiveSteps.reduce(
      (total, step) => total + (stateOf(step) === "done" ? step.duration ?? 0 : 0),
      0,
    );
    const completed = effectiveSteps.length > 0 && finishedCount === effectiveSteps.length;
    const shownSummary = summary ?? internalSummary;
    const planStyle = { ...style } as CSSProperties;

    const announce = (message: string) => {
      setAnnouncement("");
      window.setTimeout(() => setAnnouncement(message), 30);
    };

    const commitDraft = (next: AgentPlanStep[], message?: string) => {
      if (!controlled) setInternalSteps(next);
      onChange?.(next);
      if (message) announce(message);
    };

    const queueFocus = (id: string, caret?: number, target: "title" | "grip" = "title") => {
      focusRequest.current = {
        id,
        target,
        ...(caret !== undefined ? { caret } : {}),
      };
    };

    useLayoutEffect(() => {
      const pending = focusRequest.current;
      if (!pending) return;
      const node =
        pending.target === "grip"
          ? gripRefs.current.get(pending.id)
          : titleRefs.current.get(pending.id);
      if (!node) {
        pauseRef.current?.focus({ preventScroll: true });
        focusRequest.current = null;
        return;
      }
      node.focus({ preventScroll: true });
      if (pending.caret !== undefined && node instanceof HTMLTextAreaElement) {
        const caret = Math.min(pending.caret, node.value.length);
        node.setSelectionRange(caret, caret);
      }
      focusRequest.current = null;
    }, [effectiveSteps]);

    useEffect(() => {
      if (effectiveStatus !== "running" || controlled) return;
      if (failedStep) {
        retryRef.current?.focus({ preventScroll: true });
        return;
      }
      pauseRef.current?.focus({ preventScroll: true });
    }, [controlled, effectiveStatus, failedStep]);

    useEffect(() => {
      return () => {
        if (suggestionTimer.current !== null) window.clearInterval(suggestionTimer.current);
      };
    }, []);

    const moveStep = (
      id: string,
      direction: -1 | 1,
      caret?: number,
      source: "title" | "grip" = "title",
    ) => {
      if (effectiveStatus !== "draft") return;
      const index = effectiveSteps.findIndex((step) => step.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= effectiveSteps.length) return;
      const next = [...effectiveSteps];
      const [moved] = next.splice(index, 1);
      if (!moved) return;
      next.splice(target, 0, moved);
      commitDraft(next, `Moved ${moved.title} to position ${target + 1}.`);
      queueFocus(id, caret, source);
    };

    const removeStep = (id: string, index: number) => {
      if (effectiveStatus !== "draft") return;
      const previous = effectiveSteps[index - 1] ?? effectiveSteps[index + 1];
      const next = effectiveSteps.filter((step) => step.id !== id);
      commitDraft(next, "Step removed.");
      if (previous) queueFocus(previous.id);
    };

    const finishDrag = (id: string) => {
      window.requestAnimationFrame(() => {
        const rows = Array.from(
          rootRef.current?.querySelectorAll<HTMLElement>("[data-plan-step]") ?? [],
        );
        const row = rows.find((entry) => entry.dataset.stepId === id);
        const index = row ? rows.indexOf(row) : -1;
        const title =
          row?.querySelector<HTMLTextAreaElement>("textarea")?.value ??
          effectiveSteps.find((step) => step.id === id)?.title;
        if (title && index >= 0) announce(`Moved ${title} to position ${index + 1}.`);
      });
    };

    const commitTitle = (id: string, title: string) => {
      if (effectiveStatus !== "draft") return;
      const next = effectiveSteps.map((step) => (step.id === id ? { ...step, title } : step));
      commitDraft(next, "Step renamed.");
    };

    const addStep = () => {
      if (effectiveStatus !== "draft") return;
      stepCounter.current += 1;
      const id = `draft-${stepCounter.current}`;
      const next = [...effectiveSteps, { id, title: "New step", state: "pending" as const }];
      commitDraft(next, "Step added.");
      queueFocus(id, 8);
    };

    const finishSuggestion = (id: string, next: AgentPlanStep[]) => {
      setSuggesting(false);
      suggestionTimer.current = null;
      setAddedId(id);
      onChange?.(next);
      announce("A suggested step was added.");
      window.setTimeout(() => setAddedId(null), 1800);
    };

    const keepPlanning = () => {
      if (effectiveStatus !== "draft" || suggesting) return;
      onKeepPlanning?.();
      if (controlled) {
        announce("Planning another step.");
        return;
      }
      const suggestion = suggestions[suggestionIndex.current % suggestions.length] ?? suggestions[0] ?? "New step";
      suggestionIndex.current += 1;
      stepCounter.current += 1;
      const id = `suggested-${stepCounter.current}`;
      const insertAt = Math.max(0, effectiveSteps.length - 1);
      const next = [
        ...effectiveSteps.slice(0, insertAt),
        { id, title: "", state: "pending" as const },
        ...effectiveSteps.slice(insertAt),
      ];
      setInternalSteps(next);
      setSuggesting(true);
      announce("Planning another step.");
      const chunks = suggestion.match(/\S+\s*/g) ?? [];
      let chunk = 0;
      suggestionTimer.current = window.setInterval(() => {
        const text = chunks.slice(0, chunk + 1).join("");
        chunk += 1;
        const current = next.map((step) => (step.id === id ? { ...step, title: text } : step));
        setInternalSteps(current);
        if (chunk >= chunks.length) {
          if (suggestionTimer.current !== null) window.clearInterval(suggestionTimer.current);
          finishSuggestion(id, current);
        }
      }, 34);
    };

    const approve = () => {
      if (effectiveStatus !== "draft") return;
      const approved = normalizeForApproval(effectiveSteps);
      onApprove?.(approved);
      if (controlled) {
        announce("Plan approved.");
        return;
      }
      failedOnce.current = false;
      insertedOnce.current = false;
      summaryStarted.current = false;
      setInternalSummary("");
      setInternalSteps(
        approved.map((step, index) => ({
          ...step,
          state: index === 0 ? "active" : "pending",
          substeps: [],
        })),
      );
      setInternalStatus("running");
      announce("Plan approved. Work started.");
    };

    const setPaused = (paused: boolean) => {
      onPauseChange?.(paused);
      if (controlled) {
        announce(paused ? "Pause requested." : "Resume requested.");
        return;
      }
      setInternalStatus(paused ? "paused" : "running");
      announce(paused ? "Plan paused." : "Plan resumed.");
    };

    const actOnFailedStep = (type: "retry" | "skip", step: AgentPlanStep) => {
      onStepAction?.({ type, step });
      if (controlled) {
        announce(type === "retry" ? "Retry requested." : "Skip requested.");
        return;
      }
      const index = internalSteps.findIndex((entry) => entry.id === step.id);
      const next = internalSteps.map((entry) => {
        if (entry.id !== step.id) return entry;
        return type === "retry"
          ? { ...entry, state: "active" as const, error: undefined }
          : { ...entry, state: "skipped" as const, error: undefined };
      });
      if (type === "skip") {
        const nextPending = next.findIndex(
          (entry, entryIndex) => entryIndex > index && stateOf(entry) === "pending",
        );
        if (nextPending >= 0 && next[nextPending]) next[nextPending] = { ...next[nextPending], state: "active" };
      }
      setInternalSteps(next);
      announce(type === "retry" ? "Retrying the failed step." : "Step skipped.");
      window.setTimeout(() => pauseRef.current?.focus({ preventScroll: true }), 0);
    };

    useEffect(() => {
      if (controlled || internalStatus !== "running") return;
      const activeIndex = internalSteps.findIndex((step) => stateOf(step) === "active");
      if (activeIndex < 0) {
        if (internalSteps.some((step) => stateOf(step) === "failed")) return;
        if (internalSteps.length > 0 && internalSteps.every(isTerminal)) {
          setInternalStatus("done");
          return;
        }
        const nextPending = internalSteps.findIndex((step) => stateOf(step) === "pending");
        if (nextPending < 0) {
          setInternalStatus("done");
          return;
        }
        const timer = window.setTimeout(() => {
          setInternalSteps((current) =>
            current.map((step, index) => (index === nextPending ? { ...step, state: "active" } : step)),
          );
        }, 220);
        return () => window.clearTimeout(timer);
      }
      const active = internalSteps[activeIndex];
      if (!active) return;
      const lines = active.substeps ?? [];
      const scripted = activityByStep[active.id] ?? ["Searched the workspace"];
      if (lines.length < 2) {
        const line = scripted[lines.length] ?? "Ran checks";
        const timer = window.setTimeout(() => {
          setInternalSteps((current) =>
            current.map((step) =>
              step.id === active.id ? { ...step, substeps: [...(step.substeps ?? []), line] } : step,
            ),
          );
        }, lines.length === 0 ? 460 : 680);
        return () => window.clearTimeout(timer);
      }
      if (active.id === "retry" && !insertedOnce.current) {
        insertedOnce.current = true;
        const inserted: AgentPlanStep = {
          id: "fallback",
          title: "Fall back to in-memory counters when Redis is down",
          state: "pending",
          note: "Added by agent",
        };
        const timer = window.setTimeout(() => {
          setInternalSteps((current) => {
            if (current.some((step) => step.id === inserted.id)) return current;
            const activePosition = current.findIndex((step) => step.id === active.id);
            if (activePosition < 0) return current;
            const next = [...current];
            next.splice(activePosition + 1, 0, inserted);
            return next;
          });
          setAddedId(inserted.id);
          announce("The agent added a fallback step.");
          window.setTimeout(() => setAddedId(null), 1800);
        }, 220);
        return () => window.clearTimeout(timer);
      }
      const timer = window.setTimeout(() => {
        if (active.id === "tests" && !failedOnce.current) {
          failedOnce.current = true;
          setInternalSteps((current) =>
            current.map((step) =>
              step.id === active.id
                ? {
                    ...step,
                    state: "failed",
                    error: "2 of 12 tests failed: the window resets one second late.",
                  }
                : step,
            ),
          );
          announce("A step failed. Retry or skip it.");
          return;
        }
          setInternalSteps((current) => {
            const done = current.map((step) =>
              step.id === active.id ? { ...step, state: "done" as const, duration: 21 + activeIndex * 14 } : step,
          );
          const nextIndex = done.findIndex((step, index) => index > activeIndex && stateOf(step) === "pending");
          if (nextIndex >= 0 && done[nextIndex]) done[nextIndex] = { ...done[nextIndex], state: "active" };
          return done;
        });
        announce(`${active.title} finished.`);
      }, 900);
      return () => window.clearTimeout(timer);
    }, [controlled, internalStatus, internalSteps]);

    useEffect(() => {
      if (controlled || internalStatus !== "done" || summary || summaryStarted.current) return;
      summaryStarted.current = true;
      const chunks = sampleSummary.match(/\S+\s*/g) ?? [];
      let index = 0;
      const timer = window.setInterval(() => {
        index += 1;
        setInternalSummary(chunks.slice(0, index).join(""));
        if (index >= chunks.length) {
          window.clearInterval(timer);
          announce(`Plan finished in ${formatDuration(totalSeconds)}.`);
        }
      }, 32);
      return () => window.clearInterval(timer);
    }, [controlled, internalStatus, summary, totalSeconds]);

    const startOver = () => {
      if (suggestionTimer.current !== null) window.clearInterval(suggestionTimer.current);
      summaryStarted.current = false;
      failedOnce.current = false;
      insertedOnce.current = false;
      setSuggesting(false);
      setInternalSteps(sampleSteps.map((step) => ({ ...step })));
      setInternalSummary("");
      setInternalStatus("draft");
      onChange?.(sampleSteps.map((step) => ({ ...step })));
      announce("Plan reset.");
      window.setTimeout(() => approveRef.current?.focus({ preventScroll: true }), 0);
    };

    const modelMark = model.mark ?? <ClaudeMark size={16} />;
    const activeStepIndex = effectiveSteps.findIndex(
      (step) => stateOf(step) === "active",
    );
    const statusLabel = "Plan";

    return (
      <section
        {...props}
        ref={(node) => {
          rootRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        className={cx(styles.root, className)}
        style={planStyle}
        aria-label={`${model.name} plan: ${goal}`}
        data-status={effectiveStatus}
      >
        <header className={styles.header}>
          <div className={styles.headerTop}>
            <div className={styles.headerIdentity}>
              <span className={styles.modelMark} aria-hidden="true">
                {modelMark}
              </span>
          <h3 className={styles.heading}>
            {statusLabel}
            <span className={styles.headingCount}>
              · {effectiveSteps.length} {effectiveSteps.length === 1 ? "step" : "steps"}
            </span>
          </h3>
            </div>
            {effectiveStatus === "draft" ? (
              <span className={styles.modelName}>{model.name}</span>
            ) : (
              <span className={styles.headerCount}>
            {settledCount} of {effectiveSteps.length}
              </span>
            )}
          </div>
          <p id={`${planId}-goal`} className={styles.goal}>
            {goal}
          </p>
        </header>

        {effectiveStatus === "draft" ? (
          <div className={styles.progress} aria-hidden="true">
            <motion.span initial={false} animate={{ width: 0 }} transition={{ duration: 0 }} />
          </div>
        ) : (
          <div
            className={styles.progress}
            role="progressbar"
            aria-label="Plan progress"
            aria-valuemin={0}
            aria-valuemax={effectiveSteps.length}
            aria-valuenow={settledCount}
            aria-valuetext={`${settledCount} of ${effectiveSteps.length} steps handled`}
          >
            <motion.span
              initial={false}
              animate={{
                width: `${effectiveSteps.length ? (settledCount / effectiveSteps.length) * 100 : 0}%`,
              }}
              transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
            />
          </div>
        )}

        <div className={styles.body}>
          {effectiveStatus === "draft" ? (
            <Reorder.Group
              as="ol"
              axis="y"
              values={effectiveSteps}
              onReorder={(next) => commitDraft(next)}
              className={styles.steps}
              aria-label="Draft plan steps"
            >
              <AnimatePresence initial={false}>
                {effectiveSteps.map((step, index) => (
                  <DraftRow
                    key={step.id}
                    step={step}
                    index={index}
                    reduced={reduced}
                    registerTitle={(id, node) => {
                      if (node) titleRefs.current.set(id, node);
                      else titleRefs.current.delete(id);
                    }}
                    registerGrip={(id, node) => {
                      if (node) gripRefs.current.set(id, node);
                      else gripRefs.current.delete(id);
                    }}
                    onCommitTitle={commitTitle}
                    onRemove={removeStep}
                    onMove={moveStep}
                    onDragEnd={finishDrag}
                  />
                ))}
              </AnimatePresence>
            </Reorder.Group>
          ) : (
            <ol className={styles.steps} aria-label="Plan steps">
              <AnimatePresence initial={false}>
                {effectiveSteps.map((step) => {
                  const state = stateOf(step);
                  return (
                    <motion.li
                      key={step.id}
                      layout={!reduced}
                      className={styles.runRow}
                      data-state={state}
                      data-inserted={addedId === step.id || undefined}
                      initial={reduced ? false : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
                    >
                      <span className={styles.runLead}>
                        <StepGlyph state={state} />
                      </span>
                      <div className={styles.runCopy}>
                        <span className={styles.srOnly}>{statusWord(state)}. </span>
                        <div className={styles.runTitleLine}>
                          <span className={styles.runTitle} data-active={state === "active" || undefined}>
                            {step.title}
                          </span>
                          {state === "done" && step.duration !== undefined ? (
                            <span className={styles.duration}>{formatDuration(step.duration)}</span>
                          ) : null}
                          {state === "skipped" ? <span className={styles.skippedText}>Skipped</span> : null}
                        </div>
                        {step.note ? (
                          <span className={styles.agentNote}>
                            <span className={styles.noteMark} aria-hidden="true">
                              {modelMark}
                            </span>
                            {step.note}
                          </span>
                        ) : null}
                        {(state === "active" || state === "failed") && step.substeps?.length ? (
                          <ul className={styles.substeps}>
                            {step.substeps.map((line) => {
                              const Icon = activityIcon(line);
                              return (
                                <motion.li
                                  key={`${step.id}-${line}`}
                                  initial={reduced ? false : { opacity: 0, y: 3 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{ duration: reduced ? 0 : motionTokens.duration.fast }}
                                >
                                  <Icon size={12} strokeWidth={1.7} aria-hidden="true" />
                                  <span>{line}</span>
                                </motion.li>
                              );
                            })}
                          </ul>
                        ) : null}
                        {state === "failed" ? (
                          <div className={styles.failure}>
                            <p>
                              <strong>Failed</strong>
                              <span>{step.error ?? "This step could not finish."}</span>
                            </p>
                            <div className={styles.failureActions}>
                              <button
                                ref={retryRef}
                                type="button"
                                className={styles.primaryButton}
                                onClick={() => actOnFailedStep("retry", step)}
                              >
                                <RefreshCw size={13} strokeWidth={1.8} aria-hidden="true" />
                                Retry
                              </button>
                              <button
                                type="button"
                                className={styles.secondaryButton}
                                onClick={() => actOnFailedStep("skip", step)}
                              >
                                <CircleMinus size={13} strokeWidth={1.8} aria-hidden="true" />
                                Skip
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ol>
          )}

          {effectiveStatus === "draft" ? (
            <button type="button" className={styles.addStep} onClick={addStep}>
              <Plus size={14} strokeWidth={1.8} aria-hidden="true" />
              Add step
            </button>
          ) : null}
        </div>

        <footer className={styles.footer} data-status={effectiveStatus}>
          {effectiveStatus === "draft" ? (
            <div className={styles.footerActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                disabled={suggesting}
                onClick={keepPlanning}
              >
                {suggesting ? "Planning…" : "Keep planning"}
              </button>
              <button
                ref={approveRef}
                type="button"
                className={styles.primaryButton}
                disabled={suggesting || effectiveSteps.length === 0}
                onClick={approve}
              >
                Approve plan
              </button>
            </div>
          ) : effectiveStatus === "done" || completed ? (
            <div className={styles.doneFooter}>
              <div>
                <strong>Done in {formatDuration(totalSeconds)}.</strong>
                {shownSummary ? <p>{shownSummary}</p> : null}
              </div>
              <button
                type="button"
                className={cx(styles.secondaryButton, styles.ghostButton)}
                onClick={startOver}
              >
                <RefreshCw size={13} strokeWidth={1.8} aria-hidden="true" />
                Start over
              </button>
            </div>
          ) : (
            <div className={styles.runningFooter}>
              <span>
                {failedStepIndex >= 0
                  ? `Step ${failedStepIndex + 1} failed`
                  : effectiveStatus === "paused"
                  ? "Paused"
                  : `Working on step ${Math.max(1, activeStepIndex + 1)}`}
              </span>
              {failedStep ? null : (
                <button
                  ref={pauseRef}
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() => setPaused(effectiveStatus !== "paused")}
                >
                  {effectiveStatus === "paused" ? (
                    <>
                      <Play size={13} strokeWidth={1.8} aria-hidden="true" />
                      Resume
                    </>
                  ) : (
                    <>
                      <Pause size={13} strokeWidth={1.8} aria-hidden="true" />
                      Pause
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </footer>

        <p className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
          {!controlled ? " Simulated, nothing was saved." : ""}
        </p>
      </section>
    );
  },
);

AgentPlan.displayName = "AgentPlan";

