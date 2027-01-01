"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { ChevronRight, Play, RotateCcw, Square } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react";
import { cx } from "../../lib/cx";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./agent-console.module.css";

export interface AgentConsoleThoughtStep {
  id: string;
  type: "thought";
  text: string;
}

export interface AgentConsoleAnswerStep {
  id: string;
  type: "answer";
  text: string;
}

export interface AgentConsoleToolStep {
  id: string;
  type: "tool";
  name: string;
  state: "running" | "done" | "error";
  result?: string;
  input?: string;
  output?: string;
  mark?: ReactNode;
  source?: string;
}

export type AgentConsoleStep =
  | AgentConsoleThoughtStep
  | AgentConsoleAnswerStep
  | AgentConsoleToolStep;

export interface AgentConsoleProps
  extends Omit<HTMLAttributes<HTMLElement>, "children" | "title"> {
  /** The task the agent was given. */
  title: string;
  /** Thoughts, tool calls, and the answer in display order. */
  steps: AgentConsoleStep[];
  status?: "running" | "stopped" | "done";
  tokens?: number;
  /** Cost in US dollars. */
  cost?: number;
  /** Change this when a new run begins. */
  runId?: string | number;
  onStop?: () => void;
  onResume?: () => void;
  onRestart?: () => void;
}

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const MATRIX_DOTS = Array.from({ length: 16 }, (_, index) => index);

function MatrixDots({
  active,
  small = false,
}: {
  active: boolean;
  small?: boolean;
}) {
  return (
    <span
      className={styles.glyph}
      data-active={active ? "true" : "false"}
      data-size={small ? "sm" : undefined}
      aria-hidden="true"
    >
      {MATRIX_DOTS.map((index) => (
        <span
          key={index}
          className={styles.glyphDot}
          style={{ animationDelay: `${index * -70}ms` }}
        />
      ))}
    </span>
  );
}

function RollingNumber({
  value,
  reduced,
}: {
  value: number;
  reduced: boolean;
}) {
  const formatted = useMemo(() => value.toLocaleString("en-US"), [value]);

  return (
    <span className={styles.rollValue}>
      <span className={styles.srOnly}>{formatted}</span>
      <span className={styles.rollDigits} aria-hidden="true">
        {formatted.split("").map((character, index) =>
          /\d/u.test(character) ? (
            <span key={index} className={styles.rollDigit}>
              <motion.span
                className={styles.rollTrack}
                initial={false}
                animate={{ y: `${Number(character) * -1.4}em` }}
                transition={reduced ? { duration: 0 } : motionTokens.spring.roll}
              >
                {DIGITS.map((digit) => (
                  <span key={digit} className={styles.rollGlyph}>
                    {digit}
                  </span>
                ))}
              </motion.span>
            </span>
          ) : (
            <span key={index} className={styles.rollStatic}>
              {character}
            </span>
          ),
        )}
      </span>
    </span>
  );
}

