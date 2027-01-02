"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronUp,
  CircleAlert,
  CreditCard,
  Sparkles,
  Square,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import { Button } from "../../button/button";
import {
  isAbortError,
  useInView,
} from "../../lib/ai-stream";
import { motionTokens } from "../../lib/motion-tokens";
import { TextShimmer } from "../../text-shimmer/text-shimmer";
import styles from "./ai-insight-card.module.css";

export interface InsightMetric {
  label: string;
  period: string;
  value: number;
  previous: number;
  comparisonLabel?: string;
  series: number[];
  previousSeries?: number[];
  points?: string[];
  legend?: { current: string; previous: string };
  format?: (value: number) => string;
  lowerIsBetter?: boolean;
}

export interface InsightSegment {
  text: string;
  driver?: string;
}

export interface InsightDriver {
  id: string;
  label: string;
  delta: number;
  point: number;
}

export interface Insight {
  segments: InsightSegment[];
  drivers: InsightDriver[];
}

export interface InsightFollowUp {
  id: string;
  label: string;
  insight?: Insight;
}

export interface InsightCardLabels {
  explain: string;
  stop: string;
  hide: string;
  retry: string;
  simulated: string;
  chart: string;
}

export interface AiInsightCardProps
  extends Omit<HTMLAttributes<HTMLElement>, "onChange"> {
  metric?: InsightMetric;
  insight?: Insight;
  followUps?: InsightFollowUp[];
  explain?: (request: {
    metric: InsightMetric;
    followUp?: InsightFollowUp;
    signal: AbortSignal;
  }) => Promise<Insight>;
  onExplain?: (followUp?: InsightFollowUp) => void;
  autoPlay?: boolean;
  thinkingLabel?: string;
  source?: { label: string; icon?: ReactNode } | null;
  model?: { label: string; icon?: ReactNode } | null;
  labels?: Partial<InsightCardLabels>;
}

type InsightStatus =
  | "closed"
  | "loading"
  | "streaming"
  | "paused"
  | "ready"
  | "error";

interface ChartPoint {
  x: number;
  y: number;
}

const sampleMetric: InsightMetric = {
  label: "Net revenue",
  period: "Oct 20 to 26",
  value: 482100,
  previous: 515000,
  comparisonLabel: "vs last week",
  series: [469, 448, 433, 458, 468, 451, 468, 424, 440],
  previousSeries: [462, 472, 476, 474, 468, 459, 447, 428, 428],
  points: [
    "Mon, Oct 20",
    "Tue, Oct 21",
    "Wed, Oct 22",
    "Thu, Oct 23",
    "Thu, 8 PM",
    "Fri, Oct 24",
    "Sat, Oct 25",
    "Sun, 8 AM",
    "Sun, Oct 26",
  ],
  legend: { current: "This week", previous: "Last week" },
  format: (value) => `$${(value / 1000).toFixed(1)}k`,
};

const sampleInsight: Insight = {
  segments: [
    {
      text: "This week is $13.2k above the Q3 weekly average of $468.9k. ",
    },
    {
      text: "New business in North America ran ahead from Monday, ",
      driver: "new-business",
    },
    {
      text: "and Enterprise expansion landed on Sunday. ",
      driver: "expansion",
    },
    {
      text: "Only failed card payments on Thursday fell below the Q3 pace.",
      driver: "payments",
    },
  ],
  drivers: [
    {
      id: "new-business",
      label: "New business, NA",
      delta: 9800,
      point: 0,
    },
    {
      id: "expansion",
      label: "Expansion, Enterprise",
      delta: 6600,
      point: 8,
    },
    {
      id: "payments",
      label: "Failed payments, NA",
      delta: -3200,
      point: 4,
    },
  ],
};

