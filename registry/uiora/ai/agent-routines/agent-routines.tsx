"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Play,
  Plus,
  Square,
  X,
} from "lucide-react";
import { Button } from "../../button/button";
import {
  ClaudeMark,
  GeminiMark,
  GitHubMark,
  LinearMark,
  OpenAIMark,
  SentryMark,
  SlackMark,
} from "../../lib/ai-marks";
import {
  errorMessage,
  formatDuration,
  toTimestamp,
  useLiveTime,
} from "../../lib/agent-runtime";
import { cx } from "../../lib/cx";
import { motionTokens } from "../../lib/motion-tokens";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../../popover/popover";
import { SegmentedControl } from "../../segmented-control/segmented-control";
import { Switch } from "../../switch/switch";
import { TextShimmer } from "../../text-shimmer/text-shimmer";
import { Tooltip } from "../../tooltip/tooltip";
import styles from "./agent-routines.module.css";

export type RoutineFrequency = "hourly" | "daily" | "weekdays" | "weekly";

export interface RoutineSchedule {
  frequency: RoutineFrequency;
  time: string;
  day?: number;
}

export type RoutineRunStatus = "success" | "failed" | "skipped" | "done";

export interface RoutineRun {
  id: string;
  status: RoutineRunStatus;
  at: number;
  summary?: string;
  durationMs?: number;
}

export interface Routine {
  id: string;
  name: string;
  instruction: string;
  schedule: RoutineSchedule;
  sources: string[];
  destination: string;
  model: string;
  enabled: boolean;
  history: RoutineRun[];
  report?: string;
  steps?: string[];
  accent?: 1 | 2 | 3 | 4;
}

export interface RoutineRunResult {
  run: RoutineRun;
  report?: string;
}

export type AgentRoutineFrequency = RoutineFrequency;
export type AgentRoutineSchedule = RoutineSchedule;
export type AgentRoutineRun = RoutineRun;
export type AgentRoutine = Routine;
export type AgentRoutineRunResult = RoutineRunResult;

export interface AgentRoutinesProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    "onChange" | "onToggle" | "title"
  > {
  routines?: Routine[];
  onRun?: (
    routine: Routine,
  ) => RoutineRunResult | void | Promise<RoutineRunResult | void>;
  onToggle?: (id: string, enabled: boolean) => void;
  onSave?: (
    routine: Routine,
    meta: { created: boolean },
  ) => void | Promise<void>;
  now?: number | Date;
  defaultOpenId?: string | null;
  title?: string;
  loading?: boolean;
}

interface SourceOption {
  id: string;
  label: string;
}

interface ModelOption {
  id: string;
  label: string;
}

interface ActiveRun {
  token: number;
  stepIndex: number;
  startedAt: number;
}

const sourceOptions: SourceOption[] = [
  { id: "linear", label: "Linear" },
  { id: "github", label: "GitHub" },
  { id: "sentry", label: "Sentry" },
  { id: "google-calendar", label: "Google Calendar" },
  { id: "notion", label: "Notion" },
];

const modelOptions: ModelOption[] = [
  { id: "claude-opus-5-5", label: "Claude Opus 5.5" },
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5" },
  { id: "claude-haiku-5-5", label: "Claude Haiku 5.5" },
  { id: "gpt-6-luna", label: "GPT-6 Luna" },
  { id: "gemini-3-8-flash", label: "Gemini 3.8 Flash" },
];

const dayNames = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const pluralDayNames = [
  "Sundays",
  "Mondays",
  "Tuesdays",
  "Wednesdays",
  "Thursdays",
  "Fridays",
  "Saturdays",
];

const demoStart = new Date(2026, 9, 20, 6, 45, 0).getTime();

function localTime(
  year: number,
  month: number,
  day: number,
  hours: number,
  minutes = 0,
) {
  return new Date(year, month, day, hours, minutes, 0, 0).getTime();
}

function history(
  prefix: string,
  baseDay: number,
  statuses: RoutineRunStatus[],
): RoutineRun[] {
  return statuses.map((status, index) => ({
    id: `${prefix}-${index + 1}`,
    status,
    at: localTime(2026, 9, baseDay - (statuses.length - index - 1), 9),
    durationMs:
      prefix === "triage" && index === statuses.length - 1
        ? 41_000
        : 36_000 + ((index * 7_000) % 24_000),
    summary:
      status === "failed"
        ? "The source connection timed out before the report was posted."
        : status === "skipped"
          ? "No new items matched the routine."
          : "Finished and posted the result.",
  }));
}

const sampleRoutines: Routine[] = [
  {
    id: "morning-triage",
    name: "Morning triage",
    instruction:
      "Read every Linear issue opened since the last run and match it to new Sentry errors. Rank them by customer impact, mark anything that blocks checkout as urgent, and post a short list with owners to #triage.",
    schedule: { frequency: "weekdays", time: "09:00" },
    sources: ["linear", "sentry"],
    destination: "#triage",
    model: "claude-sonnet-5-5",
    enabled: true,
    history: history("triage", 19, [
      "success",
      "success",
      "skipped",
      "success",
      "success",
      "success",
      "success",
      "failed",
      "success",
      "success",
      "success",
      "success",
      "success",
      "success",
    ]),
    report:
      "Triage for Monday 19 October\n- ENG-2141 Checkout button stays disabled after a coupon is removed. Urgent, 38 users hit it in Sentry, assigned to Priya Nair.\n- ENG-2138 Invoice PDF renders blank for EU locales. 12 users, assigned to Tomás Ortega.\n- ENG-2135 Search is slow on workspaces with more than 5,000 docs. No errors, moved to the backlog.\n9 issues reviewed, 2 urgent, 4 routed to owners, 3 left for Thursday's review.",
    steps: [
      "Reading new Linear issues",
      "Matching Sentry errors",
      "Ranking by customer impact",
      "Posting to #triage",
    ],
    accent: 1,
  },
  {
    id: "merged-pr-digest",
    name: "Merged PR digest",
    instruction:
      "Summarize the pull requests merged since the last run, call out user-facing changes and open risks, and post the digest to #eng.",
    schedule: { frequency: "weekly", time: "16:00", day: 5 },
    sources: ["github"],
    destination: "#eng",
    model: "claude-opus-5-5",
    enabled: true,
    history: history("pr-digest", 16, [
      "success",
      "success",
      "success",
      "success",
      "skipped",
      "success",
      "success",
      "success",
      "success",
      "success",
      "success",
      "success",
      "success",
      "success",
    ]),
    report:
      "Merged this week\n- #1842 Faster workspace search and saved filters\n- #1837 Billing export now includes annual plans\n- #1831 Clearer session recovery on mobile\n12 pull requests merged, 3 flagged for follow-up.",
    steps: [
      "Reading merged pull requests",
      "Grouping user-facing changes",
      "Checking open risks",
      "Posting to #eng",
    ],
    accent: 2,
  },
  {
    id: "incident-watch",
    name: "Incident watch",
    instruction:
      "Watch production errors from the latest deploy. If the error rate crosses the alert threshold, summarize the affected routes and post the incident to #incidents.",
    schedule: { frequency: "hourly", time: "00:00" },
    sources: ["sentry", "github"],
    destination: "#incidents",
    model: "gpt-6-luna",
    enabled: true,
    history: history("incident", 20, [
      "success",
      "success",
      "success",
      "skipped",
      "success",
      "success",
      "failed",
      "success",
      "skipped",
      "skipped",
      "success",
      "success",
      "success",
      "success",
    ]),
    report:
      "Production error check\n- No error spike crossed the threshold.\n- Checkout latency stayed within the normal range.\nNothing needs an incident channel update.",
    steps: [
      "Reading production errors",
      "Checking the latest deploy",
      "Comparing the error threshold",
      "Posting only when needed",
    ],
    accent: 3,
  },
  {
    id: "meeting-prep",
    name: "Meeting prep",
    instruction:
      "Read tomorrow's calendar and open Notion notes, then send a short brief with attendees, open decisions, and the most important context to me directly.",
    schedule: { frequency: "weekdays", time: "08:30" },
    sources: ["google-calendar", "notion"],
    destination: "Direct message",
    model: "gemini-3-8-flash",
    enabled: false,
    history: history("meeting", 15, [
      "success",
      "success",
      "success",
      "success",
      "skipped",
      "success",
      "success",
      "success",
      "success",
      "success",
      "success",
      "success",
      "success",
      "success",
    ]),
    report:
      "Thursday meeting brief\n- Product review: decide the rollout date for saved filters.\n- Design critique: review the empty-state copy for the new import flow.\n- Customer council: bring the open billing export questions.",
    steps: [
      "Reading tomorrow's calendar",
      "Opening linked Notion notes",
      "Finding open decisions",
      "Sending a direct message",
    ],
    accent: 4,
  },
];

