"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  AlertCircle,
  ChevronDown,
  CircleStop,
  FileCode2,
  FileText,
  Hand,
  ListTree,
  LoaderCircle,
  Package,
  PencilLine,
  Play,
  RotateCcw,
  ScanSearch,
  Search,
  Sparkles,
  SquareTerminal,
  Undo2,
} from "lucide-react";
import { Button } from "../../button/button";
import { Tooltip } from "../../tooltip/tooltip";
import { cx } from "../../lib/cx";
import {
  errorMessage,
  formatClockDuration,
  formatDuration,
  useElapsedMs,
} from "../../lib/agent-runtime";
import { ClaudeMark, GitHubMark } from "../../lib/ai-marks";
import { motionTokens } from "../../lib/motion-tokens";
import { TextShimmer } from "../../text-shimmer/text-shimmer";
import styles from "./agent-run.module.css";

export type AgentRunStatus =
  | "working"
  | "waiting"
  | "done"
  | "failed"
  | "stopped";
export type AgentRunStepStatus =
  | "pending"
  | "active"
  | "waiting"
  | "done"
  | "failed";

export interface AgentRunDiffLine {
  kind: "context" | "add" | "remove";
  content: string;
}

export interface AgentRunDiffFile {
  path: string;
  additions: number;
  deletions: number;
  lines: AgentRunDiffLine[];
}

export interface AgentRunChange {
  id: string;
  title?: string;
  summary?: string;
  outcome?: string;
  files: AgentRunDiffFile[];
  revision?: AgentRunChange;
}

export interface AgentRunTool {
  name: string;
  input?: string;
  output?: string;
}

export interface AgentRunStep {
  id: string;
  mark?: string;
  verb: string;
  doneVerb?: string;
  target?: string;
  doneTarget?: string;
  status: AgentRunStepStatus;
  tool?: AgentRunTool;
  durationMs?: number;
  change?: AgentRunChange;
  revision?: AgentRunChange;
  note?: string;
}

export interface AgentRunCheck {
  name: string;
  status: "passed" | "failed" | "pending";
  detail?: string;
}

export interface AgentRunFileSummary {
  path: string;
  additions: number;
  deletions: number;
}

export interface AgentRunTests {
  passed: number;
  total: number;
}

export interface AgentRunResult {
  summary: string;
  files: AgentRunFileSummary[];
  checks: AgentRunCheck[];
  tests?: AgentRunTests;
  pullRequest?: { number: number; url?: string };
}

export interface AgentRunState {
  status: AgentRunStatus;
  elapsedMs?: number;
  steps: AgentRunStep[];
  result?: AgentRunResult;
}

export interface AgentRunScript {
  steps: AgentRunStep[];
  result: AgentRunResult;
}

export interface AgentRunModel {
  name: string;
  mark?: ReactNode;
}

export interface AgentRunPullRequest {
  number: number;
  url?: string;
}

export interface AgentRunProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  task?: string;
  model?: AgentRunModel;
  script?: AgentRunScript;
  run?: AgentRunState;
  autoPlay?: boolean;
  onApprove?: (change: AgentRunChange) => void | Promise<void>;
  onReject?: (
    change: AgentRunChange,
    reason: string,
  ) => void | Promise<void>;
  onOpenPullRequest?: () =>
    | AgentRunPullRequest
    | void
    | Promise<AgentRunPullRequest | void>;
  onRestart?: () => void | Promise<void>;
  loading?: boolean;
}

const sampleRevision: AgentRunChange = {
  id: "rate-limit-configurable",
  title: "Use a configurable public API limit",
  summary:
    "Read the window and limit from configuration, then apply the policy per API key with Retry-After support.",
  files: [
    {
      path: "src/http/rate-limit.ts",
      additions: 26,
      deletions: 4,
      lines: [
        {
          kind: "context",
          content: "export function limitRequest(request: Request) {",
        },
        {
          kind: "remove",
          content: "  return allow(request.ip);",
        },
        {
          kind: "add",
          content:
            '  const key = request.headers.get("x-api-key") ?? request.ip;',
        },
        {
          kind: "add",
          content: "  const window = readLimit().windowSeconds;",
        },
        {
          kind: "add",
          content: "  const limit = readLimit().requests;",
        },
        {
          kind: "add",
          content:
            "  const bucket = buckets.get(key) ?? createBucket(limit);",
        },
        {
          kind: "add",
          content:
            "  return bucket.consume(1, { windowSeconds: window });",
        },
        {
          kind: "context",
          content: "}",
        },
      ],
    },
    {
      path: "src/http/response.ts",
      additions: 10,
      deletions: 2,
      lines: [
        {
          kind: "context",
          content: "export function errorResponse(error: ApiError) {",
        },
        {
          kind: "remove",
          content:
            '  return json({ error: error.message }, { status: 400 });',
        },
        {
          kind: "add",
          content: "  const headers = error.retryAfter",
        },
        {
          kind: "add",
          content:
            "    ? { 'Retry-After': String(error.retryAfter) }",
        },
        {
          kind: "add",
          content: "    : undefined;",
        },
        {
          kind: "add",
          content:
            "  return json({ error: error.message }, { status: error.status, headers });",
        },
        {
          kind: "context",
          content: "}",
        },
      ],
    },
  ],
};

const sampleChange: AgentRunChange = {
  id: "rate-limit-policy",
  title: "Apply the public API rate limit",
  summary:
    "Add a small token-bucket limiter and return Retry-After when the public API limit is reached.",
  outcome: "Nothing is written until you approve.",
  files: [
    {
      path: "src/http/rate-limit.ts",
      additions: 18,
      deletions: 3,
      lines: [
        {
          kind: "context",
          content: "export function limitRequest(request: Request) {",
        },
        {
          kind: "remove",
          content: "  return allow(request.ip);",
        },
        {
          kind: "add",
          content:
            '  const key = request.headers.get("x-api-key") ?? request.ip;',
        },
        {
          kind: "add",
          content: "  const bucket = bucketFor(key, request.route);",
        },
        {
          kind: "add",
          content:
            "  return bucket.consume(1, { refillPerSecond: 8 });",
        },
        {
          kind: "add",
          content: "  // Retry-After is set by the response adapter.",
        },
        {
          kind: "context",
          content: "}",
        },
      ],
    },
    {
      path: "src/http/response.ts",
      additions: 9,
      deletions: 1,
      lines: [
        {
          kind: "context",
          content: "export function errorResponse(error: ApiError) {",
        },
        {
          kind: "remove",
          content:
            '  return json({ error: error.message }, { status: 400 });',
        },
        {
          kind: "add",
          content: "  const headers = error.retryAfter",
        },
        {
          kind: "add",
          content:
            "    ? { 'Retry-After': String(error.retryAfter) }",
        },
        {
          kind: "add",
          content: "    : undefined;",
        },
        {
          kind: "add",
          content:
            "  return json({ error: error.message }, { status: error.status, headers });",
        },
        {
          kind: "context",
          content: "}",
        },
      ],
    },
  ],
  revision: sampleRevision,
};

