"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  CircleAlert,
  RefreshCw,
  TriangleAlert,
} from "lucide-react";
import {
  AnimatePresence,
  LayoutGroup,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  ClaudeMark,
  IntercomMark,
  LinearMark,
  OktaMark,
  PostHogMark,
  StripeMark,
  ZendeskMark,
} from "../../lib/ai-marks";
import { cx } from "../../lib/cx";
import { motionTokens } from "../../lib/motion-tokens";
import { TextShimmer } from "../../text-shimmer/text-shimmer";
import styles from "./account-health.module.css";

export interface AccountHealthAccount {
  name: string;
  plan: string;
  arr: string;
  logo?: ReactNode;
  termStart: Date | string;
  renewalDate: Date | string;
}

export type AccountHealthSignalStatus = "good" | "watch" | "risk";

export interface AccountHealthSignal {
  id: string;
  label: string;
  detail?: string;
  value: string;
  status: AccountHealthSignalStatus;
  trend?: number[];
  source?: ReactNode;
  sourceLabel?: string;
}

export interface AccountHealthAction {
  label: string;
  title: string;
  reason: string;
  doneLabel?: string;
}

export interface AccountHealthPeriod {
  id: string;
  label: string;
  spanLabel: string;
  score: number;
  previousScore: number;
  signals: AccountHealthSignal[];
  summary: string;
  action: AccountHealthAction;
}

export interface AccountHealthProps
  extends Omit<HTMLAttributes<HTMLElement>, "children" | "title"> {
  /** The customer statement shown in the card header. */
  account?: AccountHealthAccount;
  /** One entry per time range. Score trends are expected to share a length. */
  periods?: AccountHealthPeriod[];
  /** Controlled selected period id. */
  period?: string;
  /** Initial period when uncontrolled. */
  defaultPeriod?: string;
  onPeriodChange?: (period: string) => void;
  /** Return the complete summary text. The card streams and aborts it. */
  summarize?: (
    input: { account: AccountHealthAccount; period: AccountHealthPeriod },
    signal: AbortSignal,
  ) => Promise<string>;
  /** Run the recommended action. Reject to expose retry. */
  onAction?: (
    action: AccountHealthAction,
    input: { account: AccountHealthAccount; period: AccountHealthPeriod },
    signal: AbortSignal,
  ) => Promise<void> | void;
  model?: { name: string; mark?: ReactNode };
  /** Deterministic clock for the renewal countdown. */
  asOf?: Date | string;
}

const SAMPLE_AS_OF = "2026-10-27T12:00:00Z";

const sampleAccount: AccountHealthAccount = {
  name: "Linear",
  plan: "Enterprise",
  arr: "$184,000 ARR",
  logo: <LinearMark size={24} />,
  termStart: "2025-12-13T00:00:00Z",
  renewalDate: "2026-12-13T00:00:00Z",
};

function signalSource(
  id: string,
): { source: ReactNode; sourceLabel: string } {
  switch (id) {
    case "usage":
      return { source: <PostHogMark size={14} />, sourceLabel: "From PostHog" };
    case "seats":
      return { source: <OktaMark size={14} />, sourceLabel: "From Okta" };
    case "tickets":
      return { source: <ZendeskMark size={14} />, sourceLabel: "From Zendesk" };
    case "nps":
      return { source: <IntercomMark size={14} />, sourceLabel: "From Intercom" };
    case "invoice":
      return { source: <StripeMark size={14} />, sourceLabel: "From Stripe" };
    default:
      return { source: null, sourceLabel: "" };
  }
}

