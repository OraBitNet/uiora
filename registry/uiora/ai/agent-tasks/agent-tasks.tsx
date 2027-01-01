"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import * as DropdownPrimitive from "@radix-ui/react-dropdown-menu";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Archive,
  Check,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  CircleStop,
  Clock3,
  GitBranch,
  GitMerge,
  GitPullRequest,
  LoaderCircle,
  RotateCcw,
  Square,
  Undo2,
  X,
} from "lucide-react";
import { Kbd } from "../../kbd/kbd";
import { SegmentedControl } from "../../segmented-control/segmented-control";
import { TextShimmer } from "../../text-shimmer/text-shimmer";
import { Tooltip } from "../../tooltip/tooltip";
import { cx } from "../../lib/cx";
import {
  errorMessage,
  formatDuration,
  useLiveTime,
} from "../../lib/agent-runtime";
import {
  ClaudeMark,
  GeminiMark,
  GitHubMark,
  OpenAIMark,
} from "../../lib/ai-marks";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./agent-tasks.module.css";

export type AgentTaskStatus =
  | "queued"
  | "setting-up"
  | "running"
  | "review"
  | "merged"
  | "failed"
  | "cancelled";

export interface AgentTaskStep {
  id: string;
  label: string;
  status: "pending" | "active" | "done" | "failed";
  durationMs?: number;
}

export interface AgentTaskFile {
  path: string;
  additions: number;
  deletions: number;
}

export interface AgentTaskCheck {
  name: string;
  status: "passed" | "failed" | "pending";
  detail?: string;
}

export interface AgentTaskPullRequest {
  number: number;
  url?: string;
  state?: "open" | "merged" | "closed";
}

export interface AgentTask {
  id: string;
  title: string;
  repo: string;
  branch: string;
  baseBranch?: string;
  model: string;
  status: AgentTaskStatus;
  startedAt: number;
  finishedAt?: number;
  step?: string;
  steps?: AgentTaskStep[];
  files?: AgentTaskFile[];
  checks?: AgentTaskCheck[];
  pullRequest?: AgentTaskPullRequest;
  error?: string;
}

export interface AgentRepository {
  name: string;
  branches: string[];
  defaultBranch: string;
}

export interface AgentModel {
  id: string;
  name: string;
  short: string;
  provider: "anthropic" | "openai" | "google";
}

export interface AgentTaskStartRequest {
  prompt: string;
  repo: string;
  branch: string;
  model: string;
}

export type AgentTaskFilter = "all" | "running" | "review" | "merged";

export interface AgentTasksProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  tasks?: AgentTask[];
  repositories?: AgentRepository[];
  models?: AgentModel[];
  onStart?: (
    request: AgentTaskStartRequest,
  ) => void | Promise<void>;
  onCreatePullRequest?: (
    task: AgentTask,
  ) => AgentTaskPullRequest | Promise<AgentTaskPullRequest>;
  onCancel?: (task: AgentTask) => void | Promise<void>;
  onRetry?: (task: AgentTask) => void | Promise<void>;
  onArchive?: (task: AgentTask) => void | Promise<void>;
  onRestoreArchived?: (task: AgentTask) => void | Promise<void>;
  defaultFilter?: AgentTaskFilter;
  loading?: boolean;
}

type TaskAction = "cancel" | "retry" | "create" | "archive";
type FocusTarget =
  | { taskId: string; action: "toggle" | TaskAction }
  | { action: "undo" };

const easeEnter = [...motionTokens.ease.enter] as [
  number,
  number,
  number,
  number,
];
const easeExit = [...motionTokens.ease.exit] as [
  number,
  number,
  number,
  number,
];
const easeStandard = [...motionTokens.ease.standard] as [
  number,
  number,
  number,
  number,
];

const sampleRepositories: AgentRepository[] = [
  {
    name: "northwind/web",
    branches: ["main", "develop", "release/2027.01"],
    defaultBranch: "main",
  },
  {
    name: "northwind/api",
    branches: ["main", "develop", "fix/rate-limit"],
    defaultBranch: "main",
  },
  {
    name: "northwind/billing",
    branches: ["main", "develop", "feat/webhook-backoff"],
    defaultBranch: "main",
  },
];

const sampleModels: AgentModel[] = [
  {
    id: "claude-opus",
    name: "Claude Opus 5.5",
    short: "Opus 5.5",
    provider: "anthropic",
  },
  {
    id: "claude-sonnet",
    name: "Claude Sonnet 5.5",
    short: "Sonnet 5.5",
    provider: "anthropic",
  },
  {
    id: "gpt-sol",
    name: "GPT-6.1 Sol",
    short: "GPT-6.1 Sol",
    provider: "openai",
  },
  {
    id: "gemini-argon",
    name: "Gemini 4 Argon",
    short: "Gemini 4 Argon",
    provider: "google",
  },
];

const rateLimitFiles: AgentTaskFile[] = [
  { path: "src/http/rate-limit.ts", additions: 42, deletions: 4 },
  { path: "src/http/rate-limit.test.ts", additions: 48, deletions: 0 },
  { path: "src/http/response.ts", additions: 12, deletions: 3 },
  { path: "src/server.ts", additions: 6, deletions: 2 },
  { path: "src/config/limits.ts", additions: 9, deletions: 1 },
  { path: "src/http/headers.ts", additions: 5, deletions: 3 },
  { path: "docs/rate-limits.mdx", additions: 3, deletions: 5 },
];

const zodFiles: AgentTaskFile[] = [
  { path: "package.json", additions: 6, deletions: 2 },
  { path: "pnpm-lock.yaml", additions: 128, deletions: 196 },
  { path: "src/env.ts", additions: 8, deletions: 4 },
  { path: "src/config.ts", additions: 12, deletions: 6 },
  { path: "src/schemas/user.ts", additions: 24, deletions: 5 },
  { path: "src/schemas/project.ts", additions: 19, deletions: 4 },
  { path: "src/server/trpc.ts", additions: 15, deletions: 3 },
  { path: "src/schemas/index.ts", additions: 6, deletions: 2 },
];

const invoiceFiles: AgentTaskFile[] = [
  { path: "src/http/invoices.ts", additions: 4, deletions: 421 },
  { path: "src/http/routes.ts", additions: 2, deletions: 56 },
  { path: "src/http/invoices.test.ts", additions: 3, deletions: 112 },
  { path: "docs/invoices.mdx", additions: 2, deletions: 28 },
  { path: "src/types/invoice.ts", additions: 1, deletions: 10 },
];

const reviewChecks: AgentTaskCheck[] = [
  { name: "Type check", status: "passed", detail: "No errors" },
  { name: "Tests", status: "passed", detail: "42 passed" },
  { name: "Preview build", status: "passed", detail: "18s" },
];