function parseTime(value: string) {
  const [rawHours = "9", rawMinutes = "0"] = value.split(":");
  return {
    hours: Math.max(0, Math.min(23, Number(rawHours) || 0)),
    minutes: Math.max(0, Math.min(59, Number(rawMinutes) || 0)),
  };
}

function displayTime(value: string) {
  const { hours, minutes } = parseTime(value);
  return `${hours}:${String(minutes).padStart(2, "0")}`;
}

function scheduleLabel(schedule: RoutineSchedule) {
  const time = displayTime(schedule.time);
  if (schedule.frequency === "hourly") {
    return `Every hour at :${String(parseTime(schedule.time).minutes).padStart(2, "0")}`;
  }
  if (schedule.frequency === "daily") return `Every day at ${time}`;
  if (schedule.frequency === "weekdays") return `Weekdays at ${time}`;
  return `${pluralDayNames[Math.max(0, Math.min(6, schedule.day ?? 1))]} at ${time}`;
}

function compactScheduleLabel(schedule: RoutineSchedule) {
  if (schedule.frequency === "hourly") {
    return `Hourly at :${String(parseTime(schedule.time).minutes).padStart(2, "0")}`;
  }
  if (schedule.frequency === "daily") {
    return `Daily at ${displayTime(schedule.time)}`;
  }
  if (schedule.frequency === "weekdays") {
    return `Weekdays at ${displayTime(schedule.time)}`;
  }
  return `${pluralDayNames[Math.max(0, Math.min(6, schedule.day ?? 1))]} at ${displayTime(schedule.time)}`;
}

function nextRunAt(schedule: RoutineSchedule, now: number) {
  const { hours, minutes } = parseTime(schedule.time);
  const next = new Date(now);

  if (schedule.frequency === "hourly") {
    next.setMinutes(minutes, 0, 0);
    if (next.getTime() <= now) next.setHours(next.getHours() + 1);
    return next.getTime();
  }

  next.setHours(hours, minutes, 0, 0);
  if (next.getTime() <= now) next.setDate(next.getDate() + 1);

  if (schedule.frequency === "weekdays") {
    while (next.getDay() === 0 || next.getDay() === 6) {
      next.setDate(next.getDate() + 1);
    }
  }

  if (schedule.frequency === "weekly") {
    const target = Math.max(0, Math.min(6, schedule.day ?? 1));
    const offset = (target - next.getDay() + 7) % 7;
    next.setDate(next.getDate() + offset);
    if (next.getTime() <= now) next.setDate(next.getDate() + 7);
  }

  return next.getTime();
}

function countdown(target: number, now: number | null) {
  if (now === null) return "";
  const delta = Math.max(0, target - now);
  const totalSeconds = Math.ceil(delta / 1_000);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) return `${days} d${hours ? ` ${hours} h` : ""}`;
  if (hours > 0) return `${hours} h${minutes ? ` ${minutes} min` : ""}`;
  if (minutes > 0) return `${minutes} min${seconds ? ` ${seconds} s` : ""}`;
  return `${seconds} s`;
}

function startOfDay(value: number) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function relativeRunTime(at: number, now: number | null) {
  if (now === null) return "today";
  const date = new Date(at);
  const time = displayTime(`${date.getHours()}:${date.getMinutes()}`);
  const days = Math.round((startOfDay(now) - startOfDay(at)) / 86_400_000);
  if (days === 0) return `today ${time}`;
  if (days === 1) return `yesterday ${time}`;
  const weekday = date.toLocaleDateString("en-US", { weekday: "short" });
  const month = date.toLocaleDateString("en-US", { month: "short" });
  return `${weekday} ${date.getDate()} ${month}, ${time}`;
}

function runStatusLabel(status: RoutineRunStatus) {
  if (status === "failed") return "Failed";
  if (status === "skipped") return "Skipped";
  return "Succeeded";
}

function sourceLabel(id: string) {
  return (
    sourceOptions.find((source) => source.id === id)?.label ??
    (id === "calendar" ? "Google Calendar" : id)
  );
}

function modelLabel(id: string) {
  const known = modelOptions.find((model) => model.id === id)?.label;
  if (known) return known;
  if (id === "claude-opus") return "Claude Opus";
  if (id === "claude-sonnet") return "Claude Sonnet";
  if (id === "claude-haiku") return "Claude Haiku";
  if (id === "gpt-sol") return "GPT Sol";
  if (id === "gemini-flash") return "Gemini Flash";
  return id;
}

function destinationLabel(destination: string) {
  if (destination === "Direct message") return "DM";
  return destination.startsWith("#") ? destination : `#${destination}`;
}

function cronFor(schedule: RoutineSchedule) {
  const { hours, minutes } = parseTime(schedule.time);
  if (schedule.frequency === "hourly") return `${minutes} * * * *`;
  if (schedule.frequency === "daily") return `${minutes} ${hours} * * *`;
  if (schedule.frequency === "weekdays") {
    return `${minutes} ${hours} * * 1-5`;
  }
  return `${minutes} ${hours} * * ${Math.max(0, Math.min(6, schedule.day ?? 1))}`;
}

function routineSteps(routine: Routine) {
  if (routine.steps?.length) return routine.steps;
  return [
    `Reading ${routine.sources.map(sourceLabel).join(", ") || "sources"}`,
    "Running the agent",
    `Posting to ${destinationLabel(routine.destination)}`,
  ];
}