const sampleFollowUps: InsightFollowUp[] = [
  {
    id: "quarter",
    label: "Compare to last quarter",
    insight: {
      segments: [
        {
          text: "Quarter to date is 11.8% ahead of the same point last quarter. ",
        },
        {
          text: "Enterprise renewals are the largest positive driver, while ",
          driver: "renewals",
        },
        {
          text: "new logo velocity is still behind plan.",
          driver: "logos",
        },
      ],
      drivers: [
        {
          id: "renewals",
          label: "Enterprise renewals",
          delta: 57400,
          point: 8,
        },
        {
          id: "logos",
          label: "New logo velocity",
          delta: -12100,
          point: 1,
        },
      ],
    },
  },
  {
    id: "plan",
    label: "Break down by plan",
    insight: {
      segments: [
        {
          text: "Scale contributed most of the increase as teams added seats. ",
          driver: "scale",
        },
        {
          text: "Starter stayed steady, while ",
          driver: "starter",
        },
        {
          text: "Enterprise discounts held the total back.",
          driver: "discounts",
        },
      ],
      drivers: [
        {
          id: "scale",
          label: "Scale plans",
          delta: 58100,
          point: 0,
        },
        {
          id: "starter",
          label: "Starter plans",
          delta: 13400,
          point: 5,
        },
        {
          id: "discounts",
          label: "Enterprise discounts",
          delta: -9700,
          point: 7,
        },
      ],
    },
  },
];

const defaultSource = {
  label: "Stripe billing, 1,284 invoices",
  icon: <CreditCard size={14} strokeWidth={1.75} aria-hidden="true" />,
};

const defaultModel = {
  label: "UIora analysis",
  icon: <Sparkles size={14} strokeWidth={1.75} aria-hidden="true" />,
};