const sampleTasks: AgentTask[] = [
  {
    id: "task-checkout",
    title: "Fix the flaky checkout test in CI",
    repo: "northwind/web",
    branch: "fix/flaky-checkout-test",
    baseBranch: "main",
    model: "claude-opus",
    status: "running",
    startedAt: 0,
    step: "Running checkout tests 20 times in a row",
    steps: [
      {
        id: "install",
        label: "Installed dependencies with pnpm",
        status: "done",
        durationMs: 38_000,
      },
      {
        id: "trace",
        label: "Traced the failing assertion",
        status: "done",
        durationMs: 44_000,
      },
      {
        id: "repeat",
        label: "Running checkout tests 20 times in a row",
        status: "active",
      },
      {
        id: "summary",
        label: "Writing the test summary",
        status: "pending",
      },
    ],
  },
  {
    id: "task-rate-limit",
    title: "Add rate limiting to the public API",
    repo: "northwind/api",
    branch: "feat/rate-limit",
    baseBranch: "main",
    model: "claude-sonnet",
    status: "review",
    startedAt: 0,
    finishedAt: 0,
    step: "Ready for review",
    steps: [
      {
        id: "setup",
        label: "Set up the API workspace",
        status: "done",
        durationMs: 18_000,
      },
      {
        id: "read",
        label: "Read the request middleware",
        status: "done",
        durationMs: 51_000,
      },
      {
        id: "edit",
        label: "Add a per-route token bucket",
        status: "done",
        durationMs: 169_000,
      },
      {
        id: "test",
        label: "Run API and integration tests",
        status: "done",
        durationMs: 162_000,
      },
    ],
    files: rateLimitFiles,
    checks: reviewChecks,
  },
  {
    id: "task-zod-upgrade",
    title: "Upgrade zod to v4 and fix the schema types",
    repo: "northwind/web",
    branch: "chore/zod-v4",
    baseBranch: "main",
    model: "gpt-sol",
    status: "review",
    startedAt: 0,
    finishedAt: 0,
    pullRequest: { number: 479, state: "open" },
    steps: [
      {
        id: "setup",
        label: "Set up the web workspace",
        status: "done",
        durationMs: 24_000,
      },
      {
        id: "upgrade",
        label: "Upgrade zod and the parser helpers",
        status: "done",
        durationMs: 286_000,
      },
      {
        id: "types",
        label: "Repair schema inference",
        status: "done",
        durationMs: 301_000,
      },
      {
        id: "verify",
        label: "Run type checks and tests",
        status: "done",
        durationMs: 229_000,
      },
    ],
    files: zodFiles,
    checks: reviewChecks,
  },
  {
    id: "task-webhook-retry",
    title: "Retry failed webhook deliveries with backoff",
    repo: "northwind/billing",
    branch: "feat/webhook-backoff",
    baseBranch: "main",
    model: "gemini-argon",
    status: "failed",
    startedAt: 0,
    finishedAt: 0,
    error: "2 of 148 tests failed in packages/webhooks",
    steps: [
      {
        id: "setup",
        label: "Set up the billing workspace",
        status: "done",
        durationMs: 29_000,
      },
      {
        id: "edit",
        label: "Add exponential delivery backoff",
        status: "done",
        durationMs: 207_000,
      },
      {
        id: "test",
        label: "Run the webhook test suite",
        status: "failed",
        durationMs: 174_000,
      },
    ],
  },
  {
    id: "task-invoice-cleanup",
    title: "Remove the deprecated invoices v1 endpoint",
    repo: "northwind/api",
    branch: "chore/remove-invoices-v1",
    baseBranch: "main",
    model: "claude-opus",
    status: "merged",
    startedAt: 0,
    finishedAt: 0,
    pullRequest: { number: 476, state: "merged" },
    steps: [
      {
        id: "setup",
        label: "Set up the API workspace",
        status: "done",
        durationMs: 21_000,
      },
      {
        id: "remove",
        label: "Remove the v1 route and client",
        status: "done",
        durationMs: 242_000,
      },
      {
        id: "verify",
        label: "Run the API test suite",
        status: "done",
        durationMs: 277_000,
      },
    ],
    files: invoiceFiles,
    checks: reviewChecks.slice(0, 2),
  },
];

const initialDurations: Record<string, number> = {
  "task-checkout": 117_000,
  "task-rate-limit": 400_000,
  "task-zod-upgrade": 840_000,
  "task-webhook-retry": 410_000,
  "task-invoice-cleanup": 540_000,
};

function isRunning(status: AgentTaskStatus) {
  return (
    status === "queued" ||
    status === "setting-up" ||
    status === "running"
  );
}

function statusLabel(status: AgentTaskStatus) {
  switch (status) {
    case "setting-up":
      return "Setting up";
    case "review":
      return "Ready for review";
    case "cancelled":
      return "Cancelled";
    case "merged":
      return "Merged";
    default:
      return status.charAt(0).toUpperCase() + status.slice(1);
  }
}

function modelMark(provider: AgentModel["provider"]) {
  if (provider === "anthropic") return <ClaudeMark size={15} />;
  if (provider === "openai") return <OpenAIMark size={15} />;
  return <GeminiMark size={15} />;
}

function completeTask(task: AgentTask): AgentTask {
  return {
    ...task,
    status: "review",
    step: "Ready for review",
    finishedAt: Date.now(),
    steps: task.steps?.map((step) => ({
      ...step,
      status: "done" as const,
    })),
    files: task.files?.length ? task.files : rateLimitFiles.slice(0, 4),
    checks: task.checks?.length ? task.checks : reviewChecks,
  };
}

function advanceSteps(task: AgentTask, nextStatus: AgentTaskStatus) {
  const steps = task.steps ?? [
    { id: "setup", label: "Prepared the workspace", status: "active" },
    { id: "edit", label: "Implementing the task", status: "pending" },
    { id: "test", label: "Running checks", status: "pending" },
  ];
  const activeIndex = steps.findIndex((step) => step.status === "active");
  const pendingIndex = steps.findIndex(
    (step, index) =>
      step.status === "pending" && (activeIndex < 0 || index > activeIndex),
  );

  if (activeIndex < 0 && pendingIndex < 0) {
    return completeTask({ ...task, steps });
  }
  if (activeIndex < 0) {
    const next = steps.map((step, index) => ({
      ...step,
      status: index === pendingIndex ? ("active" as const) : step.status,
    }));
    return {
      ...task,
      status: nextStatus,
      step: next[pendingIndex]?.label,
      steps: next,
    };
  }
  if (pendingIndex >= 0) {
    const next = steps.map((step, index) => ({
      ...step,
      status:
        index === activeIndex
          ? ("done" as const)
          : index === pendingIndex
            ? ("active" as const)
            : step.status,
    }));
    return {
      ...task,
      status: nextStatus,
      step: next[pendingIndex]?.label,
      steps: next,
    };
  }
  return completeTask({ ...task, steps });
}

