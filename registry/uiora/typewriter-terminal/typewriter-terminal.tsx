"use client";

import * as React from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Pause,
  Play,
  RotateCcw,
  X,
} from "lucide-react";
import { cx } from "../lib/cx";
import styles from "./typewriter-terminal.module.css";

export type TypewriterTerminalTone =
  | "default"
  | "muted"
  | "success"
  | "warning"
  | "danger"
  | "accent";

export type TypewriterTerminalOutput =
  | string
  | {
      text: string;
      tone?: TypewriterTerminalTone;
      delay?: number;
    }
  | {
      kind: "progress";
      label: string;
      duration?: number;
    }
  | {
      kind: "task";
      label: string;
      done?: string;
      duration?: number;
    };

export interface TypewriterTerminalStep {
  command: string;
  output?: TypewriterTerminalOutput[];
  cwd?: string;
  pause?: number;
}

export interface TypewriterTerminalProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "children" | "title"> {
  /** The scripted commands and their streamed output. */
  steps?: TypewriterTerminalStep[];
  /** Window title in the title bar. */
  title?: string;
  /** Initial working directory shown in the prompt. */
  cwd?: string;
  /** Prompt symbol shown after the working directory. */
  symbol?: string;
  /** Multiplies the elapsed session time while playing. */
  speed?: number;
  /** Externally holds playback where it is. */
  paused?: boolean;
  /** Replays after a short rest when playback reaches the end. */
  loop?: boolean;
  /** Number of terminal rows to keep visible. */
  rows?: number;
  /** Shows a copy control for all commands. */
  copyable?: boolean;
  /** CSS color used for the caret, links, progress fill, and scrubber. */
  accent?: string;
  /** Accessible name for the terminal figure. */
  label?: string;
  /** Optional visible caption below the terminal. */
  caption?: React.ReactNode;
}

type CompiledTextOutput = {
  kind: "text";
  id: string;
  start: number;
  end: number;
  text: string;
  tone: TypewriterTerminalTone;
};

type CompiledProgressOutput = {
  kind: "progress";
  id: string;
  start: number;
  end: number;
  label: string;
};

type CompiledTaskOutput = {
  kind: "task";
  id: string;
  start: number;
  end: number;
  label: string;
  done?: string;
};

type CompiledOutput =
  | CompiledTextOutput
  | CompiledProgressOutput
  | CompiledTaskOutput;

type CompiledStep = {
  id: string;
  command: string;
  cwd: string;
  start: number;
  commandEnd: number;
  commandTimes: number[];
  output: CompiledOutput[];
  pauseEnd: number;
};

type CompiledSession = {
  steps: CompiledStep[];
  end: number;
};

type SyntaxKind =
  | "plain"
  | "program"
  | "flag"
  | "string"
  | "path"
  | "operator"
  | "env"
  | "number";