function AgentEdge({
  active,
  reduced,
}: {
  active: boolean;
  reduced: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(canvasRef, { margin: "72px" });
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const update = () => setVisible(document.visibilityState !== "hidden");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    let frame = 0;
    let mounted = true;
    const start = performance.now();
    const stylesheet = getComputedStyle(canvas);
    const colors = [
      stylesheet.getPropertyValue("--edge-a").trim() ||
        stylesheet.getPropertyValue("--link-accent").trim() ||
        stylesheet.getPropertyValue("--accent").trim() ||
        "oklch(54% 0.2 259)",
      stylesheet.getPropertyValue("--edge-c").trim() || "oklch(70% 0.14 218)",
      stylesheet.getPropertyValue("--edge-b").trim() || "oklch(60% 0.2 292)",
    ];
    const rowFade = [0.7, 0.8, 0.86, 0.9, 0.52] as const;
    const dotVariation = [0.8, 0.65, 0.5, 0.35, 0.15] as const;
    const sampler = document.createElement("canvas");
    sampler.width = 1;
    sampler.height = 1;
    const sample = sampler.getContext("2d", { willReadFrequently: true });
    const toRgb = (color: string) => {
      if (!sample) return [0, 0, 0] as const;
      sample.clearRect(0, 0, 1, 1);
      sample.fillStyle = color;
      sample.fillRect(0, 0, 1, 1);
      const [red, green, blue] = sample.getImageData(0, 0, 1, 1).data;
      return [red ?? 0, green ?? 0, blue ?? 0] as const;
    };
    const rgbColors = colors.map(toRgb);
    const toRgba = (color: readonly number[], alpha: number) =>
      `rgba(${color[0] ?? 0}, ${color[1] ?? 0}, ${color[2] ?? 0}, ${alpha})`;
    let gridWidth = 0;
    let dots: Array<{ x: number; y: number; row: number; seed: number }> = [];
    let glowGradient: CanvasGradient | null = null;
    let lineGradient: CanvasGradient | null = null;

    const buildGrid = (width: number) => {
      if (Math.abs(width - gridWidth) < 1) return;
      gridWidth = width;
      dots = [];
      for (let row = 0; row < 5; row += 1) {
        const offset = (row % 2) * 2.5;
        for (let x = 3 + offset; x < width - 2; x += 5) {
          dots.push({
            x,
            y: 5.5 + row * 5,
            row,
            seed: Math.abs(Math.sin((x + 1) * 12.9898 + (row + 1) * 78.233)),
          });
        }
      }
      const gradient = (
        stops: Array<[number, string]>,
      ) => {
        const value = context.createLinearGradient(0, 0, width, 0);
        for (const [position, color] of stops) {
          value.addColorStop(position, color);
        }
        return value;
      };
      const glow = context.createLinearGradient(0, 0, width, 0);
      glow.addColorStop(0, toRgba(rgbColors[1] ?? [0, 0, 0], 0));
      glow.addColorStop(0.08, toRgba(rgbColors[1] ?? [0, 0, 0], 0.7));
      glow.addColorStop(0.3, toRgba(rgbColors[1] ?? [0, 0, 0], 1));
      glow.addColorStop(0.52, toRgba(rgbColors[2] ?? [0, 0, 0], 0.92));
      glow.addColorStop(0.7, toRgba(rgbColors[0] ?? [0, 0, 0], 0.72));
      glow.addColorStop(0.86, toRgba(rgbColors[1] ?? [0, 0, 0], 0.8));
      glow.addColorStop(1, toRgba(rgbColors[1] ?? [0, 0, 0], 0));
      glowGradient = glow;
      lineGradient = gradient([
        [0, "transparent"],
        [0.08, colors[0] ?? colors[2] ?? "black"],
        [0.34, colors[2] ?? colors[0] ?? "black"],
        [0.58, colors[1] ?? colors[2] ?? "black"],
        [0.8, colors[2] ?? colors[0] ?? "black"],
        [0.96, colors[0] ?? colors[1] ?? "black"],
        [1, "transparent"],
      ]);
    };

    const paint = (now: number) => {
      if (!mounted) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      if (
        canvas.width !== Math.round(width * ratio) ||
        canvas.height !== Math.round(height * ratio)
      ) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      buildGrid(width);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);

      const elapsed = active && !reduced ? (now - start) / 1000 : 0;
      const drift = elapsed * 16;
      const centers = [
        {
          x: ((width * 0.16 + drift) % (width + 240)) - 120,
          y: -2,
          rx: Math.max(190, width * 0.34),
          ry: 34,
          color: rgbColors[0] ?? [0, 0, 0],
        },
        {
          x: ((width * 0.5 - drift * 0.68 + width * 3) % (width + 220)) - 110,
          y: 1,
          rx: Math.max(175, width * 0.31),
          ry: 31,
          color: rgbColors[2] ?? [0, 0, 0],
        },
        {
          x: ((width * 0.84 + drift * 0.48) % (width + 230)) - 115,
          y: -4,
          rx: Math.max(180, width * 0.32),
          ry: 36,
          color: rgbColors[1] ?? [0, 0, 0],
        },
      ];

      context.globalCompositeOperation = "source-over";
      if (glowGradient) {
        for (let y = 0; y < 31; y += 1) {
          const fade = Math.max(0, 1 - y / 32);
          context.globalAlpha = 0.22 * fade ** 1.35;
          context.fillStyle = glowGradient;
          context.fillRect(0, y, width, 1);
        }
      }

      for (const dot of dots) {
        let maxWeight = 0;
        let weightTotal = 0;
        let dominantIndex = 0;
        let red = 0;
        let green = 0;
        let blue = 0;
        for (let index = 0; index < centers.length; index += 1) {
          const center = centers[index];
          if (!center) continue;
          const dx = (dot.x - center.x) / center.rx;
          const dy = (dot.y - center.y) / center.ry;
          const weight = Math.exp(-(dx * dx + dy * dy) * 1.85);
          if (weight > maxWeight) {
            maxWeight = weight;
            dominantIndex = index;
          }
          weightTotal += weight;
          red += center.color[0] * weight;
          green += center.color[1] * weight;
          blue += center.color[2] * weight;
        }
        const fallback = centers[0]?.color ?? [0, 0, 0];
        if (weightTotal > 0) {
          red /= weightTotal;
          green /= weightTotal;
          blue /= weightTotal;
        } else {
          [red, green, blue] = fallback;
        }
        const dominant = centers[dominantIndex]?.color ?? fallback;
        red = dominant[0] * 0.78 + red * 0.22;
        green = dominant[1] * 0.78 + green * 0.22;
        blue = dominant[2] * 0.78 + blue * 0.22;
        const strength = 0.08 + maxWeight * 0.92;
        const rowAlpha = rowFade[dot.row] ?? 0.5;
        const horizontal = Math.min(
          1,
          Math.max(0, (dot.x - 6) / 58),
          Math.max(0, (width - dot.x - 6) / 58),
        );
        const alpha =
          (0.55 + strength * 0.45) *
          rowAlpha *
          horizontal *
          ((dotVariation[dot.row] ?? 0.45) +
            (1 - (dotVariation[dot.row] ?? 0.45)) * dot.seed);
        if (alpha < 0.008) continue;
        const dotSize = 1.2 + strength * 0.85;
        context.globalAlpha = Math.min(1, alpha);
        context.fillStyle = `rgb(${Math.round(red)}, ${Math.round(green)}, ${Math.round(blue)})`;
        context.fillRect(dot.x, dot.y, dotSize, dotSize);
      }

      if (lineGradient) {
        context.globalAlpha = 0.9;
        context.fillStyle = lineGradient;
        context.fillRect(0, 1, width, 1.5);
      }

      context.globalAlpha = 1;
      context.globalCompositeOperation = "source-over";
      if (active && !reduced) frame = requestAnimationFrame(paint);
    };

    if (active && !reduced && inView && visible) {
      frame = requestAnimationFrame(paint);
    } else {
      paint(performance.now());
    }

    return () => {
      mounted = false;
      cancelAnimationFrame(frame);
    };
  }, [active, inView, reduced, visible]);

  return (
    <canvas
      ref={canvasRef}
      className={styles.edge}
      data-active={active ? "true" : "false"}
    />
  );
}