function simulatedReport(routine: Routine) {
  if (routine.report) return routine.report;
  return `${routine.name} finished\n- Read ${routine.sources.map(sourceLabel).join(", ") || "the connected sources"}.\n- Prepared a short summary with the most important findings.\n- Posted the result to ${destinationLabel(routine.destination)}.`;
}

function NotionMark() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill="none"
    >
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M8 17V7l8 10V7"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function SourceMark({ id }: { id: string }) {
  if (id === "linear") return <LinearMark size={14} />;
  if (id === "github") return <GitHubMark size={14} />;
  if (id === "sentry") return <SentryMark size={14} />;
  if (id === "notion") return <NotionMark />;
  return <CalendarDays size={14} aria-hidden="true" />;
}

function sourceTone(id: string) {
  if (id === "linear") return "linear";
  if (id === "github") return "github";
  if (id === "sentry") return "sentry";
  if (id === "notion") return "notion";
  return "calendar";
}

function ModelMark({ id }: { id: string }) {
  if (id.startsWith("claude")) return <ClaudeMark size={15} />;
  if (id.startsWith("gpt")) return <OpenAIMark size={15} />;
  if (id.startsWith("gemini")) return <GeminiMark size={15} />;
  return <span>{id.slice(0, 1).toUpperCase()}</span>;
}

function modelTone(id: string) {
  if (id.startsWith("claude")) return "claude";
  if (id.startsWith("gpt")) return "openai";
  if (id.startsWith("gemini")) return "gemini";
  return "other";
}

function routineMeta(routine: Routine) {
  const reads = routine.sources.map(sourceLabel).join(", ") || "no sources";
  return `Reads ${reads}. Posts to ${destinationLabel(routine.destination)} with ${modelLabel(routine.model)}.`;
}

function routineDomId(id: string) {
  return `routine-${id.replace(/[^a-zA-Z0-9_-]/g, "-")}`;
}

function parseClock(value: string) {
  const match =
    /\bat\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i.exec(value);
  if (!match) return "09:00";
  let hours = Math.max(0, Math.min(23, Number(match[1]) || 9));
  const minutes = Math.max(0, Math.min(59, Number(match[2]) || 0));
  const meridiem = match[3]?.toLowerCase();
  if (meridiem === "pm" && hours < 12) hours += 12;
  if (meridiem === "am" && hours === 12) hours = 0;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function parsedName(value: string) {
  const lower = value.toLowerCase();
  if (lower.includes("triage")) return "Morning triage";
  if (
    lower.includes("merged pr") ||
    lower.includes("pull request") ||
    lower.includes("prs")
  ) {
    return "Merged PR digest";
  }
  if (
    lower.includes("incident") ||
    lower.includes("production error") ||
    lower.includes("error rate")
  ) {
    return "Incident watch";
  }
  if (lower.includes("meeting") || lower.includes("calendar")) {
    return "Meeting prep";
  }
  const clause = value.split(",").at(-1)?.trim() || value.trim();
  const words = clause
    .replace(/[^\w\s-]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5);
  if (!words.length) return "";
  return `${words[0][0]?.toUpperCase() ?? ""}${words[0].slice(1)} ${words.slice(1).join(" ")}`.trim();
}

function parsedSources(value: string) {
  const lower = value.toLowerCase();
  const sources: string[] = [];
  if (/\blinear\b/.test(lower)) sources.push("linear");
  if (
    /\bgithub\b|pull request|\bprs\b|merged pr|repository/.test(lower)
  ) {
    sources.push("github");
  }
  if (/\bsentry\b|production error|error rate|exception/.test(lower)) {
    sources.push("sentry");
  }
  if (/\bcalendar\b|meeting|schedule/.test(lower)) {
    sources.push("google-calendar");
  }
  if (/\bnotion\b|\bnotes?\b|document/.test(lower)) sources.push("notion");
  return [...new Set(sources)];
}

function parsedDestination(value: string) {
  const channel = /#([a-zA-Z0-9_-]+)/.exec(value);
  if (channel) return `#${channel[1]}`;
  if (/\bdm\b|direct message|message me/i.test(value)) {
    return "Direct message";
  }
  return "#eng";
}

function parseSchedule(value: string): RoutineSchedule {
  const lower = value.toLowerCase();
  const time = parseClock(value);
  const weekday = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ].findIndex((day) => lower.includes(day));

  if (weekday >= 0) {
    return { frequency: "weekly", time, day: weekday };
  }
  if (/\bhourly\b|every hour|each hour/.test(lower)) {
    return { frequency: "hourly", time };
  }
  if (/weekday|monday to friday|monday through friday/.test(lower)) {
    return { frequency: "weekdays", time };
  }
  if (/\bdaily\b|every day|each day/.test(lower)) {
    return { frequency: "daily", time };
  }
  return { frequency: "daily", time };
}

function emptyDraft(accent: 1 | 2 | 3 | 4): Routine {
  return {
    id: `routine-new-${accent}-${Date.now()}`,
    name: "",
    instruction: "",
    schedule: { frequency: "daily", time: "09:00" },
    sources: [],
    destination: "#eng",
    model: "claude-sonnet-5-5",
    enabled: true,
    history: [],
    accent,
  };
}

function parsedDraft(
  value: string,
  accent: 1 | 2 | 3 | 4,
  fallbackId: string,
): Routine {
  const schedule = parseSchedule(value);
  const sources = parsedSources(value);
  const destination = parsedDestination(value);
  return {
    id: fallbackId,
    name: parsedName(value),
    instruction: value.trim(),
    schedule,
    sources,
    destination,
    model: "claude-sonnet-5-5",
    enabled: true,
    history: [],
    steps: [
      `Reading ${sources.map(sourceLabel).join(", ") || "connected sources"}`,
      "Summarizing the important changes",
      "Checking what needs attention",
      `Posting to ${destinationLabel(destination)}`,
    ],
    accent,
  };
}