function advanceTask(task: AgentTask): AgentTask {
  if (task.status === "queued") {
    const steps: AgentTaskStep[] = task.steps?.length
      ? task.steps.map((step, index) => ({
          ...step,
          status: index === 0 ? "active" : step.status,
        }))
      : [
          {
            id: "setup",
            label: "Preparing the workspace",
            status: "active",
          },
          {
            id: "read",
            label: "Reading project guidance",
            status: "pending",
          },
          {
            id: "edit",
            label: "Implementing the task",
            status: "pending",
          },
          { id: "test", label: "Running checks", status: "pending" },
        ];
    return {
      ...task,
      status: "setting-up",
      step: steps[0]?.label ?? "Preparing the workspace",
      steps,
    };
  }
  if (task.status === "setting-up") {
    return advanceSteps(task, "running");
  }
  if (task.status === "running") {
    return advanceSteps(task, "running");
  }
  return task;
}

interface ChoiceOption {
  value: string;
  label: string;
  triggerLabel?: string;
  description?: string;
  icon?: ReactNode;
}

interface ChoiceMenuProps {
  label: string;
  value: string;
  options: ChoiceOption[];
  onValueChange: (value: string) => void;
  className?: string;
}

function ChoiceMenu({
  label,
  value,
  options,
  onValueChange,
  className,
}: ChoiceMenuProps) {
  const current =
    options.find((option) => option.value === value) ?? options[0];

  return (
    <DropdownPrimitive.Root modal={false}>
      <DropdownPrimitive.Trigger asChild>
        <button
          type="button"
          className={cx(styles.choice, className)}
          aria-label={`${label}: ${current?.label ?? "Not available"}`}
          disabled={options.length === 0}
        >
          {current?.icon ? (
            <span className={styles.choiceIcon} aria-hidden="true">
              {current.icon}
            </span>
          ) : null}
          <span className={styles.choiceLabel}>
            {current?.triggerLabel ?? current?.label ?? label}
          </span>
          <ChevronDown
            className={styles.choiceChevron}
            size={14}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </button>
      </DropdownPrimitive.Trigger>
      <DropdownPrimitive.Portal>
        <DropdownPrimitive.Content
          className={styles.menu}
          sideOffset={6}
          align="start"
          collisionPadding={12}
          loop
        >
          <DropdownPrimitive.Label className={styles.menuLabel}>
            {label}
          </DropdownPrimitive.Label>
          <DropdownPrimitive.RadioGroup
            value={value}
            onValueChange={onValueChange}
          >
            {options.map((option) => (
              <DropdownPrimitive.RadioItem
                key={option.value}
                value={option.value}
                className={styles.menuItem}
              >
                {option.icon ? (
                  <span className={styles.menuIcon} aria-hidden="true">
                    {option.icon}
                  </span>
                ) : null}
                <span className={styles.menuCopy}>
                  <span>{option.label}</span>
                  {option.description ? (
                    <small>{option.description}</small>
                  ) : null}
                </span>
                <span className={styles.menuIndicator}>
                  <DropdownPrimitive.ItemIndicator>
                    <Check
                      size={15}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </DropdownPrimitive.ItemIndicator>
                </span>
              </DropdownPrimitive.RadioItem>
            ))}
          </DropdownPrimitive.RadioGroup>
        </DropdownPrimitive.Content>
      </DropdownPrimitive.Portal>
    </DropdownPrimitive.Root>
  );
}

