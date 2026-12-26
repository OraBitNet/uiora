"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { ButtonHTMLAttributes, MouseEvent as ReactMouseEvent, ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import type { AnimationPlaybackControls } from "motion/react";
import { Check, CircleAlert, LoaderCircle } from "lucide-react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./celebrate-button.module.css";

export type CelebrateStatus = "idle" | "pending" | "success" | "error";

export interface CelebrateButtonProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    | "children"
    | "onAnimationStart"
    | "onAnimationEnd"
    | "onAnimationIteration"
    | "onDrag"
    | "onDragStart"
    | "onDragEnd"
  > {
  /** The resting label. */
  children: ReactNode;
  /** Runs on press. Return a promise to show the pending state honestly. */
  onAction?: () => void | Promise<unknown>;
  /** Controlled status. Moving to success plays the burst. */
  status?: CelebrateStatus;
  onStatusChange?: (status: CelebrateStatus) => void;
  /** Label after success, shown beside a check. */
  successLabel?: ReactNode;
  /** Label while the action runs; defaults to the resting label. */
  pendingLabel?: ReactNode;
  /** Label after a failure. */
  errorLabel?: ReactNode;
  /** Milliseconds a result stays before returning to rest. 0 keeps it. */
  resetAfter?: number;
  /** Shortest time between two bursts, in milliseconds. */
  cooldown?: number;
  /** Confetti colours. Defaults to theme roles read when the burst starts. */
  colors?: string[];
  /** Pieces per burst. */
  particles?: number;
  className?: string;
}

type ParticleShape = "square" | "ribbon" | "circle";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  spin: number;
  size: number;
  shape: ParticleShape;
  color: string;
  life: number;
  ttl: number;
  wobble: number;
  wobbleSpeed: number;
}

/** Confetti gets its own stage around the button, so it can leave the button's rounded edges without being clipped. */
const MAX_PARTICLES = 180;
const GRAVITY = 980;
const DRAG = 2.4;

const enterEase = [...motionTokens.ease.enter] as [number, number, number, number];

const labelEnter = {
  opacity: 0,
  y: 6,
  filter: `blur(${motionTokens.blur.subtle}px)`,
};
const labelRest = { opacity: 1, y: 0, filter: "blur(0px)" };

function readColor(element: HTMLElement, name: string, fallback: string): string {
  const value = getComputedStyle(element).getPropertyValue(name).trim();
  return value || fallback;
}

function burstPalette(button: HTMLElement, colors?: string[]): string[] {
  if (colors?.length) return colors;
  const accent = readColor(button, "--accent", "currentColor");
  const accentStrong = readColor(button, "--accent-strong", accent);
  const warning = readColor(button, "--warning", accent);
  const ink = readColor(button, "--foreground", accent);
  return [accent, accent, accentStrong, warning, ink];
}

/** A point on the rounded outline with its outward normal, so every piece starts at the edge and travels away from it. */
function edgePoint(width: number, height: number, random: () => number) {
  const r = Math.min(width, height) / 2;
  const straightX = Math.max(0, width - 2 * r);
  const straightY = Math.max(0, height - 2 * r);
  const perimeter = 2 * straightX + 2 * straightY + 2 * Math.PI * r;
  let distance = random() * perimeter;

  if (distance < straightX) {
    return { x: r + distance, y: 0, nx: 0, ny: -1 };
  }
  distance -= straightX;
  if (distance < straightY) {
    return { x: width, y: r + distance, nx: 1, ny: 0 };
  }
  distance -= straightY;
  if (distance < straightX) {
    return { x: width - r - distance, y: height, nx: 0, ny: 1 };
  }
  distance -= straightX;
  if (distance < straightY) {
    return { x: 0, y: height - r - distance, nx: -1, ny: 0 };
  }
  distance -= straightY;

  const corners = [
    { cx: width - r, cy: r, start: -Math.PI / 2 },
    { cx: width - r, cy: height - r, start: 0 },
    { cx: r, cy: height - r, start: Math.PI / 2 },
    { cx: r, cy: r, start: Math.PI },
  ];
  // Each corner is a quarter circle. Using a half-circle here skips the two
  // corners on the left side of the button, which makes the burst look
  // right-heavy.
  const arc = (Math.PI * r) / 2;
  const index = Math.min(3, Math.floor(distance / Math.max(arc, 0.001)));
  const angle = corners[index].start + (distance - index * arc) / Math.max(r, 0.001);
  const nx = Math.cos(angle);
  const ny = Math.sin(angle);
  return {
    x: corners[index].cx + nx * r,
    y: corners[index].cy + ny * r,
    nx,
    ny,
  };
}