function ToolRow({
  step,
  reduced,
  onOpenChange,
}: {
  step: AgentConsoleToolStep;
  reduced: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const panelId = useId();
  const [open, setOpen] = useState(step.state === "running");
  const touched = useRef(false);
  const previousState = useRef(step.state);

  useEffect(() => {
    if (previousState.current === step.state) return;
    previousState.current = step.state;
    if (touched.current) return;
    setOpen(step.state === "running");
  }, [step.state]);

  useEffect(() => {
    onOpenChange(open);
  }, [onOpenChange, open]);

  const announce = `${step.source ? `${step.source}: ` : ""}${step.name}${step.result ? `, ${step.result}` : ""}, ${step.state}`;
  const lines = step.output ? step.output.replace(/\s+$/u, "").split("\n") : [];

  return (
    <li className={styles.toolRow} data-state={step.state}>
      <button
        type="button"
        className={styles.toolButton}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={announce}
        onClick={() => {
          touched.current = true;
          setOpen((value) => !value);
        }}
      >
        <span className={styles.toolMark} aria-hidden="true">
          {step.mark ?? <span className={styles.toolMarkFallback} />}
        </span>
        <span className={styles.toolName}>{step.name}</span>
        <span className={styles.outcome}>
          {step.result ? (
            <span key={step.state} className={styles.toolResult} title={step.result}>
              {step.result}
            </span>
          ) : null}
          {step.state === "running" ? <MatrixDots active small /> : null}
        </span>
        <ChevronRight
          className={styles.chevron}
          size={14}
          strokeWidth={1.7}
          aria-hidden="true"
        />
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id={panelId}
            className={styles.toolPanel}
            initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduced ? { opacity: 1 } : { height: "auto", opacity: 1 }}
            exit={
              reduced
                ? { opacity: 0, transition: { duration: 0 } }
                : { height: 0, opacity: 0, transition: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.exit] } }
            }
            transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
          >
            <div className={styles.toolPanelInner}>
              {step.input ? (
                <code className={styles.toolInput}>{step.input}</code>
              ) : null}
              {lines.length ? (
                <pre className={styles.toolOutput}>
                  {lines.map((line, index) => (
                    <motion.span
                      key={`${index}-${line}`}
                      className={styles.toolLine}
                      initial={reduced ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{
                        duration: reduced ? 0 : motionTokens.duration.fast,
                        delay: reduced ? 0 : Math.min(index * motionTokens.stagger.item, 0.18),
                      }}
                    >
                      {line}
                    </motion.span>
                  ))}
                </pre>
              ) : (
                <span className={styles.emptyOutput}>
                  {step.state === "running" ? "Waiting for output…" : "No output"}
                </span>
              )}
              {step.state === "error" ? (
                <p className={styles.toolError}>This call did not finish. Run it again from the agent.</p>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </li>
  );
}