function RollingCount({
  value,
  reduced,
}: {
  value: number;
  reduced: boolean;
}) {
  const [shown, setShown] = useState({ value, direction: 1 });
  if (shown.value !== value) {
    setShown({
      value,
      direction: value < shown.value ? -1 : 1,
    });
  }

  return (
    <span className={styles.count}>
      <span className={styles.srOnly}>{value}</span>
      <span className={styles.countTrack} aria-hidden="true">
        <AnimatePresence
          mode="popLayout"
          initial={false}
          custom={shown.direction}
        >
          <motion.span
            key={value}
            custom={shown.direction}
            initial={
              reduced
                ? { opacity: 0 }
                : { opacity: 0, y: `${shown.direction * 0.7}em` }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={
              reduced
                ? { opacity: 0 }
                : { opacity: 0, y: `${shown.direction * -0.7}em` }
            }
            transition={
              reduced
                ? { duration: 0 }
                : {
                    y: motionTokens.spring.snappy,
                    opacity: {
                      duration: motionTokens.duration.fast,
                      ease: easeStandard,
                    },
                  }
            }
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </span>
    </span>
  );
}

function TaskStatusBadge({ status }: { status: AgentTaskStatus }) {
  const tone =
    status === "review"
      ? "success"
      : status === "failed"
        ? "danger"
        : status === "setting-up" || status === "running"
          ? "accent"
          : "neutral";
  const visible =
    status === "review" ? "Ready" : statusLabel(status);
  let icon: ReactNode;
  if (status === "review") {
    icon = <CircleCheck size={14} strokeWidth={1.75} />;
  } else if (status === "merged") {
    icon = <GitMerge size={14} strokeWidth={1.75} />;
  } else if (status === "failed") {
    icon = <X size={14} strokeWidth={1.75} />;
  } else if (status === "cancelled") {
    icon = <CircleStop size={14} strokeWidth={1.75} />;
  } else if (isRunning(status)) {
    icon = <LoaderCircle size={14} strokeWidth={1.75} />;
  } else {
    icon = <Clock3 size={14} strokeWidth={1.75} />;
  }

  return (
    <span className={styles.statusBadge} data-tone={tone}>
      <span className={styles.statusIcon} aria-hidden="true">
        {icon}
      </span>
      <span>{visible}</span>
      {status === "review" ? (
        <span className={styles.srOnly}> for review</span>
      ) : null}
    </span>
  );
}

function DiffStat({
  files,
  additions,
  deletions,
}: {
  files: AgentTaskFile[];
  additions: number;
  deletions: number;
}) {
  if (!files.length) return null;
  const total = Math.max(1, additions + deletions);
  return (
    <>
      <span
        className={styles.srOnly}
      >
        {additions} lines added, {deletions} lines removed
      </span>
      <span
        className={styles.diffStat}
        aria-hidden="true"
      >
        <span className={styles.additions} aria-hidden="true">
          +{additions}
        </span>
        <span className={styles.deletions} aria-hidden="true">
          −{deletions}
        </span>
      </span>
      <span className={styles.diffBar} aria-hidden="true">
        <span
          className={styles.diffAdded}
          style={{ flexGrow: additions / total }}
        />
        <span
          className={styles.diffDeleted}
          style={{ flexGrow: deletions / total }}
        />
      </span>
      <span className={styles.fileCount}>
        {files.length} {files.length === 1 ? "file" : "files"}
      </span>
    </>
  );
}

function splitPath(path: string) {
  const index = path.lastIndexOf("/");
  if (index < 0) return { directory: "", name: path };
  return {
    directory: path.slice(0, index + 1),
    name: path.slice(index + 1),
  };
}

export const AgentTasks = forwardRef<HTMLDivElement, AgentTasksProps>(
  function AgentTasks(
    {
      tasks: controlledTasks,
      repositories = sampleRepositories,
      models = sampleModels,
      onStart,
      onCreatePullRequest,
      onCancel,
      onRetry,
      onArchive,
      onRestoreArchived,
      defaultFilter = "all",
      loading = false,
      className,
      ...props
    },
    ref,
  ) {
    const controlled = controlledTasks !== undefined;
    const baseId = useId().replace(/:/g, "");
    const reduced = useReducedMotion() ?? false;
    const [localTasks, setLocalTasks] = useState(sampleTasks);
    const [filter, setFilter] =
      useState<AgentTaskFilter>(defaultFilter);
    const [prompt, setPrompt] = useState("");
    const [repo, setRepo] = useState(repositories[0]?.name ?? "");
    const [branch, setBranch] = useState(
      repositories[0]?.defaultBranch ?? "main",
    );
    const [model, setModel] = useState(models[0]?.id ?? "");
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    const [starting, setStarting] = useState(false);
    const [pending, setPending] = useState<
      Record<string, "cancel" | "retry" | "create-pr" | "archive">
    >({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [formError, setFormError] = useState("");
    const [pullRequests, setPullRequests] = useState<
      Record<string, AgentTaskPullRequest>
    >({});
    const [hidden, setHidden] = useState<Set<string>>(new Set());
    const [undoTask, setUndoTask] = useState<AgentTask | null>(null);
    const [undoError, setUndoError] = useState("");
    const [restoring, setRestoring] = useState(false);
    const [announcement, setAnnouncement] = useState("");
    const [freshTask, setFreshTask] = useState<string | null>(null);
    const [focusTarget, setFocusTarget] = useState<FocusTarget | null>(null);
    const [demoDurations, setDemoDurations] = useState(initialDurations);
    const sequence = useRef(1);
    const nextPullRequest = useRef(482);
    const rootRef = useRef<HTMLDivElement | null>(null);
    const setRootRef = useCallback(
      (node: HTMLDivElement | null) => {
        rootRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    const tasks = controlledTasks ?? localTasks;
    const visibleTasks = tasks.filter((task) => !hidden.has(task.id));
    const anyRunning = tasks.some((task) => isRunning(task.status));
    const liveNow = useLiveTime(controlled && anyRunning, 1000);
    const currentRepo =
      repositories.find((item) => item.name === repo) ??
      repositories[0];
    const currentModel =
      models.find((item) => item.id === model) ?? models[0];

    useEffect(() => {
      const markPointer = () => {
        rootRef.current?.setAttribute("data-pointer-input", "");
      };
      const markKeyboard = () => {
        rootRef.current?.removeAttribute("data-pointer-input");
      };
      window.addEventListener("pointerdown", markPointer, true);
      window.addEventListener("keydown", markKeyboard, true);
      return () => {
        window.removeEventListener("pointerdown", markPointer, true);
        window.removeEventListener("keydown", markKeyboard, true);
      };
    }, []);

    useEffect(() => {
      const next = repositories.find((item) => item.name === repo) ??
        repositories[0];
      if (!next) return;
      if (next.name !== repo) {
        setRepo(next.name);
        setBranch(next.defaultBranch);
        return;
      }
      if (!next.branches.includes(branch)) setBranch(next.defaultBranch);
    }, [branch, repositories, repo]);

    useEffect(() => {
      if (currentModel) setModel(currentModel.id);
    }, [currentModel]);

    useEffect(() => {
      if (!undoTask) return;
      const timer = window.setTimeout(() => {
        setUndoTask(null);
        setUndoError("");
      }, 6000);
      return () => window.clearTimeout(timer);
    }, [undoTask]);

    useEffect(() => {
      if (!freshTask) return;
      const timer = window.setTimeout(() => setFreshTask(null), 900);
      return () => window.clearTimeout(timer);
    }, [freshTask]);

    useEffect(() => {
      if (controlled || !anyRunning) return;
      let ticks = 0;
      const timer = window.setInterval(() => {
        setDemoDurations((durations) => {
          const next = { ...durations };
          for (const task of tasks) {
            if (isRunning(task.status)) {
              next[task.id] = (next[task.id] ?? 0) + 1000;
            }
          }
          return next;
        });
        ticks += 1;
        if (ticks % 6 !== 0) return;
        setLocalTasks((items) => {
          const index = items.findIndex((task) =>
            isRunning(task.status),
          );
          if (index < 0) return items;
          const next = [...items];
          next[index] = advanceTask(items[index] as AgentTask);
          return next;
        });
      }, 1000);
      return () => window.clearInterval(timer);
    }, [controlled, anyRunning, tasks]);

    useEffect(() => {
      if (!focusTarget || !rootRef.current) return;
      const root = rootRef.current;
      let target: HTMLElement | null = null;
      if (focusTarget.action === "undo") {
        target = root.querySelector<HTMLElement>('[data-action="undo"]');
      } else {
        const taskRoot = Array.from(
          root.querySelectorAll<HTMLElement>("[data-task-id]"),
        ).find((node) => node.dataset.taskId === focusTarget.taskId);
        target = taskRoot?.querySelector<HTMLElement>(
          focusTarget.action === "toggle"
            ? "[data-task-toggle]"
            : `[data-action="${focusTarget.action}"]`,
        ) ?? null;
      }
      if (!target) return;
      target.focus({ preventScroll: true });
      setFocusTarget(null);
    }, [filter, focusTarget, hidden, loading, tasks, undoTask]);

    const counts = useMemo(
      () => ({
        all: visibleTasks.length,
        running: visibleTasks.filter((task) =>
          isRunning(task.status),
        ).length,
        review: visibleTasks.filter((task) => task.status === "review")
          .length,
        merged: visibleTasks.filter((task) => task.status === "merged")
          .length,
      }),
      [visibleTasks],
    );

    const shownTasks = visibleTasks.filter((task) => {
      if (filter === "all") return true;
      if (filter === "running") return isRunning(task.status);
      return task.status === filter;
    });

    function elapsedFor(task: AgentTask) {
      if (!controlled) {
        return demoDurations[task.id] ?? 0;
      }
      const end = task.finishedAt ?? liveNow ?? task.startedAt;
      return Math.max(0, end - task.startedAt);
    }

    function clearError(taskId: string) {
      setErrors((current) => {
        const next = { ...current };
        delete next[taskId];
        return next;
      });
    }

    function updateLocal(task: AgentTask) {
      setLocalTasks((items) =>
        items.map((item) => (item.id === task.id ? task : item)),
      );
    }

    async function startTask(event?: FormEvent) {
      event?.preventDefault();
      const value = prompt.trim();
      if (!value || !repo || !branch || !model) {
        setFormError(
          "Describe the task and choose a repository, branch, and model.",
        );
        return;
      }
      setStarting(true);
      setFormError("");
      try {
        await onStart?.({ prompt: value, repo, branch, model });
        if (!controlled) {
          sequence.current += 1;
          const task: AgentTask = {
            id: `task-local-${sequence.current}`,
            title: value,
            repo,
            branch,
            baseBranch: currentRepo?.defaultBranch,
            model,
            status: "queued",
            startedAt: Date.now(),
            step: "Waiting for a runner",
          };
          setLocalTasks((items) => [task, ...items]);
          setDemoDurations((durations) => ({
            ...durations,
            [task.id]: 0,
          }));
          setFreshTask(task.id);
        }
        setPrompt("");
        setFilter("all");
        setAnnouncement(
          controlled
            ? "Task submitted"
            : "Task started and added to the queue",
        );
      } catch (caught) {
        setFormError(
          errorMessage(
            caught,
            "The task could not start. Your draft is still here.",
          ),
        );
      } finally {
        setStarting(false);
      }
    }

    function onComposerKeyDown(
      event: KeyboardEvent<HTMLTextAreaElement>,
    ) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key === "Enter" &&
        !event.nativeEvent.isComposing
      ) {
        event.preventDefault();
        void startTask();
      }
    }

    async function runTaskAction(
      task: AgentTask,
      pendingKey: "cancel" | "retry" | "archive",
      action: (() => void | Promise<void>) | undefined,
      fallback: () => void,
      successMessage: string,
    ) {
      setPending((current) => ({
        ...current,
        [task.id]: pendingKey,
      }));
      clearError(task.id);
      try {
        await action?.();
        fallback();
        setAnnouncement(successMessage);
        return true;
      } catch (caught) {
        setErrors((current) => ({
          ...current,
          [task.id]: errorMessage(caught, "That action failed. Try again."),
        }));
        return false;
      } finally {
        setPending((current) => {
          const next = { ...current };
          delete next[task.id];
          return next;
        });
      }
    }

    async function createPullRequest(task: AgentTask) {
      setPending((current) => ({
        ...current,
        [task.id]: "create-pr",
      }));
      clearError(task.id);
      try {
        const result = onCreatePullRequest
          ? await onCreatePullRequest(task)
          : {
              number: nextPullRequest.current++,
              state: "open" as const,
            };
        setPullRequests((current) => ({
          ...current,
          [task.id]: result,
        }));
        setAnnouncement(`Pull request #${result.number} opened`);
        setFocusTarget({ taskId: task.id, action: "toggle" });
      } catch (caught) {
        setErrors((current) => ({
          ...current,
          [task.id]: errorMessage(
            caught,
            "The pull request could not be created. Try again.",
          ),
        }));
      } finally {
        setPending((current) => {
          const next = { ...current };
          delete next[task.id];
          return next;
        });
      }
    }

    async function cancelTask(task: AgentTask) {
      const completed = await runTaskAction(
        task,
        "cancel",
        () => onCancel?.(task),
        () => {
          if (controlled) return;
          updateLocal({
            ...task,
            status: "cancelled",
            finishedAt: Date.now(),
            step: "Cancelled by you",
          });
        },
        "Task cancelled",
      );
      if (completed) {
        setFocusTarget({ taskId: task.id, action: "retry" });
      }
    }

    async function retryTask(task: AgentTask) {
      const completed = await runTaskAction(
        task,
        "retry",
        () => onRetry?.(task),
        () => {
          if (controlled) return;
          updateLocal({
            ...task,
            status: "queued",
            startedAt: Date.now(),
            finishedAt: undefined,
            error: undefined,
            step: "Waiting for a runner",
            steps: undefined,
          });
          setDemoDurations((durations) => ({
            ...durations,
            [task.id]: 0,
          }));
        },
        "Task restarted",
      );
      if (completed) {
        setFocusTarget({ taskId: task.id, action: "cancel" });
      }
    }

    async function archiveTask(task: AgentTask) {
      const index = shownTasks.findIndex((item) => item.id === task.id);
      const remaining = shownTasks.filter((item) => item.id !== task.id);
      const neighbor = remaining[Math.min(index, remaining.length - 1)];
      const completed = await runTaskAction(
        task,
        "archive",
        () => onArchive?.(task),
        () => {
          setHidden((current) => new Set(current).add(task.id));
          setUndoTask(task);
          setUndoError("");
          if (!controlled) {
            setLocalTasks((items) =>
              items.filter((item) => item.id !== task.id),
            );
          }
        },
        "Task archived",
      );
      if (!completed) return;
      setFocusTarget(
        neighbor
          ? { taskId: neighbor.id, action: "toggle" }
          : { action: "undo" },
      );
    }

    async function restoreArchived() {
      if (!undoTask || restoring) return;
      const task = undoTask;
      setRestoring(true);
      setUndoError("");
      try {
        await onRestoreArchived?.(task);
        setHidden((current) => {
          const next = new Set(current);
          next.delete(task.id);
          return next;
        });
        if (!controlled) {
          setLocalTasks((items) =>
            items.some((item) => item.id === task.id)
              ? items
              : [task, ...items],
          );
        }
        setUndoTask(null);
        setAnnouncement("Task restored");
        setFocusTarget({ taskId: task.id, action: "toggle" });
      } catch (caught) {
        setUndoError(
          errorMessage(caught, "The task could not be restored. Try again."),
        );
      } finally {
        setRestoring(false);
      }
    }

    function taskActionPhase(task: AgentTask, pr?: AgentTaskPullRequest) {
      if (isRunning(task.status)) return "cancel";
      if (task.status === "failed" || task.status === "cancelled") {
        return "retry";
      }
      if (task.status === "review") return pr ? "pr" : "create";
      if (task.status === "merged") return "archive";
      return "none";
    }

    function renderTaskActions(
      task: AgentTask,
      pr: AgentTaskPullRequest | undefined,
    ) {
      const phase = taskActionPhase(task, pr);
      const busy = pending[task.id];
      const canArchive =
        task.status === "review" ||
        task.status === "merged" ||
        task.status === "failed" ||
        task.status === "cancelled";
      const prLabel = pr
        ? pr.state === "merged" || pr.state === "closed"
          ? `PR #${pr.number}`
          : `PR #${pr.number} open`
        : "";
      const prContent = pr ? (
        <>
          <GitHubMark size={15} />
          <span>{prLabel}</span>
        </>
      ) : null;

      return (
        <motion.div
          layout
          className={styles.actionSlot}
          transition={
            reduced ? { duration: 0 } : motionTokens.spring.smooth
          }
          aria-busy={busy ? true : undefined}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={phase}
              className={styles.actionGroup}
              initial={
                reduced ? { opacity: 0 } : { opacity: 0, x: 5 }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                reduced
                  ? { opacity: 0, transition: { duration: 0 } }
                  : {
                      opacity: 0,
                      x: -4,
                      transition: {
                        duration: motionTokens.duration.instant,
                        ease: easeExit,
                      },
                    }
              }
              transition={{
                duration: reduced
                  ? 0
                  : motionTokens.duration.standard,
                ease: easeEnter,
              }}
            >
              {isRunning(task.status) ? (
                <button
                  type="button"
                  className={styles.secondaryButton}
                  data-action="cancel"
                  disabled={Boolean(busy)}
                  onClick={() => void cancelTask(task)}
                >
                  {busy === "cancel" ? (
                    <LoaderCircle
                      className={styles.spin}
                      size={15}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : (
                    <Square
                      size={13}
                      strokeWidth={1.75}
                      fill="currentColor"
                      aria-hidden="true"
                    />
                  )}
                  {busy === "cancel" ? "Cancelling" : "Cancel"}
                </button>
              ) : null}

              {task.status === "failed" ||
              task.status === "cancelled" ? (
                <button
                  type="button"
                  className={styles.secondaryButton}
                  data-action="retry"
                  disabled={Boolean(busy)}
                  onClick={() => void retryTask(task)}
                >
                  {busy === "retry" ? (
                    <LoaderCircle
                      className={styles.spin}
                      size={15}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : (
                    <RotateCcw
                      size={15}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  )}
                  {busy === "retry" ? "Retrying" : "Retry"}
                </button>
              ) : null}

              {task.status === "review" && pr ? (
                pr.url ? (
                  <a
                    className={styles.prLink}
                    data-action="pr"
                    href={pr.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${prLabel}. Open pull request`}
                  >
                    {prContent}
                  </a>
                ) : (
                  <span className={styles.prLink} data-action="pr">
                    {prContent}
                  </span>
                )
              ) : null}

              {task.status === "review" && !pr ? (
                <button
                  type="button"
                  className={styles.primaryButton}
                  data-action="create"
                  disabled={Boolean(busy)}
                  onClick={() => void createPullRequest(task)}
                >
                  {busy === "create-pr" ? (
                    <LoaderCircle
                      className={styles.spin}
                      size={15}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : errors[task.id] ? (
                    <RotateCcw
                      size={15}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : (
                    <GitPullRequest
                      size={15}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  )}
                  {busy === "create-pr"
                    ? "Creating pull request"
                    : errors[task.id]
                      ? "Try again"
                      : "Create pull request"}
                </button>
              ) : null}

              {canArchive ? (
                <Tooltip content="Archive task">
                  <button
                    type="button"
                    className={styles.iconButton}
                    data-action="archive"
                    aria-label={`Archive ${task.title}`}
                    disabled={Boolean(busy)}
                    onClick={() => void archiveTask(task)}
                  >
                    {busy === "archive" ? (
                      <LoaderCircle
                        className={styles.spin}
                        size={16}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    ) : (
                      <Archive
                        size={16}
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </Tooltip>
              ) : null}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      );
    }

    const filterOptions = [
      {
        value: "all",
        label: "All",
        accessory: (
          <RollingCount value={counts.all} reduced={reduced} />
        ),
      },
      {
        value: "running",
        label: "Running",
        accessory: (
          <RollingCount value={counts.running} reduced={reduced} />
        ),
      },
      {
        value: "review",
        label: "Review",
        accessory: (
          <RollingCount value={counts.review} reduced={reduced} />
        ),
      },
      {
        value: "merged",
        label: "Merged",
        accessory: (
          <RollingCount value={counts.merged} reduced={reduced} />
        ),
      },
    ];

    const repositoryOptions: ChoiceOption[] = repositories.map(
      (repository) => ({
        value: repository.name,
        label: repository.name,
        icon: <GitHubMark size={15} />,
      }),
    );
    const branchOptions: ChoiceOption[] = (
      currentRepo?.branches ?? (branch ? [branch] : [])
    ).map((item) => ({
      value: item,
      label: item,
      icon: <GitBranch size={15} strokeWidth={1.75} />,
    }));
    const modelOptions: ChoiceOption[] = models.map((item) => ({
      value: item.id,
      label: item.name,
      triggerLabel: item.short,
      description:
        item.provider === "anthropic"
          ? "Anthropic"
          : item.provider === "openai"
            ? "OpenAI"
            : "Google",
      icon: (
        <span data-provider={item.provider} className={styles.providerMark}>
          {modelMark(item.provider)}
        </span>
      ),
    }));

    return (
      <section
        {...props}
        ref={setRootRef}
        className={cx(styles.root, className)}
        aria-label="Background agent tasks"
        aria-busy={loading || undefined}
      >
        <form className={styles.composer} onSubmit={startTask}>
          <label className={styles.srOnly} htmlFor={`${baseId}-prompt`}>
            Describe a task
          </label>
          <textarea
            id={`${baseId}-prompt`}
            className={styles.prompt}
            value={prompt}
            placeholder="Describe a task"
            rows={1}
            aria-invalid={formError ? true : undefined}
            aria-describedby={
              formError ? `${baseId}-form-error` : undefined
            }
            onChange={(event) => {
              setPrompt(event.target.value);
              if (formError) setFormError("");
            }}
            onKeyDown={onComposerKeyDown}
          />
          <div className={styles.composerBar}>
            <div className={styles.choices}>
              <ChoiceMenu
                label="Repository"
                value={currentRepo?.name ?? repo}
                options={repositoryOptions}
                onValueChange={(value) => {
                  const nextRepo = repositories.find(
                    (item) => item.name === value,
                  );
                  setRepo(value);
                  setBranch(nextRepo?.defaultBranch ?? "main");
                }}
              />
              <ChoiceMenu
                label="Branch"
                value={
                  currentRepo?.branches.includes(branch)
                    ? branch
                    : currentRepo?.defaultBranch ?? branch
                }
                options={branchOptions}
                onValueChange={setBranch}
              />
              <ChoiceMenu
                label="Model"
                value={currentModel?.id ?? model}
                options={modelOptions}
                onValueChange={setModel}
              />
            </div>
            <div className={styles.startGroup}>
              <span className={styles.shortcut}>
                <Kbd keys="mod+enter" size="sm" />
              </span>
              <button
                type="submit"
                className={styles.startButton}
                disabled={starting || !prompt.trim()}
                aria-busy={starting || undefined}
              >
                {starting ? (
                  <LoaderCircle
                    className={styles.spin}
                    size={15}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                ) : null}
                {starting ? "Starting" : "Start"}
              </button>
            </div>
          </div>
          <AnimatePresence initial={false}>
            {formError ? (
              <motion.div
                key="form-error"
                className={styles.messageSlot}
                initial={reduced ? false : { height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{
                  height: 0,
                  opacity: 0,
                  transition: {
                    duration: reduced ? 0 : motionTokens.duration.instant,
                  },
                }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : {
                        height: motionTokens.spring.smooth,
                        opacity: {
                          duration: motionTokens.duration.fast,
                          ease: easeStandard,
                        },
                      }
                }
              >
                <p
                  id={`${baseId}-form-error`}
                  className={styles.formError}
                  role="alert"
                >
                  <CircleAlert
                    size={14}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  {formError}
                </p>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </form>

        <div className={styles.filterBar}>
          <SegmentedControl
            options={filterOptions}
            value={filter}
            onValueChange={(value) =>
              setFilter(value as AgentTaskFilter)
            }
            label="Task filters"
          />
        </div>

        {loading ? (
          <div
            className={styles.skeletonList}
            role="status"
            aria-label="Loading tasks"
          >
            {[0, 1, 2].map((item) => (
              <div className={styles.skeletonRow} key={item}>
                <span className={styles.skeletonTitle} />
                <span className={styles.skeletonMeta} />
                <span className={styles.skeletonResult} />
              </div>
            ))}
          </div>
        ) : shownTasks.length === 0 ? (
          <div className={styles.empty}>
            <Clock3 size={20} strokeWidth={1.75} aria-hidden="true" />
            <strong>No tasks here</strong>
            <p>Start a task above or choose another filter.</p>
          </div>
        ) : (
          <ol className={styles.taskList}>
            <AnimatePresence initial={false}>
              {shownTasks.map((task) => {
                const pr = task.pullRequest ?? pullRequests[task.id];
                const open = Boolean(expanded[task.id]);
                const busy = pending[task.id];
                const elapsed = elapsedFor(task);
                const spokenElapsed = formatDuration(elapsed);
                const taskFiles = task.files ?? [];
                const additions = taskFiles.reduce(
                  (sum, file) => sum + file.additions,
                  0,
                );
                const deletions = taskFiles.reduce(
                  (sum, file) => sum + file.deletions,
                  0,
                );
                const checks = task.checks ?? [];
                const failedCheck = checks.some(
                  (check) => check.status === "failed",
                );
                const pendingCheck = checks.some(
                  (check) => check.status === "pending",
                );
                const checkText = failedCheck
                  ? "Checks failed"
                  : pendingCheck
                    ? "Checks running"
                    : "Checks passed";
                const taskSlug = task.id.replace(
                  /[^a-zA-Z0-9_-]/g,
                  "-",
                );
                const titleId = `${baseId}-${taskSlug}-title`;
                const detailsId = `${baseId}-${taskSlug}-details`;
                const isFresh = freshTask === task.id;
                const liveText =
                  task.step ??
                  (task.status === "queued"
                    ? "Waiting for a runner"
                    : statusLabel(task.status));

                return (
                  <motion.li
                    key={task.id}
                    layout
                    className={styles.task}
                    data-task-id={task.id}
                    data-status={task.status}
                    data-open={open || undefined}
                    data-fresh={isFresh || undefined}
                    aria-labelledby={titleId}
                    aria-busy={busy ? true : undefined}
                    initial={
                      isFresh && !reduced
                        ? { height: 0, opacity: 0 }
                        : false
                    }
                    animate={{ height: "auto", opacity: 1 }}
                    exit={
                      reduced
                        ? {
                            opacity: 0,
                            transition: { duration: 0 },
                          }
                        : {
                            height: 0,
                            opacity: 0,
                            transition: {
                              height: motionTokens.spring.smooth,
                              opacity: {
                                duration: motionTokens.duration.instant,
                                ease: easeExit,
                              },
                            },
                          }
                    }
                    transition={
                      reduced
                        ? { duration: 0 }
                        : {
                            layout: motionTokens.spring.smooth,
                            height: motionTokens.spring.smooth,
                            opacity: {
                              duration: motionTokens.duration.fast,
                              ease: easeStandard,
                            },
                          }
                    }
                  >
                    <div className={styles.taskContent}>
                      <div className={styles.taskBody}>
                        <h3 className={styles.titleHeading}>
                          <button
                            type="button"
                            className={styles.titleToggle}
                            data-task-toggle
                            aria-expanded={open}
                            aria-controls={detailsId}
                            aria-label={`${task.title}. ${statusLabel(task.status)}. ${open ? "Hide details" : "Show details"}`}
                            onClick={() =>
                              setExpanded((current) => ({
                                ...current,
                                [task.id]: !current[task.id],
                              }))
                            }
                          >
                            <span
                              id={titleId}
                              className={styles.taskTitle}
                            >
                              {task.title}
                            </span>
                            <span
                              className={styles.elapsed}
                              aria-hidden="true"
                            >
                              {formatDuration(elapsed, true)}
                            </span>
                            <ChevronDown
                              className={styles.taskChevron}
                              size={16}
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          </button>
                        </h3>
                        <span className={styles.srOnly}>
                          {statusLabel(task.status)} for{" "}
                          {spokenElapsed}.
                        </span>
                        <div className={styles.meta}>
                          <span className={styles.metaItem}>
                            <GitHubMark
                              size={14}
                              className={styles.metaIcon}
                            />
                            <span>{task.repo}</span>
                          </span>
                          <span
                            className={cx(
                              styles.metaItem,
                              styles.branch,
                            )}
                          >
                            <GitBranch
                              className={styles.metaIcon}
                              size={14}
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                            <span>{task.branch}</span>
                          </span>
                          {(() => {
                            const taskModel = models.find(
                              (item) => item.id === task.model,
                            );
                            if (!taskModel) {
                              return (
                                <span className={styles.metaItem}>
                                  {task.model}
                                </span>
                              );
                            }
                            return (
                              <span className={styles.metaItem}>
                                <span
                                  className={styles.modelMark}
                                  data-provider={taskModel.provider}
                                  aria-hidden="true"
                                >
                                  {modelMark(taskModel.provider)}
                                </span>
                                <span>{taskModel.short}</span>
                              </span>
                            );
                          })()}
                        </div>

                        <div className={styles.summaryRow}>
                          <div className={styles.facts}>
                            {isRunning(task.status) ? (
                              <span className={styles.liveStatus}>
                                {task.status === "queued" ? (
                                  <Clock3
                                    size={14}
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <LoaderCircle
                                    className={styles.spin}
                                    size={14}
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                  />
                                )}
                                {task.status === "running" ||
                                task.status === "setting-up" ? (
                                  <TextShimmer active>
                                    {liveText}
                                  </TextShimmer>
                                ) : (
                                  <span>{liveText}</span>
                                )}
                              </span>
                            ) : (
                              <>
                                <TaskStatusBadge status={task.status} />
                                {task.status === "failed" ||
                                task.status === "cancelled" ? (
                                  <span className={styles.reason}>
                                    {task.error ?? task.step}
                                  </span>
                                ) : null}
                              </>
                            )}

                            {task.status === "review" ||
                            task.status === "merged" ? (
                              <>
                                <DiffStat
                                  files={taskFiles}
                                  additions={additions}
                                  deletions={deletions}
                                />
                                {checks.length ? (
                                  <span
                                    className={styles.checks}
                                    data-tone={
                                      failedCheck
                                        ? "danger"
                                        : pendingCheck
                                          ? "pending"
                                          : "success"
                                    }
                                  >
                                    {failedCheck ? (
                                      <CircleAlert
                                        size={15}
                                        strokeWidth={1.75}
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <CircleCheck
                                        size={15}
                                        strokeWidth={1.75}
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span>{checkText}</span>
                                  </span>
                                ) : null}
                              </>
                            ) : null}
                          </div>
                          {renderTaskActions(task, pr)}
                        </div>

                        {errors[task.id] ? (
                          <p className={styles.taskError} role="alert">
                            <CircleAlert
                              size={14}
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                            {errors[task.id]}
                          </p>
                        ) : null}
                      </div>

                      <motion.div
                        id={detailsId}
                        className={styles.details}
                        inert={!open}
                        aria-hidden={open ? undefined : true}
                        initial={false}
                        animate={
                          open
                            ? { height: "auto", opacity: 1 }
                            : { height: 0, opacity: 0 }
                        }
                        transition={
                          reduced
                            ? { duration: 0 }
                            : {
                                height: motionTokens.spring.smooth,
                                opacity: {
                                  duration: open
                                    ? motionTokens.duration.fast
                                    : motionTokens.duration.instant,
                                  ease: open ? easeStandard : easeExit,
                                },
                              }
                        }
                      >
                        <div className={styles.detailsContent}>
                          <section
                            aria-labelledby={`${detailsId}-steps`}
                          >
                            <h4 id={`${detailsId}-steps`}>Steps</h4>
                            {task.steps?.length ? (
                              <ol className={styles.steps}>
                                {task.steps.map((step) => (
                                  <li
                                    key={step.id}
                                    data-status={step.status}
                                  >
                                    <span
                                      className={styles.stepMark}
                                      aria-hidden="true"
                                    >
                                      {step.status === "done" ? (
                                        <Check
                                          size={14}
                                          strokeWidth={1.75}
                                        />
                                      ) : step.status === "active" ? (
                                        <LoaderCircle
                                          className={styles.spin}
                                          size={14}
                                          strokeWidth={1.75}
                                        />
                                      ) : step.status === "failed" ? (
                                        <X
                                          size={14}
                                          strokeWidth={1.75}
                                        />
                                      ) : (
                                        <span
                                          className={styles.pendingDot}
                                        />
                                      )}
                                    </span>
                                    <span className={styles.stepCopy}>
                                      <span className={styles.srOnly}>
                                        {step.status === "done"
                                          ? "Done: "
                                          : step.status === "active"
                                            ? "In progress: "
                                            : step.status === "failed"
                                              ? "Failed: "
                                              : "Pending: "}
                                      </span>
                                      {step.status === "active" ? (
                                        <TextShimmer active>
                                          {step.label}
                                        </TextShimmer>
                                      ) : (
                                        <span>{step.label}</span>
                                      )}
                                    </span>
                                    {step.durationMs ? (
                                      <small>
                                        {formatDuration(
                                          step.durationMs,
                                          true,
                                        )}
                                      </small>
                                    ) : null}
                                  </li>
                                ))}
                              </ol>
                            ) : (
                              <p className={styles.detailEmpty}>
                                Steps will appear as the agent works.
                              </p>
                            )}
                          </section>

                          <section
                            aria-labelledby={`${detailsId}-files`}
                          >
                            <h4 id={`${detailsId}-files`}>
                              Changed files
                            </h4>
                            {taskFiles.length ? (
                              <ul className={styles.files}>
                                {taskFiles.map((file) => {
                                  const split = splitPath(file.path);
                                  return (
                                    <li key={file.path}>
                                      <code
                                        className={styles.filePath}
                                        title={file.path}
                                      >
                                        <span
                                          className={
                                            styles.fileDirectory
                                          }
                                        >
                                          {split.directory}
                                        </span>
                                        <span>{split.name}</span>
                                      </code>
                                      <span
                                        className={styles.fileAdditions}
                                      >
                                        <span
                                          className={styles.srOnly}
                                        >
                                          Added{" "}
                                        </span>
                                        +{file.additions}
                                      </span>
                                      <span
                                        className={styles.fileDeletions}
                                      >
                                        <span
                                          className={styles.srOnly}
                                        >
                                          Removed{" "}
                                        </span>
                                        −{file.deletions}
                                      </span>
                                    </li>
                                  );
                                })}
                              </ul>
                            ) : (
                              <p className={styles.detailEmpty}>
                                Files will appear as the agent edits the
                                branch.
                              </p>
                            )}

                            {checks.length ? (
                              <ul className={styles.checkList}>
                                {checks.map((check) => (
                                  <li
                                    key={check.name}
                                    data-status={check.status}
                                  >
                                    {check.status === "passed" ? (
                                      <Check
                                        size={14}
                                        strokeWidth={1.75}
                                        aria-hidden="true"
                                      />
                                    ) : check.status === "failed" ? (
                                      <X
                                        size={14}
                                        strokeWidth={1.75}
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <Clock3
                                        size={14}
                                        strokeWidth={1.75}
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span>
                                      <span className={styles.srOnly}>
                                        {check.status === "passed"
                                          ? "Passed: "
                                          : check.status === "failed"
                                            ? "Failed: "
                                            : "Pending: "}
                                      </span>
                                      {check.name}
                                    </span>
                                    {check.detail ? (
                                      <small>{check.detail}</small>
                                    ) : null}
                                  </li>
                                ))}
                              </ul>
                            ) : null}
                          </section>
                        </div>
                      </motion.div>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ol>
        )}

        <AnimatePresence initial={false}>
          {undoTask ? (
            <motion.div
              key={undoTask.id}
              className={styles.undoWrap}
              initial={reduced ? false : { height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{
                height: 0,
                opacity: 0,
                transition: {
                  duration: reduced ? 0 : motionTokens.duration.instant,
                },
              }}
              transition={
                reduced
                  ? { duration: 0 }
                  : {
                      height: motionTokens.spring.smooth,
                      opacity: {
                        duration: motionTokens.duration.fast,
                        ease: easeStandard,
                      },
                    }
              }
            >
              <div className={styles.undo}>
                <span className={styles.undoCopy}>
                  <Archive
                    size={15}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Archived “{undoTask.title}”</span>
                </span>
                <button
                  type="button"
                  className={styles.undoButton}
                  data-action="undo"
                  disabled={restoring}
                  onClick={() => void restoreArchived()}
                >
                  {restoring ? (
                    <LoaderCircle
                      className={styles.spin}
                      size={15}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : (
                    <Undo2
                      size={15}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  )}
                  {restoring ? "Restoring" : "Undo"}
                </button>
                {undoError ? (
                  <p className={styles.undoError} role="alert">
                    {undoError}
                  </p>
                ) : null}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <span
          className={styles.srOnly}
          role="status"
          aria-live="polite"
        >
          {announcement}
        </span>
      </section>
    );
  },
);