function makeParticles(
  width: number,
  height: number,
  palette: string[],
  count: number,
  offsetX: number,
  offsetY: number,
): Particle[] {
  const pieces: Particle[] = [];
  const random = Math.random;
  for (let index = 0; index < count; index += 1) {
    const edge = edgePoint(width, height, random);
    const speed = 170 + random() * 230;
    const lift = 150 + random() * 250;
    pieces.push({
      x: edge.x + offsetX,
      y: edge.y + offsetY,
      vx: edge.nx * speed + (random() - 0.5) * 130,
      vy: edge.ny * speed * 0.55 - lift,
      rotation: random() * Math.PI * 2,
      spin: (random() - 0.5) * 17,
      size: 3 + random() * 5,
      shape: (["square", "ribbon", "circle", "square", "ribbon"] as ParticleShape[])[
        Math.floor(random() * 5)
      ],
      color: palette[Math.floor(random() * palette.length)] ?? palette[0],
      life: 0,
      ttl: 0.9 + random() * 0.7,
      wobble: random() * Math.PI * 2,
      wobbleSpeed: 3 + random() * 5,
    });
  }
  return pieces;
}

function drawParticles(context: CanvasRenderingContext2D, pieces: Particle[], dpr: number) {
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.clearRect(0, 0, context.canvas.width / dpr, context.canvas.height / dpr);
  for (const piece of pieces) {
    const fade = Math.min(1, piece.life / 0.12) * Math.min(1, (piece.ttl - piece.life) / 0.35);
    if (fade <= 0) continue;
    context.save();
    context.globalAlpha = Math.max(0, fade);
    context.translate(piece.x, piece.y);
    context.rotate(piece.rotation);
    context.fillStyle = piece.color;
    if (piece.shape === "circle") {
      context.beginPath();
      context.arc(0, 0, piece.size * 0.55, 0, Math.PI * 2);
      context.fill();
    } else if (piece.shape === "ribbon") {
      const flip = Math.cos(piece.life * piece.wobbleSpeed);
      context.scale(1, Math.max(0.18, Math.abs(flip)));
      context.fillRect(-piece.size * 0.3, -piece.size * 1.15, piece.size * 0.6, piece.size * 2.3);
    } else {
      const flip = Math.sin(piece.life * piece.wobbleSpeed);
      context.scale(1, Math.max(0.2, Math.abs(flip)));
      context.fillRect(-piece.size / 2, -piece.size / 2, piece.size, piece.size);
    }
    context.restore();
  }
}

/** Animate a numeric frame width without fighting the DOM's natural layout. */
function useLabelWidth(target: ReactNode, reduced: boolean) {
  const width = useMotionValue(0);
  const [measureNode, setMeasureNode] = useState<HTMLSpanElement | null>(null);
  const previous = useRef<ReactNode>(null);
  const flight = useRef<AnimationPlaybackControls | null>(null);

  useLayoutEffect(() => {
    if (!measureNode) return;
    const actual = measureNode.getBoundingClientRect().width || measureNode.offsetWidth;
    if (!actual) return;
    const changed = previous.current !== target && previous.current !== null;
    previous.current = target;
    flight.current?.stop();
    if (reduced || !changed || typeof width.get() !== "number") {
      width.jump(actual);
      return;
    }
    flight.current = animate(width, actual, motionTokens.spring.morph);
    return () => flight.current?.stop();
  }, [measureNode, reduced, target, width]);

  return [width, setMeasureNode] as const;
}