const DEFAULT_STEPS: TypewriterTerminalStep[] = [
  {
    command: "npx create-next-app@latest acme --ts --app",
    output: [
      { text: "Creating a new Next.js app in ~/acme", tone: "muted" },
      { kind: "progress", label: "Installing dependencies", duration: 1.7 },
      { text: "Success! Created acme in 6.4s", tone: "success" },
    ],
  },
  {
    command: "cd acme && npx shadcn@latest add @uiora/button",
    output: [
      { kind: "task", label: "Resolving @uiora/button", done: "0.4s", duration: 0.55 },
      { kind: "task", label: "Writing components/button.tsx", done: "0.2s", duration: 0.4 },
      { text: "Added 2 files to registry/components", tone: "success" },
    ],
  },
  {
    cwd: "~/acme",
    command: "npm run dev",
    output: [
      { text: "Next.js 16.0 with Turbopack", tone: "muted" },
      { text: "Local: http://localhost:3000", tone: "default" },
      { text: "Ready in 812ms", tone: "success" },
    ],
    pause: 0.9,
  },
];

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function hashString(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededUnit(seed: number, index: number) {
  let value = (seed + Math.imul(index + 1, 2654435761)) >>> 0;
  value = Math.imul(value ^ (value >>> 16), 2246822507) >>> 0;
  value = Math.imul(value ^ (value >>> 13), 3266489909) >>> 0;
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}

function compileCharacterTimes(
  text: string,
  start: number,
  base: number,
  jitter: number,
  seed: number,
) {
  const characters = Array.from(text);
  const times: number[] = [];
  let cursor = start;
  for (let index = 0; index < characters.length; index += 1) {
    const character = characters[index] ?? "";
    const wordBreak = /\s/.test(character) ? base * 1.6 : 0;
    const shiftedPause = /[A-Z$@#!]/.test(character) ? base * 0.28 : 0;
    cursor += base + jitter * seededUnit(seed, index) + wordBreak + shiftedPause;
    times.push(cursor);
  }
  return { times, end: cursor };
}

function outputTiming(
  output: TypewriterTerminalOutput,
  start: number,
) {
  if (typeof output === "string") {
    return {
      kind: "text" as const,
      start,
      end: start + 0.24,
      text: output,
      tone: "default" as const,
    };
  }

  if ("kind" in output && output.kind === "progress") {
    return {
      kind: "progress" as const,
      start,
      end: start + Math.max(0.35, output.duration ?? 1.2),
      label: output.label,
    };
  }

  if ("kind" in output && output.kind === "task") {
    return {
      kind: "task" as const,
      start,
      end: start + Math.max(0.35, output.duration ?? 0.8),
      label: output.label,
      done: output.done,
    };
  }

  const textStart = start + Math.max(0, output.delay ?? 0);
  return {
    kind: "text" as const,
    start: textStart,
    end: textStart + 0.24,
    text: output.text,
    tone: output.tone ?? "default",
  };
}

function compileSession(
  steps: TypewriterTerminalStep[],
  initialCwd: string,
): CompiledSession {
  let cursor = 0;
  let activeCwd = initialCwd;
  const compiledSteps: CompiledStep[] = [];

  for (let stepIndex = 0; stepIndex < steps.length; stepIndex += 1) {
    const step = steps[stepIndex];
    if (!step) continue;
    activeCwd = step.cwd ?? activeCwd;
    const start = cursor;
    const commandStart = start + 0.22;
    const commandTyping = compileCharacterTimes(
      step.command,
      commandStart,
      0.04,
      0.03,
      hashString(step.command),
    );
    cursor = commandTyping.end + 0.26;
    const output = (step.output ?? []).map((line, lineIndex) => {
      const compiled = outputTiming(line, cursor);
      cursor = compiled.end + 0.2;
      return {
        ...compiled,
        id: `${stepIndex}-${lineIndex}`,
      };
    });
    const pause = Math.max(0.3, step.pause ?? 1.05);
    cursor += pause;
    compiledSteps.push({
      id: `step-${stepIndex}`,
      command: step.command,
      cwd: activeCwd,
      start,
      commandEnd: commandTyping.end,
      commandTimes: commandTyping.times,
      output,
      pauseEnd: cursor,
    });
  }

  return {
    steps: compiledSteps,
    end: cursor + (compiledSteps.length ? 0.18 : 0),
  };
}

function visibleCount(times: number[], time: number) {
  let count = 0;
  while (count < times.length && (times[count] ?? Number.POSITIVE_INFINITY) <= time) {
    count += 1;
  }
  return count;
}

const TOKEN_PATTERN =
  /(?:"(?:\\.|[^"])*"|'(?:\\.|[^'])*'|&&|\|\||>>|<<|[|&><;]|\s+|[^\s"'|&><;]+)/g;

function classifyToken(token: string, expectsProgram: boolean): SyntaxKind {
  if (/^\s+$/.test(token)) return "plain";
  if (/^(?:&&|\|\||>>|<<|[|&><;])$/.test(token)) return "operator";
  if (/^["']/.test(token)) return "string";
  if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(token)) return "env";
  if (/^\d+(?:\.\d+)?(?:[a-z%]+)?$/i.test(token)) return "number";
  if (expectsProgram) return "program";
  if (token.startsWith("-")) return "flag";
  if (
    token.startsWith("@") ||
    token.startsWith("/") ||
    token.startsWith("./") ||
    token.startsWith("../") ||
    token.includes("/") ||
    token.includes(".")
  ) {
    return "path";
  }
  return "plain";
}

function renderCommand(command: string, count: number) {
  let remaining = count;
  let expectsProgram = true;
  const tokens = command.match(TOKEN_PATTERN) ?? [command];
  return tokens.map((token, index) => {
    if (remaining <= 0) return null;
    const characters = Array.from(token);
    const visible = characters.slice(0, remaining).join("");
    remaining -= characters.length;
    const kind = classifyToken(token, expectsProgram);
    if (kind === "env") {
      expectsProgram = true;
    } else if (!/^\s+$/.test(token) && kind !== "operator") {
      expectsProgram = false;
    }
    if (kind === "operator" && /^(?:&&|\|\||[|;])$/.test(token)) {
      expectsProgram = true;
    }
    return (
      <span key={`${index}-${token}`} className={styles[kind]}>
        {visible}
      </span>
    );
  });
}

function textWithLinks(text: string) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return parts.map((part, index) =>
    /^https?:\/\//.test(part) ? (
      <a
        key={`${index}-${part}`}
        href={part}
        target="_blank"
        rel="noreferrer"
        tabIndex={-1}
      >
        {part}
      </a>
    ) : (
      <React.Fragment key={`${index}-${part}`}>{part}</React.Fragment>
    ),
  );
}

