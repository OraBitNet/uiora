"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ComponentType,
  type HTMLAttributes,
  type ReactNode,
  type SVGProps,
} from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  ArrowUpRight,
  Check,
  FilePen,
  FileSearch,
  FlaskConical,
  Pause,
  Play,
  RotateCcw,
  Search,
  Square,
  Terminal,
  X,
} from "lucide-react";
import { cx } from "../../lib/cx";
import {
  errorMessage,
  formatClockDuration,
  formatDuration,
  toTimestamp,
  useElapsedMs,
  useLiveTime,
} from "../../lib/agent-runtime";
import { motionTokens } from "../../lib/motion-tokens";
import { TextShimmer } from "../../text-shimmer/text-shimmer";
import styles from "./agent-status.module.css";

export type AgentStatusState =
  | "idle"
  | "working"
  | "needs-input"
  | "paused"
  | "done"
  | "failed"
  | "stopped";

export type AgentStatusStepState =
  | "pending"
  | "active"
  | "waiting"
  | "done"
  | "failed"
  | "skipped";

export interface AgentStatusIconProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

export type AgentStatusIcon = ComponentType<AgentStatusIconProps>;

export interface AgentStatusStep {
  id: string;
  label: string;
  icon?: AgentStatusIcon;
  status: AgentStatusStepState;
  startedAt?: number | Date;
  durationMs?: number;
}

export interface AgentStatusActivity {
  label: string;
  icon?: AgentStatusIcon;
  progress?: { value: number; total: number };
}

export interface AgentStatusIdentity {
  name: string;
  mark?: ReactNode;
}

export interface AgentStatusProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onChange"> {
  /** The current run state. Omit it to use the built-in local controls. */
  status?: AgentStatusState;
  activity?: AgentStatusActivity;
  steps?: AgentStatusStep[];
  startedAt?: number | Date;
  endedAt?: number | Date;
  agent?: AgentStatusIdentity;
  onPause?: () => void | Promise<void>;
  onResume?: () => void | Promise<void>;
  onStop?: () => void | Promise<void>;
  onApprove?: () => void | Promise<void>;
  onDeny?: () => void | Promise<void>;
  onRetry?: () => void | Promise<void>;
  onOpenRun?: () => void | Promise<void>;
  settleAfter?: number | null;
  align?: "start" | "center" | "end";
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  maxSteps?: number;
  notice?: string;
  loading?: boolean;
}

const statusHeight = 40;
const panelWidth = 384;
const compactWidth = 400;

const sampleSteps: AgentStatusStep[] = [
  {
    id: "read",
    label: "Read 12 files",
    icon: FileSearch,
    status: "done",
    durationMs: 1400,
  },
  {
    id: "search",
    label: "Found 4 call sites",
    icon: Search,
    status: "done",
    durationMs: 1700,
  },
  {
    id: "edit",
    label: "Edited src/billing/invoice.ts",
    icon: FilePen,
    status: "done",
    durationMs: 2500,
  },
  {
    id: "tests",
    label: "Running tests",
    icon: FlaskConical,
    status: "active",
    durationMs: 3300,
  },
  {
    id: "push",
    label: "Push the branch",
    icon: Terminal,
    status: "pending",
  },
];

const sampleActivity: AgentStatusActivity = {
  label: "Running tests",
  icon: FlaskConical,
  progress: { value: 8, total: 12 },
};

function activityForStatus(
  status: AgentStatusState,
  activity: AgentStatusActivity | undefined,
): AgentStatusActivity {
  if (status === "idle") return { label: "Ready" } satisfies AgentStatusActivity;
  if (status === "paused") {
    return {
      label: "Paused",
      icon: Pause,
    } satisfies AgentStatusActivity;
  }
  if (activity) return activity;
  switch (status) {
    case "needs-input":
      return { label: "Needs approval" } satisfies AgentStatusActivity;
    case "done":
      return { label: "Complete" } satisfies AgentStatusActivity;
    case "failed":
      return { label: "Run failed" } satisfies AgentStatusActivity;
    case "stopped":
      return { label: "Stopped" } satisfies AgentStatusActivity;
    default:
      return sampleActivity;
  }
}