const sampleSignals30: AccountHealthSignal[] = [
  {
    id: "usage",
    label: "Product usage",
    detail: "Analytics down 18%",
    value: "61%",
    status: "risk",
    trend: [74, 73, 75, 71, 70, 69, 67, 65, 62, 59, 56, 53],
    ...signalSource("usage"),
  },
  {
    id: "seats",
    label: "Seat utilization",
    detail: "188 of 212 seats active",
    value: "89%",
    status: "good",
    trend: [84, 87, 86, 88, 89, 87, 90, 91, 90, 92, 94, 95],
    ...signalSource("seats"),
  },
  {
    id: "tickets",
    label: "Support tickets",
    detail: "3 P1 on CSV exports",
    value: "14 open",
    status: "risk",
    trend: [5, 6, 8, 7, 9, 8, 10, 11, 12, 13, 16, 18],
    ...signalSource("tickets"),
  },
  {
    id: "nps",
    label: "NPS",
    detail: "Was +41 last quarter",
    value: "+32",
    status: "watch",
    trend: [41, 40, 38, 39, 37, 36, 34, 33, 31, 29, 27, 24],
    ...signalSource("nps"),
  },
  {
    id: "invoice",
    label: "Invoice status",
    detail: "Paid Oct 1, net 30",
    value: "Paid",
    status: "good",
    trend: [70, 55, 82, 64, 48, 66, 40, 58, 42, 30, 45, 33],
    ...signalSource("invoice"),
  },
];

const sampleSignals90: AccountHealthSignal[] = [
  {
    id: "usage",
    label: "Product usage",
    detail: "Analytics down 31% since July",
    value: "61%",
    status: "risk",
    trend: [76, 78, 75, 73, 72, 70, 69, 67, 64, 60, 56, 52],
    ...signalSource("usage"),
  },
  {
    id: "seats",
    label: "Seat utilization",
    detail: "Up from 171 seats in July",
    value: "89%",
    status: "good",
    trend: [70, 72, 74, 75, 77, 79, 81, 83, 85, 87, 89, 91],
    ...signalSource("seats"),
  },
  {
    id: "tickets",
    label: "Support tickets",
    detail: "Tripled since July",
    value: "14 open",
    status: "risk",
    trend: [4, 5, 5, 6, 7, 7, 8, 9, 11, 13, 16, 18],
    ...signalSource("tickets"),
  },
  {
    id: "nps",
    label: "NPS",
    detail: "Was +48 in July",
    value: "+32",
    status: "watch",
    trend: [48, 47, 46, 44, 43, 41, 39, 37, 35, 33, 30, 27],
    ...signalSource("nps"),
  },
  {
    id: "invoice",
    label: "Invoice status",
    detail: "3 of 3 paid on time",
    value: "Paid",
    status: "good",
    trend: [64, 70, 58, 66, 55, 62, 48, 56, 43, 52, 38, 45],
    ...signalSource("invoice"),
  },
];

const samplePeriods: AccountHealthPeriod[] = [
  {
    id: "30d",
    label: "30d",
    spanLabel: "in 30 days",
    score: 62,
    previousScore: 71,
    signals: sampleSignals30,
    summary:
      "Analytics usage fell 18%. Three critical export issues remain open.",
    action: {
      label: "Schedule QBR",
      title: "Schedule a QBR with Linear",
      reason: "Usage dropped 18% in Analytics",
      doneLabel: "Invite drafted for Tue, Nov 3, 10:00",
    },
  },
  {
    id: "90d",
    label: "90d",
    spanLabel: "in 90 days",
    score: 62,
    previousScore: 76,
    signals: sampleSignals90,
    summary: "Usage fell 31% this quarter as export tickets tripled.",
    action: {
      label: "Schedule QBR",
      title: "Schedule a QBR with Linear",
      reason: "Usage down 31% in Analytics since July",
      doneLabel: "Invite drafted for Tue, Nov 3, 10:00",
    },
  },
];

const signalLabels: Record<AccountHealthSignalStatus, string> = {
  good: "Good",
  watch: "Watch",
  risk: "At risk",
};

const signalIcons: Record<AccountHealthSignalStatus, ReactNode> = {
  good: <Check size={14} strokeWidth={1.6} aria-hidden="true" />,
  watch: <CircleAlert size={14} strokeWidth={1.6} aria-hidden="true" />,
  risk: <TriangleAlert size={14} strokeWidth={1.6} aria-hidden="true" />,
};

function dateOf(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? new Date(SAMPLE_AS_OF) : date;
}

function formatDate(value: Date | string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(dateOf(value));
}

