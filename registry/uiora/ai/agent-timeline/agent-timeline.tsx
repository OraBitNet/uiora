"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import {
  Check,
  CircleX,
  CornerDownRight,
  FileText,
  Globe2,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import {
  ClaudeMark,
  GeminiMark,
  GitHubMark,
  OpenAIMark,
  PostgreSQLMark,
} from "../../lib/ai-marks";
import { formatDuration } from "../../lib/agent-runtime";
import { cx } from "../../lib/cx";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./agent-timeline.module.css";

export type AgentTimelineSpanKind = "thinking" | "tool" | "waiting";

export interface AgentTimelineAgent {
  id: string;
  name: string;
  model?: string;
  role?: string;
  color?: string;
  mark?: ReactNode;
  price?: number;
}

export interface AgentTimelineTool {
  name: string;
  mark?: ReactNode;
}

export interface AgentTimelineSpan {
  id?: string;
  agentId: string;
  kind: AgentTimelineSpanKind;
  start: number;
  end?: number;
  label: string;
  detail?: string;
  tool?: string | AgentTimelineTool;
  tokens?: number;
  cost?: number;
  status?: "ok" | "failed";
  retry?: boolean;
}

export interface AgentTimelineHandoff {
  from: string;
  to: string;
  at: number;
  label?: string;
}

export interface AgentTimelineRun {
  title?: string;
  agents: AgentTimelineAgent[];
  spans: AgentTimelineSpan[];
  handoffs?: AgentTimelineHandoff[];
  duration?: number;
  startedAt?: number;
}

export interface AgentTimelineProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onSelect"> {
  run?: AgentTimelineRun;
  agents?: AgentTimelineAgent[];
  spans?: AgentTimelineSpan[];
  handoffs?: AgentTimelineHandoff[];
  title?: string;
  autoPlay?: boolean;
  speed?: number;
  speeds?: number[];
  live?: boolean;
  onSpanSelect?: (span: AgentTimelineSpan | null) => void;
  onComplete?: () => void;
  style?: CSSProperties;
  loading?: boolean;
}

interface PreparedSpan extends AgentTimelineSpan {
  source: AgentTimelineSpan;
  key: string;
  row: number;
  start: number;
  end: number;
  open: boolean;
  index: number;
}

interface HandoffLink {
  key: string;
  fromRow: number;
  toRow: number;
  from: string;
  to: string;
  at: number;
  path: string;
  startPosition: string;
  endPosition: string;
  startColumn: number;
  endColumn: number;
  label?: string;
}

const sampleRun: AgentTimelineRun = {
  title: "Checkout conversion drop on Oct 14",
  duration: 26.4,
  agents: [
    {
      id: "lead",
      name: "Orchestrator",
      model: "Claude Opus 5.5",
      role: "Lead",
      color: "var(--series-1)",
      price: 6,
    },
    {
      id: "checker",
      name: "Checker",
      model: "GPT-6 Luna",
      role: "Logs",
      color: "var(--foreground)",
      price: 2,
    },
    {
      id: "researcher",
      name: "Researcher",
      model: "Claude Sonnet 5.5",
      role: "Research",
      color: "var(--series-2)",
      price: 2.5,
    },
    {
      id: "analyst",
      name: "Analyst",
      model: "Claude Haiku 5.5",
      role: "Metrics",
      color: "var(--series-3)",
      price: 2.2,
    },
    {
      id: "writer",
      name: "Writer",
      model: "Gemini 3.8 Flash",
      role: "Summary",
      color: "var(--series-4)",
      price: 0.5,
    },
  ],
  spans: [
    {
      id: "plan",
      agentId: "lead",
      kind: "thinking",
      start: 0,
      end: 1.8,
      label: "Planned the investigation",
      detail: "Split the drop into checkout events, release timing, and provider health.",
      tokens: 2000,
    },
    {
      id: "wait-checker",
      agentId: "lead",
      kind: "waiting",
      start: 1.8,
      end: 9.7,
      label: "Waiting for log analysis",
    },
    {
      id: "wait-researcher",
      agentId: "lead",
      kind: "thinking",
      start: 9.7,
      end: 11.2,
      label: "Reviewed provider findings",
      detail: "Confirmed the provider remained healthy during the conversion drop.",
      tokens: 1000,
    },
    {
      id: "compare",
      agentId: "lead",
      kind: "thinking",
      start: 11.2,
      end: 16.8,
      label: "Compared the leading signals",
      detail: "Matched the first failing requests to the tax calculation rollout.",
      tokens: 3400,
      cost: 0.095,
    },
    {
      id: "wait-writer",
      agentId: "lead",
      kind: "waiting",
      start: 16.8,
      end: 26.2,
      label: "Waiting for the summary",
    },
    {
      id: "checker-plan",
      agentId: "checker",
      kind: "thinking",
      start: 1.8,
      end: 3,
      label: "Focused the error query",
      detail: "Scoped the search to completed payment attempts in the checkout service.",
      tokens: 1300,
    },
    {
      id: "checker-query",
      agentId: "checker",
      kind: "tool",
      tool: "Datadog",
      start: 3,
      end: 5,
      label: "Searched checkout error groups",
      detail: "Found a spike in tax-region validation failures after 14:20 UTC.",
      tokens: 2800,
    },
    {
      id: "checker-inspect",
      agentId: "checker",
      kind: "tool",
      tool: "Datadog",
      start: 5,
      end: 6.9,
      label: "Compared failing request samples",
      detail: "The stale cache key appeared only on requests routed through eu-west.",
      tokens: 1900,
    },
    {
      id: "checker-think",
      agentId: "checker",
      kind: "thinking",
      start: 6.9,
      end: 9.7,
      label: "Clustered the failures",
      detail: "Grouped the errors by release, region, and cache hit ratio.",
      tokens: 1100,
    },
    {
      id: "research-plan",
      agentId: "researcher",
      kind: "thinking",
      start: 1.9,
      end: 3.2,
      label: "Planned the provider check",
      detail: "Checked internal status notes and regional incident reports.",
      tokens: 1200,
    },
    {
      id: "research-search",
      agentId: "researcher",
      kind: "tool",
      tool: "Web search",
      start: 3.2,
      end: 4.9,
      label: "Checked the payment provider status",
      detail: "No provider-wide incident overlapped with the conversion drop.",
      tokens: 1900,
    },
    {
      id: "research-docs",
      agentId: "researcher",
      kind: "tool",
      tool: "Web search",
      start: 5,
      end: 6.8,
      label: "Reviewed the regional release notes",
      detail: "The latency change was isolated and did not explain the validation error.",
      tokens: 2100,
    },
    {
      id: "research-think",
      agentId: "researcher",
      kind: "thinking",
      start: 6.8,
      end: 9.8,
      label: "Ruled out the provider",
      detail: "Provider health stayed normal throughout the affected window.",
      tokens: 1000,
    },
    {
      id: "analyst-plan",
      agentId: "analyst",
      kind: "thinking",
      start: 2.1,
      end: 3.2,
      label: "Selected the comparison window",
      detail: "Compared the rollout hour with the same hour one week earlier.",
      tokens: 1200,
    },
    {
      id: "analyst-query-failed",
      agentId: "analyst",
      kind: "tool",
      tool: "PostgreSQL",
      start: 3.3,
      end: 4.4,
      label: "Queried tax-region mismatches",
      detail: "The first query timed out before scanning the full events table.",
      status: "failed",
      tokens: 1600,
    },
    {
      id: "analyst-query-retry",
      agentId: "analyst",
      kind: "tool",
      tool: "PostgreSQL",
      start: 4.5,
      end: 6.2,
      label: "Retried with the indexed window",
      detail: "The narrowed query returned the affected region and release.",
      retry: true,
      tokens: 2364,
    },
    {
      id: "analyst-think",
      agentId: "analyst",
      kind: "thinking",
      start: 6.2,
      end: 9.8,
      label: "Found the region mismatch",
      detail: "A stale cache path returned the previous tax region after deploy.",
      tokens: 1800,
    },
    {
      id: "writer-plan",
      agentId: "writer",
      kind: "thinking",
      start: 16.8,
      end: 19.4,
      label: "Outlined the incident summary",
      detail: "Organized the finding around cause, impact, and the proposed fix.",
      tokens: 900,
    },
    {
      id: "writer-draft",
      agentId: "writer",
      kind: "tool",
      tool: "Notion",
      start: 19.4,
      end: 21.8,
      label: "Drafted the incident report",
      detail: "Added the trace, affected cohort, and return-to-normal metric.",
      tokens: 1800,
    },
    {
      id: "writer-wait",
      agentId: "writer",
      kind: "waiting",
      start: 21.8,
      end: 24.8,
      label: "Waiting for review",
    },
    {
      id: "writer-publish",
      agentId: "writer",
      kind: "tool",
      tool: "Notion",
      start: 24.8,
      end: 26.2,
      label: "Published the report",
      detail: "Shared the final report with the checkout and platform teams.",
      tokens: 600,
    },
  ],
  handoffs: [
    { from: "lead", to: "checker", at: 1.8, label: "Find the failing request group" },
    { from: "lead", to: "researcher", at: 1.9, label: "Check provider health" },
    { from: "lead", to: "analyst", at: 2.1, label: "Compare regional metrics" },
    { from: "checker", to: "lead", at: 9.7, label: "Failures cluster after deploy" },
    { from: "researcher", to: "lead", at: 9.8, label: "No provider incident" },
    { from: "analyst", to: "lead", at: 9.8, label: "Tax region mismatch" },
    { from: "lead", to: "writer", at: 16.8, label: "Draft the incident summary" },
    { from: "writer", to: "lead", at: 26.2, label: "Report published" },
  ],
};