function labelForStatus(
  status: AgentStatusState,
  activity: AgentStatusActivity,
  elapsedMs: number,
  loading: boolean,
) {
  if (loading) return "Connecting";
  if (status === "idle") return "Ready";
  if (status === "paused") return "Paused";
  if (status === "done") {
    return `Done in ${formatDuration(elapsedMs)} · ${activity.label}`;
  }
  if (status === "stopped") {
    return `Stopped after ${formatDuration(elapsedMs)}`;
  }
  return activity.label;
}

function formatStepDuration(milliseconds: number) {
  if (milliseconds <= 0) return "0s";
  if (milliseconds < 10_000) {
    return `${Number((milliseconds / 1000).toFixed(1))}s`;
  }
  return formatDuration(milliseconds, true);
}

function StepGlyph({ step }: { step: AgentStatusStep }) {
  if (step.icon) {
    const Icon = step.icon;
    return <Icon size={16} strokeWidth={1.6} aria-hidden="true" />;
  }
  if (step.status === "done" || step.status === "skipped") {
    return <Check size={16} strokeWidth={1.8} aria-hidden="true" />;
  }
  if (step.status === "failed") {
    return <X size={16} strokeWidth={1.8} aria-hidden="true" />;
  }
  if (step.status === "active" || step.status === "waiting") {
    return <span className={styles.stepDot} aria-hidden="true" />;
  }
  return <span className={styles.pendingDot} aria-hidden="true" />;
}

function AgentOrb({
  status,
  agent,
  loading,
}: {
  status: AgentStatusState;
  agent: AgentStatusIdentity;
  loading: boolean;
}) {
  const reduce = useReducedMotion() ?? false;
  const visualStatus = loading ? "working" : status;
  const closed = status === "done" || status === "failed";
  const glyph =
    status === "done"
      ? "check"
      : status === "failed"
        ? "cross"
        : status === "stopped"
          ? "stop"
          : "mark";

  return (
    <span className={styles.orb} data-state={visualStatus} aria-hidden="true">
      <svg
        className={styles.ring}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <circle className={styles.ringTrack} cx="12" cy="12" r="10.75" />
        <g className={styles.ringSpinner}>
          <circle
            className={styles.ringArc}
            cx="12"
            cy="12"
            r="10.75"
            pathLength="100"
            strokeDasharray="24 76"
          />
        </g>
        <motion.circle
          className={styles.ringClosed}
          cx="12"
          cy="12"
          r="10.75"
          pathLength={1}
          transform="rotate(-90 12 12)"
          initial={false}
          animate={{
            pathLength: closed ? 1 : 0,
            opacity: closed ? 1 : 0,
          }}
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

      <span className={styles.glyph} data-glyph={glyph}>
        {glyph === "check" ? (
          <Check size={14} strokeWidth={2} aria-hidden="true" />
        ) : glyph === "cross" ? (
          <X size={14} strokeWidth={2} aria-hidden="true" />
        ) : glyph === "stop" ? (
          <span className={styles.stopGlyph} />
        ) : status === "idle" && !loading ? (
          <span className={styles.liveDot} />
        ) : (
          <span className={styles.mark}>
            {agent.mark ?? <span>{agent.name.slice(0, 1)}</span>}
          </span>
        )}
      </span>

      {status === "needs-input" ? (
        <span className={styles.notificationDot} />
      ) : null}
    </span>
  );
}

type ActionTone = "primary" | "secondary" | "ghost";

function ActionButton({
  icon,
  label,
  tone = "secondary",
  compact = false,
  pending = false,
  className,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  tone?: ActionTone;
  compact?: boolean;
  pending?: boolean;
  className?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={cx(
        styles.action,
        compact && styles.iconButton,
        className,
      )}
      data-tone={tone}
      aria-label={label}
      aria-disabled={pending || undefined}
      onClick={() => {
        if (!pending) onClick();
      }}
    >
      {icon}
      {compact ? null : <span>{label}</span>}
    </button>
  );
}