const sampleScript: AgentRunScript = {
  steps: [
    {
      id: "plan",
      mark: "think",
      verb: "Planning the rate limit",
      doneVerb: "Planned the change",
      status: "pending",
      durationMs: 1100,
    },
    {
      id: "search",
      mark: "search",
      verb: "Searching for",
      target: "rate limit middleware",
      doneVerb: "Searched for",
      status: "pending",
      durationMs: 900,
      tool: {
        name: "Search repository",
        input: 'query: "allowRequest" and "rate limit"',
        output: "6 matching files in src/http",
      },
    },
    {
      id: "read-router",
      mark: "read",
      verb: "Reading",
      target: "src/api/router.ts",
      doneVerb: "Read",
      status: "pending",
      durationMs: 700,
      tool: {
        name: "Read file",
        input: "src/api/router.ts",
        output: "24 lines",
      },
    },
    {
      id: "read-package",
      mark: "read",
      verb: "Reading",
      target: "package.json",
      doneVerb: "Read",
      status: "pending",
      durationMs: 700,
      tool: {
        name: "Read file",
        input: "package.json",
        output: "api-server, scripts, dependencies",
      },
    },
    {
      id: "search-key",
      mark: "search",
      verb: "Searching for",
      target: "the API key on requests",
      doneVerb: "Searched for",
      status: "pending",
      durationMs: 900,
      tool: {
        name: "Search repository",
        input: 'query: "x-api-key"',
        output: "3 matching files",
      },
    },
    {
      id: "approve",
      mark: "edit",
      verb: "Review",
      target: "changes to 2 files",
      doneVerb: "Applied",
      doneTarget: "the rate limit change",
      status: "waiting",
      change: sampleChange,
    },
    {
      id: "apply",
      mark: "edit",
      verb: "Applying",
      target: "the rate limit change",
      doneVerb: "Applied",
      doneTarget: "the rate limit change",
      status: "pending",
      durationMs: 1000,
    },
    {
      id: "tests",
      mark: "terminal",
      verb: "Running",
      target: "the API test suite",
      doneVerb: "Ran",
      doneTarget: "12 API tests",
      status: "pending",
      durationMs: 1800,
      tool: {
        name: "Run command",
        input: "npm test -- src/http",
        output: "12 passed, 0 failed",
      },
    },
    {
      id: "types",
      mark: "terminal",
      verb: "Running",
      target: "the type check",
      doneVerb: "Ran",
      doneTarget: "the type check",
      status: "pending",
      durationMs: 1200,
      tool: {
        name: "Run command",
        input: "npm run typecheck",
        output: "No type errors",
      },
    },
    {
      id: "lint",
      mark: "terminal",
      verb: "Checking",
      target: "the changed files",
      doneVerb: "Checked",
      doneTarget: "the changed files",
      status: "pending",
      durationMs: 1000,
      tool: {
        name: "Run command",
        input: "npm run lint",
        output: "No issues",
      },
    },
    {
      id: "build",
      mark: "terminal",
      verb: "Building",
      target: "the preview",
      doneVerb: "Built",
      doneTarget: "the preview",
      status: "pending",
      durationMs: 1600,
      tool: {
        name: "Run command",
        input: "npm run build",
        output: "Completed in 18s",
      },
    },
    {
      id: "review",
      mark: "review",
      verb: "Reviewing",
      target: "the final changes",
      doneVerb: "Reviewed",
      doneTarget: "the final changes",
      status: "pending",
      durationMs: 900,
    },
  ],
  result: {
    summary:
      "Every public API route now uses a per-route token bucket, and responses include Retry-After when a client is limited. The API tests and type check pass.",
    files: [
      { path: "src/http/rate-limit.ts", additions: 18, deletions: 3 },
      { path: "src/http/response.ts", additions: 9, deletions: 1 },
    ],
    tests: { passed: 12, total: 12 },
    checks: [
      {
        name: "Type check",
        status: "passed",
        detail: "No type errors",
      },
    ],
  },
};

interface SimulationView {
  index: number;
  started: boolean;
  stopped: boolean;
  revising: boolean;
  revised: boolean;
  sentBackNote?: string;
}

function buildSimulatedRun(
  script: AgentRunScript,
  view: SimulationView,
): AgentRunState {
  if (!view.started) {
    return { status: "working", steps: [] };
  }

  if (view.stopped) {
    const steps = script.steps.slice(0, view.index + 1).map((step, index) => ({
      ...step,
      status: index === view.index ? ("failed" as const) : ("done" as const),
    }));
    return { status: "stopped", steps };
  }

  if (view.index >= script.steps.length) {
    return {
      status: "done",
      steps: script.steps.map((step) => ({ ...step, status: "done" })),
      result: script.result,
    };
  }

  const steps: AgentRunStep[] = script.steps
    .slice(0, view.index)
    .map((step) => ({ ...step, status: "done" }));
  const current = script.steps[view.index];
  if (!current) return { status: "working", steps };

  if (view.revising) {
    if (view.sentBackNote) {
      steps.push({
        id: `${current.id}-sent-back`,
        mark: "reply",
        verb: "Sent back",
        target: `“${view.sentBackNote}”`,
        doneVerb: "Sent back",
        doneTarget: `“${view.sentBackNote}”`,
        status: "done",
      });
    }
    steps.push({
      ...current,
      id: `${current.id}-revising`,
      mark: "think",
      verb: "Revising the change",
      doneVerb: "Revised the change",
      target: undefined,
      doneTarget: undefined,
      status: "active",
      tool: undefined,
      change: undefined,
      revision: undefined,
      note: view.sentBackNote,
      durationMs: 1300,
    });
    return { status: "working", steps };
  }

  if (current.change) {
    const revision =
      view.revised
        ? (current.revision ?? current.change.revision ?? current.change)
        : current.change;
    steps.push({
      ...current,
      change: revision,
      status: "waiting",
    });
    return { status: "waiting", steps };
  }

  steps.push({ ...current, status: "active" });
  return { status: "working", steps };
}