const tokenNumber = new Intl.NumberFormat("en-US");
const axisSteps = [0.5, 1, 2, 2.5, 5, 10, 15, 30, 60, 120, 300];

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function formatSeconds(value: number) {
  return `${Math.max(0, value).toFixed(1)}s`;
}

function formatAxisSeconds(value: number) {
  return `${Number.isInteger(value) ? value : value.toFixed(1)}s`;
}

function fallbackAgentColor(index: number) {
  if (index === 0) return "var(--foreground)";
  return `var(--series-${((index - 1) % 4) + 1})`;
}

function modelProvider(agent: AgentTimelineAgent) {
  const model = agent.model?.toLowerCase() ?? "";
  if (model.includes("claude")) return "claude";
  if (model.includes("gpt") || model.includes("openai")) return "openai";
  if (model.includes("gemini")) return "gemini";
  return "other";
}

function modelMark(agent: AgentTimelineAgent) {
  if (agent.mark) return agent.mark;
  switch (modelProvider(agent)) {
    case "claude":
      return <ClaudeMark />;
    case "openai":
      return <OpenAIMark />;
    case "gemini":
      return <GeminiMark />;
    default:
      return null;
  }
}

function toolInfo(tool: AgentTimelineSpan["tool"]) {
  if (!tool) return null;
  const name = typeof tool === "string" ? tool : tool.name;
  const customMark = typeof tool === "string" ? undefined : tool.mark;
  const lower = name.toLowerCase();
  let mark: ReactNode = customMark;

  if (!mark) {
    if (lower.includes("postgres") || lower.includes("database")) {
      mark = <PostgreSQLMark />;
    } else if (lower.includes("github") || lower.includes("git")) {
      mark = <GitHubMark />;
    } else if (lower.includes("notion") || lower.includes("document")) {
      mark = <FileText size={13} />;
    } else if (lower.includes("web") || lower.includes("search")) {
      mark = <Globe2 size={13} />;
    }
  }

  return { name, mark };
}

function makeTicks(duration: number) {
  const target = Math.max(0.01, duration / 6);
  const step = axisSteps.find((candidate) => candidate >= target) ?? 300;
  const count = Math.floor(duration / step);
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}

function makeSpans(
  agents: AgentTimelineAgent[],
  spans: AgentTimelineSpan[],
) {
  const rowById = new Map(agents.map((agent, index) => [agent.id, index]));
  return spans
    .map((span, index) => {
      const row = rowById.get(span.agentId);
      if (row === undefined) return null;
      const start = Number.isFinite(span.start) ? Math.max(0, span.start) : 0;
      const end = Math.max(
        start,
        Number.isFinite(span.end) ? (span.end as number) : start,
      );
      return {
        ...span,
        source: span,
        key: span.id ?? `${span.agentId}-${start}-${index}`,
        row,
        start,
        end,
        open: span.end === undefined,
        index,
      } satisfies PreparedSpan;
    })
    .filter((span): span is PreparedSpan => span !== null)
    .sort(
      (left, right) =>
        left.row - right.row ||
        left.start - right.start ||
        left.end - right.end ||
        left.index - right.index,
    );
}

function calculateCost(
  agents: AgentTimelineAgent[],
  spans: AgentTimelineSpan[],
) {
  return spans.reduce((total, span) => {
    if (span.cost !== undefined) return total + span.cost;
    const agent = agents.find((item) => item.id === span.agentId);
    return total + ((span.tokens ?? 0) / 1_000_000) * (agent?.price ?? 0);
  }, 0);
}

function toPublicSpan(span: PreparedSpan): AgentTimelineSpan {
  return span.source;
}