function PhaseIcon({ status, reduced }: { status: CelebrateStatus; reduced: boolean }) {
  const icon =
    status === "pending" ? (
      <LoaderCircle className={styles.spinner} strokeWidth={1.8} />
    ) : status === "success" ? (
      <Check strokeWidth={2.1} />
    ) : status === "error" ? (
      <CircleAlert strokeWidth={1.8} />
    ) : null;

  return (
    <span className={styles.iconSlot} data-on={icon ? "" : undefined} aria-hidden="true">
      <AnimatePresence initial={false} mode="popLayout">
        {icon ? (
          <motion.span
            key={status}
            className={styles.icon}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6, filter: `blur(${motionTokens.blur.subtle}px)` }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
            transition={
              reduced
                ? { duration: motionTokens.duration.instant }
                : {
                    ...motionTokens.spring.snappy,
                    filter: { duration: motionTokens.duration.fast, ease: enterEase },
                    opacity: { duration: motionTokens.duration.fast },
                  }
            }
          >
            {icon}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </span>
  );
}

function Label({
  label,
  labelKey,
  reduced,
  measure,
}: {
  label: ReactNode;
  labelKey: string;
  reduced: boolean;
  measure: (node: HTMLSpanElement | null) => void;
}) {
  const text = typeof label === "string" ? label : null;
  return (
    <>
      <span ref={measure} className={styles.measure} aria-hidden="true">
        {label}
      </span>
      {text === null ? (
        <motion.span
          key={labelKey}
          className={styles.label}
          initial={reduced ? { opacity: 0 } : labelEnter}
          animate={labelRest}
          transition={{ duration: reduced ? motionTokens.duration.instant : motionTokens.duration.standard, ease: enterEase }}
        >
          {label}
        </motion.span>
      ) : (
        <span className={styles.label} aria-hidden="true">
          {Array.from(text).map((character, index) => (
            <motion.span
              key={`${labelKey}-${index}-${character}`}
              className={styles.char}
              initial={reduced ? { opacity: 0 } : labelEnter}
              animate={labelRest}
              transition={{
                duration: reduced ? motionTokens.duration.instant : motionTokens.duration.standard,
                ease: enterEase,
                delay: reduced ? 0 : index * motionTokens.stagger.char,
              }}
            >
              {character === " " ? "\u00A0" : character}
            </motion.span>
          ))}
        </span>
      )}
    </>
  );
}

export const CelebrateButton = forwardRef<HTMLSpanElement, CelebrateButtonProps>(
  function CelebrateButton(
    {
      children,
      onAction,
      status,
      onStatusChange,
      successLabel = "Done",
      pendingLabel,
      errorLabel = "Try again",
      resetAfter = 2400,
      cooldown = 1200,
      colors,
      particles = 44,
      className,
      disabled,
      onClick,
      type = "button",
      ...props
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const rootRef = useRef<HTMLSpanElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const pieces = useRef<Particle[]>([]);
    const raf = useRef<number | null>(null);
    const lastFrame = useRef(0);
    const lastBurst = useRef(-Infinity);
    const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const run = useRef(0);
    const [ownStatus, setOwnStatus] = useState<CelebrateStatus>("idle");
    const [bursting, setBursting] = useState(false);
    const [announcement, setAnnouncement] = useState("");
    const [labelKey, setLabelKey] = useState("idle");
    const current = status ?? ownStatus;
    const scale = useMotionValue(1);
    const [labelWidth, measureLabel] = useLabelWidth(
      current === "success" ? successLabel : current === "error" ? errorLabel : current === "pending" ? (pendingLabel ?? children) : children,
      reduced,
    );
    const liveId = useId();

    useImperativeHandle(ref, () => rootRef.current as HTMLSpanElement);

    const shownLabel =
      current === "success"
        ? successLabel
        : current === "error"
          ? errorLabel
          : current === "pending"
            ? (pendingLabel ?? children)
            : children;

    const changeStatus = (next: CelebrateStatus) => {
      setLabelKey(`${next}-${Date.now()}`);
      if (status === undefined) setOwnStatus(next);
      onStatusChange?.(next);
    };

    /* Canvas burst --------------------------------------------------------- */
    const stopLoop = () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
      raf.current = null;
    };

    const startLoop = () => {
      stopLoop();
      lastFrame.current = performance.now();
      const tick = (now: number) => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");
        if (!canvas || !context) {
          setBursting(false);
          return;
        }
        const dt = Math.min(0.032, Math.max(0.001, (now - lastFrame.current) / 1000));
        lastFrame.current = now;
        const alive: Particle[] = [];
        for (const piece of pieces.current) {
          piece.life += dt;
          if (piece.life >= piece.ttl) continue;
          piece.vy += GRAVITY * dt;
          const drag = Math.exp(-DRAG * dt);
          piece.vx *= drag;
          piece.vy *= drag;
          piece.wobble += piece.wobbleSpeed * dt;
          piece.x += (piece.vx + Math.sin(piece.wobble) * 34) * dt;
          piece.y += piece.vy * dt;
          piece.rotation += piece.spin * dt;
          if (piece.y < canvas.height / Math.min(2, window.devicePixelRatio || 1) + 40) alive.push(piece);
        }
        pieces.current = alive;
        drawParticles(context, pieces.current, Math.min(2, window.devicePixelRatio || 1));
        if (pieces.current.length) {
          raf.current = requestAnimationFrame(tick);
        } else {
          raf.current = null;
          setBursting(false);
        }
      };
      raf.current = requestAnimationFrame(tick);
    };

    useLayoutEffect(() => {
      if (!bursting) return;
      const canvas = canvasRef.current;
      const button = buttonRef.current;
      if (!canvas || !button) {
        setBursting(false);
        return;
      }
      const rect = button.getBoundingClientRect();
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      canvas.style.left = "0px";
      canvas.style.top = "0px";
      const palette = burstPalette(button, colors);
      const room = Math.max(0, MAX_PARTICLES - pieces.current.length);
      pieces.current = [
        ...pieces.current,
        ...makeParticles(rect.width, rect.height, palette, Math.min(particles, room), rect.left, rect.top),
      ];
      startLoop();
      return () => stopLoop();
    }, [bursting, colors, particles]);

    useEffect(() => () => stopLoop(), []);

    const fireBurst = () => {
      const now = performance.now();
      const systemAsksForLess =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced || systemAsksForLess || now - lastBurst.current < cooldown) return;
      lastBurst.current = now;
      setBursting(true);
      const kick = animate(scale, 1.07, {
        duration: motionTokens.duration.fast,
        ease: enterEase,
      });
      kick.then(() => animate(scale, 1, motionTokens.spring.snappy));
    };

    const perform = async () => {
      if (disabled || current === "pending" || current === "success") return;
      if (performance.now() - lastBurst.current < cooldown) return;
      const token = ++run.current;
      let outcome: unknown;
      try {
        outcome = onAction?.();
      } catch {
        if (token === run.current) {
          changeStatus("error");
          setAnnouncement(typeof errorLabel === "string" ? errorLabel : "Try again");
        }
        return;
      }
      if (outcome && typeof (outcome as Promise<unknown>).then === "function") {
        changeStatus("pending");
        setAnnouncement(typeof pendingLabel === "string" ? pendingLabel : "Working");
        try {
          await outcome;
        } catch {
          if (token !== run.current) return;
          changeStatus("error");
          setAnnouncement(typeof errorLabel === "string" ? errorLabel : "Try again");
          return;
        }
      }
      if (token !== run.current) return;
      changeStatus("success");
      setAnnouncement(typeof successLabel === "string" ? successLabel : "Done");
    };

    // A success can also arrive from a controlled parent; the burst follows the state, not only the press.
    const seen = useRef<CelebrateStatus>(current);
    useEffect(() => {
      if (seen.current !== "success" && current === "success") fireBurst();
      if (seen.current !== current) setLabelKey(`${current}-${Date.now()}`);
      seen.current = current;
      // fireBurst reads the current cooldown and reduced flag; re-running on those is harmless but not needed here.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [current]);

    useEffect(() => {
      if (status !== undefined) return;
      if (current !== "success" && current !== "error") return;
      if (resetAfter <= 0) return;
      resetTimer.current = setTimeout(() => {
        changeStatus("idle");
        setAnnouncement("");
      }, resetAfter);
      return () => {
        if (resetTimer.current) clearTimeout(resetTimer.current);
        resetTimer.current = null;
      };
    }, [current, resetAfter, status]);

    const handleClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
      onClick?.(event);
      if (event.defaultPrevented) return;
      void perform();
    };

    return (
      <span
        ref={rootRef}
        className={cx(styles.root, className)}
        data-status={current}
      >
        <motion.button
          {...props}
          ref={buttonRef}
          type={type}
          className={styles.button}
          data-status={current}
          style={{ scale, ...props.style }}
          disabled={disabled}
          aria-label={typeof shownLabel === "string" ? shownLabel : undefined}
          aria-busy={current === "pending" || undefined}
          aria-describedby={current === "pending" ? liveId : undefined}
          onClick={handleClick}
        >
          <PhaseIcon status={current} reduced={reduced} />
          <motion.span className={styles.labelFrame} style={reduced ? undefined : { width: labelWidth }}>
            <Label label={shownLabel} labelKey={labelKey} reduced={reduced} measure={measureLabel} />
          </motion.span>
        </motion.button>
        {bursting && !reduced ? (
          <span className={styles.canvasStage} aria-hidden="true">
            <canvas ref={canvasRef} className={styles.canvas} />
          </span>
        ) : null}
        <span id={liveId} className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </span>
      </span>
    );
  },
);

CelebrateButton.displayName = "CelebrateButton";