function outputTranscript(output: TypewriterTerminalOutput) {
  if (typeof output === "string") return output;
  if ("kind" in output && output.kind === "progress") {
    return `${output.label}, complete`;
  }
  if ("kind" in output && output.kind === "task") {
    return `${output.label}, complete${output.done ? ` in ${output.done}` : ""}`;
  }
  return output.text;
}

function StatusIcon({ tone }: { tone: TypewriterTerminalTone }) {
  if (tone === "success") {
    return <Check size={14} strokeWidth={1.6} aria-hidden="true" />;
  }
  if (tone === "warning") {
    return <AlertTriangle size={14} strokeWidth={1.6} aria-hidden="true" />;
  }
  if (tone === "danger") {
    return <X size={14} strokeWidth={1.6} aria-hidden="true" />;
  }
  return null;
}

const SPINNER_FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

function Spinner({ time }: { time: number }) {
  const frame = Math.floor(Math.max(0, time) * 12) % SPINNER_FRAMES.length;
  return <span className={styles.spinnerGlyph}>{SPINNER_FRAMES[frame]}</span>;
}

function progressAt(fraction: number) {
  const value = clamp(fraction, 0, 1);
  if (value < 0.24) return (value / 0.24) * 0.34;
  if (value < 0.6) return 0.34 + ((value - 0.24) / 0.36) * 0.12;
  return 0.46 + ((value - 0.6) / 0.4) * 0.54;
}

function easeInOut(value: number) {
  return value < 0.5
    ? 4 * value * value * value
    : 1 - (-2 * value + 2) ** 3 / 2;
}

export const TypewriterTerminal = React.forwardRef<
  HTMLElement,
  TypewriterTerminalProps