function spanAccessibleLabel(
  span: PreparedSpan,
  agentName: string,
  duration: number,
) {
  const tool = toolInfo(span.tool)?.name;
  const kind =
    span.kind === "thinking"
      ? "thinking"
      : span.kind === "waiting"
        ? "waiting"
        : "tool call";
  const end = span.end > span.start ? span.end : duration;
  return [
    agentName,
    kind,
    tool,
    span.status === "failed" ? "failed" : undefined,
    span.retry ? "retry" : undefined,
    span.label,
    `${formatSeconds(span.start)} to ${formatSeconds(end)}`,
    span.tokens ? `${tokenNumber.format(span.tokens)} tokens` : undefined,
  ]
    .filter(Boolean)
    .join(", ");
}

function HatchPattern({
  id,
  className,
}: {
  id: string;
  className: string;
}) {
  return (
    <svg className={className} aria-hidden="true" focusable="false">
      <defs>
        <pattern
          id={id}
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-45)"
        >
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="7"
            stroke="currentColor"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

function AgentModelMark({ agent }: { agent: AgentTimelineAgent }) {
  const mark = modelMark(agent);
  if (!mark) return null;
  return (
    <span
      className={styles.modelMark}
      data-provider={modelProvider(agent)}
      aria-hidden="true"
    >
      {mark}
    </span>
  );
}

function ToolMark({ span }: { span: PreparedSpan }) {
  const tool = toolInfo(span.tool);
  if (!tool) return null;
  return (
    <span className={styles.toolMark} data-tool={tool.name.toLowerCase()}>
      {tool.mark}
    </span>
  );
}

export const AgentTimeline = forwardRef<HTMLDivElement, AgentTimelineProps>(
  function AgentTimeline(
    {
      run: providedRun,
      agents: agentOverride,
      spans: spanOverride,
      handoffs: handoffOverride,
      title,
      autoPlay,
      speed: initialSpeed = 1,
      speeds = [1, 2],
      live = false,
      onSpanSelect,
      onComplete,
      loading = false,
      className,
      style,
      ...props
    },
    ref,
  ) {
    const source = providedRun ?? sampleRun;
    const agents = agentOverride ?? source.agents;
    const spans = spanOverride ?? source.spans;
    const handoffs = handoffOverride ?? source.handoffs ?? [];
    const reducedMotion = Boolean(useReducedMotion());
    const baseDuration = Math.max(
      1,
      source.duration ?? 0,
      ...spans.map((span) => span.end ?? span.start),
    );
    const preparedSpans = useMemo(
      () => makeSpans(agents, spans),
      [agents, spans],
    );
    const rowSpans = useMemo(
      () =>
        agents.map((_, row) =>
          preparedSpans.filter((span) => span.row === row),
        ),
      [agents, preparedSpans],
    );
    const agentNames = useMemo(
      () => new Map(agents.map((agent) => [agent.id, agent.name])),
      [agents],
    );
    const shouldAutoPlay = Boolean(
      autoPlay ?? (!providedRun && !agentOverride && !spanOverride),
    );
    const firstSpanKey = preparedSpans[0]?.key ?? null;
    const componentId = useId().replace(/[^a-zA-Z0-9_-]/g, "") || "timeline";
    const internalRef = useRef<HTMLElement>(null);
    const scrollerRef = useRef<HTMLDivElement>(null);
    const plotRef = useRef<HTMLDivElement>(null);
    const labelsRef = useRef<HTMLDivElement>(null);
    const spanRefs = useRef(new Map<string, HTMLButtonElement>());
    const timeRef = useRef(shouldAutoPlay ? 0 : baseDuration);
    const completedRef = useRef(false);
    const autoStartedRef = useRef(false);
    const liveStartRef = useRef<number | null>(source.startedAt ?? null);
    const draggingRef = useRef(false);
    const programmaticScrollRef = useRef(false);
    const scrollCooldownRef = useRef(0);
    const callbacksRef = useRef({ onComplete, onSpanSelect });
    const inView = useInView(internalRef, { amount: 0.35 });

    const [clock, setClock] = useState(shouldAutoPlay ? 0 : baseDuration);
    const [playing, setPlaying] = useState(false);
    const [speed, setSpeed] = useState(initialSpeed);
    const [hoveredKey, setHoveredKey] = useState<string | null>(null);
    const [pinnedKey, setPinnedKey] = useState<string | null>(null);
    const [rovingKey, setRovingKey] = useState<string | null>(firstSpanKey);
    const [announcement, setAnnouncement] = useState("");
    const [compact, setCompact] = useState(false);

    useImperativeHandle(
      ref,
      () => internalRef.current as HTMLDivElement,
      [],
    );

    useEffect(() => {
      const node = internalRef.current;
      if (!node || typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(([entry]) => {
        if (entry) setCompact(entry.contentRect.width < 520);
      });
      observer.observe(node);
      return () => observer.disconnect();
    }, []);

    callbacksRef.current = { onComplete, onSpanSelect };

    const displayDuration = live
      ? Math.max(baseDuration, Math.ceil(clock / 5) * 5, 5)
      : baseDuration;
    const clampedClock = Math.min(displayDuration, Math.max(0, clock));
    const finished =
      !live && !loading && clampedClock >= baseDuration - 0.02;
    const timelinePosition = `${clamp(clampedClock / displayDuration) * 100}%`;
    const ticks = useMemo(
      () => makeTicks(displayDuration),
      [displayDuration],
    );
    const playbackSpeeds = useMemo(() => {
      const valid = speeds.filter(
        (item) => Number.isFinite(item) && item > 0,
      );
      return valid.length > 0 ? valid : [1];
    }, [speeds]);

    const hoveredSpan =
      preparedSpans.find((span) => span.key === hoveredKey) ?? null;
    const pinnedSpan =
      preparedSpans.find((span) => span.key === pinnedKey) ?? null;
    const activeSpan = hoveredSpan ?? pinnedSpan;
    const activeAgent = activeSpan
      ? agents.find((agent) => agent.id === activeSpan.agentId)
      : undefined;

    const relatedAgents = useMemo(() => {
      if (!pinnedSpan) return null;
      const related = new Set([pinnedSpan.agentId]);
      for (const handoff of handoffs) {
        if (handoff.from === pinnedSpan.agentId) related.add(handoff.to);
        if (handoff.to === pinnedSpan.agentId) related.add(handoff.from);
      }
      return related;
    }, [handoffs, pinnedSpan]);

    const links = useMemo<HandoffLink[]>(() => {
      const rowById = new Map(agents.map((agent, index) => [agent.id, index]));
      return handoffs.flatMap((handoff, index) => {
        const fromRow = rowById.get(handoff.from);
        const toRow = rowById.get(handoff.to);
        if (fromRow === undefined || toRow === undefined) return [];

        const sourceSpans = rowSpans[fromRow] ?? [];
        const targetSpans = rowSpans[toRow] ?? [];
        const at = clamp(handoff.at, 0, displayDuration);
        const isDispatch = fromRow <= toRow;
        let startTime = at;
        let endTime = at;
        let elbowTime = at;

        if (isDispatch) {
          const target =
            targetSpans.find((span) => span.start >= at - 0.01) ??
            targetSpans[targetSpans.length - 1];
          startTime = at;
          elbowTime = at;
          endTime = target ? clamp(target.start, at, baseDuration) : at;
        } else {
          const source =
            [...sourceSpans]
              .reverse()
              .find(
                (span) =>
                  (span.open ? at : span.end) <= at + 0.01,
              ) ??
            sourceSpans[sourceSpans.length - 1];
          const target = targetSpans.find(
            (span) => span.start >= at - 0.01,
          );
          startTime = source
            ? clamp(source.open ? at : source.end, 0, at)
            : at;
          elbowTime = at;
          endTime = target
            ? clamp(target.start, at, baseDuration)
            : at;
        }

        const startColumn = (startTime / displayDuration) * 100;
        const elbowColumn = (elbowTime / displayDuration) * 100;
        const endColumn = (endTime / displayDuration) * 100;
        const yFrom = fromRow * 100 + 50;
        const yTo = toRow * 100 + 50;
        const path =
          Math.abs(startColumn - elbowColumn) < 0.01
            ? `M ${startColumn * 10} ${yFrom} L ${elbowColumn * 10} ${yTo} L ${endColumn * 10} ${yTo}`
            : `M ${startColumn * 10} ${yFrom} L ${elbowColumn * 10} ${yFrom} L ${elbowColumn * 10} ${yTo} L ${endColumn * 10} ${yTo}`;

        return [
          {
            key: `${handoff.from}-${handoff.to}-${handoff.at}-${index}`,
            fromRow,
            toRow,
            from: handoff.from,
            to: handoff.to,
            at,
            path,
            startPosition: `${startColumn}%`,
            endPosition: `${endColumn}%`,
            startColumn,
            endColumn,
            label: handoff.label,
          },
        ];
      });
    }, [agents, displayDuration, handoffs, rowSpans]);

    const visibleSpans = preparedSpans.filter(
      (span) => span.start <= clampedClock,
    );
    const reachedTokens = visibleSpans.reduce(
      (total, span) => total + (span.tokens ?? 0),
      0,
    );
    const reachedCost = calculateCost(agents, visibleSpans);
    const totalCost = calculateCost(agents, preparedSpans);
    const realWork = preparedSpans.reduce(
      (total, span) =>
        span.kind === "waiting"
          ? total
          : total +
            (span.open
              ? Math.max(0, baseDuration - span.start)
              : span.end - span.start),
      0,
    );
    const parallelFactor = Math.max(1, realWork / baseDuration);
    const statusKey = loading
      ? "loading"
      : finished
        ? "complete"
        : live
          ? "live"
          : playing
            ? "running"
            : "paused";
    const finalTimeText = formatSeconds(baseDuration);
    const finalTokenText = `${tokenNumber.format(
      preparedSpans.reduce((total, span) => total + (span.tokens ?? 0), 0),
    )} tokens`;
    const finalCostText = `$${totalCost.toFixed(2)}`;
    const currentCostText = `$${reachedCost.toFixed(2)}`;
    const currentTokenText = `${tokenNumber.format(reachedTokens)} tokens`;
    const currentTimeText = formatSeconds(clampedClock);

    let statusParts: Array<{ key: string; content: ReactNode; width?: string }> =
      [];
    if (loading) {
      statusParts = [{ key: "loading", content: "Loading trace" }];
    } else if (finished) {
      statusParts = [
        {
          key: "complete",
          content: (
            <>
              <Check size={13} aria-hidden="true" />
              <span>Complete</span>
            </>
          ),
        },
        {
          key: "agents",
          content: `${agents.length} ${agents.length === 1 ? "agent" : "agents"}`,
        },
        {
          key: "time",
          content: finalTimeText,
          width: `${Math.max(finalTimeText.length, 5)}ch`,
        },
        {
          key: "parallel",
          content: `${parallelFactor.toFixed(1)}x faster than sequential`,
        },
        {
          key: "cost",
          content: finalCostText,
          width: `${Math.max(finalCostText.length, 5)}ch`,
        },
      ];
    } else {
      statusParts = [
        {
          key: "phase",
          content: live ? "Live" : playing ? "Running" : "Paused",
        },
        {
          key: "time",
          content: currentTimeText,
          width: `${Math.max(finalTimeText.length, 5)}ch`,
        },
        {
          key: "tokens",
          content: currentTokenText,
          width: `${Math.max(finalTokenText.length, 12)}ch`,
        },
        {
          key: "cost",
          content: currentCostText,
          width: `${Math.max(finalCostText.length, 5)}ch`,
        },
      ];
    }

    const activeHandoff =
      activeSpan &&
      handoffs
        .filter(
          (handoff) =>
            handoff.label &&
            (handoff.from === activeSpan.agentId ||
              handoff.to === activeSpan.agentId),
        )
        .sort(
          (left, right) =>
            Math.abs(left.at - activeSpan.start) -
            Math.abs(right.at - activeSpan.start),
        )[0];
    const activeEnd = activeSpan
      ? activeSpan.open
        ? Math.max(
            activeSpan.start,
            live ? clampedClock : displayDuration,
          )
        : activeSpan.end
      : 0;
    const activeVisibleEnd = activeSpan
      ? clamp(activeEnd, activeSpan.start, Math.max(activeSpan.start, clampedClock))
      : 0;
    const detailPosition =
      activeSpan && activeSpan.end > activeSpan.start
        ? `${
            (((activeSpan.start + activeVisibleEnd) / 2) / displayDuration) * 100
          }%`
        : activeSpan
          ? `${(activeSpan.start / displayDuration) * 100}%`
          : "50%";
    const detailBelow = activeSpan ? activeSpan.row < 3 : false;

    function paintTimeline(value: number, total = displayDuration) {
      const plot = plotRef.current;
      if (!plot) return;
      plot.style.setProperty(
        "--timeline-position",
        `${clamp(value / Math.max(1, total)) * 100}%`,
      );
    }

    function keepPlayheadInView(value: number) {
      const scroller = scrollerRef.current;
      const plot = plotRef.current;
      const labels = labelsRef.current;
      if (!scroller || !plot || !labels) return;
      if (scroller.scrollWidth <= scroller.clientWidth + 1) return;
      const now = performance.now();
      if (now < scrollCooldownRef.current) return;

      const scrollerRect = scroller.getBoundingClientRect();
      const plotRect = plot.getBoundingClientRect();
      const head =
        plotRect.left -
        scrollerRect.left +
        scroller.scrollLeft +
        plotRect.width * clamp(value / displayDuration);
      const stickyEdge = labels.getBoundingClientRect().width + 12;
      const visibleStart = scroller.scrollLeft + stickyEdge;
      const visibleEnd = scroller.scrollLeft + scroller.clientWidth - 12;
      let target = scroller.scrollLeft;

      if (head > visibleEnd) target = head - scroller.clientWidth + 12;
      if (head < visibleStart) target = head - stickyEdge;

      if (Math.abs(target - scroller.scrollLeft) < 1) return;
      programmaticScrollRef.current = true;
      scroller.scrollLeft = Math.max(0, target);
      window.requestAnimationFrame(() => {
        programmaticScrollRef.current = false;
      });
    }

    function scrubTo(value: number) {
      if (live || loading) return;
      const next = clamp(value, 0, baseDuration);
      setPlaying(false);
      timeRef.current = next;
      setClock(next);
      paintTimeline(next, baseDuration);
      setAnnouncement(`Paused at ${formatSeconds(next)}.`);
    }

    function togglePlayback() {
      if (live || loading) return;
      if (playing) {
        setPlaying(false);
        setAnnouncement(`Paused at ${formatSeconds(timeRef.current)}.`);
        return;
      }
      if (completedRef.current || timeRef.current >= baseDuration - 0.02) {
        completedRef.current = false;
        timeRef.current = 0;
        setClock(0);
        paintTimeline(0, baseDuration);
      }
      setPlaying(true);
      setAnnouncement("Replay started.");
    }

    function restart() {
      if (live || loading) return;
      completedRef.current = false;
      timeRef.current = 0;
      setClock(0);
      paintTimeline(0, baseDuration);
      setPlaying(true);
      setAnnouncement("Replay restarted.");
    }

    function selectSpan(span: PreparedSpan) {
      const next = pinnedKey === span.key ? null : span;
      setPinnedKey(next?.key ?? null);
      setRovingKey(span.key);
      callbacksRef.current.onSpanSelect?.(
        next ? toPublicSpan(span) : null,
      );
      setAnnouncement(
        next ? `${span.label} pinned.` : `${span.label} unpinned.`,
      );
    }

    function focusSpan(key: string) {
      setRovingKey(key);
      spanRefs.current.get(key)?.focus();
    }

    function handleSpanKeyDown(
      event: ReactKeyboardEvent<HTMLButtonElement>,
      span: PreparedSpan,
    ) {
      const currentRow = rowSpans[span.row] ?? [];
      const currentIndex = currentRow.findIndex(
        (item) => item.key === span.key,
      );

      if (event.key === "Escape" && pinnedSpan) {
        event.preventDefault();
        event.stopPropagation();
        setPinnedKey(null);
        callbacksRef.current.onSpanSelect?.(null);
        setAnnouncement(`${pinnedSpan.label} unpinned.`);
        return;
      }

      if (event.key === "Home" || event.key === "End") {
        const target =
          event.key === "Home"
            ? currentRow[0]
            : currentRow[currentRow.length - 1];
        if (target) {
          event.preventDefault();
          focusSpan(target.key);
        }
        return;
      }

      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        const direction = event.key === "ArrowRight" ? 1 : -1;
        const target = currentRow[currentIndex + direction];
        if (target) {
          event.preventDefault();
          focusSpan(target.key);
        }
        return;
      }

      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      const direction = event.key === "ArrowDown" ? 1 : -1;
      let targetRow = span.row + direction;
      while (
        targetRow >= 0 &&
        targetRow < rowSpans.length &&
        (rowSpans[targetRow]?.length ?? 0) === 0
      ) {
        targetRow += direction;
      }
      const candidates = rowSpans[targetRow];
      if (!candidates?.length) return;
      const midpoint = (span.start + span.end) / 2;
      const target = candidates.reduce((best, candidate) => {
        const candidateMid = (candidate.start + candidate.end) / 2;
        const bestMid = (best.start + best.end) / 2;
        return Math.abs(candidateMid - midpoint) <
          Math.abs(bestMid - midpoint)
          ? candidate
          : best;
      });
      event.preventDefault();
      focusSpan(target.key);
    }

    function updateScrubFromPointer(clientX: number) {
      const plot = plotRef.current;
      if (!plot) return;
      const rect = plot.getBoundingClientRect();
      const ratio = clamp((clientX - rect.left) / Math.max(1, rect.width));
      scrubTo(ratio * baseDuration);
    }

    function beginScrub(event: ReactPointerEvent<HTMLDivElement>) {
      if (live || loading || event.button !== 0) return;
      draggingRef.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      updateScrubFromPointer(event.clientX);
    }

    function moveScrub(event: ReactPointerEvent<HTMLDivElement>) {
      if (!draggingRef.current) return;
      updateScrubFromPointer(event.clientX);
    }

    function endScrub(event: ReactPointerEvent<HTMLDivElement>) {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      setAnnouncement(`Paused at ${formatSeconds(timeRef.current)}.`);
    }

    function handleScrubKeyDown(
      event: ReactKeyboardEvent<HTMLDivElement>,
    ) {
      if (live || loading) return;
      let next: number | null = null;
      const step = event.shiftKey ? 5 : 0.5;
      if (event.key === "ArrowLeft") next = timeRef.current - step;
      if (event.key === "ArrowRight") next = timeRef.current + step;
      if (event.key === "PageDown") next = timeRef.current - 5;
      if (event.key === "PageUp") next = timeRef.current + 5;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = baseDuration;
      if (next === null) return;
      event.preventDefault();
      scrubTo(next);
    }

    useEffect(() => {
      const plot = plotRef.current;
      const next = shouldAutoPlay && !reducedMotion ? 0 : baseDuration;
      completedRef.current = false;
      autoStartedRef.current = false;
      timeRef.current = next;
      setClock(next);
      setPlaying(false);
      setHoveredKey(null);
      setPinnedKey(null);
      setRovingKey(firstSpanKey);
      setAnnouncement("");
      if (plot) {
        plot.style.setProperty(
          "--timeline-position",
          `${clamp(next / baseDuration) * 100}%`,
        );
      }
    }, [
      agentOverride,
      baseDuration,
      firstSpanKey,
      providedRun,
      reducedMotion,
      shouldAutoPlay,
      spanOverride,
    ]);

    useEffect(() => {
      if (!reducedMotion || !shouldAutoPlay || loading) return;
      completedRef.current = false;
      timeRef.current = baseDuration;
      setClock(baseDuration);
      setPlaying(false);
      paintTimeline(baseDuration, baseDuration);
    }, [baseDuration, loading, reducedMotion, shouldAutoPlay]);

    useEffect(() => {
      if (
        !inView ||
        !shouldAutoPlay ||
        reducedMotion ||
        loading ||
        autoStartedRef.current ||
        completedRef.current
      ) {
        return;
      }
      autoStartedRef.current = true;
      if (timeRef.current >= baseDuration - 0.02) {
        timeRef.current = 0;
        setClock(0);
        paintTimeline(0, baseDuration);
      }
      setPlaying(true);
      setAnnouncement("Replay started.");
    }, [
      baseDuration,
      inView,
      loading,
      reducedMotion,
      shouldAutoPlay,
    ]);

    useEffect(() => {
      if (!live || loading || !inView) return;
      let frame = 0;
      let previousRender = 0;
      let previousScroll = 0;
      const startedAt =
        liveStartRef.current ??
        (() => {
          const now = Date.now();
          liveStartRef.current = now;
          return now;
        })();

      const tick = (now: number) => {
        const next = Math.max(0, (Date.now() - startedAt) / 1000);
        timeRef.current = next;
        const total = Math.max(baseDuration, Math.ceil(next / 5) * 5, 5);
        paintTimeline(next, total);
        if (now - previousRender >= 48) {
          previousRender = now;
          setClock(next);
        }
        if (inView && now - previousScroll >= 250) {
          previousScroll = now;
          keepPlayheadInView(next);
        }
        frame = window.requestAnimationFrame(tick);
      };
      frame = window.requestAnimationFrame(tick);
      return () => window.cancelAnimationFrame(frame);
    }, [baseDuration, inView, live, loading]);

    useEffect(() => {
      if (!playing || live || loading || !inView) return;
      let frame = 0;
      let previous = performance.now();
      let previousRender = 0;
      let previousScroll = 0;

      const tick = (now: number) => {
        const delta = Math.min(0.25, (now - previous) / 1000);
        previous = now;
        const next = Math.min(
          baseDuration,
          timeRef.current + delta * Math.max(0.01, speed),
        );
        timeRef.current = next;
        paintTimeline(next, baseDuration);
        if (now - previousRender >= 48 || next >= baseDuration) {
          previousRender = now;
          setClock(next);
        }
        if (now - previousScroll >= 250) {
          previousScroll = now;
          keepPlayheadInView(next);
        }

        if (next >= baseDuration) {
          completedRef.current = true;
          setPlaying(false);
          setClock(baseDuration);
          paintTimeline(baseDuration, baseDuration);
          callbacksRef.current.onComplete?.();
          setAnnouncement(
            `Run complete. ${agents.length} ${
              agents.length === 1 ? "agent" : "agents"
            }, ${finalTimeText}, ${parallelFactor.toFixed(
              1,
            )}x faster than sequential, ${finalCostText}.`,
          );
          return;
        }
        frame = window.requestAnimationFrame(tick);
      };

      frame = window.requestAnimationFrame(tick);
      return () => window.cancelAnimationFrame(frame);
    }, [
      agents.length,
      baseDuration,
      finalCostText,
      finalTimeText,
      inView,
      live,
      loading,
      parallelFactor,
      playing,
      speed,
    ]);

    function renderDetail(layoutId: string) {
      if (!activeSpan) return null;
      return (
        <AnimatePresence initial={false}>
          <motion.aside
            key={activeSpan.key}
            layoutId={layoutId}
            className={styles.detail}
            initial={
              reducedMotion ? false : { opacity: 0, scale: 0.97 }
            }
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : motionTokens.spring.morph
            }
          >
            <div className={styles.detailTitle}>
              <strong>{activeSpan.label}</strong>
              <span>
                {formatDuration(
                  (activeEnd - activeSpan.start) * 1000,
                  true,
                )}
              </span>
            </div>
            {activeSpan.detail ? <p>{activeSpan.detail}</p> : null}
            <div className={styles.detailMeta}>
              {activeSpan.tool ? (
                <span>
                  <ToolMark span={activeSpan} />
                  {toolInfo(activeSpan.tool)?.name}
                </span>
              ) : null}
              {activeSpan.tokens ? (
                <span>
                  {tokenNumber.format(activeSpan.tokens)} tokens
                </span>
              ) : null}
              {activeSpan.status === "failed" ? (
                <span className={styles.failedText}>
                  <CircleX size={12} aria-hidden="true" />
                  Failed
                </span>
              ) : null}
              {activeSpan.retry ? (
                <span>
                  <RotateCcw size={11} aria-hidden="true" />
                  Retry
                </span>
              ) : null}
            </div>
            {agents.length <= 1 || activeAgent?.model ? (
              <div className={styles.detailModel}>
                {activeAgent?.model ? (
                  <>
                    <AgentModelMark agent={activeAgent} />
                    <span>{activeAgent.model}</span>
                  </>
                ) : null}
              </div>
            ) : null}
            {activeHandoff?.label ? (
              <div className={styles.detailHandoff}>
                <CornerDownRight size={12} aria-hidden="true" />
                <span>{activeHandoff.label}</span>
              </div>
            ) : null}
          </motion.aside>
        </AnimatePresence>
      );
    }

    const frameStyle = {
      "--agent-count": agents.length,
      "--timeline-position": timelinePosition,
    } as CSSProperties;

    return (
      <section
        {...props}
        ref={(node) => {
          internalRef.current = node;
        }}
        className={cx(styles.root, className)}
        style={style}
        aria-labelledby={`${componentId}-title`}
        aria-busy={loading || undefined}
        data-finished={finished || undefined}
        data-live={live || undefined}
      >
        <div className={styles.frame} style={frameStyle}>
          <header className={styles.header}>
            <h2 id={`${componentId}-title`} className={styles.title}>
              {title ?? source.title ?? "Agent run"}
            </h2>
            <div className={styles.statusStack}>
              <AnimatePresence initial={false}>
                <motion.div
                  key={statusKey}
                  className={styles.statusLayer}
                  initial={reducedMotion ? false : { opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{
                    duration: reducedMotion
                      ? 0
                      : motionTokens.duration.fast,
                    ease: motionTokens.ease.standard,
                  }}
                >
                  {statusParts.map((part, index) => (
                    <span
                      key={part.key}
                      className={styles.statusAtom}
                      style={
                        part.width
                          ? ({
                              "--counter-width": part.width,
                            } as CSSProperties)
                          : undefined
                      }
                    >
                      {part.content}
                      {index < statusParts.length - 1 ? (
                        <span className={styles.statusSeparator}>·</span>
                      ) : null}
                    </span>
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>
          </header>

          {loading ? (
            <div
              className={styles.skeleton}
              aria-hidden="true"
              style={
                {
                  "--agent-count": Math.max(
                    1,
                    Math.min(agents.length || 4, 5),
                  ),
                } as CSSProperties
              }
            >
              {Array.from(
                {
                  length: Math.max(1, Math.min(agents.length || 4, 5)),
                },
                (_, index) => (
                  <div key={index} className={styles.skeletonRow}>
                    <span className={styles.skeletonLabel} />
                    <span
                      className={styles.skeletonSpan}
                      style={{
                        marginInlineStart: `${(index * 19) % 46}%`,
                        width: `${24 + ((index * 11) % 24)}%`,
                      }}
                    />
                  </div>
                ),
              )}
            </div>
          ) : (
            <>
              <div
                ref={scrollerRef}
                className={styles.scroller}
                onScroll={() => {
                  if (!programmaticScrollRef.current) {
                    scrollCooldownRef.current = performance.now() + 1600;
                  }
                }}
              >
                <div className={styles.body}>
                  <div ref={labelsRef} className={styles.labels}>
                    {agents.map((agent, index) => (
                      <div
                        key={agent.id}
                        className={styles.label}
                        data-dim={
                          relatedAgents
                            ? !relatedAgents.has(agent.id)
                            : undefined
                        }
                        style={
                          {
                            "--agent-color":
                              agent.color ?? fallbackAgentColor(index),
                          } as CSSProperties
                        }
                      >
                        <span className={styles.agentDot} aria-hidden="true" />
                        <span className={styles.labelText}>
                          <strong title={agent.name}>{agent.name}</strong>
                          {agent.model ? (
                            <span className={styles.model}>
                              <AgentModelMark agent={agent} />
                              <span>{agent.model}</span>
                            </span>
                          ) : (
                            agent.role && (
                              <span className={styles.model}>{agent.role}</span>
                            )
                          )}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div ref={plotRef} className={styles.plot}>
                    <div className={styles.lanes}>
                      {ticks.map((tick) => (
                        <span
                          key={`grid-${tick}`}
                          className={styles.gridLine}
                          style={{
                            left: `${(tick / displayDuration) * 100}%`,
                          }}
                          aria-hidden="true"
                        />
                      ))}

                      <svg
                        className={styles.links}
                        viewBox={`0 0 1000 ${Math.max(1, agents.length) * 100}`}
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        {links.map((link) => {
                          const visible = live || link.at <= clampedClock;
                          const dim =
                            pinnedSpan &&
                            link.from !== pinnedSpan.agentId &&
                            link.to !== pinnedSpan.agentId;
                          return (
                            <g
                              key={link.key}
                              className={styles.link}
                              data-visible={visible || undefined}
                              data-dim={dim || undefined}
                            >
                              <path
                                className={styles.linkPath}
                                d={link.path}
                                pathLength="1"
                              />
                            </g>
                          );
                        })}
                      </svg>

                      {links.map((link) => {
                        const visible = live || link.at <= clampedClock;
                        const dim =
                          pinnedSpan &&
                          link.from !== pinnedSpan.agentId &&
                          link.to !== pinnedSpan.agentId;
                        return (
                          <span key={`${link.key}-ports`} aria-hidden="true">
                            <span
                              className={styles.port}
                              data-visible={visible || undefined}
                              data-dim={dim || undefined}
                              data-side="start"
                              style={
                                {
                                  "--port-column": link.startPosition,
                                  "--port-row": link.fromRow,
                                } as CSSProperties
                              }
                            />
                            <span
                              className={styles.port}
                              data-visible={visible || undefined}
                              data-dim={dim || undefined}
                              data-side="end"
                              style={
                                {
                                  "--port-column": link.endPosition,
                                  "--port-row": link.toRow,
                                } as CSSProperties
                              }
                            />
                          </span>
                        );
                      })}

                      {rowSpans.map((lane, row) => {
                        const laneAgent = agents[row];
                        if (!laneAgent) return null;
                        const dim = relatedAgents
                          ? !relatedAgents.has(laneAgent.id)
                          : undefined;
                        return (
                          <div
                            key={laneAgent.id}
                            className={styles.lane}
                            role="group"
                            aria-label={laneAgent.name}
                            data-dim={dim || undefined}
                          >
                            {lane.map((span) => {
                              const visible =
                                live || span.start <= clampedClock;
                              const displayEnd = span.open
                                ? Math.max(
                                    span.start,
                                    live ? clampedClock : displayDuration,
                                  )
                                : span.end;
                              const active =
                                span.start <= clampedClock &&
                                (span.open
                                  ? live || clampedClock < displayEnd
                                  : clampedClock < displayEnd);
                              const spanWidth = Math.max(
                                0,
                                (displayEnd - span.start) /
                                  displayDuration,
                              );
                              const selected = pinnedSpan?.key === span.key;
                              const hatchId = `${componentId}-hatch-${span.index}`;
                              return (
                                <button
                                  key={span.key}
                                  ref={(node) => {
                                    if (node) {
                                      spanRefs.current.set(span.key, node);
                                    } else {
                                      spanRefs.current.delete(span.key);
                                    }
                                  }}
                                  type="button"
                                  className={styles.span}
                                  data-kind={span.kind}
                                  data-status={span.status || undefined}
                                  data-retry={span.retry || undefined}
                                  data-visible={visible || undefined}
                                  data-active={active || undefined}
                                  data-selected={selected || undefined}
                                  data-failed={
                                    span.status === "failed" || undefined
                                  }
                                  tabIndex={rovingKey === span.key ? 0 : -1}
                                  aria-label={spanAccessibleLabel(
                                    span,
                                    laneAgent.name,
                                    baseDuration,
                                  )}
                                  aria-pressed={selected}
                                  style={
                                    {
                                      "--span-color":
                                        laneAgent.color ??
                                        fallbackAgentColor(row),
                                      "--span-start-position": `${
                                        (span.start / displayDuration) * 100
                                      }%`,
                                      "--span-width": `${spanWidth * 100}%`,
                                    } as CSSProperties
                                  }
                                  onPointerEnter={() => setHoveredKey(span.key)}
                                  onPointerLeave={() =>
                                    setHoveredKey((current) =>
                                      current === span.key ? null : current,
                                    )
                                  }
                                  onFocus={() => {
                                    setRovingKey(span.key);
                                    setHoveredKey(span.key);
                                  }}
                                  onBlur={() =>
                                    setHoveredKey((current) =>
                                      current === span.key ? null : current,
                                    )
                                  }
                                  onClick={() => selectSpan(span)}
                                  onKeyDown={(event) =>
                                    handleSpanKeyDown(event, span)
                                  }
                                >
                                  {span.kind === "waiting" ? (
                                    <HatchPattern
                                      id={hatchId}
                                      className={styles.hatch}
                                    />
                                  ) : null}
                                  {span.status === "failed" ? (
                                    <CircleX
                                      className={styles.spanGlyph}
                                      size={12}
                                      aria-hidden="true"
                                    />
                                  ) : span.retry ? (
                                    <RotateCcw
                                      className={styles.spanGlyph}
                                      size={11}
                                      aria-hidden="true"
                                    />
                                  ) : null}
                                  {active ? (
                                    <>
                                      <span
                                        className={styles.leadingEdge}
                                        aria-hidden="true"
                                      />
                                      <span
                                        className={styles.spanShine}
                                        aria-hidden="true"
                                      />
                                    </>
                                  ) : null}
                                </button>
                              );
                            })}
                          </div>
                        );
                      })}

                      {activeSpan && !compact ? (
                        <div
                          className={styles.detailAnchor}
                          data-placement={
                            detailBelow ? "below" : "above"
                          }
                          style={
                            {
                              "--detail-x": detailPosition,
                              "--detail-row": activeSpan.row,
                            } as CSSProperties
                          }
                          aria-hidden="true"
                        >
                          {renderDetail(`${componentId}-detail`)}
                        </div>
                      ) : null}
                    </div>

                    <div
                      className={styles.axis}
                      role="slider"
                      tabIndex={live || loading ? -1 : 0}
                      aria-label="Timeline position"
                      aria-orientation="horizontal"
                      aria-valuemin={0}
                      aria-valuemax={baseDuration}
                      aria-valuenow={Number(clampedClock.toFixed(2))}
                      aria-valuetext={`${formatSeconds(
                        clampedClock,
                      )} of ${formatSeconds(baseDuration)}`}
                      aria-disabled={live || loading || undefined}
                      onPointerDown={beginScrub}
                      onPointerMove={moveScrub}
                      onPointerUp={endScrub}
                      onPointerCancel={endScrub}
                      onKeyDown={handleScrubKeyDown}
                      style={
                        {
                          "--timeline-base-duration": baseDuration,
                        } as CSSProperties
                      }
                    >
                      {ticks.map((tick) => (
                        <span
                          key={tick}
                          className={styles.tick}
                          data-edge={tick === 0 ? "start" : undefined}
                          style={{
                            left: `${(tick / displayDuration) * 100}%`,
                          }}
                        >
                          {formatAxisSeconds(tick)}
                        </span>
                      ))}
                    </div>

                    <span className={styles.playhead} aria-hidden="true">
                      <span className={styles.playheadKnob} />
                    </span>
                  </div>
                </div>
              </div>

              {activeSpan && compact ? (
                <div
                  className={styles.compactDetail}
                  aria-hidden="true"
                >
                  {renderDetail(`${componentId}-detail`)}
                </div>
              ) : null}

              <footer className={styles.footer}>
                {!live ? (
                  <div
                    className={styles.controls}
                    role="group"
                    aria-label="Playback controls"
                  >
                    <button
                      type="button"
                      className={styles.iconButton}
                      aria-label={playing ? "Pause replay" : "Play replay"}
                      onClick={togglePlayback}
                      disabled={loading}
                    >
                      <AnimatePresence mode="popLayout" initial={false}>
                        <motion.span
                          key={playing ? "pause" : "play"}
                          className={styles.buttonGlyph}
                          initial={
                            reducedMotion
                              ? false
                              : { opacity: 0, scale: 0.72, rotate: -12 }
                          }
                          animate={{ opacity: 1, scale: 1, rotate: 0 }}
                          exit={{ opacity: 0, scale: 0.72 }}
                          transition={
                            reducedMotion
                              ? { duration: 0 }
                              : motionTokens.spring.snappy
                          }
                        >
                          {playing ? (
                            <Pause size={15} aria-hidden="true" />
                          ) : (
                            <Play size={15} aria-hidden="true" />
                          )}
                        </motion.span>
                      </AnimatePresence>
                    </button>
                    <button
                      type="button"
                      className={styles.iconButton}
                      aria-label="Restart replay"
                      onClick={restart}
                      disabled={loading}
                    >
                      <RotateCcw size={15} aria-hidden="true" />
                    </button>
                    {playbackSpeeds.length > 1 ? (
                      <div
                        className={styles.speedGroup}
                        role="group"
                        aria-label="Replay speed"
                      >
                        {playbackSpeeds.map((option) => (
                          <button
                            key={option}
                            type="button"
                            className={styles.speedButton}
                            aria-label={`Replay at ${option}x speed`}
                            aria-pressed={speed === option}
                            onClick={() => {
                              setSpeed(option);
                              setAnnouncement(
                                `Replay speed set to ${option}x.`,
                              );
                            }}
                          >
                            {speed === option ? (
                              <motion.span
                                layoutId={`${componentId}-speed`}
                                className={styles.speedHighlight}
                                transition={
                                  reducedMotion
                                    ? { duration: 0 }
                                    : motionTokens.spring.snappy
                                }
                                aria-hidden="true"
                              />
                            ) : null}
                            <span>{option}x</span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <span className={styles.liveLabel}>
                    <span className={styles.liveDot} aria-hidden="true" />
                    Live
                  </span>
                )}

                <div
                  className={styles.legend}
                  role="group"
                  aria-label="Timeline legend"
                >
                  <span className={styles.legendItem}>
                    <span
                      className={styles.legendSwatch}
                      data-kind="thinking"
                    />
                    Thinking
                  </span>
                  <span className={styles.legendItem}>
                    <span className={styles.legendSwatch} data-kind="tool" />
                    Tool call
                  </span>
                  <span className={styles.legendItem}>
                    <span
                      className={styles.legendSwatch}
                      data-kind="waiting"
                    >
                      <HatchPattern
                        id={`${componentId}-legend-hatch`}
                        className={styles.legendHatch}
                      />
                    </span>
                    Waiting
                  </span>
                  <span className={styles.legendItem}>
                    <CornerDownRight size={14} aria-hidden="true" />
                    Handoff
                  </span>
                  <span className={styles.legendItem}>
                    <CircleX
                      className={styles.legendFailed}
                      size={14}
                      aria-hidden="true"
                    />
                    Failed
                  </span>
                </div>
              </footer>
            </>
          )}

          <p
            className={styles.srOnly}
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {announcement}
          </p>

          {!loading ? (
            <table className={styles.srOnly}>
              <caption>Timeline details</caption>
              <thead>
                <tr>
                  <th>Agent</th>
                  <th>Activity</th>
                  <th>Start</th>
                  <th>Duration</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {preparedSpans.map((span) => (
                  <tr key={span.key}>
                    <td>{agentNames.get(span.agentId) ?? span.agentId}</td>
                    <td>{span.label}</td>
                    <td>{span.start.toFixed(1)} seconds</td>
                    <td>
                      {formatDuration(
                        Math.max(0, span.end - span.start) * 1000,
                        true,
                      )}
                    </td>
                    <td>
                      {span.status === "failed"
                        ? "Failed"
                        : span.retry
                          ? "Retried"
                          : span.open
                            ? "Open"
                            : span.end > span.start
                            ? "Complete"
                            : "Complete"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </div>
      </section>
    );
  },
);