function visibleSteps(state: AgentRunState) {
  if (state.status === "done" || state.status === "stopped") return state.steps;
  let last = -1;
  state.steps.forEach((step, index) => {
    if (step.status !== "pending") last = index;
  });
  return state.steps
    .slice(0, last + 1)
    .filter((step) => step.status !== "pending");
}

function stepSeconds(steps: AgentRunStep[]) {
  return steps.reduce((total, step) => total + (step.durationMs ?? 0), 0);
}

function stepPrimary(step: AgentRunStep) {
  if (step.status === "done") return step.doneVerb ?? step.verb;
  return step.verb;
}

function stepTarget(step: AgentRunStep) {
  if (step.status === "done") return step.doneTarget ?? step.target;
  return step.target;
}

function formatStepDuration(milliseconds: number) {
  if (milliseconds < 10_000) {
    return `${(milliseconds / 1000).toFixed(1)}s`;
  }
  return formatDuration(milliseconds, true);
}

function StepMark({ step }: { step: AgentRunStep }) {
  const common = {
    size: 16,
    strokeWidth: 1.7,
    "aria-hidden": true,
  } as const;
  switch (step.mark) {
    case "think":
    case "plan":
      return <Sparkles {...common} />;
    case "read":
    case "code":
      return <FileText {...common} />;
    case "search":
      return <Search {...common} />;
    case "edit":
      return <PencilLine {...common} />;
    case "terminal":
    case "test":
      return <SquareTerminal {...common} />;
    case "review":
      return <ScanSearch {...common} />;
    case "reply":
      return <Undo2 {...common} />;
    case "package":
      return <Package {...common} />;
    default:
      return <FileCode2 {...common} />;
  }
}

function DrawnCheck({
  size = 16,
  className,
}: {
  size?: number;
  className?: string;
}) {
  const reduce = useReducedMotion() ?? false;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <motion.path
        d="m5 12.5 4.2 4.2L19 6.8"
        initial={
          reduce
            ? { pathLength: 1, opacity: 1 }
            : { pathLength: 0, opacity: 0.35 }
        }
        animate={{ pathLength: 1, opacity: 1 }}
        transition={
          reduce
            ? { duration: 0 }
            : {
                duration: motionTokens.duration.considered,
                ease: motionTokens.ease.enter,
              }
        }
      />
    </svg>
  );
}

function useDocumentVisible() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const update = () => setVisible(document.visibilityState !== "hidden");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  return visible;
}

function numberedLines(file: AgentRunDiffFile) {
  let oldLine = 1;
  let newLine = 1;
  return file.lines.map((line, index) => {
    const oldNumber = line.kind === "add" ? undefined : oldLine;
    const newNumber = line.kind === "remove" ? undefined : newLine;
    if (line.kind !== "add") oldLine += 1;
    if (line.kind !== "remove") newLine += 1;
    return { ...line, oldNumber, newNumber, key: `${index}-${line.content}` };
  });
}

interface DiffViewerProps {
  change: AgentRunChange;
}

