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
const EDGE_LIGHTS = [
  { speed: 0.62, phase: 0.4, reach: 0.4, width: 0.17, height: 1 },
  { speed: 0.43, phase: 2.5, reach: 0.44, width: 0.21, height: 0.82 },
  { speed: 0.81, phase: 4.4, reach: 0.38, width: 0.12, height: 0.72 },
] as const;

const edgeFalloff = (value: number, width: number) =>
  Math.exp(-(value * value) / (2 * width * width));

const smoothstep = (value: number) => {
  const clamped = Math.min(1, Math.max(0, value));
  return clamped * clamped * (3 - 2 * clamped);
};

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
  results,
}: {
  active: boolean;
  reduced: boolean;
  results: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  const reducedRef = useRef(reduced);
  const inViewRef = useRef(true);
  const animationRef = useRef({
    frame: 0,
    level: 0,
    time: 0,
    last: 0,
    pulses: [] as number[],
    results,
  });
  const kickRef = useRef<() => void>(() => undefined);

  activeRef.current = active;
  reducedRef.current = reduced;

  useEffect(() => {
    const animation = animationRef.current;
    if (results > animation.results && active && !reduced) {
      animation.pulses.push(0);
    }
    animation.results = results;
    kickRef.current();
  }, [active, reduced, results]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    let mounted = true;
    const animation = animationRef.current;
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
    let colors: ReadonlyArray<readonly [number, number, number]> = [
      [80, 130, 255],
      [116, 93, 230],
      [91, 177, 224],
    ];
    let glow = 0.18;
    let dots = 0.8;
    let radius = 24;
    let width = 0;
    let ratio = 1;

    const readStyle = () => {
      const stylesheet = getComputedStyle(canvas);
      colors = [
        toRgb(
          stylesheet.getPropertyValue("--edge-a").trim() ||
            stylesheet.getPropertyValue("--link-accent").trim() ||
            stylesheet.getPropertyValue("--accent").trim() ||
            "oklch(54% 0.2 259)",
        ),
        toRgb(
          stylesheet.getPropertyValue("--edge-b").trim() ||
            "oklch(60% 0.2 292)",
        ),
        toRgb(
          stylesheet.getPropertyValue("--edge-c").trim() ||
            "oklch(70% 0.14 218)",
        ),
      ];
      glow = Number(stylesheet.getPropertyValue("--edge-glow")) || 0.18;
      dots = Number(stylesheet.getPropertyValue("--edge-dots")) || 0.8;
      radius =
        Number.parseFloat(stylesheet.getPropertyValue("border-top-left-radius")) ||
        24;
    };

    const resize = () => {
      ratio = Math.min(2, window.devicePixelRatio || 1);
      width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    };

    const addStop = (
      gradient: CanvasGradient,
      position: number,
      color: readonly number[],
      alpha: number,
    ) => {
      gradient.addColorStop(
        position,
        `rgba(${color[0] ?? 0}, ${color[1] ?? 0}, ${color[2] ?? 0}, ${Math.min(1, alpha).toFixed(4)})`,
      );
    };

    const paint = (now: number) => {
      if (!mounted) return;
      animation.frame = 0;

      const elapsed = animation.last
        ? Math.min(0.05, (now - animation.last) / 1000)
        : 0;
      animation.last = now;
      const target = activeRef.current && !reducedRef.current ? 1 : 0;

      if (reducedRef.current) {
        animation.level = target;
        animation.time = 2.2;
        animation.pulses = [];
      } else {
        animation.level +=
          (target - animation.level) *
          (1 - Math.exp(-elapsed * (activeRef.current ? 3.2 : 5)));
        animation.time += elapsed;
        animation.pulses = animation.pulses
          .map((pulse) => pulse + elapsed / 0.95)
          .filter((pulse) => pulse < 1);
      }

      const finished =
        !activeRef.current &&
        animation.level < 0.003 &&
        animation.pulses.length === 0;
      if (finished) animation.level = 0;

      const height = Math.max(1, canvas.clientHeight);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.globalAlpha = 1;
      context.clearRect(0, 0, width, height);

      if (animation.level >= 0.003 || animation.pulses.length > 0) {
        const sampleEdge = (position: number) => {
          let total = 0;
          let red = 0;
          let green = 0;
          let blue = 0;
          const accumulate = (weight: number, color: readonly number[]) => {
            total += weight;
            red += weight * (color[0] ?? 0);
            green += weight * (color[1] ?? 0);
            blue += weight * (color[2] ?? 0);
          };

          EDGE_LIGHTS.forEach((light, index) => {
            accumulate(
              animation.level *
                light.height *
                edgeFalloff(
                  position -
                    0.5 -
                    light.reach *
                      Math.sin(animation.time * light.speed + light.phase),
                  light.width,
                ),
              colors[index] ?? colors[0] ?? [0, 0, 0],
            );
          });

          for (const pulse of animation.pulses) {
            const center = 0.56 * (1 - (1 - pulse) ** 2.2);
            accumulate(
              1.25 *
                (1 - pulse) ** 1.4 *
                edgeFalloff(Math.abs(position - 0.5) - center, 0.045),
              colors[2] ?? colors[0] ?? [0, 0, 0],
            );
          }

          const edge =
            smoothstep((position - 0.015) / 0.11) *
            smoothstep((0.985 - position) / 0.11);
          const divisor = total || 1;
          return {
            value: Math.min(1.35, total) * edge,
            color: [
              Math.round(red / divisor),
              Math.round(green / divisor),
              Math.round(blue / divisor),
            ] as const,
          };
        };

        const edgeGradient = (strength: number) => {
          const gradient = context.createLinearGradient(0, 0, width, 0);
          for (let index = 0; index <= 48; index += 1) {
            const position = index / 48;
            const edge = sampleEdge(position);
            addStop(gradient, position, edge.color, edge.value * strength);
          }
          return gradient;
        };

        context.fillStyle = edgeGradient(glow);
        context.fillRect(0, 0, width, height);

        const verticalFade = context.createLinearGradient(0, 0, 0, height);
        verticalFade.addColorStop(0, "rgba(0, 0, 0, 1)");
        verticalFade.addColorStop(0.12, "rgba(0, 0, 0, 0.62)");
        verticalFade.addColorStop(0.35, "rgba(0, 0, 0, 0.24)");
        verticalFade.addColorStop(0.65, "rgba(0, 0, 0, 0.06)");
        verticalFade.addColorStop(1, "rgba(0, 0, 0, 0)");
        context.globalCompositeOperation = "destination-in";
        context.fillStyle = verticalFade;
        context.fillRect(0, 0, width, height);
        context.globalCompositeOperation = "source-over";

        const columns = Math.max(1, Math.floor(width / 5));
        const startX = Math.round((width - columns * 5 + 3) / 2);
        for (let column = 0; column < columns; column += 1) {
          const edge = sampleEdge((column + 0.5) / columns);
          if (edge.value < 0.03) continue;
          const intensity =
            edge.value *
            (0.42 +
              0.75 *
                (0.5 +
                  0.5 *
                    Math.sin(0.43 * column + 1.5 * animation.time) *
                    Math.sin(0.17 * column - 0.9 * animation.time + 1)));
          context.fillStyle = `rgb(${edge.color[0]}, ${edge.color[1]}, ${edge.color[2]})`;
          for (let row = 0; row < 11; row += 1) {
            const strength = intensity - row / 11 - 0.1;
            if (strength <= 0.02) break;
            context.globalAlpha =
              Math.min(1, 1.15 * strength) *
              (0.72 +
                0.28 *
                  Math.sin(
                    12.99 * column + 78.23 * row + 2.4 * animation.time,
                  )) *
              dots *
              (row > 3 ? 0.5 : 1);
            context.fillRect(startX + column * 5, 5 + row * 5, 2, 2);
          }
        }

        context.globalAlpha = 1;
        context.strokeStyle = edgeGradient(1.1);
        context.lineWidth = 1.5;
        const arcRadius = Math.max(
          1,
          Math.min(radius, width / 2, height / 2),
        );
        context.beginPath();
        context.arc(
          arcRadius,
          arcRadius,
          arcRadius - 0.75,
          1.1 * Math.PI,
          1.5 * Math.PI,
        );
        context.arc(
          width - arcRadius,
          arcRadius,
          arcRadius - 0.75,
          1.5 * Math.PI,
          1.9 * Math.PI,
        );
        context.stroke();
      }

      context.globalAlpha = 1;
      context.globalCompositeOperation = "source-over";
      if (
        !mounted ||
        reducedRef.current ||
        finished ||
        !inViewRef.current ||
        document.hidden
      ) {
        return;
      }
      animation.frame = requestAnimationFrame(paint);
    };

    const start = () => {
      if (animation.frame || !inViewRef.current || document.hidden) return;
      animation.frame = requestAnimationFrame(paint);
    };

    kickRef.current = start;
    readStyle();
    resize();
    paint(performance.now());
    start();

    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            if (canvas.clientWidth === width) return;
            cancelAnimationFrame(animation.frame);
            animation.frame = 0;
            readStyle();
            resize();
            paint(performance.now());
            start();
          });
    resizeObserver?.observe(canvas);

    const intersectionObserver =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            inViewRef.current = entry?.isIntersecting ?? true;
            if (inViewRef.current) start();
          });
    intersectionObserver?.observe(canvas);

    const themeObserver = new MutationObserver(() => {
      readStyle();
      start();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-accent", "class"],
    });

    const visibility = () => {
      if (!document.hidden) start();
    };
    document.addEventListener("visibilitychange", visibility);

    return () => {
      mounted = false;
      cancelAnimationFrame(animation.frame);
      animation.frame = 0;
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      kickRef.current = () => undefined;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={styles.edge}
      data-active={active ? "true" : "false"}
      aria-hidden="true"
      tabIndex={-1}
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
    const settledCalls = steps.filter(
      (step) => step.type === "tool" && step.state !== "running",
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
          <AgentEdge
            active={status === "running"}
            reduced={reduced}
            results={settledCalls}
          />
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