function InlineText({ text }: { text: string }) {
  const parts = text.split(/(\bENG-\d+\b|#[\w-]+|#\d+)/g);
  return (
    <>
      {parts.map((part, index) => {
        const token = /^ENG-\d+$|^#[\w-]+$|^#\d+$/.test(part);
        return token ? (
          <span key={`${index}-${part}`} className={styles.inlineToken}>
            {part}
          </span>
        ) : (
          part
        );
      })}
    </>
  );
}

function FormattedReport({ text }: { text: string }) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  const title = lines[0] ?? "";
  const rest = lines.slice(1);

  return (
    <div className={styles.reportBody}>
      {title ? (
        <p className={styles.reportTitle}>
          <InlineText text={title} />
        </p>
      ) : null}
      {rest.map((line, index) => {
        if (line.startsWith("- ")) {
          return (
            <ul key={`${index}-${line}`} className={styles.reportList}>
              <li>
                <InlineText text={line.slice(2)} />
              </li>
            </ul>
          );
        }
        return (
          <p key={`${index}-${line}`} className={styles.reportParagraph}>
            <InlineText text={line} />
          </p>
        );
      })}
    </div>
  );
}

function StreamingReport({
  text,
  animate,
}: {
  text: string;
  animate: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(animate ? 0 : text.length);

  useEffect(() => {
    if (!animate || reduceMotion) {
      setVisible(text.length);
      return;
    }
    setVisible(0);
    const timer = window.setInterval(() => {
      setVisible((current) => {
        const next = Math.min(text.length, current + 24);
        if (next >= text.length) window.clearInterval(timer);
        return next;
      });
    }, 32);
    return () => window.clearInterval(timer);
  }, [animate, reduceMotion, text]);

  if (visible >= text.length) return <FormattedReport text={text} />;
  return (
    <p className={styles.streamingCopy} aria-busy="true">
      {text.slice(0, visible)}
      <span key={visible} className={styles.streamChunk} aria-hidden="true" />
    </p>
  );
}

function RunTicks({
  routine,
  now,
}: {
  routine: Routine;
  now: number | null;
}) {
  const runs = routine.history.slice(-14);
  const [selected, setSelected] = useState(Math.max(0, runs.length - 1));
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    setSelected((current) =>
      Math.max(0, Math.min(current, runs.length - 1)),
    );
  }, [runs.length]);

  if (!runs.length) {
    return <span className={styles.noRuns}>No runs yet</span>;
  }

  const succeeded = runs.filter(
    (run) => run.status === "success" || run.status === "done",
  ).length;
  const failed = runs.filter((run) => run.status === "failed").length;
  const skipped = runs.filter((run) => run.status === "skipped").length;
  const groupLabel = [
    `${succeeded} succeeded`,
    failed ? `${failed} failed` : "",
    skipped ? `${skipped} skipped` : "",
  ]
    .filter(Boolean)
    .join(", ");

  function move(event: ReactKeyboardEvent<HTMLButtonElement>, travel: number) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
      return;
    }
    event.preventDefault();
    const last = runs.length - 1;
    const target =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? last
          : Math.max(0, Math.min(last, selected + travel));
    setSelected(target);
    buttons.current[target]?.focus();
  }

  const emptySlots = Math.max(0, 14 - runs.length);

  return (
    <div
      className={styles.ticks}
      role="group"
      aria-label={`Last ${runs.length} runs: ${groupLabel}`}
    >
      {Array.from({ length: emptySlots }, (_, index) => (
        <span
          key={`empty-${index}`}
          className={styles.tickSlot}
          aria-hidden="true"
        >
          <span className={styles.tickEmpty} />
        </span>
      ))}
      <AnimatePresence initial={false} mode="popLayout">
        {runs.map((run, index) => {
          const when = relativeRunTime(run.at, now);
          const status = runStatusLabel(run.status);
          const duration = run.durationMs
            ? `, ${formatDuration(run.durationMs)}`
            : "";
          const label = `${status} ${when}${duration}${run.summary ? `. ${run.summary}` : ""}`;
          const success = run.status === "success" || run.status === "done";
          return (
            <motion.span
              key={run.id}
              layout="position"
              className={styles.tickSlot}
              initial={
                reduceMotion ? { opacity: 0 } : { opacity: 0, x: 9, scale: 0.8 }
              }
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0 } }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : {
                      layout: {
                        duration: motionTokens.duration.fast,
                        ease: motionTokens.ease.standard,
                      },
                      opacity: {
                        duration: motionTokens.duration.fast,
                        ease: motionTokens.ease.standard,
                      },
                      x: {
                        duration: motionTokens.duration.fast,
                        ease: motionTokens.ease.standard,
                      },
                    }
              }
            >
              <Tooltip
                content={
                  <span className={styles.tickTooltip}>
                    <span
                      className={styles.tickTooltipStatus}
                      data-status={
                        success
                          ? "success"
                          : run.status === "failed"
                            ? "failed"
                            : "skipped"
                      }
                    >
                      {success ? (
                        <Check size={12} aria-hidden="true" />
                      ) : run.status === "failed" ? (
                        <X size={12} aria-hidden="true" />
                      ) : (
                        <Clock3 size={12} aria-hidden="true" />
                      )}
                      {status}
                    </span>
                    <span>
                      {when}
                      {run.durationMs
                        ? ` · ${formatDuration(run.durationMs)}`
                        : ""}
                    </span>
                    {run.summary ? <span>{run.summary}</span> : null}
                  </span>
                }
              >
                <button
                  ref={(node) => {
                    buttons.current[index] = node;
                  }}
                  type="button"
                  className={styles.tickButton}
                  tabIndex={index === selected ? 0 : -1}
                  aria-label={label}
                  onFocus={() => setSelected(index)}
                  onKeyDown={(event) =>
                    move(event, event.key === "ArrowLeft" ? -1 : 1)
                  }
                >
                  <span
                    className={styles.tick}
                    data-status={
                      success
                        ? "success"
                        : run.status === "failed"
                          ? "failed"
                          : "skipped"
                    }
                  />
                </button>
              </Tooltip>
            </motion.span>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

function EditorChoice({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={styles.editorChoice}
      aria-pressed={active}
      onClick={onClick}
    >
      {active ? <Check size={12} aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

function Composer({
  accent,
  id,
  onCancel,
  onCreate,
}: {
  accent: 1 | 2 | 3 | 4;
  id: string;
  onCancel: () => void;
  onCreate: (routine: Routine) => Promise<void>;
}) {
  const [text, setText] = useState("");
  const [draft, setDraft] = useState(() => emptyDraft(accent));
  const [touchedWhen, setTouchedWhen] = useState(false);
  const [touchedSources, setTouchedSources] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function updateSource(idValue: string) {
    setTouchedSources(true);
    setDraft((current) => ({
      ...current,
      sources: current.sources.includes(idValue)
        ? current.sources.filter((source) => source !== idValue)
        : [...current.sources, idValue],
    }));
  }

  function updateWhen(next: Partial<RoutineSchedule>) {
    setTouchedWhen(true);
    setDraft((current) => ({
      ...current,
      schedule: { ...current.schedule, ...next },
    }));
  }

  function updateText(next: string) {
    setText(next);
    setDraft((current) => parsedDraft(next, accent, current.id));
  }

  function applyExample() {
    const example =
      "Every Friday at 16:00, summarize merged PRs to #eng";
    setText(example);
    setTouchedWhen(true);
    setTouchedSources(true);
    setDraft(parsedDraft(example, accent, draft.id));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.name.trim() || !draft.instruction.trim()) return;
    setSaving(true);
    setError("");
    try {
      await onCreate({
        ...draft,
        name: draft.name.trim(),
        instruction: text.trim(),
      });
    } catch (caught) {
      setError(
        errorMessage(caught, "The routine was not created. Try again."),
      );
    } finally {
      setSaving(false);
    }
  }

  const canCreate = Boolean(text.trim() && draft.name.trim());
  const whenText =
    text.trim() || touchedWhen
      ? compactScheduleLabel(draft.schedule)
      : "When";
  const sourcesText =
    draft.sources.length && (text.trim() || touchedSources)
      ? draft.sources.map(sourceLabel).join(", ")
      : "Choose sources";

  return (
    <form
      id={id}
      className={styles.composer}
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onCancel();
        }
      }}
    >
      <input
        ref={inputRef}
        className={styles.sentenceInput}
        value={text}
        onChange={(event) => updateText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            if (canCreate) event.currentTarget.form?.requestSubmit();
          }
        }}
        placeholder="Every Friday at 16:00, summarize merged PRs to #eng"
        aria-label="Describe the routine"
      />

      <div className={styles.composerHeading}>
        <strong>New routine</strong>
        <span>Say when it runs, what it reads and where it posts.</span>
      </div>

      <div className={styles.sentenceBuilder}>
        <span>Runs</span>
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={styles.chip}
              aria-label={`Schedule: ${whenText}`}
            >
              <Clock3 size={12} aria-hidden="true" />
              {whenText}
              <ChevronDown size={12} aria-hidden="true" />
            </button>
          </PopoverTrigger>
          <PopoverContent className={styles.popoverPanel}>
            <strong className={styles.popoverTitle}>When it runs</strong>
            <SegmentedControl
              label="Frequency"
              value={draft.schedule.frequency}
              onValueChange={(frequency) =>
                updateWhen({
                  frequency: frequency as RoutineFrequency,
                })
              }
              options={[
                { value: "hourly", label: "Hourly" },
                { value: "daily", label: "Daily" },
                { value: "weekdays", label: "Weekdays" },
                { value: "weekly", label: "Weekly" },
              ]}
            />
            <div className={styles.popoverFields}>
              {draft.schedule.frequency === "weekly" ? (
                <label>
                  <span>Day</span>
                  <select
                    value={draft.schedule.day ?? 1}
                    onChange={(event) =>
                      updateWhen({ day: Number(event.target.value) })
                    }
                  >
                    {dayNames.map((day, index) => (
                      <option key={day} value={index}>
                        {day}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              {draft.schedule.frequency === "hourly" ? (
                <label>
                  <span>Minute</span>
                  <select
                    value={parseTime(draft.schedule.time).minutes}
                    onChange={(event) =>
                      updateWhen({
                        time: `00:${String(event.target.value).padStart(2, "0")}`,
                      })
                    }
                  >
                    {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map(
                      (minute) => (
                        <option key={minute} value={minute}>
                          :{String(minute).padStart(2, "0")}
                        </option>
                      ),
                    )}
                  </select>
                </label>
              ) : (
                <label>
                  <span>Time</span>
                  <input
                    type="time"
                    value={draft.schedule.time}
                    onChange={(event) =>
                      updateWhen({ time: event.target.value })
                    }
                  />
                </label>
              )}
            </div>
          </PopoverContent>
        </Popover>

        <span>reads</span>
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={styles.chip}
              aria-label={`Sources: ${sourcesText}`}
            >
              {sourcesText}
              <ChevronDown size={12} aria-hidden="true" />
            </button>
          </PopoverTrigger>
          <PopoverContent className={styles.popoverPanel}>
            <strong className={styles.popoverTitle}>Reads from</strong>
            <div className={styles.choiceList}>
              {sourceOptions.map((source) => (
                <EditorChoice
                  key={source.id}
                  active={draft.sources.includes(source.id)}
                  onClick={() => updateSource(source.id)}
                >
                  <span
                    className={styles.sourceMark}
                    data-source={sourceTone(source.id)}
                  >
                    <SourceMark id={source.id} />
                  </span>
                  {source.label}
                </EditorChoice>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        <span>posts to</span>
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={styles.chip}
              aria-label={`Destination: ${destinationLabel(draft.destination)}`}
            >
              <SlackMark size={12} />
              {destinationLabel(draft.destination)}
              <ChevronDown size={12} aria-hidden="true" />
            </button>
          </PopoverTrigger>
          <PopoverContent className={styles.popoverPanel}>
            <strong className={styles.popoverTitle}>Posts to</strong>
            <div className={styles.choiceList}>
              {["#eng", "#triage", "#incidents", "#team-updates", "Direct message"].map(
                (destination) => (
                  <EditorChoice
                    key={destination}
                    active={draft.destination === destination}
                    onClick={() =>
                      setDraft((current) => ({
                        ...current,
                        destination,
                      }))
                    }
                  >
                    <SlackMark size={12} />
                    {destinationLabel(destination)}
                  </EditorChoice>
                ),
              )}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {error ? (
        <p className={styles.composerError} role="alert">
          {error}
        </p>
      ) : null}

      <div className={styles.composerActions}>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={applyExample}
        >
          Use the example
        </Button>
        <span className={styles.actionSpacer} />
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          loading={saving}
          disabled={!canCreate}
        >
          Add routine
        </Button>
      </div>
    </form>
  );
}

function ScheduleEditor({
  routine,
  onChange,
}: {
  routine: Routine;
  onChange: (schedule: RoutineSchedule) => void;
}) {
  const { schedule } = routine;
  const minute = parseTime(schedule.time).minutes;

  return (
    <section className={styles.scheduleEditor} aria-label="Schedule">
      <h4>Schedule</h4>
      <div className={styles.scheduleControls}>
        <SegmentedControl
          label="Frequency"
          value={schedule.frequency}
          onValueChange={(frequency) =>
            onChange({
              ...schedule,
              frequency: frequency as RoutineFrequency,
            })
          }
          options={[
            { value: "hourly", label: "Hourly" },
            { value: "daily", label: "Daily" },
            { value: "weekdays", label: "Weekdays" },
            { value: "weekly", label: "Weekly" },
          ]}
        />
        {schedule.frequency === "hourly" ? (
          <label className={styles.timeField}>
            <span className={styles.srOnly}>Minute</span>
            <select
              value={minute}
              onChange={(event) =>
                onChange({
                  ...schedule,
                  time: `00:${String(event.target.value).padStart(2, "0")}`,
                })
              }
            >
              {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map(
                (value) => (
                  <option key={value} value={value}>
                    :{String(value).padStart(2, "0")}
                  </option>
                ),
              )}
            </select>
          </label>
        ) : (
          <label className={styles.timeField}>
            <span className={styles.srOnly}>Time</span>
            <input
              type="time"
              value={schedule.time}
              onChange={(event) =>
                onChange({ ...schedule, time: event.target.value })
              }
            />
          </label>
        )}
        {schedule.frequency === "weekly" ? (
          <label className={styles.timeField}>
            <span className={styles.srOnly}>Day</span>
            <select
              value={schedule.day ?? 1}
              onChange={(event) =>
                onChange({ ...schedule, day: Number(event.target.value) })
              }
            >
              {dayNames.map((day, index) => (
                <option key={day} value={index}>
                  {day}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      <p className={styles.cronLine}>
        {scheduleLabel(schedule)} · Cron <code>{cronFor(schedule)}</code>
      </p>
    </section>
  );
}

function OpenDetails({
  routine,
  activeRun,
  error,
  stream,
  currentNow,
  onScheduleChange,
}: {
  routine: Routine;
  activeRun?: ActiveRun;
  error?: string;
  stream: boolean;
  currentNow: number | null;
  onScheduleChange: (schedule: RoutineSchedule) => void;
}) {
  const latest = routine.history.at(-1);
  const steps = routineSteps(routine);
  const stepIndex = activeRun
    ? Math.min(activeRun.stepIndex, steps.length - 1)
    : 0;
  const success =
    latest?.status === "success" || latest?.status === "done";

  return (
    <div className={styles.details}>
      <div className={styles.latestHeader}>
        <h4>Latest run</h4>
        {activeRun ? (
          <span className={styles.stepCount}>
            Step {stepIndex + 1} of {steps.length}
          </span>
        ) : latest ? (
          <span className={styles.latestMeta}>
            <span
              className={styles.latestStatus}
              data-status={
                success
                  ? "success"
                  : latest.status === "failed"
                    ? "failed"
                    : "skipped"
              }
            >
              {success ? (
                <Check size={12} aria-hidden="true" />
              ) : latest.status === "failed" ? (
                <X size={12} aria-hidden="true" />
              ) : (
                <Clock3 size={12} aria-hidden="true" />
              )}
              {runStatusLabel(latest.status)}
            </span>
            <span>{relativeRunTime(latest.at, currentNow)}</span>
            {latest.durationMs ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{formatDuration(latest.durationMs)}</span>
              </>
            ) : null}
            <span aria-hidden="true">·</span>
            <span>{modelLabel(routine.model)}</span>
          </span>
        ) : (
          <span className={styles.stepCount}>No runs yet</span>
        )}
      </div>

      {activeRun ? (
        <ol className={styles.stepList}>
          {steps.map((step, index) => {
            const state =
              index < stepIndex
                ? "complete"
                : index === stepIndex
                  ? "active"
                  : "pending";
            return (
              <li
                key={step}
                data-step={state}
                aria-current={state === "active" ? "step" : undefined}
              >
                <span className={styles.stepIndicator} aria-hidden="true">
                  {state === "complete" ? <Check size={12} /> : null}
                </span>
                {state === "active" ? (
                  <TextShimmer>{step}</TextShimmer>
                ) : (
                  step
                )}
              </li>
            );
          })}
        </ol>
      ) : error ? (
        <p className={styles.runError} role="alert">
          <X size={14} aria-hidden="true" />
          {error}
        </p>
      ) : (
        <StreamingReport
          text={
            routine.report ??
            "No report yet. Run this routine to create its first result."
          }
          animate={stream}
        />
      )}

      {!activeRun && !error ? (
        <p className={styles.postedTo}>
          <SlackMark size={14} />
          <span>Posted to</span>
          <strong>{destinationLabel(routine.destination)}</strong>
        </p>
      ) : null}

      <section className={styles.instructions}>
        <h4>Instructions</h4>
        <p>{routine.instruction}</p>
      </section>

      <ScheduleEditor routine={routine} onChange={onScheduleChange} />
    </div>
  );
}

function wait(milliseconds: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("The run was stopped.", "AbortError"));
      return;
    }
    const timer = window.setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve();
    }, milliseconds);
    const stop = () => {
      window.clearTimeout(timer);
      reject(new DOMException("The run was stopped.", "AbortError"));
    };
    signal.addEventListener("abort", stop, { once: true });
  });
}

function isPromiseLike<T>(value: T | Promise<T>): value is Promise<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    "then" in value &&
    typeof value.then === "function"
  );
}

export const AgentRoutines = forwardRef<HTMLDivElement, AgentRoutinesProps>(
  function AgentRoutines(
    {
      routines: controlledRoutines,
      onRun,
      onToggle,
      onSave,
      now: providedNow,
      defaultOpenId = null,
      title = "Routines",
      loading = false,
      className,
      ...props
    },
    ref,
  ) {
    const reduceMotion = useReducedMotion();
    const suppliedNow = useMemo(
      () => toTimestamp(providedNow),
      [providedNow],
    );
    const usesDemoClock =
      controlledRoutines === undefined && providedNow === undefined;
    const [demoNow, setDemoNow] = useState(demoStart);
    const liveNow = useLiveTime(
      !usesDemoClock && suppliedNow === undefined,
      1_000,
    );
    const currentNow =
      suppliedNow ?? (usesDemoClock ? demoNow : liveNow);
    const [localRoutines, setLocalRoutines] = useState<Routine[]>(
      () => controlledRoutines ?? sampleRoutines,
    );
    const previousControlled = useRef(controlledRoutines);
    const [openId, setOpenId] = useState<string | null>(defaultOpenId);
    const [composerOpen, setComposerOpen] = useState(false);
    const [activeRuns, setActiveRuns] = useState<
      Record<string, ActiveRun>
    >({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [announcement, setAnnouncement] = useState("");
    const [streamingId, setStreamingId] = useState<string | null>(null);
    const newButton = useRef<HTMLButtonElement>(null);
    const nameButtons = useRef(
      new Map<string, HTMLButtonElement | null>(),
    );
    const sequence = useRef(1);
    const runSequence = useRef(0);
    const runControllers = useRef(new Map<string, AbortController>());
    const runIntervals = useRef(new Map<string, number>());
    const streamTimer = useRef(0);
    const composerId = useId();

    useEffect(() => {
      if (!usesDemoClock) return;
      const timer = window.setInterval(
        () => setDemoNow((value) => value + 1_000),
        1_000,
      );
      return () => window.clearInterval(timer);
    }, [usesDemoClock]);

    useEffect(() => {
      if (
        controlledRoutines !== undefined &&
        controlledRoutines !== previousControlled.current
      ) {
        previousControlled.current = controlledRoutines;
        setLocalRoutines(controlledRoutines);
      }
    }, [controlledRoutines]);

    useEffect(
      () => () => {
        for (const controller of runControllers.current.values()) {
          controller.abort();
        }
        for (const timer of runIntervals.current.values()) {
          window.clearInterval(timer);
        }
        window.clearTimeout(streamTimer.current);
      },
      [],
    );

    function clearRunRuntime(id: string) {
      const interval = runIntervals.current.get(id);
      if (interval !== undefined) window.clearInterval(interval);
      runIntervals.current.delete(id);
      runControllers.current.delete(id);
    }

    function toggle(routine: Routine, enabled: boolean) {
      setLocalRoutines((items) =>
        items.map((item) =>
          item.id === routine.id ? { ...item, enabled } : item,
        ),
      );
      onToggle?.(routine.id, enabled);
      setAnnouncement(
        `${routine.name} schedule ${enabled ? "enabled" : "paused"}.`,
      );
    }

    function changeSchedule(
      routine: Routine,
      schedule: RoutineSchedule,
    ) {
      const next = { ...routine, schedule };
      setLocalRoutines((items) =>
        items.map((item) => (item.id === routine.id ? next : item)),
      );
      setErrors((current) => {
        const following = { ...current };
        delete following[routine.id];
        return following;
      });
      setAnnouncement(`${routine.name} schedule updated.`);
      try {
        const result = onSave?.(next, { created: false });
        if (isPromiseLike(result)) {
          void result.catch((caught: unknown) => {
            const message = errorMessage(
              caught,
              "The schedule was not saved.",
            );
            setErrors((current) => ({
              ...current,
              [routine.id]: message,
            }));
          });
        }
      } catch (caught) {
        setErrors((current) => ({
          ...current,
          [routine.id]: errorMessage(
            caught,
            "The schedule was not saved.",
          ),
        }));
      }
    }

    async function createRoutine(next: Routine) {
      setAnnouncement(`${next.name} is being created.`);
      await onSave?.(next, { created: true });
      setLocalRoutines((items) => [next, ...items]);
      setComposerOpen(false);
      setOpenId(next.id);
      setAnnouncement(`${next.name} created.`);
    }

    function closeComposer() {
      setComposerOpen(false);
      window.setTimeout(() => newButton.current?.focus(), 0);
    }

    function stopRun(id: string, name: string) {
      runControllers.current.get(id)?.abort();
      clearRunRuntime(id);
      setActiveRuns((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
      setAnnouncement(`${name} stopped.`);
    }

    async function runRoutine(routine: Routine) {
      if (activeRuns[routine.id]) return;
      const steps = routineSteps(routine);
      const token = ++runSequence.current;
      const controller = new AbortController();
      const startedAt = currentNow ?? demoStart;
      runControllers.current.set(routine.id, controller);
      setErrors((current) => {
        const next = { ...current };
        delete next[routine.id];
        return next;
      });
      setActiveRuns((current) => ({
        ...current,
        [routine.id]: { token, stepIndex: 0, startedAt },
      }));
      setAnnouncement(
        `${routine.name} started. ${onRun ? "Waiting for the scheduler." : "This run is simulated."}`,
      );

      const interval = window.setInterval(() => {
        setActiveRuns((current) => {
          const active = current[routine.id];
          if (!active || active.token !== token) return current;
          return {
            ...current,
            [routine.id]: {
              ...active,
              stepIndex: Math.min(
                steps.length - 1,
                active.stepIndex + 1,
              ),
            },
          };
        });
      }, 720);
      runIntervals.current.set(routine.id, interval);

      try {
        const returned = onRun?.(routine);
        let result: RoutineRunResult | void = await Promise.resolve(
          returned,
        );
        if (runControllers.current.get(routine.id) !== controller) return;

        if (!result) {
          await wait(steps.length * 720, controller.signal);
          if (runControllers.current.get(routine.id) !== controller) return;
          result = {
            run: {
              id: `sim-${routine.id}-${token}`,
              status: "success",
              at: startedAt,
              durationMs: 14_000 + steps.length * 6_800,
              summary: "Finished and posted the result.",
            },
            report: simulatedReport(routine),
          };
        }

        const completed = result;
        clearRunRuntime(routine.id);
        setLocalRoutines((items) =>
          items.map((item) => {
            if (item.id !== routine.id) return item;
            return {
              ...item,
              report: completed.report ?? item.report,
              history: [...item.history, completed.run].slice(-14),
            };
          }),
        );
        setStreamingId(routine.id);
        window.clearTimeout(streamTimer.current);
        streamTimer.current = window.setTimeout(
          () =>
            setStreamingId((current) =>
              current === routine.id ? null : current,
            ),
          2_000,
        );
        setAnnouncement(`${routine.name} finished.`);
      } catch (caught) {
        if (runControllers.current.get(routine.id) !== controller) {
          return;
        }
        if (
          caught instanceof DOMException &&
          caught.name === "AbortError"
        ) {
          return;
        }
        const message = errorMessage(
          caught,
          "The routine did not run. Try again.",
        );
        setErrors((current) => ({
          ...current,
          [routine.id]: message,
        }));
        setAnnouncement(`${routine.name} failed. ${message}`);
      } finally {
        if (runControllers.current.get(routine.id) === controller) {
          clearRunRuntime(routine.id);
          setActiveRuns((current) => {
            const next = { ...current };
            delete next[routine.id];
            return next;
          });
        }
      }
    }

    function openFromRow(
      event: ReactMouseEvent<HTMLDivElement>,
      routine: Routine,
    ) {
      const target = event.target as HTMLElement;
      if (
        target.closest(
          "button, a, input, select, textarea, [role='button'], [role='switch']",
        )
      ) {
        return;
      }
      setOpenId((current) =>
        current === routine.id ? null : routine.id,
      );
    }

    function moveRoutineFocus(
      event: ReactKeyboardEvent<HTMLButtonElement>,
      index: number,
    ) {
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
        return;
      }
      event.preventDefault();
      let target =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? localRoutines.length - 1
            : index + (event.key === "ArrowDown" ? 1 : -1);
      target = Math.max(0, Math.min(localRoutines.length - 1, target));
      const idValue = localRoutines[target]?.id;
      if (idValue) nameButtons.current.get(idValue)?.focus();
    }

    const enabledCount = localRoutines.filter(
      (routine) => routine.enabled,
    ).length;
    const nextComposerAccent = ((sequence.current % 4) + 1) as
      | 1
      | 2
      | 3
      | 4;

    return (
      <section
        {...props}
        ref={ref}
        className={cx(styles.root, className)}
        aria-label={title}
        aria-busy={loading || undefined}
      >
        <header className={styles.header}>
          <div className={styles.headerText}>
            <h2>{title}</h2>
            <p>
              {enabledCount} of {localRoutines.length} on schedule
            </p>
          </div>
          <Button
            ref={newButton}
            type="button"
            variant="secondary"
            size="sm"
            className={styles.newButton}
            aria-expanded={composerOpen}
            aria-controls={composerId}
            disabled={composerOpen}
            onClick={() => setComposerOpen(true)}
          >
            <Plus size={14} aria-hidden="true" />
            New routine
          </Button>
        </header>

        <AnimatePresence initial={false}>
          {composerOpen ? (
            <motion.div
              className={styles.composerSlot}
              initial={
                reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
              }
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : {
                      height: motionTokens.spring.smooth,
                      opacity: {
                        duration: motionTokens.duration.fast,
                        ease: motionTokens.ease.enter,
                      },
                    }
              }
            >
              <Composer
                accent={nextComposerAccent}
                id={composerId}
                onCancel={closeComposer}
                onCreate={createRoutine}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>

        {loading ? (
          <div
            className={styles.skeleton}
            role="status"
            aria-label="Loading routines"
          >
            {Array.from({ length: 4 }, (_, index) => (
              <span key={index} />
            ))}
          </div>
        ) : localRoutines.length === 0 ? (
          <div className={styles.empty}>
            <Clock3 size={20} aria-hidden="true" />
            <strong>No routines yet</strong>
            <p>
              Describe a recurring job above and the card will turn it
              into a schedule.
            </p>
          </div>
        ) : (
          <ul className={styles.list}>
            {localRoutines.map((routine, index) => {
              const open = openId === routine.id;
              const activeRun = activeRuns[routine.id];
              const running = Boolean(activeRun);
              const steps = routineSteps(routine);
              const activeStep =
                steps[
                  Math.min(
                    activeRun?.stepIndex ?? 0,
                    steps.length - 1,
                  )
                ];
              const detailId = `${routineDomId(routine.id)}-details`;
              const descriptionId = `${routineDomId(routine.id)}-description`;
              const hasNextRun =
                routine.enabled && currentNow !== null;
              const target = hasNextRun
                ? nextRunAt(routine.schedule, currentNow)
                : 0;
              const latest = routine.history.at(-1);
              const latestSuccess =
                latest?.status === "success" ||
                latest?.status === "done";

              return (
                <motion.li
                  key={routine.id}
                  layout
                  className={styles.item}
                  data-open={open || undefined}
                  data-running={running || undefined}
                  data-enabled={routine.enabled}
                  data-series={routine.accent ?? 1}
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { layout: motionTokens.spring.smooth }
                  }
                >
                  <div className={styles.itemInner}>
                    <div
                      className={styles.rowHead}
                      onClick={(event) => openFromRow(event, routine)}
                      onKeyDown={(event) => {
                        if (
                          event.target !== event.currentTarget ||
                          (event.key !== "Enter" && event.key !== " ")
                        ) {
                          return;
                        }
                        event.preventDefault();
                        setOpenId(open ? null : routine.id);
                      }}
                    >
                      <div className={styles.titleLine}>
                        <h3 className={styles.nameHeading}>
                          <button
                            ref={(node) => {
                              nameButtons.current.set(routine.id, node);
                            }}
                            type="button"
                            className={styles.nameButton}
                            aria-expanded={open}
                            aria-controls={detailId}
                            aria-describedby={descriptionId}
                            onClick={() =>
                              setOpenId(open ? null : routine.id)
                            }
                            onKeyDown={(event) =>
                              moveRoutineFocus(event, index)
                            }
                          >
                            <span className={styles.nameText}>
                              {routine.name}
                            </span>
                            <ChevronDown
                              className={styles.chevron}
                              size={14}
                              aria-hidden="true"
                            />
                          </button>
                        </h3>
                        <span
                          id={descriptionId}
                          className={styles.srOnly}
                        >
                          {routineMeta(routine)}
                        </span>

                        <div className={styles.rowControls}>
                          <span className={styles.runSlot}>
                            <button
                              type="button"
                              className={styles.runButton}
                              aria-label={
                                running
                                  ? `Stop ${routine.name}`
                                  : `Run ${routine.name} now`
                              }
                              onClick={() =>
                                running
                                  ? stopRun(
                                      routine.id,
                                      routine.name,
                                    )
                                  : void runRoutine(routine)
                              }
                            >
                              <span
                                className={styles.runFace}
                                data-active={!running || undefined}
                              >
                                <Play size={14} aria-hidden="true" />
                                <span>Run now</span>
                              </span>
                              <span
                                className={styles.runFace}
                                data-active={running || undefined}
                                data-stop
                              >
                                <Square
                                  size={12}
                                  fill="currentColor"
                                  aria-hidden="true"
                                />
                                <span>Stop</span>
                              </span>
                            </button>
                          </span>
                          <Switch
                            className={styles.switchControl}
                            checked={routine.enabled}
                            aria-label={`Run ${routine.name} on schedule`}
                            onCheckedChange={(enabled) =>
                              toggle(routine, enabled)
                            }
                          />
                        </div>
                      </div>

                      <div className={styles.scheduleLine}>
                        <p className={styles.when}>
                          <span>{scheduleLabel(routine.schedule)}</span>
                          <span className={styles.dot}>·</span>
                          {running ? (
                            <TextShimmer>
                              {`Running · ${activeStep}`}
                            </TextShimmer>
                          ) : !routine.enabled ? (
                            <span>Paused</span>
                          ) : hasNextRun ? (
                            <span className={styles.countdown}>
                              {`In ${countdown(target, currentNow)}`}
                            </span>
                          ) : (
                            <span>Next run soon</span>
                          )}
                        </p>
                        {latest ? (
                          <p
                            className={styles.lastRun}
                            data-status={
                              latestSuccess
                                ? "success"
                                : latest.status === "failed"
                                  ? "failed"
                                  : "skipped"
                            }
                          >
                            {latestSuccess ? (
                              <Check size={12} aria-hidden="true" />
                            ) : latest.status === "failed" ? (
                              <X size={12} aria-hidden="true" />
                            ) : (
                              <Clock3 size={12} aria-hidden="true" />
                            )}
                            <span>
                              Last{" "}
                              {relativeRunTime(latest.at, currentNow)}
                            </span>
                          </p>
                        ) : null}
                      </div>

                      <div className={styles.metaLine}>
                        <div className={styles.meta} aria-hidden="true">
                          <span className={styles.sources}>
                            {(routine.sources.length >= 4
                              ? routine.sources.slice(0, 2)
                              : routine.sources.slice(0, 3)
                            ).map((source) => (
                              <span
                                key={source}
                                className={styles.sourceMark}
                                data-source={sourceTone(source)}
                              >
                                <SourceMark id={source} />
                              </span>
                            ))}
                            {routine.sources.length >= 4 ? (
                              <Tooltip
                                content={`Also reads ${routine.sources.slice(2).map(sourceLabel).join(", ")}`}
                              >
                                <span className={styles.moreSources}>
                                  +{routine.sources.length - 2}
                                </span>
                              </Tooltip>
                            ) : null}
                          </span>
                          <span className={styles.metaArrow}>→</span>
                          <span className={styles.destination}>
                            <SlackMark size={14} />
                            <span>
                              {destinationLabel(routine.destination)}
                            </span>
                          </span>
                          <span
                            className={styles.modelMark}
                            data-model={modelTone(routine.model)}
                          >
                            <ModelMark id={routine.model} />
                          </span>
                        </div>
                        <RunTicks routine={routine} now={currentNow} />
                      </div>

                      {running ? (
                        <span className={styles.progress} aria-hidden="true">
                          <span
                            style={{
                              transform: `scaleX(${(Math.min(steps.length, (activeRun?.stepIndex ?? 0) + 1) / steps.length).toFixed(3)})`,
                            }}
                          />
                        </span>
                      ) : null}
                    </div>

                    <AnimatePresence initial={false}>
                      {open ? (
                        <motion.div
                          id={detailId}
                          className={styles.detailSlot}
                          initial={
                            reduceMotion
                              ? { opacity: 0 }
                              : { height: 0, opacity: 0, y: 6 }
                          }
                          animate={{ height: "auto", opacity: 1, y: 0 }}
                          exit={{
                            height: 0,
                            opacity: 0,
                            y: 0,
                            transition: reduceMotion
                              ? { duration: 0 }
                              : {
                                  height: motionTokens.spring.smooth,
                                  opacity: {
                                    duration: motionTokens.duration.exit,
                                    ease: motionTokens.ease.exit,
                                  },
                                },
                          }}
                          transition={
                            reduceMotion
                              ? { duration: 0 }
                              : {
                                  height: motionTokens.spring.smooth,
                                  opacity: {
                                    duration:
                                      motionTokens.duration.standard,
                                    delay: motionTokens.stagger.item,
                                    ease: motionTokens.ease.enter,
                                  },
                                  y: {
                                    duration:
                                      motionTokens.duration.standard,
                                    ease: motionTokens.ease.enter,
                                  },
                                }
                          }
                        >
                          <OpenDetails
                            routine={routine}
                            activeRun={activeRun}
                            error={errors[routine.id]}
                            stream={streamingId === routine.id}
                            currentNow={currentNow}
                            onScheduleChange={(schedule) =>
                              changeSchedule(routine, schedule)
                            }
                          />
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                </motion.li>
              );
            })}
          </ul>
        )}

        <span className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </span>
      </section>
    );
  },
);