function DiffViewer({ change }: DiffViewerProps) {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion() ?? false;
  const id = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const files = change.files;
  const selected = files[active] ? active : 0;

  useEffect(() => {
    setActive(0);
  }, [change.id]);

  function selectFile(index: number, focus = false) {
    if (!files[index]) return;
    setActive(index);
    if (focus) {
      window.requestAnimationFrame(() => tabRefs.current[index]?.focus());
    }
  }

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (!files.length) return;
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % files.length;
    else if (event.key === "ArrowLeft") {
      next = (index - 1 + files.length) % files.length;
    } else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = files.length - 1;
    else return;
    event.preventDefault();
    selectFile(next, true);
  }

  if (!files.length) return null;

  return (
    <div className={styles.diffFrame}>
      <div className={styles.fileTabs} role="tablist" aria-label="Changed files">
        {files.map((file, index) => {
          const isSelected = selected === index;
          const tabId = `${id}-file-tab-${index}`;
          const panelId = `${id}-file-panel-${index}`;
          return (
            <button
              key={file.path}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              id={tabId}
              type="button"
              role="tab"
              aria-label={file.path}
              aria-selected={isSelected}
              aria-controls={panelId}
              tabIndex={isSelected ? 0 : -1}
              title={file.path}
              className={styles.fileTab}
              onClick={() => selectFile(index)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
            >
              {file.path.split("/").pop()}
              <span className={styles.tabStats}>
                <span className={styles.additions}>+{file.additions}</span>
                <span className={styles.deletions}>−{file.deletions}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className={styles.diffStage}>
        {files.map((file, index) => {
          const isSelected = selected === index;
          const tabId = `${id}-file-tab-${index}`;
          const panelId = `${id}-file-panel-${index}`;
          return (
            <motion.div
              key={file.path}
              id={panelId}
              role="tabpanel"
              aria-labelledby={tabId}
              aria-label={`Changes in ${file.path}`}
              inert={!isSelected}
              className={styles.diffPanel}
              initial={false}
              animate={{ opacity: isSelected ? 1 : 0 }}
              transition={
                reduce
                  ? { duration: 0 }
                  : {
                      duration: motionTokens.duration.standard,
                      ease: motionTokens.ease.standard,
                    }
              }
            >
              <pre
                className={styles.codeBlock}
                tabIndex={0}
                role="region"
                aria-label={`Diff for ${file.path}`}
              >
                <code>
                  {numberedLines(file).map((line) => (
                    <span
                      key={line.key}
                      className={styles.diffLine}
                      data-kind={line.kind}
                    >
                      <span className={styles.lineNumber} aria-hidden="true">
                        {line.oldNumber ?? ""}
                      </span>
                      <span className={styles.lineNumber} aria-hidden="true">
                        {line.newNumber ?? ""}
                      </span>
                      <span className={styles.diffMarker} aria-hidden="true">
                        {line.kind === "add"
                          ? "+"
                          : line.kind === "remove"
                            ? "−"
                            : " "}
                      </span>
                      <span className={styles.lineText}>
                        {line.kind !== "context" ? (
                          <span className={styles.srOnly}>
                            {line.kind === "add" ? "Added: " : "Removed: "}
                          </span>
                        ) : null}
                        {line.content}
                      </span>
                    </span>
                  ))}
                </code>
              </pre>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

interface ToolDetailsProps {
  tool: AgentRunTool;
}

function ToolDetails({ tool }: ToolDetailsProps) {
  return (
    <div className={styles.toolDetails}>
      <span className={styles.toolName}>{tool.name}</span>
      <dl className={styles.toolFields}>
        {tool.input ? (
          <div className={styles.toolField}>
            <dt>Input</dt>
            <dd>
              <code>{tool.input}</code>
            </dd>
          </div>
        ) : null}
        {tool.output ? (
          <div className={styles.toolField}>
            <dt>Output</dt>
            <dd>
              <code>{tool.output}</code>
            </dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}

interface ChangeReviewProps {
  change: AgentRunChange;
  rejecting: boolean;
  reason: string;
  pending: boolean;
  error?: string | null;
  onReasonChange: (value: string) => void;
  onRejectStart: () => void;
  onRejectCancel: () => void;
  onApprove: () => void;
  onReject: () => void;
}

function ChangeReview({
  change,
  rejecting,
  reason,
  pending,
  error,
  onReasonChange,
  onRejectStart,
  onRejectCancel,
  onApprove,
  onReject,
}: ChangeReviewProps) {
  const reduce = useReducedMotion() ?? false;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const rejectRef = useRef<HTMLButtonElement | null>(null);
  const wasRejecting = useRef(rejecting);
  const inputId = useId();

  useEffect(() => {
    if (rejecting) {
      inputRef.current?.focus();
    } else if (wasRejecting.current) {
      rejectRef.current?.focus();
    }
    wasRejecting.current = rejecting;
  }, [rejecting]);

  function cancelReject() {
    onRejectCancel();
  }

  function submitReject() {
    if (!reason.trim() || pending) return;
    onReject();
  }

  return (
    <div className={styles.changeReview}>
      <p className={styles.changeSummary}>{change.summary ?? change.title}</p>
      <DiffViewer change={change} />
      {error ? (
        <p className={styles.reviewError} role="alert">
          {error}
        </p>
      ) : null}
      <motion.div
        className={styles.changeFooter}
        initial={false}
        animate={{ height: "auto" }}
        transition={reduce ? { duration: 0 } : motionTokens.spring.smooth}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {rejecting ? (
            <motion.div
              key="reject"
              className={styles.rejectForm}
              initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={
                reduce
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      height: 0,
                      transition: {
                        duration: motionTokens.duration.exit,
                        ease: motionTokens.ease.exit,
                      },
                    }
              }
              transition={reduce ? { duration: 0 } : motionTokens.spring.smooth}
            >
              <div className={styles.rejectInner}>
                <label htmlFor={inputId}>What should change?</label>
                <input
                  ref={inputRef}
                  id={inputId}
                  value={reason}
                  placeholder="For example, make the limit configurable"
                  onChange={(event) => onReasonChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      event.preventDefault();
                      cancelReject();
                    } else if (
                      event.key === "Enter" &&
                      reason.trim() &&
                      !pending
                    ) {
                      event.preventDefault();
                      submitReject();
                    }
                  }}
                />
                <div className={styles.rejectActions}>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={cancelReject}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    aria-disabled={!reason.trim() || pending || undefined}
                    onClick={submitReject}
                  >
                    {pending ? "Sending..." : "Send back"}
                  </Button>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="actions"
              className={styles.footerRow}
              initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={
                reduce
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      height: 0,
                      transition: {
                        duration: motionTokens.duration.exit,
                        ease: motionTokens.ease.exit,
                      },
                    }
              }
              transition={reduce ? { duration: 0 } : motionTokens.spring.smooth}
            >
              <p className={styles.footerNote}>
                {change.outcome ?? "Nothing is written until you approve."}
              </p>
              <div className={styles.footerActions}>
                <Button
                  ref={rejectRef}
                  size="sm"
                  variant="secondary"
                  aria-disabled={pending || undefined}
                  onClick={() => {
                    if (!pending) onRejectStart();
                  }}
                >
                  Reject
                </Button>
                <Button
                  size="sm"
                  aria-disabled={pending || undefined}
                  onClick={() => {
                    if (!pending) onApprove();
                  }}
                >
                  {pending ? "Approving..." : "Approve"}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

interface StepRowProps {
  step: AgentRunStep;
  change: AgentRunChange | undefined;
  rejecting: boolean;
  reason: string;
  pending: boolean;
  reviewError?: string | null;
  onReasonChange: (value: string) => void;
  onRejectStart: () => void;
  onRejectCancel: () => void;
  onApprove: () => void;
  onReject: () => void;
  registerButton: (id: string, node: HTMLButtonElement | null) => void;
}

function StepRow({
  step,
  change,
  rejecting,
  reason,
  pending,
  reviewError,
  onReasonChange,
  onRejectStart,
  onRejectCancel,
  onApprove,
  onReject,
  registerButton,
}: StepRowProps) {
  const reduce = useReducedMotion() ?? false;
  const detailsId = useId();
  const expandable = Boolean(step.tool || change || step.note);
  const [open, setOpen] = useState(Boolean(change && step.status === "waiting"));
  const previousStatus = useRef(step.status);

  useEffect(() => {
    if (change && step.status === "waiting") {
      setOpen(true);
    } else if (
      previousStatus.current === "waiting" &&
      step.status !== "waiting"
    ) {
      setOpen(false);
    }
    previousStatus.current = step.status;
  }, [change, step.status]);

  const duration =
    step.durationMs !== undefined
      ? formatStepDuration(step.durationMs)
      : null;
  const primary = stepPrimary(step);
  const target = stepTarget(step);

  const rowContent = (
    <>
      <span className={styles.stepMark}>
        <StepMark step={step} />
      </span>
      <span className={styles.stepLabel}>
        <TextShimmer active={step.status === "active"}>
          {primary}
        </TextShimmer>
        {target ? (
          <>
            {" "}
            <span className={styles.stepTarget}>{target}</span>
          </>
        ) : null}
      </span>
      <span className={styles.stepDuration}>
        {step.status === "done" ? duration : null}
      </span>
      <span className={styles.stepCheck}>
        {step.status === "done" ? <DrawnCheck /> : null}
        {step.status === "failed" ? (
          <AlertCircle size={16} aria-hidden="true" />
        ) : null}
      </span>
      <span className={styles.stepChevron}>
        {expandable ? (
          <ChevronDown
            size={16}
            strokeWidth={1.6}
            aria-hidden="true"
            data-open={open || undefined}
          />
        ) : null}
      </span>
    </>
  );

  const row = expandable ? (
    <button
      ref={(node) => registerButton(step.id, node)}
      type="button"
      className={styles.stepButton}
      aria-expanded={open}
      aria-controls={detailsId}
      onClick={() => setOpen((current) => !current)}
    >
      {rowContent}
    </button>
  ) : (
    <div className={styles.stepButton}>{rowContent}</div>
  );

  return (
    <motion.li
      className={styles.stepItem}
      data-status={step.status}
      id={`${detailsId}-step`}
      initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={
        reduce
          ? { opacity: 0 }
          : {
              opacity: 0,
              height: 0,
              transition: {
                duration: motionTokens.duration.exit,
                ease: motionTokens.ease.exit,
              },
            }
      }
      transition={reduce ? { duration: 0 } : motionTokens.spring.smooth}
    >
      <div className={styles.stepItemInner}>
        {row}
        <AnimatePresence initial={false}>
          {expandable && open ? (
            <motion.div
              key="details"
              id={detailsId}
              className={styles.stepBodyMotion}
              initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={
                reduce
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      height: 0,
                      transition: {
                        duration: motionTokens.duration.exit,
                        ease: motionTokens.ease.exit,
                      },
                    }
              }
              transition={
                reduce ? { duration: 0 } : motionTokens.spring.smooth
              }
            >
              <div className={styles.stepBody}>
                {step.tool ? <ToolDetails tool={step.tool} /> : null}
                {step.note ? (
                  <p className={styles.stepNote}>{step.note}</p>
                ) : null}
                {change ? (
                  <ChangeReview
                    change={change}
                    rejecting={rejecting}
                    reason={reason}
                    pending={pending}
                    error={reviewError}
                    onReasonChange={onReasonChange}
                    onRejectStart={onRejectStart}
                    onRejectCancel={onRejectCancel}
                    onApprove={onApprove}
                    onReject={onReject}
                  />
                ) : null}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.li>
  );
}

function SwapIcon({ status }: { status: AgentRunStatus | "ready" }) {
  const reduce = useReducedMotion() ?? false;
  const icon =
    status === "working" ? (
      <LoaderCircle
        size={14}
        className={styles.spinner}
        aria-hidden="true"
      />
    ) : status === "waiting" ? (
      <Hand size={14} strokeWidth={1.7} aria-hidden="true" />
    ) : status === "done" ? (
      <DrawnCheck size={14} />
    ) : status === "stopped" ? (
      <CircleStop size={14} aria-hidden="true" />
    ) : status === "failed" ? (
      <AlertCircle size={14} aria-hidden="true" />
    ) : (
      <Play size={13} aria-hidden="true" />
    );

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={status}
        className={styles.statusIcon}
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={
          reduce
            ? { opacity: 0 }
            : {
                opacity: 0,
                scale: 0.8,
                transition: { duration: motionTokens.duration.instant },
              }
        }
        transition={
          reduce
            ? { duration: 0 }
            : {
                ...motionTokens.spring.snappy,
                opacity: {
                  duration: motionTokens.duration.fast,
                  ease: motionTokens.ease.enter,
                },
              }
        }
      >
        {icon}
      </motion.span>
    </AnimatePresence>
  );
}

function RunStatus({
  status,
  idle,
}: {
  status: AgentRunStatus;
  idle: boolean;
}) {
  const reduce = useReducedMotion();
  const visual = idle ? "ready" : status;
  const label =
    visual === "ready"
      ? "Ready"
      : visual === "working"
        ? "Working"
        : visual === "waiting"
          ? "Waiting for you"
          : visual === "done"
            ? "Done"
            : visual === "stopped"
              ? "Stopped"
              : "Failed";
  return (
    <motion.span
      layout
      className={styles.statusBadge}
      data-status={visual}
      transition={reduce ? { duration: 0 } : motionTokens.spring.morph}
    >
      <SwapIcon status={visual} />
      <TextShimmer active={visual === "working"}>{label}</TextShimmer>
    </motion.span>
  );
}

interface StreamingSummaryProps {
  summary: string;
}

function StreamingSummary({ summary }: StreamingSummaryProps) {
  const reduce = useReducedMotion() ?? false;
  const words = useMemo(() => summary.match(/\S+\s*/g) ?? [summary], [summary]);
  const [shown, setShown] = useState(() => words.length);

  useEffect(() => {
    if (reduce) {
      setShown(words.length);
      return;
    }
    setShown(0);
    let next = 0;
    const timer = window.setInterval(() => {
      next = Math.min(words.length, next + 3);
      setShown(next);
      if (next >= words.length) window.clearInterval(timer);
    }, 34);
    return () => window.clearInterval(timer);
  }, [reduce, words]);

  return (
    <>
      <span className={styles.srOnly}>{summary}</span>
      <p className={styles.streamingSummary} aria-hidden="true">
        {words.map((word, index) => (
          <span
            key={`${index}-${word}`}
            className={styles.summaryWord}
            data-visible={index < shown || undefined}
          >
            {word}
          </span>
        ))}
      </p>
    </>
  );
}

function DiffBars({
  additions,
  deletions,
}: {
  additions: number;
  deletions: number;
}) {
  const total = additions + deletions;
  if (!total) return null;
  const slots = 5;
  const addBars =
    additions === 0
      ? 0
      : Math.max(1, Math.round((additions / total) * slots));
  const deleteBars = Math.max(
    0,
    Math.min(slots - addBars, Math.round((deletions / total) * slots)),
  );
  return (
    <span className={styles.diffBars} aria-hidden="true">
      {Array.from({ length: slots }, (_, index) => {
        const kind =
          index < addBars
            ? "add"
            : index < addBars + deleteBars
              ? "delete"
              : "empty";
        return (
          <span
            key={`bar-${index}`}
            className={styles.diffBar}
            data-kind={kind}
          />
        );
      })}
    </span>
  );
}

interface ResultViewProps {
  result: AgentRunResult;
  pendingPullRequest: boolean;
  pullRequest: AgentRunPullRequest | null;
  onOpenPullRequest: () => void;
}

function ResultView({
  result,
  pendingPullRequest,
  pullRequest,
  onOpenPullRequest,
}: ResultViewProps) {
  const totalAdditions = result.files.reduce(
    (total, file) => total + file.additions,
    0,
  );
  const totalDeletions = result.files.reduce(
    (total, file) => total + file.deletions,
    0,
  );

  const pullRequestContent = pullRequest ? (
    <>
      <GitHubMark size={15} />
      PR #{pullRequest.number} opened
    </>
  ) : pendingPullRequest ? (
    "Opening..."
  ) : (
    <>
      <GitHubMark size={15} />
      Open pull request
    </>
  );

  return (
    <section className={styles.result} aria-label="Run result">
      <StreamingSummary summary={result.summary} />

      {result.files.length ? (
        <div className={styles.filesSection}>
          <div className={styles.filesHeading}>
            <span>{result.files.length} files changed</span>
            <span className={styles.diffTotal}>
              <span className={styles.additions}>+{totalAdditions}</span>
              <span className={styles.deletions}>−{totalDeletions}</span>
            </span>
          </div>
          <ul className={styles.fileList}>
            {result.files.map((file) => (
              <li key={file.path} className={styles.fileRow}>
                <FileCode2 size={16} strokeWidth={1.7} aria-hidden="true" />
                <span className={styles.filePath} title={file.path}>
                  {file.path}
                </span>
                <span className={cx(styles.fileCount, styles.additions)}>
                  +{file.additions}
                </span>
                <span className={cx(styles.fileCount, styles.deletions)}>
                  −{file.deletions}
                </span>
                <DiffBars
                  additions={file.additions}
                  deletions={file.deletions}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {result.tests || result.checks.length ? (
        <div className={styles.checks}>
          {result.tests ? (
            <span
              className={styles.checkItem}
              data-status={
                result.tests.passed === result.tests.total
                  ? "passed"
                  : "failed"
              }
            >
              {result.tests.passed === result.tests.total ? (
                <DrawnCheck size={15} />
              ) : (
                <AlertCircle size={15} aria-hidden="true" />
              )}
              {result.tests.passed} of {result.tests.total} tests passed
            </span>
          ) : null}
          {result.checks.map((check) => (
            <span
              key={check.name}
              className={styles.checkItem}
              data-status={check.status}
            >
              {check.status === "passed" ? (
                <DrawnCheck size={15} />
              ) : check.status === "failed" ? (
                <AlertCircle size={15} aria-hidden="true" />
              ) : (
                <LoaderCircle
                  size={15}
                  className={styles.spinner}
                  aria-hidden="true"
                />
              )}
              {check.detail ?? check.name}
            </span>
          ))}
        </div>
      ) : null}

      <div className={styles.resultActions}>
        {pullRequest?.url ? (
          <Button asChild size="sm">
            <a href={pullRequest.url} target="_blank" rel="noreferrer">
              <GitHubMark size={15} />
              PR #{pullRequest.number} opened
            </a>
          </Button>
        ) : (
          <Button
            size="sm"
            aria-disabled={
              pendingPullRequest || Boolean(pullRequest) || undefined
            }
            onClick={() => {
              if (!pendingPullRequest && !pullRequest) onOpenPullRequest();
            }}
          >
            {pullRequestContent}
          </Button>
        )}
      </div>
    </section>
  );
}

export const AgentRun = forwardRef<HTMLElement, AgentRunProps>(
  function AgentRun(
    {
      task = "Add rate limiting to the public API",
      model = { name: "Claude Sonnet 5.5" },
      script = sampleScript,
      run,
      autoPlay = true,
      onApprove,
      onReject,
      onOpenPullRequest,
      onRestart,
      loading = false,
      className,
      ...props
    },
    ref,
  ) {
    const controlled = run !== undefined;
    const reduce = useReducedMotion() ?? false;
    const titleId = useId();
    const rootRef = useRef<HTMLElement | null>(null);
    const stepButtons = useRef(new Map<string, HTMLButtonElement>());
    const rejectionCount = useRef(0);
    const [runEpoch, setRunEpoch] = useState(0);
    const [started, setStarted] = useState(autoPlay);
    const [demoIndex, setDemoIndex] = useState(0);
    const [stopped, setStopped] = useState(false);
    const [revising, setRevising] = useState(false);
    const [revised, setRevised] = useState(false);
    const [sentBackNote, setSentBackNote] = useState<string>();
    const [rejecting, setRejecting] = useState<string | null>(null);
    const [reason, setReason] = useState("");
    const [pending, setPending] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pullRequest, setPullRequest] =
      useState<AgentRunPullRequest | null>(null);
    const [runAnnouncement, setRunAnnouncement] = useState("");
    const [actionAnnouncement, setActionAnnouncement] = useState("");
    const [inView, setInView] = useState(true);
    const [earlierOpen, setEarlierOpen] = useState(false);
    const [stepsOpen, setStepsOpen] = useState(false);
    const pageVisible = useDocumentVisible();

    const demoRun = useMemo(
      () =>
        buildSimulatedRun(script, {
          index: demoIndex,
          started,
          stopped,
          revising,
          revised,
          sentBackNote,
        }),
      [
        demoIndex,
        revised,
        revising,
        script,
        sentBackNote,
        started,
        stopped,
      ],
    );
    const state = run ?? demoRun;
    const idle = !controlled && !started;
    const activeStep = state.steps.find(
      (step) => step.status === "active" || step.status === "waiting",
    );
    const visible = visibleSteps(state);
    const result = state.result;
    const elapsed = useElapsedMs({
      active:
        (controlled || started) && state.status === "working" && inView,
      resetKey: controlled ? undefined : runEpoch,
    });
    const elapsedMs = state.elapsedMs ?? elapsed;
    const modelName = model.name.toLowerCase();
    const modelBrand = modelName.includes("claude")
      ? "claude"
      : modelName.includes("gpt") || modelName.includes("openai")
        ? "openai"
        : modelName.includes("gemini")
          ? "gemini"
          : undefined;

    const setRoot = useCallback(
      (node: HTMLElement | null) => {
        rootRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    useEffect(() => {
      const node = rootRef.current;
      if (!node || typeof IntersectionObserver === "undefined") return;
      const observer = new IntersectionObserver(
        ([entry]) => setInView(Boolean(entry?.isIntersecting)),
        { rootMargin: "64px" },
      );
      observer.observe(node);
      return () => observer.disconnect();
    }, []);

    useEffect(() => {
      if (
        controlled ||
        !started ||
        state.status !== "working" ||
        !inView ||
        !pageVisible
      ) {
        return;
      }

      if (revising) {
        const timer = window.setTimeout(() => {
          setRevising(false);
          setRevised(true);
        }, 1300);
        return () => window.clearTimeout(timer);
      }

      const step = script.steps[demoIndex];
      if (!step || step.change) return;
      const timer = window.setTimeout(
        () => setDemoIndex((index) => index + 1),
        Math.max(650, step.durationMs ?? 900),
      );
      return () => window.clearTimeout(timer);
    }, [
      controlled,
      demoIndex,
      inView,
      pageVisible,
      revising,
      script.steps,
      started,
      state.status,
    ]);

    useEffect(() => {
      if (
        state.status === "waiting" &&
        activeStep?.change &&
        rejecting !== activeStep.id
      ) {
        setReason("");
      }
    }, [activeStep?.change, activeStep?.id, rejecting, state.status]);

    useEffect(() => {
      if (loading) {
        setRunAnnouncement("Loading run.");
        return;
      }
      if (idle) {
        setRunAnnouncement("Run is ready to start.");
        return;
      }
      if (state.status === "waiting" && activeStep?.change) {
        setRunAnnouncement(
          `Waiting for approval to change ${activeStep.change.files.length} files.`,
        );
        return;
      }
      if (state.status === "done" && result) {
        const testMessage = result.tests
          ? ` ${result.tests.passed} of ${result.tests.total} tests passed.`
          : "";
        setRunAnnouncement(`Run complete.${testMessage}`);
        return;
      }
      if (state.status === "stopped") {
        setRunAnnouncement("Run stopped before the files were changed.");
        return;
      }
      if (state.status === "failed") {
        setRunAnnouncement("Run failed.");
        return;
      }
      if (activeStep) {
        const label = [stepPrimary(activeStep), stepTarget(activeStep)]
          .filter(Boolean)
          .join(" ");
        setRunAnnouncement(`${label}.`);
      }
    }, [activeStep, idle, loading, result, state.status]);

    function registerStepButton(id: string, node: HTMLButtonElement | null) {
      if (node) stepButtons.current.set(id, node);
      else stepButtons.current.delete(id);
    }

    function focusStep(id: string) {
      window.setTimeout(() => stepButtons.current.get(id)?.focus(), 0);
    }

    function resetSimulation() {
      setStarted(true);
      setDemoIndex(0);
      setStopped(false);
      setRevising(false);
      setRevised(false);
      setSentBackNote(undefined);
      setRejecting(null);
      setReason("");
      setPullRequest(null);
      setEarlierOpen(false);
      setStepsOpen(false);
      setActionAnnouncement("");
      rejectionCount.current = 0;
      setRunEpoch((epoch) => epoch + 1);
    }

    async function approve() {
      if (!activeStep?.change || pending !== null) return;
      const stepId = activeStep.id;
      setPending("approve");
      setError(null);
      try {
        await onApprove?.(activeStep.change);
        if (!controlled) {
          setDemoIndex((index) => index + 1);
          setRevised(false);
          setSentBackNote(undefined);
          rejectionCount.current = 0;
        }
        setRejecting(null);
        setReason("");
        focusStep(stepId);
      } catch (caught) {
        setError(errorMessage(caught, "The change was not approved. Try again."));
      } finally {
        setPending(null);
      }
    }

    async function reject() {
      if (!activeStep?.change || !reason.trim() || pending !== null) return;
      const note = reason.trim();
      const step = activeStep;
      const change = activeStep.change;
      setPending("reject");
      setError(null);
      try {
        await onReject?.(change, note);
        if (!controlled) {
          const nextChange = step.revision ?? change.revision;
          rejectionCount.current += 1;
          setSentBackNote(note);
          if (nextChange && rejectionCount.current === 1) {
            setRevising(true);
            setRevised(false);
            setRejecting(null);
            setReason("");
            focusStep(`${step.id}-revising`);
          } else {
            setStopped(true);
            setRevising(false);
            setRejecting(null);
            setReason("");
            focusStep(step.id);
          }
        } else {
          setRejecting(null);
          setReason("");
          focusStep(step.id);
        }
      } catch (caught) {
        setError(errorMessage(caught, "The note was not sent. Try again."));
      } finally {
        setPending(null);
      }
    }

    async function openPullRequest() {
      if (pending !== null || pullRequest) return;
      setPending("pull-request");
      setError(null);
      setActionAnnouncement("");
      try {
        const response = await onOpenPullRequest?.();
        const next = response ?? { number: 482 };
        setPullRequest(next);
        setActionAnnouncement(
          response
            ? `Pull request #${next.number} opened.`
            : `Preview only: pull request #${next.number} was simulated.`,
        );
      } catch (caught) {
        setError(
          errorMessage(
            caught,
            "The pull request could not be opened. Try again.",
          ),
        );
      } finally {
        setPending(null);
      }
    }

    async function restart() {
      if (pending !== null) return;
      setPending("restart");
      setError(null);
      try {
        await onRestart?.();
        if (!controlled) resetSimulation();
      } catch (caught) {
        setError(errorMessage(caught, "The run could not restart. Try again."));
      } finally {
        setPending(null);
      }
    }

    const currentIndex = visible.findIndex(
      (step) =>
        step.status === "active" ||
        step.status === "waiting" ||
        step.status === "failed",
    );
    const completedBeforeCurrent =
      currentIndex >= 0 ? visible.slice(0, currentIndex) : visible;
    const earlierHidden =
      state.status !== "done" && completedBeforeCurrent.length > 4
        ? completedBeforeCurrent.length - 4
        : 0;
    const runningSteps =
      earlierHidden > 0 && !earlierOpen
        ? currentIndex >= 0
          ? [
              ...visible.slice(currentIndex - 4, currentIndex),
              ...visible.slice(currentIndex),
            ]
          : visible.slice(-4)
        : visible;
    const totalRunDuration = stepSeconds(visible);

    return (
      <section
        {...props}
        ref={setRoot}
        className={cx(styles.root, className)}
        aria-labelledby={titleId}
        aria-busy={loading || undefined}
      >
        <header className={styles.header}>
          <div className={styles.titleRow}>
            <h3 id={titleId} className={styles.task}>
              {task}
            </h3>
            <Tooltip content="Restart run">
              <button
                type="button"
                className={styles.iconButton}
                aria-label="Restart run"
                aria-disabled={pending !== null || undefined}
                onClick={() => {
                  if (pending === null) void restart();
                }}
              >
                <RotateCcw size={16} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </Tooltip>
          </div>
          <div className={styles.metaRow}>
            <span className={styles.model} title={model.name}>
              <span
                className={styles.modelMark}
                data-brand={modelBrand}
                aria-hidden="true"
              >
                {model.mark ??
                  (modelBrand === "claude" ? <ClaudeMark size={15} /> : null)}
              </span>
              <span>{model.name}</span>
            </span>
            <span className={styles.statusLine}>
              <RunStatus status={state.status} idle={idle} />
              {!loading ? (
                <span className={styles.timer}>
                  {formatClockDuration(elapsedMs)}
                </span>
              ) : null}
            </span>
          </div>
        </header>

        {loading ? (
          <div
            className={styles.skeleton}
            role="status"
            aria-label="Loading run"
          >
            {Array.from({ length: 4 }, (_, index) => (
              <span key={`skeleton-${index}`} className={styles.skeletonRow}>
                <span />
                <span />
                <span />
              </span>
            ))}
          </div>
        ) : null}

        {!loading && idle ? (
          <div className={styles.startState}>
            <div className={styles.stateCopy}>
              <strong>Ready when you are</strong>
              <p>
                Follow each step and review the proposed file changes before
                they are written.
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => {
                setStarted(true);
                setRunEpoch((epoch) => epoch + 1);
              }}
            >
              <Play size={14} aria-hidden="true" />
              Start run
            </Button>
          </div>
        ) : null}

        {!loading &&
        !idle &&
        state.status === "working" &&
        visible.length === 0 ? (
          <div className={styles.startState}>
            <div className={styles.stateCopy}>
              <strong>Starting the run</strong>
              <p>Waiting for the first step from the agent runtime.</p>
            </div>
          </div>
        ) : null}

        {!loading &&
        !idle &&
        state.status !== "done" &&
        state.status !== "stopped" &&
        visible.length > 0 ? (
          <div className={styles.stepsArea}>
            <AnimatePresence initial={false}>
              {earlierHidden > 0 ? (
                <motion.div
                  key="earlier"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                  transition={
                    reduce ? { duration: 0 } : motionTokens.spring.smooth
                  }
                >
                  <button
                    type="button"
                    className={styles.foldButton}
                    aria-expanded={earlierOpen}
                    onClick={() => setEarlierOpen((current) => !current)}
                  >
                    <ListTree size={16} strokeWidth={1.7} aria-hidden="true" />
                    <span>
                      {earlierHidden} earlier{" "}
                      {earlierHidden === 1 ? "step" : "steps"}
                    </span>
                    <ChevronDown
                      size={16}
                      strokeWidth={1.6}
                      aria-hidden="true"
                      data-open={earlierOpen || undefined}
                    />
                  </button>
                </motion.div>
              ) : null}
            </AnimatePresence>
            <ol className={styles.stepList} aria-label="Steps">
              <AnimatePresence initial={false}>
                {runningSteps.map((step) => (
                  <StepRow
                    key={step.id}
                    step={step}
                    change={step.change}
                    rejecting={rejecting === step.id}
                    reason={reason}
                    pending={pending !== null}
                    reviewError={rejecting === step.id ? error : null}
                    onReasonChange={setReason}
                    onRejectStart={() => {
                      setRejecting(step.id);
                      setReason("");
                      setError(null);
                    }}
                    onRejectCancel={() => {
                      setRejecting(null);
                      setReason("");
                      setError(null);
                    }}
                    onApprove={() => void approve()}
                    onReject={() => void reject()}
                    registerButton={registerStepButton}
                  />
                ))}
              </AnimatePresence>
            </ol>
          </div>
        ) : null}

        {!loading &&
        !idle &&
        state.status === "done" &&
        result ? (
          <div className={styles.stepsArea}>
            <button
              type="button"
              className={styles.foldButton}
              aria-expanded={stepsOpen}
              onClick={() => setStepsOpen((current) => !current)}
            >
              <ListTree size={16} strokeWidth={1.7} aria-hidden="true" />
              <span>
                {visible.length} steps ·{" "}
                {formatDuration(totalRunDuration, true)}
              </span>
              <ChevronDown
                size={16}
                strokeWidth={1.6}
                aria-hidden="true"
                data-open={stepsOpen || undefined}
              />
            </button>
            <AnimatePresence initial={false}>
              {stepsOpen ? (
                <motion.div
                  key="completed-steps"
                  className={styles.historyMotion}
                  initial={
                    reduce ? { opacity: 0 } : { opacity: 0, height: 0 }
                  }
                  animate={{ opacity: 1, height: "auto" }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                  transition={
                    reduce ? { duration: 0 } : motionTokens.spring.smooth
                  }
                >
                  <ol className={styles.stepList} aria-label="Steps">
                    {visible.map((step) => (
                      <StepRow
                        key={step.id}
                        step={step}
                        change={step.change}
                        rejecting={false}
                        reason=""
                        pending={false}
                        onReasonChange={() => {}}
                        onRejectStart={() => {}}
                        onRejectCancel={() => {}}
                        onApprove={() => {}}
                        onReject={() => {}}
                        registerButton={registerStepButton}
                      />
                    ))}
                  </ol>
                </motion.div>
              ) : null}
            </AnimatePresence>
            <AnimatePresence initial={false}>
              <motion.div
                key="result"
                initial={
                  reduce ? { opacity: 0 } : { opacity: 0, height: 0 }
                }
                animate={{ opacity: 1, height: "auto" }}
                transition={
                  reduce ? { duration: 0 } : motionTokens.spring.smooth
                }
              >
                <ResultView
                  result={result}
                  pendingPullRequest={pending === "pull-request"}
                  pullRequest={pullRequest ?? result.pullRequest ?? null}
                  onOpenPullRequest={() => void openPullRequest()}
                />
              </motion.div>
            </AnimatePresence>
          </div>
        ) : null}

        {!loading &&
        !idle &&
        (state.status === "stopped" ||
          state.status === "failed" ||
          (state.status === "done" && !result)) ? (
          <section
            className={styles.endState}
            data-status={state.status}
            aria-label={
              state.status === "stopped"
                ? "Run stopped"
                : state.status === "failed"
                  ? "Run failed"
                  : "Run complete"
            }
          >
            {state.status === "stopped" ? (
              <CircleStop size={18} aria-hidden="true" />
            ) : state.status === "failed" ? (
              <AlertCircle size={18} aria-hidden="true" />
            ) : (
              <DrawnCheck size={18} />
            )}
            <div>
              <strong>
                {state.status === "stopped"
                  ? "Run stopped"
                  : state.status === "failed"
                    ? "Run failed"
                    : "Run complete"}
              </strong>
              <p>
                {state.status === "stopped"
                  ? "The proposed changes were sent back twice, so nothing was written."
                  : state.status === "failed"
                    ? "The run ended before a result was returned."
                    : "The run finished without a result payload."}
              </p>
            </div>
          </section>
        ) : null}

        {error && !rejecting ? (
          <p className={styles.error} role="alert">
            <AlertCircle size={15} aria-hidden="true" />
            {error}
          </p>
        ) : null}

        <p className={styles.srOnly} role="status" aria-live="polite">
          {runAnnouncement}
        </p>
        <p className={styles.srOnly} role="status" aria-live="polite">
          {actionAnnouncement}
        </p>
      </section>
    );
  },
);