>(function TypewriterTerminal(
  {
    steps = DEFAULT_STEPS,
    title = "zsh",
    cwd = "~",
    symbol = "$",
    speed = 1,
    paused = false,
    loop = true,
    rows = 11,
    copyable = true,
    accent,
    label = "Terminal session",
    caption,
    className,
    style,
    ...props
  },
  ref,
) {
  const compiled = React.useMemo(
    () => compileSession(steps, cwd),
    [cwd, steps],
  );
  const figureRef = React.useRef<HTMLElement>(null);
  const screenRef = React.useRef<HTMLDivElement>(null);
  const sliderRef = React.useRef<HTMLDivElement>(null);
  const timeRef = React.useRef(0);
  const restRef = React.useRef(0);
  const rateRef = React.useRef(0);
  const glideRef = React.useRef(0);
  const loopGuardRef = React.useRef(false);
  const loopTimersRef = React.useRef<number[]>([]);
  const draggingRef = React.useRef(false);
  const pointerIdRef = React.useRef<number | null>(null);
  const [time, setTime] = React.useState(0);
  const [userPaused, setUserPaused] = React.useState(false);
  const [reduced, setReduced] = React.useState(false);
  const [inView, setInView] = React.useState(true);
  const [pageVisible, setPageVisible] = React.useState(true);
  const [scrubbing, setScrubbing] = React.useState(false);
  const [loopReset, setLoopReset] = React.useState(false);
  const [announcement, setAnnouncement] = React.useState("");
  const [copyState, setCopyState] = React.useState<"idle" | "copied" | "error">(
    "idle",
  );
  const uid = React.useId();
  const captionId = `${uid}-caption`;
  const maxTime = Math.max(0.01, compiled.end);
  const safeRows = clamp(Math.round(rows), 3, 30);
  const safeSpeed = Math.max(0.1, Number.isFinite(speed) ? speed : 1);
  const playing =
    !paused &&
    !userPaused &&
    !reduced &&
    inView &&
    pageVisible &&
    compiled.end > 0;
  const atEnd = time >= compiled.end - 0.01;
  const typing = compiled.steps.some(
    (step) => time >= step.start && time < step.commandEnd,
  );

  React.useImperativeHandle(ref, () => figureRef.current as HTMLElement, []);

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener?.("change", update);
    return () => media.removeEventListener?.("change", update);
  }, []);

  React.useEffect(() => {
    const update = () => setPageVisible(document.visibilityState !== "hidden");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  React.useEffect(() => {
    if (copyState === "idle") return;
    const timer = window.setTimeout(() => setCopyState("idle"), 1800);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  React.useEffect(() => {
    const figure = figureRef.current;
    if (!figure || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(Boolean(entry?.isIntersecting)),
      { rootMargin: "120px" },
    );
    observer.observe(figure);
    return () => observer.disconnect();
  }, []);

  const cancelGlide = React.useCallback(() => {
    glideRef.current += 1;
  }, []);

  const clearLoopTimers = React.useCallback(() => {
    for (const timer of loopTimersRef.current) window.clearTimeout(timer);
    loopTimersRef.current = [];
  }, []);

  const cancelLoopReset = React.useCallback(() => {
    clearLoopTimers();
    loopGuardRef.current = false;
    setLoopReset(false);
  }, [clearLoopTimers]);

  const beginLoopReset = React.useCallback(() => {
    if (loopGuardRef.current) return;
    loopGuardRef.current = true;
    restRef.current = 0;
    setLoopReset(true);
    setUserPaused(true);
    const clearTimer = window.setTimeout(() => {
      timeRef.current = 0;
      setTime(0);
      const showTimer = window.setTimeout(() => {
        rateRef.current = 0;
        loopGuardRef.current = false;
        setLoopReset(false);
        setUserPaused(false);
      }, 180);
      loopTimersRef.current.push(showTimer);
    }, 220);
    loopTimersRef.current.push(clearTimer);
  }, []);

  React.useEffect(
    () => () => {
      for (const timer of loopTimersRef.current) window.clearTimeout(timer);
    },
    [],
  );

  React.useEffect(() => {
    cancelGlide();
    clearLoopTimers();
    loopGuardRef.current = false;
    timeRef.current = reduced ? compiled.end : 0;
    restRef.current = 0;
    rateRef.current = 0;
    setTime(timeRef.current);
    setUserPaused(reduced);
    setLoopReset(false);
  }, [cancelGlide, clearLoopTimers, compiled, reduced]);

  React.useEffect(() => {
    if (reduced || compiled.end <= 0) return;
    let frame = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      const delta = Math.min(0.12, Math.max(0, (now - previous) / 1000));
      previous = now;
      const targetRate = playing ? 1 : 0;
      const smoothing = 1 - Math.exp(-delta * 16);
      rateRef.current += (targetRate - rateRef.current) * smoothing;
      if (Math.abs(rateRef.current - targetRate) < 0.002) {
        rateRef.current = targetRate;
      }

      let next = timeRef.current;
      if (rateRef.current > 0.0005) {
        next = Math.min(
          compiled.end,
          next + delta * safeSpeed * rateRef.current,
        );
      }

      if (playing && next >= compiled.end - 0.0001) {
        restRef.current += delta;
      } else {
        restRef.current = 0;
      }

      if (next !== timeRef.current) {
        timeRef.current = next;
        setTime(next);
      }

      const screen = screenRef.current;
      let scrollSettled = true;
      if (screen && !scrubbing) {
        const target = Math.max(0, screen.scrollHeight - screen.clientHeight);
        const distance = target - screen.scrollTop;
        scrollSettled = Math.abs(distance) < 0.5;
        if (!scrollSettled) {
          screen.scrollTop += distance * (1 - Math.exp(-delta * 15));
        }
      }

      if (playing && restRef.current > 0.9) {
        if (loop) beginLoopReset();
        else setUserPaused(true);
      }

      const settled =
        !playing &&
        rateRef.current < 0.001 &&
        scrollSettled &&
        next >= timeRef.current;
      if (!settled) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [
    beginLoopReset,
    compiled.end,
    loop,
    playing,
    reduced,
    safeSpeed,
    scrubbing,
  ]);

  React.useLayoutEffect(() => {
    const screen = screenRef.current;
    if (!screen || (!scrubbing && !reduced)) return;
    screen.scrollTop = Math.max(0, screen.scrollHeight - screen.clientHeight);
  }, [reduced, scrubbing, time]);

  const activeStepIndex = React.useMemo(() => {
    let active = 0;
    compiled.steps.forEach((step, index) => {
      if (time >= step.start) active = index;
    });
    return active;
  }, [compiled.steps, time]);

  const activeStep = compiled.steps[activeStepIndex];
  const sliderText = time <= 0.01 || !activeStep
    ? "Start"
    : `Step ${activeStepIndex + 1} of ${compiled.steps.length}: ${activeStep.command}`;

  const seek = (nextTime: number, announce = true) => {
    cancelGlide();
    cancelLoopReset();
    const next = clamp(nextTime, 0, compiled.end);
    timeRef.current = next;
    restRef.current = 0;
    setTime(next);
    setUserPaused(true);
    if (announce) {
      let index = 0;
      compiled.steps.forEach((step, stepIndex) => {
        if (next >= step.start) index = stepIndex;
      });
      const step = compiled.steps[index];
      setAnnouncement(
        next <= 0
          ? "Moved to the start of the session."
          : step
            ? `Moved to step ${index + 1}, ${step.command}.`
            : "Moved through the session.",
      );
    }
  };

  const glideTo = (nextTime: number, announce = true) => {
    cancelLoopReset();
    cancelGlide();
    const next = clamp(nextTime, 0, compiled.end);
    const from = timeRef.current;
    restRef.current = 0;
    setUserPaused(true);
    if (reduced || Math.abs(next - from) < 0.01) {
      seek(next, announce);
      return;
    }
    const token = glideRef.current;
    const started = performance.now();
    const duration = 340;
    const glide = (now: number) => {
      if (token !== glideRef.current) return;
      const progress = clamp((now - started) / duration, 0, 1);
      const value = from + (next - from) * easeInOut(progress);
      timeRef.current = value;
      setTime(value);
      if (progress < 1) {
        window.requestAnimationFrame(glide);
      } else {
        timeRef.current = next;
        setTime(next);
        if (announce) {
          let index = 0;
          compiled.steps.forEach((step, stepIndex) => {
            if (next >= step.start) index = stepIndex;
          });
          const step = compiled.steps[index];
          setAnnouncement(
            next <= 0
              ? "Moved to the start of the session."
              : step
                ? `Moved to step ${index + 1}, ${step.command}.`
                : "Moved through the session.",
          );
        }
      }
    };
    window.requestAnimationFrame(glide);
  };

  const togglePlayback = () => {
    if (paused || reduced || compiled.end <= 0) return;
    cancelGlide();
    cancelLoopReset();
    if (atEnd) {
      seek(0, false);
      setUserPaused(false);
      setAnnouncement("Replaying the session.");
      return;
    }
    const nextPaused = !userPaused;
    setUserPaused(nextPaused);
    setAnnouncement(
      nextPaused
        ? `Paused at ${sliderText.toLowerCase()}.`
        : `Playing from ${sliderText.toLowerCase()}.`,
    );
  };

  const seekFromPointer = (clientX: number) => {
    const slider = sliderRef.current;
    if (!slider) return;
    const rect = slider.getBoundingClientRect();
    const fraction = rect.width > 0 ? clamp((clientX - rect.left) / rect.width, 0, 1) : 0;
    seek(fraction * compiled.end, false);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    cancelGlide();
    cancelLoopReset();
    draggingRef.current = true;
    pointerIdRef.current = event.pointerId;
    setScrubbing(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    seekFromPointer(event.clientX);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || pointerIdRef.current !== event.pointerId) return;
    seekFromPointer(event.clientX);
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || pointerIdRef.current !== event.pointerId) return;
    draggingRef.current = false;
    pointerIdRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setScrubbing(false);
    const slider = sliderRef.current;
    let next = timeRef.current;
    if (slider) {
      const rect = slider.getBoundingClientRect();
      const snapWindow = rect.width > 0 ? (8 / rect.width) * compiled.end : 0;
      for (const step of compiled.steps) {
        if (Math.abs(step.start - next) <= snapWindow) {
          next = step.start;
          break;
        }
      }
    }
    seek(next, true);
  };

  const onSliderKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === " " || event.key.toLowerCase() === "k") {
      event.preventDefault();
      togglePlayback();
      return;
    }

    let next = timeRef.current;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = compiled.end;
    else if (
      event.key === "ArrowLeft" ||
      event.key === "ArrowDown" ||
      event.key === "PageDown"
    ) {
      const previous = compiled.steps
        .map((step) => step.start)
        .filter((start) => start < timeRef.current - 0.05)
        .at(-1);
      next = previous ?? 0;
    } else if (
      event.key === "ArrowRight" ||
      event.key === "ArrowUp" ||
      event.key === "PageUp"
    ) {
      const following = compiled.steps
        .map((step) => step.start)
        .find((start) => start > timeRef.current + 0.05);
      next = following ?? compiled.end;
    } else {
      return;
    }
    event.preventDefault();
    glideTo(next);
  };

  const copyCommands = async () => {
    const commands = steps.map((step) => step.command).join("\n");
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(commands);
      setCopyState("copied");
      setAnnouncement("Commands copied.");
    } catch {
      setCopyState("error");
      setAnnouncement("Commands could not be copied.");
    }
  };

  const finalPromptVisible =
    compiled.steps.length > 0 &&
    time >= (compiled.steps.at(-1)?.pauseEnd ?? compiled.end);
  const playLabel = atEnd ? "Replay session" : playing ? "Pause session" : "Play session";
  const progressFraction = compiled.end > 0 ? clamp(time / compiled.end, 0, 1) : 0;

  return (
    <figure
      ref={figureRef}
      className={cx(styles.root, className)}
      aria-label={label}
      aria-describedby={caption ? captionId : undefined}
      data-playing={playing || undefined}
      data-scrubbing={scrubbing || undefined}
      data-typing={typing || undefined}
      data-looping={loopReset || undefined}
      data-reduced={reduced || undefined}
      style={
        {
          ...style,
          "--terminal-rows": safeRows,
          "--terminal-accent": accent ?? "var(--accent)",
          "--terminal-progress": progressFraction,
        } as React.CSSProperties
      }
      {...props}
    >
      <div className={styles.window}>
        <div className={styles.titleBar}>
          <span className={styles.trafficLights} aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span className={styles.windowTitle}>{title}</span>
          <span className={styles.barEnd}>
            {copyable ? (
              <button
                type="button"
                className={styles.copyButton}
                onClick={copyCommands}
                aria-label={
                  copyState === "copied"
                    ? "Commands copied"
                    : copyState === "error"
                      ? "Copy commands again"
                      : "Copy commands"
                }
              >
                {copyState === "copied" ? (
                  <Check size={16} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Copy size={16} strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            ) : null}
          </span>
        </div>

        <div
          ref={screenRef}
          className={styles.screen}
          aria-hidden="true"
          style={{ "--terminal-rows": safeRows } as React.CSSProperties}
        >
          <div className={styles.content}>
            {compiled.steps.map((step) => {
              if (time < step.start) return null;
              const commandCount = visibleCount(step.commandTimes, time);
              const commandComplete = commandCount >= Array.from(step.command).length;
              return (
                <div key={step.id} className={styles.group}>
                  <div className={styles.line}>
                    <span className={styles.prompt}>
                      <span className={styles.cwd}>{step.cwd}</span>
                      <span className={styles.symbol}>{symbol}</span>
                    </span>
                    <span className={styles.command}>
                      {renderCommand(step.command, commandCount)}
                      {!commandComplete ? (
                        <span className={styles.caret} />
                      ) : null}
                    </span>
                  </div>

                  {step.output.map((line) => {
                    if (time < line.start) return null;
                    if (line.kind === "progress") {
                      const value = clamp(
                        (time - line.start) /
                          Math.max(0.01, line.end - line.start),
                        0,
                        1,
                      );
                      const progress = progressAt(value);
                      const percentage = Math.round(progress * 100);
                      return (
                        <div
                          key={line.id}
                          className={cx(
                            styles.line,
                            styles.output,
                            styles.outputLine,
                            styles.progressLine,
                          )}
                          data-done={value >= 1 || undefined}
                        >
                          <span className={styles.progressLabel}>{line.label}</span>
                          <span className={styles.progressTrack}>
                            <span
                              className={styles.progressFill}
                              style={
                                {
                                  "--progress": progress,
                                } as React.CSSProperties
                              }
                            />
                          </span>
                          <span className={styles.progressValue}>{percentage}%</span>
                        </div>
                      );
                    }

                    if (line.kind === "task") {
                      const done = time >= line.end;
                      return (
                        <div
                          key={line.id}
                          className={cx(
                            styles.line,
                            styles.output,
                            styles.outputLine,
                            styles.taskLine,
                          )}
                          data-done={done || undefined}
                        >
                          <span className={styles.glyph} aria-hidden="true">
                            {done ? (
                              <Check size={14} strokeWidth={1.6} />
                            ) : (
                              <Spinner time={time} />
                            )}
                          </span>
                          <span className={styles.outputCopy}>{line.label}</span>
                          {done && line.done ? (
                            <span className={styles.taskDone}>{line.done}</span>
                          ) : null}
                        </div>
                      );
                    }

                    const status = line.tone === "success" ||
                      line.tone === "warning" ||
                      line.tone === "danger";
                    return (
                      <div
                        key={line.id}
                        className={cx(
                          styles.line,
                          styles.output,
                          styles.outputLine,
                          styles.textLine,
                          line.tone !== "default" && styles[line.tone],
                        )}
                      >
                        {status ? (
                          <span className={styles.glyph} aria-hidden="true">
                            <StatusIcon tone={line.tone} />
                          </span>
                        ) : null}
                        <span className={styles.outputCopy}>
                          {textWithLinks(line.text)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })}

            {compiled.steps.length === 0 ? (
              <div className={styles.empty}>No commands in this session.</div>
            ) : finalPromptVisible ? (
              <div className={styles.group}>
                <div className={styles.line}>
                  <span className={styles.prompt}>
                    <span className={styles.cwd}>
                      {compiled.steps.at(-1)?.cwd ?? cwd}
                    </span>
                    <span className={styles.symbol}>{symbol}</span>
                  </span>
                  <span className={styles.caret} />
                </div>
              </div>
            ) : null}
          </div>
        </div>

      </div>

      <div className={styles.controls}>
        <button
          type="button"
          className={styles.playButton}
          aria-label={playLabel}
          aria-disabled={paused || reduced || compiled.end <= 0 || undefined}
          onClick={togglePlayback}
        >
          <span className={styles.playState}>
            <Pause
              data-show={playing ? "true" : "false"}
              size={16}
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <Play
              data-show={!playing ? "true" : "false"}
              size={16}
              strokeWidth={1.6}
              aria-hidden="true"
            />
          </span>
        </button>

        <div
          ref={sliderRef}
          className={styles.scrubber}
          role="slider"
          tabIndex={0}
          aria-label="Session position"
          aria-valuemin={0}
          aria-valuemax={Number(maxTime.toFixed(2))}
          aria-valuenow={Number(time.toFixed(2))}
          aria-valuetext={sliderText}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onSliderKeyDown}
        >
          <span className={styles.scrubTrack}>
            <span
              className={styles.scrubFill}
            />
            {compiled.steps.slice(1).map((step) => (
              <span
                key={step.id}
                className={styles.scrubMark}
                style={{
                  left: `${(step.start / compiled.end) * 100}%`,
                }}
              />
            ))}
            <span className={styles.scrubThumbRail}>
              <span className={styles.scrubThumb} />
            </span>
          </span>
        </div>

        <span className={styles.timeReadout} aria-hidden="true">
          {formatTime(time)} / {formatTime(compiled.end)}
        </span>

        <button
          type="button"
          className={styles.replayButton}
          aria-label="Replay from the start"
          onClick={() => {
            seek(0, false);
            setUserPaused(false);
            setAnnouncement("Replaying the session.");
          }}
        >
          <RotateCcw size={16} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>

      {caption ? <figcaption id={captionId}>{caption}</figcaption> : null}

      <ol className={styles.srOnly}>
        {steps.map((step, stepIndex) => (
          <li key={`${stepIndex}-${step.command}`}>
            Command: {step.cwd ?? cwd} {symbol} {step.command}.
            {step.output?.length
              ? ` ${step.output.map(outputTranscript).join(" ")}`
              : null}
          </li>
        ))}
      </ol>

      <span className={styles.srOnly} role="status" aria-live="polite">
        {announcement}
      </span>
    </figure>
  );
});

function formatTime(value: number) {
  const seconds = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