function signedFormat(value: number, format: (value: number) => string) {
  const absolute = format(Math.abs(value));
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${absolute}`;
}

function favorableDelta(value: number, lowerIsBetter: boolean) {
  return lowerIsBetter ? value <= 0 : value >= 0;
}

function pointPositions(values: number[], min: number, max: number) {
  const range = max - min || 1;
  return values.map((value, index) => ({
    x: values.length === 1 ? 50 : 2 + (index / (values.length - 1)) * 96,
    y: 34 + (1 - (value - min) / range) * 67,
  }));
}

function smoothPath(points: ChartPoint[]) {
  if (!points.length) return "";
  if (points.length === 1) {
    const point = points[0];
    return point ? `M ${point.x.toFixed(2)} ${point.y.toFixed(2)}` : "";
  }

  const commands = [
    `M ${points[0]?.x.toFixed(2)} ${points[0]?.y.toFixed(2)}`,
  ];
  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[index - 1] ?? points[index];
    const current = points[index];
    const next = points[index + 1];
    const following = points[index + 2] ?? next;
    if (!previous || !current || !next || !following) continue;
    const firstX = current.x + (next.x - previous.x) / 6;
    const firstY = current.y + (next.y - previous.y) / 6;
    const secondX = next.x - (following.x - current.x) / 6;
    const secondY = next.y - (following.y - current.y) / 6;
    commands.push(
      `C ${firstX.toFixed(2)} ${firstY.toFixed(2)} ${secondX.toFixed(2)} ${secondY.toFixed(2)} ${next.x.toFixed(2)} ${next.y.toFixed(2)}`,
    );
  }
  return commands.join(" ");
}

function revealWordEnds(text: string) {
  if (!text) return [];
  if (typeof Intl.Segmenter === "function") {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "word" });
    const ends: number[] = [];
    for (const part of segmenter.segment(text)) {
      ends.push(part.index + part.segment.length);
    }
    return ends;
  }

  const ends: number[] = [];
  const matcher = /\S+\s*/gu;
  let match = matcher.exec(text);
  while (match) {
    ends.push(match.index + match[0].length);
    match = matcher.exec(text);
  }
  return ends.length ? ends : [text.length];
}

function useInsightReveal(
  text: string,
  streaming: boolean,
  full: boolean,
  reduced: boolean,
) {
  const ends = useMemo(() => revealWordEnds(text), [text]);
  const initialCount = reduced || full ? ends.length : 0;
  const [progress, setProgress] = useState({
    text,
    shown: initialCount,
    deltaStart: 0,
  });
  const current =
    progress.text === text
      ? progress
      : { text, shown: initialCount, deltaStart: 0 };
  const shown = reduced || full
    ? ends.length
    : Math.min(current.shown, ends.length);
  const visibleLength = shown > 0 ? (ends[shown - 1] ?? 0) : 0;

  useEffect(() => {
    if (reduced || !streaming || shown >= ends.length) return;
    const timer = window.setTimeout(() => {
      const step = 3 + (shown % 5);
      const next = Math.min(shown + step, ends.length);
      setProgress({
        text,
        shown: next,
        deltaStart: shown > 0 ? (ends[shown - 1] ?? 0) : 0,
      });
    }, 34);
    return () => window.clearTimeout(timer);
  }, [ends, reduced, shown, streaming, text]);

  return {
    complete: reduced || full || shown >= ends.length,
    deltaStart: current.deltaStart,
    visibleLength: reduced || full ? text.length : visibleLength,
  };
}

function DriverSkeletons() {
  return (
    <ol className={styles.drivers} role="list" aria-hidden="true">
      {[62, 48, 54].map((width, index) => (
        <li className={styles.driver} key={index} data-state="unread">
          <span className={styles.rank} />
          <span className={styles.driverBody}>
            <span className={styles.skeleton}>
              <i style={{ width: `${width}%` }} />
            </span>
          </span>
          <span className={styles.bar} />
          <span className={styles.driverDelta} data-tone="neutral" />
        </li>
      ))}
    </ol>
  );
}

export const AiInsightCard = forwardRef<HTMLElement, AiInsightCardProps>(
  function AiInsightCard(
    {
      metric = sampleMetric,
      insight = sampleInsight,
      followUps = sampleFollowUps,
      explain,
      onExplain,
      autoPlay = !explain,
      thinkingLabel = "Reading invoices and renewals",
      source = defaultSource,
      model = defaultModel,
      labels,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const reduced = useReducedMotion() ?? false;
    const baseId = useId();
    const [rootRef, visible] = useInView<HTMLElement>();
    const [open, setOpen] = useState(false);
    const [status, setStatus] = useState<InsightStatus>("closed");
    const [answer, setAnswer] = useState<Insight | null>(null);
    const [activeFollowUp, setActiveFollowUp] = useState<InsightFollowUp>();
    const [error, setError] = useState("");
    const [selectedPoint, setSelectedPoint] = useState<number | null>(null);
    const [scrubbing, setScrubbing] = useState(false);
    const [interacted, setInteracted] = useState(false);
    const [announcement, setAnnouncement] = useState("");
    const controllerRef = useRef<AbortController | null>(null);
    const simulatedTimer = useRef<number | null>(null);
    const simulatedRef = useRef(false);
    const autoCycle = useRef(0);
    const requestRef = useRef(0);

    const copy: InsightCardLabels = {
      explain: "Explain",
      stop: "Stop",
      hide: "Hide",
      retry: "Retry",
      simulated: "Sample explanation shown. No analysis service was called.",
      chart: "Revenue trend",
      ...labels,
    };
    const format =
      metric.format ?? ((value: number) => value.toLocaleString("en-US"));
    const change = metric.value - metric.previous;
    const changePercent =
      metric.previous === 0 ? 0 : (change / metric.previous) * 100;
    const metricFavorable = favorableDelta(
      change,
      metric.lowerIsBetter ?? false,
    );
    const maxPoint = Math.max(
      metric.series.length,
      metric.previousSeries?.length ?? 0,
      1,
    );
    const series = Array.from(
      { length: maxPoint },
      (_, index) => metric.series[index] ?? metric.series.at(-1) ?? 0,
    );
    const previousSeries = metric.previousSeries
      ? Array.from(
          { length: maxPoint },
          (_, index) =>
            metric.previousSeries?.[index] ??
            metric.previousSeries?.at(-1) ??
            0,
        )
      : [];
    const allValues = [...series, ...previousSeries];
    const rawMin = allValues.length ? Math.min(...allValues) : 0;
    const rawMax = allValues.length ? Math.max(...allValues) : 1;
    const padding = rawMax === rawMin ? 1 : (rawMax - rawMin) * 0.14;
    const positions = pointPositions(series, rawMin - padding, rawMax + padding);
    const currentPath = smoothPath(positions);
    const previousPath = previousSeries.length
      ? smoothPath(
          pointPositions(previousSeries, rawMin - padding, rawMax + padding),
        )
      : "";
    const answerText = useMemo(
      () => answer?.segments.map((segment) => segment.text).join("") ?? "",
      [answer],
    );
    const segmentRanges = useMemo(() => {
      if (!answer) return [];
      let cursor = 0;
      return answer.segments.map((segment) => {
        const start = cursor;
        cursor += segment.text.length;
        return { segment, start, end: cursor };
      });
    }, [answer]);
    const reveal = useInsightReveal(
      answerText,
      status === "streaming" && !reduced,
      status === "ready" || reduced,
      reduced,
    );
    const activeDrivers = new Set<string>();
    const reachedDrivers = new Set<string>();
    for (const range of segmentRanges) {
      if (!range.segment.driver || reveal.visibleLength <= range.start) {
        continue;
      }
      reachedDrivers.add(range.segment.driver);
      if (
        status === "streaming" &&
        !reduced &&
        reveal.visibleLength < range.end
      ) {
        activeDrivers.add(range.segment.driver);
      }
    }
    const shownDrivers = answer?.drivers.slice(0, 3) ?? [];
    const maxDriver = Math.max(
      ...shownDrivers.map((driver) => Math.abs(driver.delta)),
      1,
    );
    const panelId = `${baseId}-answer`;

    function abortCurrent() {
      controllerRef.current?.abort();
      controllerRef.current = null;
      if (simulatedTimer.current !== null) {
        window.clearTimeout(simulatedTimer.current);
        simulatedTimer.current = null;
      }
      requestRef.current += 1;
    }

    useEffect(
      () => () => {
        controllerRef.current?.abort();
        if (simulatedTimer.current !== null) {
          window.clearTimeout(simulatedTimer.current);
        }
      },
      [],
    );

    useEffect(() => {
      if (!answer || status !== "streaming" || !reveal.complete) return;
      setStatus("ready");
      setAnnouncement(
        `${simulatedRef.current ? `${copy.simulated} ` : ""}${answerText}`,
      );
    }, [answer, answerText, copy.simulated, reveal.complete, status]);

    async function runExplain(
      followUp?: InsightFollowUp,
      automatic = false,
    ) {
      abortCurrent();
      if (!automatic) setInteracted(true);
      setActiveFollowUp(followUp);
      setOpen(true);
      setStatus("loading");
      setAnswer(null);
      setError("");
      setSelectedPoint(null);
      setAnnouncement(
        followUp ? `Answering: ${followUp.label}` : "Explaining the change",
      );
      onExplain?.(followUp);

      const request = requestRef.current;
      if (!explain) {
        simulatedRef.current = true;
        if (followUp && !followUp.insight) {
          const message = "No local answer is available for this follow-up.";
          setError(message);
          setStatus("error");
          setAnnouncement(message);
          return;
        }
        const local = followUp?.insight ?? insight;
        simulatedTimer.current = window.setTimeout(
          () => {
            simulatedTimer.current = null;
            if (request !== requestRef.current) return;
            setAnswer(local);
            setStatus(reduced ? "ready" : "streaming");
            if (reduced) {
              setAnnouncement(
                `${copy.simulated} ${local.segments
                  .map((segment) => segment.text)
                  .join("")}`,
              );
            }
          },
          reduced ? 0 : 480,
        );
        return;
      }

      simulatedRef.current = false;
      const controller = new AbortController();
      controllerRef.current = controller;
      try {
        const next = await explain({
          metric,
          followUp,
          signal: controller.signal,
        });
        if (request !== requestRef.current || controller.signal.aborted) {
          return;
        }
        setAnswer(next);
        setStatus(reduced ? "ready" : "streaming");
        if (reduced) {
          setAnnouncement(
            next.segments.map((segment) => segment.text).join(""),
          );
        }
      } catch (reason) {
        if (request !== requestRef.current || isAbortError(reason)) return;
        const message =
          reason instanceof Error
            ? reason.message
            : "The explanation could not be loaded.";
        setError(message);
        setStatus("error");
        setAnnouncement(`${message} The explanation failed.`);
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
        }
      }
    }

    function toggleExplain() {
      setInteracted(true);
      if (status === "loading") {
        abortCurrent();
        setOpen(false);
        setAnswer(null);
        setError("");
        setStatus("closed");
        setAnnouncement("Explanation stopped");
        return;
      }
      if (status === "streaming") {
        abortCurrent();
        setStatus("paused");
        setAnnouncement("Explanation stopped");
        return;
      }
      if (open) {
        abortCurrent();
        setOpen(false);
        setAnswer(null);
        setActiveFollowUp(undefined);
        setError("");
        setStatus("closed");
        setAnnouncement("Explanation hidden");
        return;
      }
      void runExplain();
    }

    useEffect(() => {
      if (!autoPlay || explain || !visible || reduced || interacted) return;
      const timer = window.setTimeout(() => {
        if (!interacted) {
          autoCycle.current = 0;
          void runExplain(undefined, true);
        }
      }, 900);
      return () => window.clearTimeout(timer);
      // The demo loop starts once; later cycles are intentionally reader driven.
    }, [autoPlay, explain, visible, reduced, interacted]);

    useEffect(() => {
      if (
        !autoPlay ||
        explain ||
        !visible ||
        reduced ||
        interacted ||
        status !== "ready" ||
        !answer
      ) {
        return;
      }
      const options: (InsightFollowUp | undefined)[] = [
        undefined,
        ...followUps.filter((followUp) => followUp.insight),
      ];
      if (options.length < 2) return;
      const timer = window.setTimeout(() => {
        if (interacted) return;
        const next = (autoCycle.current + 1) % options.length;
        autoCycle.current = next;
        void runExplain(options[next], true);
      }, 3600);
      return () => window.clearTimeout(timer);
      // Follow-ups cycle only while the sample card remains visible and untouched.
    }, [
      answer,
      autoPlay,
      explain,
      followUps,
      interacted,
      reduced,
      status,
      visible,
    ]);

    function choosePoint(index: number) {
      if (!series.length) return;
      setSelectedPoint(
        Math.min(Math.max(index, 0), series.length - 1),
      );
    }

    function onChartKeyDown(event: KeyboardEvent<HTMLDivElement>) {
      setInteracted(true);
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        choosePoint(
          selectedPoint === null ? series.length - 1 : selectedPoint - 1,
        );
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        choosePoint(selectedPoint === null ? 0 : selectedPoint + 1);
      } else if (event.key === "Home") {
        event.preventDefault();
        choosePoint(0);
      } else if (event.key === "End") {
        event.preventDefault();
        choosePoint(series.length - 1);
      } else if (event.key === "Escape") {
        setSelectedPoint(null);
      }
    }

    function scrub(event: PointerEvent<HTMLDivElement>) {
      if (!scrubbing && event.type === "pointermove") return;
      const bounds = event.currentTarget.getBoundingClientRect();
      if (!bounds.width) return;
      const ratio = (event.clientX - bounds.left) / bounds.width;
      choosePoint(Math.round(ratio * (series.length - 1)));
    }

    const stopping = status === "loading" || status === "streaming";
    const buttonLabel = stopping
      ? copy.stop
      : open
        ? copy.hide
        : copy.explain;
    const readout =
      selectedPoint === null
        ? null
        : {
            value: format(series[selectedPoint] ?? 0),
            label:
              metric.points?.[selectedPoint] ?? `Point ${selectedPoint + 1}`,
            x: positions[selectedPoint]?.x ?? 50,
          };
    const axisStart = metric.points?.[0] ?? "";
    const axisEnd =
      metric.points?.[Math.max(series.length - 1, 0)] ??
      metric.points?.at(-1) ??
      "";
    const answerVisible =
      Boolean(answer) &&
      (status === "streaming" || status === "paused" || status === "ready");

    return (
      <section
        {...props}
        ref={(node) => {
          rootRef.current = node;
          if (typeof forwardedRef === "function") forwardedRef(node);
          else if (forwardedRef) forwardedRef.current = node;
        }}
        className={[styles.root, className].filter(Boolean).join(" ")}
        aria-label={`${metric.label}, ${metric.period}`}
      >
        <header className={styles.head}>
          <div className={styles.titleRow}>
            <h3 className={styles.title}>{metric.label}</h3>
            <span className={styles.period}>{metric.period}</span>
          </div>
          <Button
            className={styles.explain}
            variant="secondary"
            size="sm"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={toggleExplain}
          >
            {stopping ? (
              <Square
                size={12}
                fill="currentColor"
                strokeWidth={0}
                aria-hidden="true"
              />
            ) : open ? (
              <ChevronUp
                size={16}
                strokeWidth={1.75}
                aria-hidden="true"
              />
            ) : (
              <Sparkles
                className={styles.explainGlyph}
                size={16}
                strokeWidth={1.75}
                aria-hidden="true"
              />
            )}
            {buttonLabel}
          </Button>
        </header>

        <div className={styles.valueRow}>
          <span className={styles.value}>{format(metric.value)}</span>
          <span
            className={styles.delta}
            data-tone={metricFavorable ? "positive" : "negative"}
          >
            {change > 0 ? "+" : change < 0 ? "−" : ""}
            {Math.abs(changePercent).toFixed(1)}%
          </span>
          <span className={styles.compare}>
            {metric.comparisonLabel ?? `vs ${format(metric.previous)}`}
          </span>
          {metric.legend ? (
            <span className={styles.legend} aria-hidden="true">
              <span className={styles.legendItem}>
                <i className={styles.swatchCurrent} />
                {metric.legend.current}
              </span>
              <span className={styles.legendItem}>
                <i className={styles.swatchPrevious} />
                {metric.legend.previous}
              </span>
            </span>
          ) : null}
        </div>

        <div
          className={styles.chart}
          role="group"
          tabIndex={0}
          aria-label={`${copy.chart}. Use the arrow keys to read each point.`}
          onKeyDown={onChartKeyDown}
          onPointerDown={(event) => {
            setInteracted(true);
            event.currentTarget.setPointerCapture?.(event.pointerId);
            setScrubbing(true);
            scrub(event);
          }}
          onPointerMove={scrub}
          onPointerUp={(event) => {
            if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
              event.currentTarget.releasePointerCapture?.(event.pointerId);
            }
            setScrubbing(false);
          }}
          onPointerCancel={() => setScrubbing(false)}
        >
          <svg
            className={styles.chartSvg}
            viewBox="0 0 100 112"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <line
              className={styles.baseline}
              x1="0"
              x2="100"
              y1="111.5"
              y2="111.5"
            />
            {previousPath ? (
              <path
                className={styles.previousLine}
                d={previousPath}
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
            <path
              className={styles.currentLine}
              d={currentPath}
              vectorEffect="non-scaling-stroke"
            />
            {answer?.drivers.slice(0, 3).map((driver) => {
              const pointIndex = Math.min(
                Math.max(driver.point, 0),
                positions.length - 1,
              );
              const position = positions[pointIndex];
              if (!position) return null;
              const state = activeDrivers.has(driver.id)
                ? "active"
                : reachedDrivers.has(driver.id)
                  ? "mentioned"
                  : "unread";
              return (
                <g
                  key={driver.id}
                  className={styles.annotationMark}
                  data-state={state}
                >
                  <line
                    className={styles.annotationGuide}
                    x1={position.x}
                    x2={position.x}
                    y1="25"
                    y2={Math.max(position.y - 5, 29)}
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              );
            })}
          </svg>

          {answer?.drivers.slice(0, 3).map((driver) => {
            const pointIndex = Math.min(
              Math.max(driver.point, 0),
              positions.length - 1,
            );
            const position = positions[pointIndex];
            if (!position) return null;
            const state = activeDrivers.has(driver.id)
              ? "active"
              : reachedDrivers.has(driver.id)
                ? "mentioned"
                : "unread";
            return (
              <span
                key={`dot-${driver.id}`}
                className={styles.annotationDot}
                data-state={state}
                style={{
                  left: `${position.x}%`,
                  top: `${(position.y / 112) * 100}%`,
                }}
                aria-hidden="true"
              />
            );
          })}

          {answer?.drivers.slice(0, 3).map((driver) => {
            const pointIndex = Math.min(
              Math.max(driver.point, 0),
              positions.length - 1,
            );
            const position = positions[pointIndex];
            if (!position) return null;
            const state = activeDrivers.has(driver.id)
              ? "active"
              : reachedDrivers.has(driver.id)
                ? "mentioned"
                : "unread";
            const Direction =
              driver.delta >= 0 ? ArrowUpRight : ArrowDownRight;
            return (
              <span
                key={driver.id}
                className={styles.annotationBadge}
                data-state={state}
                style={{ left: `${position.x}%` }}
                aria-hidden="true"
              >
                <Direction size={14} strokeWidth={1.75} />
              </span>
            );
          })}

          {readout ? (
            <span
              className={styles.readout}
              style={{ left: `${Math.min(Math.max(readout.x, 12), 88)}%` }}
              aria-live="polite"
            >
              <small>{readout.label}</small>
              <strong>{readout.value}</strong>
            </span>
          ) : null}
        </div>

        <div className={styles.axis} aria-hidden="true">
          <span>{axisStart}</span>
          <span>{axisEnd}</span>
        </div>

        <AnimatePresence initial={false}>
          {open ? (
            <motion.div
              id={panelId}
              layout="size"
              className={styles.panelClip}
              initial={reduced ? false : { height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
              transition={
                reduced ? { duration: 0 } : motionTokens.spring.smooth
              }
              aria-busy={status === "loading" || undefined}
            >
              <div className={styles.panel}>
                {status === "loading" ? (
                  <TextShimmer
                    active
                    as="p"
                    className={styles.thinking}
                  >
                    {thinkingLabel}
                  </TextShimmer>
                ) : null}

                {status === "error" ? (
                  <div className={styles.error} role="alert">
                    <CircleAlert
                      size={15}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>{error}</span>
                    <button
                      type="button"
                      onClick={() => void runExplain(activeFollowUp)}
                    >
                      {copy.retry}
                    </button>
                  </div>
                ) : null}

                {answerVisible && answer ? (
                  <>
                    <div className={styles.textBox}>
                      <p className={styles.ghost} aria-hidden="true">
                        {answerText}
                      </p>
                      <p className={styles.answer}>
                        {segmentRanges.map((range) => {
                          const visible = Math.min(
                            range.segment.text.length,
                            reveal.visibleLength - range.start,
                          );
                          if (visible <= 0) return null;
                          const text = range.segment.text.slice(0, visible);
                          const deltaStart = Math.max(
                            reveal.deltaStart - range.start,
                            0,
                          );
                          const deltaEnd = Math.min(
                            reveal.visibleLength - range.start,
                            visible,
                          );
                          const hasChunk =
                            status === "streaming" &&
                            !reduced &&
                            deltaEnd > deltaStart;
                          const content = hasChunk ? (
                            <>
                              {text.slice(0, deltaStart)}
                              <span data-ai-stream-chunk="">
                                {text.slice(deltaStart, deltaEnd)}
                              </span>
                              {text.slice(deltaEnd)}
                            </>
                          ) : (
                            text
                          );
                          if (!range.segment.driver) {
                            return (
                              <span key={range.start}>{content}</span>
                            );
                          }
                          return (
                            <span
                              key={range.start}
                              className={styles.mention}
                              data-state={
                                activeDrivers.has(range.segment.driver)
                                  ? "active"
                                  : "mentioned"
                              }
                            >
                              {content}
                            </span>
                          );
                        })}
                      </p>
                    </div>

                    <ol
                      className={styles.drivers}
                      role="list"
                      aria-label={`${metric.label} drivers`}
                    >
                      {shownDrivers.map((driver) => {
                        const state = activeDrivers.has(driver.id)
                          ? "active"
                          : reachedDrivers.has(driver.id)
                            ? "mentioned"
                            : "unread";
                        const shown = state !== "unread";
                        const favorable = favorableDelta(
                          driver.delta,
                          metric.lowerIsBetter ?? false,
                        );
                        const Direction =
                          driver.delta >= 0
                            ? ArrowUpRight
                            : ArrowDownRight;
                        const share =
                          Math.abs(driver.delta) / maxDriver;
                        return (
                          <li
                            className={styles.driver}
                            key={driver.id}
                            data-state={state}
                            aria-hidden={!shown || undefined}
                          >
                            <span className={styles.rank} aria-hidden="true">
                              <Direction
                                size={13}
                                strokeWidth={1.75}
                              />
                            </span>
                            <span className={styles.driverBody}>
                              <span
                                className={styles.skeleton}
                                aria-hidden="true"
                              >
                                <i
                                  style={{
                                    width: `${58 + share * 30}%`,
                                  }}
                                />
                              </span>
                              <span className={styles.driverLabel}>
                                {driver.label}
                              </span>
                            </span>
                            <span className={styles.bar} aria-hidden="true">
                              <i
                                style={
                                  {
                                    "--share": share,
                                  } as CSSProperties
                                }
                              />
                            </span>
                            <span
                              className={styles.driverDelta}
                              data-tone={favorable ? "positive" : "negative"}
                            >
                              {signedFormat(driver.delta, format)}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  </>
                ) : status === "loading" ? (
                  <DriverSkeletons />
                ) : null}

                {followUps.length && status !== "error" ? (
                  <div
                    className={styles.chips}
                    role="group"
                    aria-label="Follow-up questions"
                  >
                    {followUps.map((followUp) => (
                      <button
                        className={styles.chip}
                        key={followUp.id}
                        type="button"
                        aria-pressed={activeFollowUp?.id === followUp.id}
                        disabled={status === "loading" || status === "streaming"}
                        onClick={() => void runExplain(followUp)}
                      >
                        {followUp.label}
                      </button>
                    ))}
                  </div>
                ) : null}

                {answer &&
                (source || model) &&
                (status === "streaming" ||
                  status === "paused" ||
                  status === "ready") ? (
                  <footer className={styles.footer}>
                    {source ? (
                      <span className={styles.meta}>
                        {source.icon}
                        <span className={styles.metaText}>
                          {source.label}
                        </span>
                      </span>
                    ) : null}
                    {model ? (
                      <span className={styles.meta}>
                        {model.icon}
                        <span className={styles.metaText}>{model.label}</span>
                      </span>
                    ) : null}
                  </footer>
                ) : null}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <span className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </span>
      </section>
    );
  },
);