export const AgentConsole = forwardRef<HTMLElement, AgentConsoleProps>(
  function AgentConsole(
    {
      title,
      steps,
      status = "running",
      tokens,
      cost,
      runId = 0,
      onStop,
      onResume,
      onRestart,
      className,
      ...props
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const logRef = useRef<HTMLDivElement>(null);
    const [follow, setFollow] = useState(true);
    const [scrolled, setScrolled] = useState(false);
    const completedCalls = steps.filter(
      (step) => step.type === "tool" && step.state === "done",
    ).length;
    const lastStep = steps[steps.length - 1];
    const liveText = useMemo(() => {
      if (status === "stopped") return "Agent stopped. Resume when you are ready.";
      if (lastStep?.type === "answer") {
        return status === "done" ? lastStep.text : "Agent is writing the answer.";
      }
      if (lastStep?.type === "tool") {
        const source = lastStep.source ? `${lastStep.source}: ` : "";
        if (lastStep.state === "running") return `${source}${lastStep.name} is running.`;
        if (lastStep.state === "error") return `${source}${lastStep.name} failed.`;
        return `${source}${lastStep.name} finished${lastStep.result ? `. ${lastStep.result}` : ""}.`;
      }
      if (status === "running") {
        return `Agent is thinking. ${completedCalls} tool ${completedCalls === 1 ? "call" : "calls"} complete.`;
      }
      return `Agent finished. ${steps.length} steps in the log.`;
    }, [completedCalls, lastStep, status, steps.length]);

    useEffect(() => {
      setFollow(true);
      setScrolled(false);
    }, [runId]);

    useEffect(() => {
      const node = logRef.current;
      if (!node || !follow) return;
      node.scrollTop = node.scrollHeight;
      setScrolled(node.scrollTop > 2);
    }, [follow, runId, steps]);

    const action =
      status === "running" && onStop
        ? { label: "Stop", icon: <Square size={11} fill="currentColor" aria-hidden="true" />, onSelect: onStop }
        : status === "stopped" && onResume
          ? { label: "Resume", icon: <Play size={12} fill="currentColor" aria-hidden="true" />, onSelect: onResume }
          : status === "done" && onRestart
            ? { label: "Run again", icon: <RotateCcw size={13} aria-hidden="true" />, onSelect: onRestart }
            : null;

    return (
      <section
        {...props}
        ref={ref}
        className={cx(styles.root, className)}
        aria-label={title}
        data-status={status}
      >
        <article className={styles.card}>
          <AgentEdge active={status === "running"} reduced={reduced} />
          <header className={styles.header}>
            <MatrixDots active={status === "running"} />
            <h2>{title}</h2>
            <div className={styles.headerMeta}>
              {typeof tokens === "number" ? (
                <span className={styles.meter}>
                  <RollingNumber value={tokens} reduced={reduced} /> tokens
                </span>
              ) : null}
              {typeof cost === "number" ? (
                <span className={cx(styles.meter, styles.cost)}>
                  ${cost.toFixed(2)}
                </span>
              ) : null}
            </div>
            {action ? (
              <button
                type="button"
                className={styles.actionButton}
                onClick={action.onSelect}
              >
                {action.icon}
                <span>{action.label}</span>
              </button>
            ) : null}
          </header>
          <AnimatePresence initial={false} mode="wait">
            <motion.div
              key={String(runId)}
              className={styles.log}
              ref={logRef}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={
                reduced
                  ? { opacity: 0, transition: { duration: 0 } }
                  : {
                      opacity: 0,
                      transition: {
                        duration: motionTokens.duration.exit,
                        ease: [...motionTokens.ease.exit],
                      },
                    }
              }
              transition={{ duration: reduced ? 0 : motionTokens.duration.standard }}
              data-scrolled={scrolled ? "true" : undefined}
              onScroll={(event) => {
                const node = event.currentTarget;
                const nearBottom =
                  node.scrollHeight - node.scrollTop - node.clientHeight < 28;
                setFollow(nearBottom);
                setScrolled(node.scrollTop > 2);
              }}
            >
              {steps.length === 0 ? (
                <p className={styles.empty}>No activity yet.</p>
              ) : (
                <ol className={styles.steps} aria-label="Agent activity">
                  {steps.map((step, index) => {
                    if (step.type === "thought") {
                      return (
                        <li
                          key={step.id}
                          className={styles.thought}
                          data-past={index < steps.length - 1 ? "true" : undefined}
                        >
                          {step.text}
                        </li>
                      );
                    }
                    if (step.type === "answer") {
                      return (
                        <li key={step.id} className={styles.answer}>
                          {step.text}
                        </li>
                      );
                    }
                    return (
                      <ToolRow
                        key={step.id}
                        step={step}
                        reduced={reduced}
                        onOpenChange={(open) => {
                          if (open) setFollow(false);
                        }}
                      />
                    );
                  })}
                </ol>
              )}
            </motion.div>
          </AnimatePresence>
          <span className={styles.srOnly} role="status" aria-live="polite">
            {liveText}
          </span>
        </article>
      </section>
    );
  },
);

AgentConsole.displayName = "AgentConsole";