function statusButtonIcon(icon: AgentStatusIcon | undefined) {
  if (!icon) return null;
  const Icon = icon;
  return <Icon size={16} strokeWidth={1.6} aria-hidden="true" />;
}

export const AgentStatus = forwardRef<HTMLDivElement, AgentStatusProps>(
  function AgentStatus(
    {
      status,
      activity,
      steps = sampleSteps,
      startedAt,
      endedAt,
      agent = { name: "Agent" },
      onPause,
      onResume,
      onStop,
      onApprove,
      onDeny,
      onRetry,
      onOpenRun,
      settleAfter = 4000,
      align = "center",
      expanded,
      defaultExpanded = false,
      onExpandedChange,
      maxSteps = 5,
      notice,
      loading = false,
      className,
      ...props
    },
    ref,
  ) {
    const controlled = status !== undefined;
    const reduce = useReducedMotion() ?? false;
    const [localStatus, setLocalStatus] =
      useState<AgentStatusState>("working");
    const [localExpanded, setLocalExpanded] = useState(defaultExpanded);
    const [settled, setSettled] = useState(false);
    const [pending, setPending] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [localNotice, setLocalNotice] = useState("");
    const [hydratedStart, setHydratedStart] = useState<number | undefined>(
      toTimestamp(startedAt),
    );
    const [hasMeasured, setHasMeasured] = useState(false);
    const [reservedWidth, setReservedWidth] = useState(220);
    const [availableWidth, setAvailableWidth] = useState(0);
    const [fadeWidth, setFadeWidth] = useState(0);
    const rootRef = useRef<HTMLDivElement | null>(null);
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const sizerRef = useRef<HTMLDivElement | null>(null);
    const labelRef = useRef<HTMLSpanElement | null>(null);
    const panelId = useId();

    const resolvedStatus = controlled ? status : localStatus;
    const displayStatus = settled ? "idle" : resolvedStatus;
    const open = expanded ?? localExpanded;
    const currentActivity = activityForStatus(displayStatus, activity);
    const ActivityIcon = currentActivity.icon;
    const active =
      loading ||
      displayStatus === "working" ||
      displayStatus === "needs-input";
    const elapsedMs = useElapsedMs({
      startedAt: hydratedStart,
      endedAt,
      active,
    });
    const now = useLiveTime(!loading && displayStatus === "working", 200);
    const statusLabel = labelForStatus(
      displayStatus,
      currentActivity,
      elapsedMs,
      loading,
    );
    const progress = currentActivity.progress;
    const countLabel = progress
      ? `${progress.value} of ${progress.total}`
      : "";
    const showTimer =
      !loading &&
      (displayStatus === "working" ||
        displayStatus === "paused" ||
        displayStatus === "needs-input");
    const timerLabel = formatClockDuration(elapsedMs);
    const visibleSteps = steps
      .filter((step) => step.status !== "pending")
      .slice(-Math.max(1, maxSteps));
    const completedSteps = steps.filter(
      (step) => step.status === "done" || step.status === "skipped",
    ).length;
    const canPause =
      displayStatus === "working" && (onPause !== undefined || !controlled);
    const canResume =
      displayStatus === "paused" && (onResume !== undefined || !controlled);
    const canStop =
      (displayStatus === "working" || displayStatus === "paused") &&
      (onStop !== undefined || !controlled);
    const canApprove =
      displayStatus === "needs-input" &&
      (onApprove !== undefined || !controlled);
    const canDeny =
      displayStatus === "needs-input" &&
      (onDeny !== undefined || !controlled);
    const canReview = canApprove || canDeny;
    const canRetry =
      displayStatus === "failed" && (onRetry !== undefined || !controlled);
    const hasInlineActions = canReview || canRetry;
    const compact = availableWidth > 0 && availableWidth < compactWidth;
    const timerVisibleInSizer = showTimer && !(compact && hasInlineActions);
    const timerVisible = showTimer && (open || timerVisibleInSizer);
    const collapsedWidth = Math.max(
      statusHeight,
      Math.min(
        reservedWidth || 220,
        availableWidth > 0 ? availableWidth : reservedWidth || 220,
      ),
    );
    const expandedWidth =
      availableWidth > 0
        ? Math.min(
            availableWidth,
            Math.max(panelWidth, reservedWidth || panelWidth),
          )
        : Math.max(panelWidth, reservedWidth || panelWidth);
    const surfaceWidth = open ? expandedWidth : collapsedWidth;
    const announcement =
      error ?? notice ?? (localNotice || `${agent.name}: ${statusLabel}`);

    useEffect(() => {
      if (hydratedStart === undefined) setHydratedStart(Date.now());
    }, [hydratedStart]);

    useEffect(() => {
      if (hasMeasured) return;
      const frame = window.requestAnimationFrame(() => setHasMeasured(true));
      return () => window.cancelAnimationFrame(frame);
    }, [hasMeasured]);

    useEffect(() => {
      setSettled(false);
      if (!settleAfter || resolvedStatus === "idle") return;
      if (resolvedStatus !== "done" && resolvedStatus !== "stopped") return;
      const timer = window.setTimeout(() => setSettled(true), settleAfter);
      return () => window.clearTimeout(timer);
    }, [resolvedStatus, settleAfter]);

    useEffect(() => {
      const parent = rootRef.current?.parentElement;
      if (!parent) return;
      const update = () => {
        const width = parent.getBoundingClientRect().width;
        setAvailableWidth(width > 0 ? width : parent.clientWidth);
      };
      update();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(update);
      observer.observe(parent);
      return () => observer.disconnect();
    }, []);

    useLayoutEffect(() => {
      const sizer = sizerRef.current;
      if (!sizer) return;
      const update = () => {
        const width = sizer.getBoundingClientRect().width;
        setReservedWidth(Math.ceil(width + 1));
      };
      update();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(update);
      observer.observe(sizer);
      void document.fonts?.ready.then(update);
      return () => observer.disconnect();
    }, [
      compact,
      countLabel,
      pending,
      statusLabel,
      timerVisibleInSizer,
      timerLabel,
    ]);

    useLayoutEffect(() => {
      const label = labelRef.current;
      if (!label) return;
      const update = () =>
        setFadeWidth(label.scrollWidth > label.clientWidth + 2 ? 16 : 0);
      update();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(update);
      observer.observe(label);
      return () => observer.disconnect();
    }, [countLabel, open, statusLabel]);

    useEffect(() => {
      if (!open) return;
      const onPointerDown = (event: PointerEvent) => {
        if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
      };
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key !== "Escape") return;
        setOpen(false);
        triggerRef.current?.focus();
      };
      document.addEventListener("pointerdown", onPointerDown);
      document.addEventListener("keydown", onKeyDown);
      return () => {
        document.removeEventListener("pointerdown", onPointerDown);
        document.removeEventListener("keydown", onKeyDown);
      };
    }, [open, expanded]);

    function setOpen(next: boolean) {
      if (expanded === undefined) setLocalExpanded(next);
      onExpandedChange?.(next);
    }

    function setStatus(next: AgentStatusState) {
      if (!controlled) setLocalStatus(next);
      setSettled(false);
    }

    async function invoke(
      name: string,
      action: (() => void | Promise<void>) | undefined,
      fallback: () => void,
    ) {
      if (pending !== null) return;
      setPending(name);
      setError(null);
      setLocalNotice("");
      try {
        if (action) await action();
        else if (!controlled) fallback();
        else return;
        setLocalNotice(`${name} complete`);
      } catch (caught) {
        setError(errorMessage(caught, `${name} failed. Try again.`));
        setOpen(true);
      } finally {
        setPending(null);
      }
    }

    function stepFill(step: AgentStatusStep) {
      if (displayStatus === "stopped" && step.status === "active") return 0.36;
      if (step.status === "done" || step.status === "failed") return 1;
      if (step.status === "pending") return 0;
      if (step.status === "waiting") return 0;
      if (step.status === "skipped") return step.durationMs ? 0.72 : 1;
      if (displayStatus === "paused") return 0.36;
      const start = toTimestamp(step.startedAt);
      if (start !== undefined && now !== null && step.durationMs) {
        return Math.min(
          0.94,
          Math.max(0.08, (now - start) / step.durationMs),
        );
      }
      return 0.36;
    }

    function stepTime(step: AgentStatusStep) {
      if (step.status === "done" || step.status === "failed") {
        return step.durationMs !== undefined
          ? formatStepDuration(step.durationMs)
          : "";
      }
      if (step.status === "active" || step.status === "waiting") {
        const start = toTimestamp(step.startedAt);
        if (start !== undefined && now !== null) {
          return formatStepDuration(Math.max(0, now - start));
        }
        return step.durationMs !== undefined
          ? formatStepDuration(step.durationMs)
          : "0s";
      }
      return "";
    }

    const inlineActions: Array<{
      id: string;
      label: string;
      tone: ActionTone;
      icon: ReactNode;
      run: () => void;
    }> = [];

    if (canReview) {
      if (canDeny) {
        inlineActions.push({
          id: "deny",
          label: "Deny",
          tone: "secondary",
          icon: <X size={16} strokeWidth={1.6} aria-hidden="true" />,
          run: () =>
            void invoke("Deny", onDeny, () => setStatus("stopped")),
        });
      }
      if (canApprove) {
        inlineActions.push({
          id: "approve",
          label: "Approve",
          tone: "primary",
          icon: <Check size={16} strokeWidth={1.8} aria-hidden="true" />,
          run: () =>
            void invoke("Approve", onApprove, () => setStatus("working")),
        });
      }
    } else if (canRetry) {
      inlineActions.push({
        id: "retry",
        label: "Retry",
        tone: "primary",
        icon: <RotateCcw size={16} strokeWidth={1.7} aria-hidden="true" />,
        run: () => void invoke("Retry", onRetry, () => setStatus("working")),
      });
    }

    return (
      <div
        {...props}
        ref={(node) => {
          rootRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        className={cx(styles.root, styles[align], className)}
        style={{ width: collapsedWidth }}
        data-state={displayStatus}
        data-loading={loading || undefined}
        data-compact={compact || undefined}
      >
        <motion.div
          className={styles.surface}
          data-expanded={open}
          data-state={displayStatus}
          initial={false}
          animate={{
            width: surfaceWidth,
            height: open ? "auto" : statusHeight,
          }}
          transition={
            reduce || !hasMeasured
              ? { duration: 0 }
              : {
                  width: motionTokens.spring.resize,
                  height: motionTokens.spring.smooth,
                }
          }
        >
          <div className={styles.row}>
            <button
              ref={triggerRef}
              className={styles.head}
              data-actions={!open && hasInlineActions ? "" : undefined}
              type="button"
              aria-expanded={open}
              aria-controls={open ? panelId : undefined}
              aria-label={`${agent.name}: ${statusLabel}${
                progress ? `, ${progress.value} of ${progress.total}` : ""
              }${timerVisible ? `, ${timerLabel} elapsed` : ""}`}
              onClick={() => setOpen(!open)}
            >
              <AgentOrb
                status={displayStatus}
                agent={agent}
                loading={loading}
              />

              <span
                ref={labelRef}
                className={styles.labelSlot}
                style={
                  {
                    "--fade": fadeWidth ? `${fadeWidth}px` : "0px",
                  } as CSSProperties
                }
              >
                <span className={styles.labelUnit}>
                  {ActivityIcon && !loading ? (
                    <ActivityIcon
                      className={styles.labelIcon}
                      size={16}
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                  ) : null}
                  {displayStatus === "working" && !loading ? (
                    <TextShimmer
                      className={styles.labelText}
                      active
                      duration={2.4}
                    >
                      {statusLabel}
                    </TextShimmer>
                  ) : (
                    <span className={styles.labelText}>{statusLabel}</span>
                  )}
                  {countLabel ? (
                    <span className={styles.count}>{countLabel}</span>
                  ) : null}
                </span>
              </span>

              {timerVisible ? (
                <span className={styles.timer}>{timerLabel}</span>
              ) : null}
            </button>

            {!open && inlineActions.length > 0 ? (
              <span className={styles.inlineActions}>
                {inlineActions.map((action) => (
                  <ActionButton
                    key={action.id}
                    icon={action.icon}
                    label={action.label}
                    tone={action.tone}
                    compact={compact}
                    pending={pending !== null}
                    onClick={action.run}
                  />
                ))}
              </span>
            ) : null}
          </div>

          {open ? (
            <motion.section
              id={panelId}
              className={styles.body}
              aria-label={`${agent.name} run details`}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: -3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                reduce
                  ? { duration: 0 }
                  : {
                      duration: motionTokens.duration.standard,
                      ease: motionTokens.ease.enter,
                    }
              }
            >
              <div className={styles.progressArea}>
                <div className={styles.meta}>
                  <span className={styles.agentName}>{agent.name}</span>
                  <span>
                    {displayStatus === "done"
                      ? `${completedSteps} of ${steps.length} steps`
                      : `Step ${
                          steps.length === 0
                            ? 0
                            : Math.min(
                                steps.length,
                                Math.max(
                                  completedSteps + 1,
                                  Math.max(
                                    1,
                                    steps.findIndex(
                                      (step) =>
                                        step.status === "active" ||
                                        step.status === "waiting" ||
                                        step.status === "failed",
                                    ) + 1,
                                  ),
                                ),
                              )
                        } of ${steps.length}`}
                  </span>
                </div>

                <div
                  className={styles.segments}
                  role="progressbar"
                  aria-label="Run progress"
                  aria-valuemin={0}
                  aria-valuemax={Math.max(1, steps.length)}
                  aria-valuenow={completedSteps}
                  aria-valuetext={`${completedSteps} of ${steps.length} steps finished`}
                >
                  {steps.map((step) => {
                    const visualStatus =
                      displayStatus === "stopped" &&
                      step.status === "active"
                        ? "stopped"
                        : step.status;
                    return (
                      <span
                        key={step.id}
                        className={styles.segment}
                        data-status={visualStatus}
                      >
                        <motion.span
                          className={styles.segmentFill}
                          initial={false}
                          animate={{ scaleX: stepFill(step) }}
                          transition={
                            reduce
                              ? { duration: 0 }
                              : motionTokens.spring.smooth
                          }
                        />
                      </span>
                    );
                  })}
                </div>
              </div>

              <ol className={styles.steps}>
                <AnimatePresence initial={false} mode="popLayout">
                  {visibleSteps.map((step) => (
                    <motion.li
                      key={step.id}
                      layout
                      className={styles.step}
                      data-status={step.status}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, y: -5 }}
                      transition={
                        reduce
                          ? { duration: 0 }
                          : {
                              duration: motionTokens.duration.standard,
                              ease: motionTokens.ease.enter,
                              layout: motionTokens.spring.smooth,
                            }
                      }
                    >
                      <span className={styles.stepIcon}>
                        <StepGlyph step={step} />
                      </span>
                      {step.status === "active" && !reduce ? (
                        <TextShimmer
                          className={styles.stepLabel}
                          active
                          duration={2.4}
                        >
                          {step.label}
                        </TextShimmer>
                      ) : (
                        <span className={styles.stepLabel}>{step.label}</span>
                      )}
                      <span className={styles.stepTime}>
                        {stepTime(step)}
                      </span>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ol>

              {visibleSteps.length === 0 ? (
                <p className={styles.empty}>No steps yet.</p>
              ) : null}

              {error ? (
                <p className={styles.error} role="alert">
                  {error}
                </p>
              ) : null}

              <div className={styles.footer}>
                {canPause ? (
                  <ActionButton
                    icon={
                      <Pause size={16} strokeWidth={1.7} aria-hidden="true" />
                    }
                    label="Pause"
                    pending={pending !== null}
                    onClick={() =>
                      void invoke("Pause", onPause, () =>
                        setStatus("paused"),
                      )
                    }
                  />
                ) : null}
                {canResume ? (
                  <ActionButton
                    icon={
                      <Play size={16} strokeWidth={1.7} aria-hidden="true" />
                    }
                    label="Resume"
                    tone="primary"
                    pending={pending !== null}
                    onClick={() =>
                      void invoke("Resume", onResume, () =>
                        setStatus("working"),
                      )
                    }
                  />
                ) : null}
                {canStop ? (
                  <ActionButton
                    icon={
                      <Square size={16} strokeWidth={1.7} aria-hidden="true" />
                    }
                    label="Stop"
                    pending={pending !== null}
                    onClick={() =>
                      void invoke("Stop", onStop, () =>
                        setStatus("stopped"),
                      )
                    }
                  />
                ) : null}
                {canApprove ? (
                    <ActionButton
                      icon={
                        <Check
                          size={16}
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                      }
                      label="Approve"
                      tone="primary"
                      pending={pending !== null}
                      onClick={() =>
                        void invoke("Approve", onApprove, () =>
                          setStatus("working"),
                        )
                      }
                    />
                ) : null}
                {canDeny ? (
                    <ActionButton
                      icon={
                        <X size={16} strokeWidth={1.7} aria-hidden="true" />
                      }
                      label="Deny"
                      pending={pending !== null}
                      onClick={() =>
                        void invoke("Deny", onDeny, () =>
                          setStatus("stopped"),
                        )
                      }
                    />
                ) : null}
                {canRetry ? (
                  <ActionButton
                    icon={
                      <RotateCcw
                        size={16}
                        strokeWidth={1.7}
                        aria-hidden="true"
                      />
                    }
                    label="Retry"
                    tone="primary"
                    pending={pending !== null}
                    onClick={() =>
                      void invoke("Retry", onRetry, () =>
                        setStatus("working"),
                      )
                    }
                  />
                ) : null}
                {onOpenRun || !controlled ? (
                  <ActionButton
                    icon={
                      <ArrowUpRight
                        size={16}
                        strokeWidth={1.7}
                        aria-hidden="true"
                      />
                    }
                    label="Open run"
                    tone="ghost"
                    compact={compact}
                    pending={pending !== null}
                    className={styles.openRun}
                    onClick={() =>
                      void invoke("Open run", onOpenRun, () =>
                        setLocalNotice("Run opened"),
                      )
                    }
                  />
                ) : null}
              </div>
            </motion.section>
          ) : null}
        </motion.div>

        <div ref={sizerRef} className={styles.sizer} aria-hidden="true">
          <span
            className={styles.sizerHead}
            data-actions={hasInlineActions ? "" : undefined}
          >
            <span className={styles.orbSpace} />
            <span className={styles.sizerLabel}>
              {ActivityIcon && !loading ? statusButtonIcon(ActivityIcon) : null}
              <span className={styles.labelText}>{statusLabel}</span>
              {countLabel ? (
                <span className={styles.count}>{countLabel}</span>
              ) : null}
            </span>
            {timerVisibleInSizer ? (
              <span className={styles.sizerTimer}>{timerLabel}</span>
            ) : null}
          </span>
          {hasInlineActions ? (
            <span className={styles.sizerActions}>
              {inlineActions.map((action) => (
                <span
                  key={action.id}
                  className={cx(
                    styles.action,
                    compact && styles.iconButton,
                  )}
                  data-tone={action.tone}
                >
                  {action.icon}
                  {compact ? null : <span>{action.label}</span>}
                </span>
              ))}
            </span>
          ) : null}
        </div>

        <span className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </span>
      </div>
    );
  },
);