function renewalState(account: AccountHealthAccount, asOf: Date | string) {
  const start = dateOf(account.termStart).getTime();
  const renewal = dateOf(account.renewalDate).getTime();
  const now = dateOf(asOf).getTime();
  const day = 86_400_000;
  const total = Math.max(day, renewal - start);
  const elapsed = Math.min(total, Math.max(0, now - start));
  return {
    days: Math.max(0, Math.ceil((renewal - now) / day)),
    progress: Math.min(1, Math.max(0, elapsed / total)),
  };
}

function scoreBand(score: number) {
  if (score >= 75) {
    return { label: "Healthy", tone: "good" as const };
  }
  if (score >= 60) {
    return { label: "Needs attention", tone: "watch" as const };
  }
  return { label: "At risk", tone: "risk" as const };
}

function chunksOf(text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  for (let index = 0; index < words.length; index += 4) {
    chunks.push(words.slice(index, index + 4).join(" "));
  }
  return chunks;
}

function actionDoneLabel(action: AccountHealthAction) {
  return action.label.toLowerCase().startsWith("schedule") ? "Scheduled" : "Done";
}

function actionPendingLabel(action: AccountHealthAction) {
  return action.label.toLowerCase().startsWith("schedule")
    ? "Scheduling"
    : "Working";
}

function SignalMark({
  signal,
  index,
}: {
  signal: AccountHealthSignal;
  index: number;
}) {
  if (signal.source) {
    return (
      <span
        className={cx(styles.signalSource, styles[`source${index % 5}`])}
        aria-hidden="true"
      >
        {signal.source}
      </span>
    );
  }
  return <span className={styles.signalSourceFallback} aria-hidden="true" />;
}

function sparkPoints(values: number[]) {
  const safe = values.length > 1 ? values : [values[0] ?? 0, values[0] ?? 0];
  const min = Math.min(...safe);
  const span = Math.max(...safe) - min;
  return safe.map((value, index) => ({
    x: 2 + (index / Math.max(1, safe.length - 1)) * 60,
    y: span === 0 ? 10 : 18 - ((value - min) / span) * 16,
  }));
}

function SignalSparkline({
  values,
  status,
  index,
  reduced,
}: {
  values: number[];
  status: AccountHealthSignalStatus;
  index: number;
  reduced: boolean;
}) {
  const points = useMemo(() => sparkPoints(values), [values]);
  const last = points[points.length - 1] ?? { x: 62, y: 10 };
  const path = points
    .map(
      (point, pointIndex) =>
        `${pointIndex === 0 ? "M" : "L"}${point.x.toFixed(2)} ${point.y.toFixed(2)}`,
    )
    .join(" ");
  const delay = reduced ? 0 : index * motionTokens.stagger.item;

  return (
    <svg
      className={styles.sparkline}
      viewBox="0 0 64 20"
      data-status={status}
      aria-hidden="true"
      focusable="false"
    >
      <motion.path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={
          reduced ? false : { pathLength: 0, opacity: 0 }
        }
        animate={{ d: path, pathLength: 1, opacity: 1 }}
        transition={{
          d: reduced ? { duration: 0 } : motionTokens.spring.morph,
          pathLength: {
            duration: reduced ? 0 : motionTokens.duration.considered,
            delay,
            ease: [...motionTokens.ease.enter],
          },
          opacity: {
            duration: reduced ? 0 : motionTokens.duration.fast,
            delay,
          },
        }}
      />
      <motion.circle
        r="2.25"
        fill="currentColor"
        initial={
          reduced
            ? false
            : { cx: last.x, cy: last.y, opacity: 0 }
        }
        animate={{ cx: last.x, cy: last.y, opacity: 1 }}
        transition={{
          cx: reduced ? { duration: 0 } : motionTokens.spring.morph,
          cy: reduced ? { duration: 0 } : motionTokens.spring.morph,
          opacity: {
            duration: reduced ? 0 : motionTokens.duration.fast,
            delay: delay + (reduced ? 0 : motionTokens.duration.fast),
          },
        }}
      />
    </svg>
  );
}

const gaugePath = "M18 66a34 34 0 1 1 48 0";

function HealthGauge({
  score,
  previous,
  spanLabel,
  reduced,
}: {
  score: number;
  previous: number;
  spanLabel: string;
  reduced: boolean;
}) {
  const gaugeRef = useRef<HTMLDivElement>(null);
  const inView = useInView(gaugeRef, { once: true, margin: "80px" });
  const band = scoreBand(score);
  const delta = score - previous;
  const TrendIcon = delta < 0 ? ArrowDownRight : ArrowUpRight;
  const count = useMotionValue(0);
  const display = useTransform(count, (value) => String(Math.round(value)));
  const arcDash = useTransform(
    count,
    (value) => `${Math.min(1, Math.max(0, value / 100))} 1`,
  );
  const periodText = spanLabel.replace(/^in\s+/, "");

  useEffect(() => {
    if (reduced) {
      count.jump(score);
      return;
    }
    if (!inView) return;
    const controls = animate(count, score, {
      duration: motionTokens.duration.considered * 2,
      ease: [...motionTokens.ease.enter],
    });
    return () => controls.stop();
  }, [count, inView, reduced, score]);

  return (
    <div className={styles.healthGauge}>
      <div
        ref={gaugeRef}
        className={styles.gaugeVisual}
        role="img"
        aria-label={`Health score ${score} out of 100, ${band.label.toLowerCase()}`}
      >
        <svg viewBox="0 0 84 76" aria-hidden="true" focusable="false">
          <path className={styles.gaugeTrack} d={gaugePath} pathLength="1" />
          <motion.path
            className={styles.gaugeArc}
            d={gaugePath}
            pathLength="1"
            style={{
              strokeDasharray: arcDash,
            }}
          />
        </svg>
        <motion.span className={styles.gaugeScore} aria-hidden="true">
          {display}
        </motion.span>
      </div>
      <div className={styles.gaugeMeta}>
        <span
          className={cx(
            styles.healthBadge,
            band.tone === "good"
              ? styles.good
              : band.tone === "watch"
                ? styles.watch
                : styles.risk,
          )}
          data-status={band.tone}
        >
          {band.tone === "good" ? (
            <Check size={14} strokeWidth={1.6} aria-hidden="true" />
          ) : band.tone === "watch" ? (
            <CircleAlert size={14} strokeWidth={1.6} aria-hidden="true" />
          ) : (
            <TriangleAlert size={14} strokeWidth={1.6} aria-hidden="true" />
          )}
          {band.label}
        </span>
        <span className={styles.trend}>
          <TrendIcon size={14} strokeWidth={1.6} aria-hidden="true" />
          {delta === 0
            ? `No change in ${periodText}`
            : `${delta > 0 ? "Up" : "Down"} ${Math.abs(delta)} pts in ${periodText}`}
        </span>
      </div>
    </div>
  );
}

export const AccountHealth = forwardRef<HTMLElement, AccountHealthProps>(
  function AccountHealth(
    {
      account = sampleAccount,
      periods = samplePeriods,
      period,
      defaultPeriod,
      onPeriodChange,
      summarize,
      onAction,
      model = { name: "Claude Sonnet 5.5" },
      asOf = SAMPLE_AS_OF,
      className,
      ...props
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const summaryTitleId = useId();
    const periodGroupId = useId();
    const safePeriods = periods.length ? periods : samplePeriods;
    const [internalPeriod, setInternalPeriod] = useState(
      () => defaultPeriod ?? safePeriods[0]?.id ?? "30d",
    );
    const selectedId = period ?? internalPeriod;
    const selected =
      safePeriods.find((entry) => entry.id === selectedId) ?? safePeriods[0]!;
    const visibleSignals = selected.signals.slice(0, 5);
    const [summaryChunks, setSummaryChunks] = useState<string[]>([]);
    const [summaryState, setSummaryState] = useState<
      "thinking" | "streaming" | "done" | "error"
    >("thinking");
    const [summaryError, setSummaryError] = useState(
      "The risk summary could not be written.",
    );
    const [summaryRound, setSummaryRound] = useState(0);
    const [actionState, setActionState] = useState<
      "idle" | "pending" | "done" | "error"
    >("idle");
    const [actionError, setActionError] = useState(
      "The action could not be completed.",
    );
    const [announcement, setAnnouncement] = useState("");
    const actionAbort = useRef<AbortController | null>(null);
    const previousPeriod = useRef(selectedId);
    const renewal = renewalState(account, asOf);
    const summaryBusy =
      summaryState === "thinking" || summaryState === "streaming";
    const modelMark = model.mark ?? <ClaudeMark size={14} />;

    const setRootRef = useCallback(
      (node: HTMLElement | null) => {
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref],
    );

    useEffect(() => {
      if (previousPeriod.current === selectedId) return;
      previousPeriod.current = selectedId;
      actionAbort.current?.abort();
      setActionState("idle");
      setAnnouncement("");
    }, [selectedId]);

    useEffect(() => {
      const controller = new AbortController();
      let delayTimer = 0;
      let streamTimer = 0;
      let cancelled = false;

      const stream = (text: string) => {
        const chunks = chunksOf(text);
        if (reduced || chunks.length === 0) {
          setSummaryChunks(chunks.length > 0 ? [text] : []);
          setSummaryState("done");
          return;
        }
        setSummaryState("streaming");
        let index = 0;
        const next = () => {
          if (cancelled || controller.signal.aborted) return;
          index += 1;
          setSummaryChunks(chunks.slice(0, index));
          if (index >= chunks.length) {
            setSummaryState("done");
            return;
          }
          streamTimer = window.setTimeout(next, 34);
        };
        next();
      };

      setSummaryChunks([]);
      setSummaryState("thinking");
      setSummaryError("The risk summary could not be written.");

      if (!summarize) {
        delayTimer = window.setTimeout(
          () => stream(selected.summary),
          reduced ? 0 : 900,
        );
      } else {
        void summarize({ account, period: selected }, controller.signal)
          .then((text) => {
            if (!cancelled && !controller.signal.aborted) stream(text);
          })
          .catch((error: unknown) => {
            if (cancelled || controller.signal.aborted) return;
            setSummaryError(
              error instanceof Error && error.message
                ? error.message
                : "The risk summary could not be written.",
            );
            setSummaryState("error");
          });
      }

      return () => {
        cancelled = true;
        controller.abort();
        window.clearTimeout(delayTimer);
        window.clearTimeout(streamTimer);
      };
    }, [account, reduced, selected, summarize, summaryRound]);

    useEffect(
      () => () => {
        actionAbort.current?.abort();
      },
      [],
    );

    const choosePeriod = (next: string) => {
      if (period === undefined) setInternalPeriod(next);
      onPeriodChange?.(next);
    };

    const onPeriodKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
      const currentIndex = safePeriods.findIndex(
        (entry) => entry.id === selectedId,
      );
      let nextIndex = -1;
      if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
        nextIndex = currentIndex <= 0 ? safePeriods.length - 1 : currentIndex - 1;
      } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
        nextIndex = currentIndex >= safePeriods.length - 1 ? 0 : currentIndex + 1;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = safePeriods.length - 1;
      }
      if (nextIndex < 0) return;
      event.preventDefault();
      const next = safePeriods[nextIndex];
      if (!next) return;
      choosePeriod(next.id);
      const group = event.currentTarget.parentElement;
      group
        ?.querySelector<HTMLButtonElement>(
          `[data-period="${CSS.escape(next.id)}"]`,
        )
        ?.focus();
    };

    const runAction = async () => {
      if (actionState === "pending" || actionState === "done") return;
      actionAbort.current?.abort();
      const controller = new AbortController();
      actionAbort.current = controller;
      const simulated = !onAction;
      setActionState("pending");
      setAnnouncement("");
      try {
        if (onAction) {
          await onAction(
            selected.action,
            { account, period: selected },
            controller.signal,
          );
        } else {
          await new Promise<void>((resolve) => {
            window.setTimeout(resolve, reduced ? 0 : 850);
          });
        }
        if (controller.signal.aborted) return;
        setActionState("done");
        setAnnouncement(
          simulated
            ? `${selected.action.label} done. Simulated, no invite was sent.`
            : selected.action.doneLabel ?? `${selected.action.title} completed.`,
        );
      } catch (error) {
        if (controller.signal.aborted) return;
        const message =
          error instanceof Error && error.message
            ? error.message
            : "The action could not be completed.";
        setActionError(message);
        setActionState("error");
        setAnnouncement(`${selected.action.label} failed. ${message}`);
      }
    };

    const actionMeta =
      actionState === "done"
        ? selected.action.doneLabel ?? "Completed"
        : actionState === "error"
          ? actionError
          : selected.action.reason;
    const actionButtonLabel =
      actionState === "pending"
        ? actionPendingLabel(selected.action)
        : actionState === "done"
          ? actionDoneLabel(selected.action)
          : actionState === "error"
            ? "Try again"
            : selected.action.label;

    return (
      <section
        {...props}
        ref={setRootRef}
        className={cx(styles.root, className)}
        aria-label={`${account.name} account health`}
      >
        <div className={styles.top}>
          <header className={styles.header}>
            <span
              className={cx(
                styles.accountLogo,
                !account.logo && styles.accountLogoFallback,
              )}
              aria-hidden="true"
            >
              {account.logo ?? account.name.charAt(0)}
            </span>
            <div className={styles.accountCopy}>
              <h2>{account.name}</h2>
              <p>
                {account.plan} <span aria-hidden="true">·</span> {account.arr}
              </p>
            </div>
            <LayoutGroup id={periodGroupId}>
              <div
                className={styles.periods}
                role="group"
                aria-label="Time range"
              >
                {safePeriods.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    className={styles.periodButton}
                    data-period={entry.id}
                    aria-pressed={entry.id === selectedId}
                    tabIndex={entry.id === selectedId ? 0 : -1}
                    onClick={() => choosePeriod(entry.id)}
                    onKeyDown={onPeriodKeyDown}
                  >
                    {entry.id === selectedId ? (
                      <motion.span
                        className={styles.periodSelection}
                        layoutId={`${periodGroupId}-selection`}
                        transition={
                          reduced
                            ? { duration: 0 }
                            : motionTokens.spring.morph
                        }
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className={styles.periodLabel}>{entry.label}</span>
                  </button>
                ))}
              </div>
            </LayoutGroup>
          </header>

          <div className={styles.overview}>
            <div className={styles.scoreCell}>
              <HealthGauge
                score={selected.score}
                previous={selected.previousScore}
                spanLabel={selected.spanLabel}
                reduced={reduced}
              />
            </div>
            <div className={styles.renewalCell}>
              <p className={styles.renewalLabel}>
                <span className={styles.truncate}>
                  Renews {formatDate(account.renewalDate)}
                </span>
              </p>
              <span className={styles.term} aria-hidden="true">
                <motion.span
                  className={styles.termFill}
                  initial={reduced ? false : { scaleX: 0 }}
                  animate={{ scaleX: renewal.progress }}
                  transition={{
                    duration: reduced
                      ? 0
                      : motionTokens.duration.considered * 2,
                    ease: [...motionTokens.ease.enter],
                  }}
                />
              </span>
              <p className={styles.renewalDays}>
                <span className={styles.bigNumber}>{renewal.days}</span>
                <span className={styles.unit}>days left</span>
              </p>
            </div>
          </div>
        </div>

        {visibleSignals.length > 0 ? (
          <ul className={styles.signals} aria-label="Signals">
            {visibleSignals.map((signal, index) => (
              <li key={signal.id} className={styles.signalRow}>
                <SignalMark signal={signal} index={index} />
                <span className={styles.signalCopy}>
                  <span className={styles.signalLabel}>
                    {signal.label}
                    {signal.sourceLabel ? (
                      <span className={styles.srOnly}>
                        , {signal.sourceLabel.toLowerCase()}
                      </span>
                    ) : null}
                  </span>
                  {signal.detail ? (
                    <span className={styles.signalDetail}>
                      {signal.detail}
                    </span>
                  ) : null}
                </span>
                {signal.trend ? (
                  <SignalSparkline
                    values={signal.trend}
                    status={signal.status}
                    index={index}
                    reduced={reduced}
                  />
                ) : (
                  <span className={styles.sparklineSpacer} aria-hidden="true" />
                )}
                <span className={styles.signalValue}>{signal.value}</span>
                <span
                  className={styles.signalStatus}
                  data-status={signal.status}
                >
                  <span className={styles.statusIcon} aria-hidden="true">
                    {signalIcons[signal.status]}
                  </span>
                  {signalLabels[signal.status]}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.emptySignals}>
            No signals are connected for this period.
          </p>
        )}

        <section
          className={styles.summarySection}
          aria-labelledby={summaryTitleId}
          aria-busy={summaryBusy || undefined}
        >
          <div className={styles.summaryHead}>
            <span className={styles.modelMark} aria-hidden="true">
              {modelMark}
            </span>
            <span className={styles.summaryTitle} id={summaryTitleId}>
              {summaryBusy ? (
                <TextShimmer active>
                  {`Reading ${visibleSignals.length} signals`}
                </TextShimmer>
              ) : (
                "Risk summary"
              )}
            </span>
            <span className={styles.modelName}>{model.name}</span>
            <button
              type="button"
              className={styles.regenerate}
              aria-label="Regenerate summary"
              aria-disabled={summaryBusy || undefined}
              onClick={() => {
                if (!summaryBusy) setSummaryRound((value) => value + 1);
              }}
            >
              <RefreshCw size={14} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>

          <div className={styles.summary}>
            {safePeriods.map((entry) => (
              <p
                key={entry.id}
                className={styles.summaryGhost}
                aria-hidden="true"
              >
                {entry.summary}
              </p>
            ))}
            {summaryState === "error" ? (
              <div className={styles.summaryError} role="alert">
                <CircleAlert
                  size={14}
                  strokeWidth={1.7}
                  aria-hidden="true"
                />
                <span>{summaryError}</span>
                <button
                  type="button"
                  onClick={() => setSummaryRound((value) => value + 1)}
                >
                  Retry
                </button>
              </div>
            ) : (
              <p className={styles.summaryText}>
                {summaryChunks.map((chunk, index) => (
                  <motion.span
                    key={`${selectedId}-${index}`}
                    initial={reduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{
                      duration: reduced
                        ? 0
                        : motionTokens.duration.fast,
                      ease: [...motionTokens.ease.enter],
                    }}
                  >
                    {chunk}{" "}
                  </motion.span>
                ))}
              </p>
            )}
          </div>

          <motion.div
            className={styles.action}
            aria-hidden={summaryBusy || undefined}
            inert={summaryBusy || undefined}
            initial={reduced ? false : { opacity: 0, y: 2 }}
            animate={
              summaryBusy
                ? { opacity: 0, y: 2 }
                : { opacity: 1, y: 0 }
            }
            transition={{
              duration: reduced ? 0 : motionTokens.duration.fast,
              ease: [...motionTokens.ease.enter],
            }}
          >
            <div className={styles.actionCopy}>
              <p className={styles.actionTitle}>
                {selected.action.title}
              </p>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={`${actionState}-${actionMeta}`}
                  className={styles.actionMeta}
                  data-tone={
                    actionState === "done"
                      ? "done"
                      : actionState === "error"
                        ? "error"
                        : undefined
                  }
                  initial={reduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{
                    duration: reduced ? 0 : motionTokens.duration.fast,
                    ease: [...motionTokens.ease.enter],
                  }}
                >
                  {actionState === "done" ? (
                    <Check
                      size={14}
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                  ) : actionState === "error" ? (
                    <CircleAlert
                      size={14}
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                  ) : null}
                  <span className={styles.truncate}>{actionMeta}</span>
                </motion.span>
              </AnimatePresence>
            </div>
            <button
              type="button"
              className={styles.actionButton}
              data-state={actionState}
              aria-busy={actionState === "pending" || undefined}
              aria-disabled={
                actionState === "pending" || actionState === "done"
                  ? true
                  : undefined
              }
              onClick={() => {
                if (summaryBusy) return;
                void runAction();
              }}
            >
              {actionState === "pending" ? (
                <span className={styles.actionSpinner} aria-hidden="true" />
              ) : actionState === "done" ? (
                <Check
                  size={14}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              ) : actionState === "error" ? (
                <RefreshCw
                  size={14}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              ) : null}
              <span>{actionButtonLabel}</span>
            </button>
          </motion.div>
        </section>

        <span className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </span>
      </section>
    );
  },
);

AccountHealth.displayName = "AccountHealth";
