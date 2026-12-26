"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import styles from "./dot-matrix-loader.module.css";

export type DotMatrixVariant =
  | "wave"
  | "spiral"
  | "rain"
  | "ripple"
  | "snake"
  | "scan"
  | "bars"
  | "spin"
  | "orbit";

export type DotMatrixState = "loading" | "success" | "error";

export interface DotMatrixLoaderProps {
  /** Pattern the dots play while loading, and the order they fill in once progress arrives. */
  variant?: DotMatrixVariant;
  /** "success" draws a check, "error" draws a cross and gives the grid a short damped shake. */
  state?: DotMatrixState;
  /** Progress from 0 to 1. Leave undefined while the amount of work is unknown. */
  progress?: number;
  /** Rendered width and height in px. */
  size?: number;
  /** Any CSS color for the dots while loading. Defaults to the accent. */
  accent?: string;
  /** Accessible name of the progress bar while loading. */
  label?: string;
  /** Announced and used as the accessible name when the state becomes success. */
  successLabel?: string;
  /** Announced and used as the accessible name when the state becomes error. */
  errorLabel?: string;
  /** Hides the loader and its live region from assistive technology. */
  decorative?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

type Dot = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  distance: number;
  ring: number;
};

const GRID = 5;
const CENTER = 2;
const TWO_PI = Math.PI * 2;
const MAX_DISTANCE = Math.hypot(2, 2);

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const angleFromTop = (dx: number, dy: number) =>
  (Math.atan2(dx, -dy) + TWO_PI) % TWO_PI;

function fillRank(variant: DotMatrixVariant, dot: Dot): number {
  if (variant === "wave" || variant === "scan") {
    return (dot.y * GRID + dot.x) / (GRID * GRID - 1);
  }
  if (variant === "spiral" || variant === "orbit") {
    return clamp01(angleFromTop(dot.dx, dot.dy) / TWO_PI * 0.86 + dot.distance / MAX_DISTANCE * 0.14);
  }
  if (variant === "rain") {
    return ((GRID - 1 - dot.y) * GRID + dot.x) / (GRID * GRID - 1);
  }
  if (variant === "ripple" || variant === "spin") {
    return dot.distance / MAX_DISTANCE;
  }
  if (variant === "snake") {
    const perimeter = angleFromTop(dot.dx, dot.dy) / TWO_PI;
    return clamp01((CENTER - dot.ring) / CENTER * 0.82 + perimeter * 0.18);
  }
  return clamp01(dot.x / (GRID - 1) * 0.78 + (GRID - 1 - dot.y) / (GRID - 1) * 0.22);
}

const DOTS: Dot[] = Array.from({ length: GRID * GRID }, (_, index) => {
  const x = index % GRID;
  const y = Math.floor(index / GRID);
  const dx = x - CENTER;
  const dy = y - CENTER;
  return {
    x,
    y,
    dx,
    dy,
    distance: Math.hypot(dx, dy),
    ring: Math.max(Math.abs(dx), Math.abs(dy)),
  };
});

function patternFor(variant: DotMatrixVariant, dot: Dot, time: number): number {
  const { dx, dy, x } = dot;
  switch (variant) {
    case "spiral":
    case "orbit": {
      const angle = Math.atan2(dy, dx);
      return 0.5 + 0.5 * Math.sin(angle * 2 - dot.distance * 0.8 + time * 1.8);
    }
    case "rain": {
      const phase = (time * 1.15 + x * 0.17) % 1;
      const lit = 1 - phase * 2;
      return clamp01(Math.exp(-(((dy - lit) / 0.75) ** 2)) * (0.72 + 0.28 * Math.sin(time * 2.1 + x)));
    }
    case "ripple":
      return 0.5 + 0.5 * Math.sin(dot.distance * 2.2 - time * 3.2);
    case "snake": {
      const angle = Math.atan2(dy, dx);
      return 0.5 + 0.5 * Math.sin(angle * 3 + dot.ring * 1.6 - time * 2.4);
    }
    case "scan": {
      const line = Math.sin(time * 1.1) * 2.2;
      const core = Math.exp(-(((dy - line) / 0.55) ** 2));
      const afterglow = Math.exp(-(((dy - line - 0.9) / 0.9) ** 2)) * 0.35;
      return clamp01(core + afterglow);
    }
    case "bars": {
      const level = 0.5 + 0.5 * Math.sin(time * 2.1 + x * 0.9);
      return dy <= level ? 0.55 + 0.45 * (1 - Math.abs(dy - level)) : 0.08;
    }
    case "spin": {
      const angle = Math.atan2(dy, dx);
      const cross = 0.5 + 0.5 * Math.cos(angle * 4 - time * 3);
      return clamp01(cross * (1 - Math.min(1, dot.distance / 3) * 0.25));
    }
    default:
      return 0.5 + 0.5 * Math.sin((dx + dy) * 0.9 - time * 2.4);
  }
}

type Glyph = {
  points: Array<{ x: number; y: number }>;
};

/** Sample a polyline so the existing dots can slide into a recognizable glyph. */
function samplePath(path: Array<{ x: number; y: number }>, count: number): Glyph {
  const segmentCount = Math.max(1, path.length - 1);
  const perSegment = Math.ceil(count / segmentCount);
  const points: Array<{ x: number; y: number }> = [];
  for (let segment = 0; segment < segmentCount; segment += 1) {
    const from = path[segment];
    const to = path[segment + 1];
    if (!from || !to) continue;
    for (let index = 0; index < perSegment; index += 1) {
      const t = (index + 0.5) / perSegment;
      points.push({
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t,
      });
    }
  }
  return { points: points.slice(0, count) };
}

const CHECK = samplePath(
  [
    { x: 12, y: 27 },
    { x: 21, y: 35 },
    { x: 39, y: 13 },
  ],
  18,
);
const CROSS = samplePath(
  [
    { x: 14, y: 14 },
    { x: 36, y: 36 },
  ],
  11,
);
const CROSS_SECOND = samplePath(
  [
    { x: 36, y: 14 },
    { x: 14, y: 36 },
  ],
  11,
);
const CROSS_POINTS = { points: [...CROSS.points, ...CROSS_SECOND.points] };

export const DotMatrixLoader = React.forwardRef<HTMLDivElement, DotMatrixLoaderProps>(
  function DotMatrixLoader(
    {
      variant = "wave",
      state = "loading",
      progress,
      size = 48,
      accent,
      label = "Loading",
      successLabel = "Done",
      errorLabel = "Failed",
      decorative = false,
      className,
      style,
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const circles = React.useRef<Array<SVGCircleElement | null>>([]);
    const group = React.useRef<SVGGElement | null>(null);
    const progressRef = React.useRef<number | undefined>(progress);
    const variantRef = React.useRef(variant);
    const stateRef = React.useRef(state);
    const reducedRef = React.useRef(reduced);
    const visibleRef = React.useRef(true);
    const [announcement, setAnnouncement] = React.useState("");
    const previousState = React.useRef<DotMatrixState>(state);
    const normalizedProgress = progress === undefined ? undefined : clamp01(progress);

    progressRef.current = normalizedProgress;
    variantRef.current = variant;
    stateRef.current = state;
    reducedRef.current = reduced;

    React.useEffect(() => {
      if (previousState.current === state) return;
      previousState.current = state;
      if (state === "success") setAnnouncement(successLabel);
      else if (state === "error") setAnnouncement(errorLabel);
      else setAnnouncement("");
    }, [errorLabel, state, successLabel]);

    React.useEffect(() => {
      if (typeof IntersectionObserver === "undefined") return;
      const node = group.current?.ownerSVGElement;
      if (!node) return;
      const observer = new IntersectionObserver(
        ([entry]) => {
          visibleRef.current = entry?.isIntersecting ?? true;
        },
        { rootMargin: "80px" },
      );
      observer.observe(node);
      return () => observer.disconnect();
    }, []);

    React.useEffect(() => {
      const onVisibility = () => {
        visibleRef.current = !document.hidden;
      };
      document.addEventListener("visibilitychange", onVisibility);
      return () => document.removeEventListener("visibilitychange", onVisibility);
    }, []);

    React.useEffect(() => {
      let frame = 0;
      const start = performance.now();
      const stateStart = state === "loading" ? 0 : performance.now();
      let displayed = normalizedProgress ?? 0;
      let settledAt = 0;

      const paintStatic = () => {
        const currentVariant = variantRef.current;
        const currentState = stateRef.current;
        const currentProgress = normalizedProgress;
        const glyph = currentState === "success" ? CHECK : currentState === "error" ? CROSS_POINTS : null;
        DOTS.forEach((dot, index) => {
          const circle = circles.current[index];
          if (!circle) return;
          const baseX = dot.x * 10 + 5;
          const baseY = dot.y * 10 + 5;
          let opacity = 0;
          let radius = 2.05;
          let cx = baseX;
          let cy = baseY;
          if (!glyph) {
            const pattern = patternFor(currentVariant, dot, 0.9);
            opacity = currentProgress === undefined
              ? 0.12 + pattern * 0.88
              : fillRank(currentVariant, dot) <= currentProgress
                ? 0.9
                : 0.12 + pattern * 0.25;
          } else {
            const point = glyph.points[index];
            if (point) {
              opacity = 1;
              radius = 2.35;
              cx = point.x;
              cy = point.y;
            } else {
              opacity = 0.03;
              radius = 1.3;
            }
          }
          circle.setAttribute("cx", cx.toFixed(2));
          circle.setAttribute("cy", cy.toFixed(2));
          circle.setAttribute("opacity", opacity.toFixed(3));
          circle.setAttribute("r", radius.toFixed(2));
        });
        if (group.current) group.current.style.transform = "";
      };

      const tick = (now: number) => {
        frame = requestAnimationFrame(tick);
        if (!visibleRef.current) return;
        if (reducedRef.current) {
          paintStatic();
          return;
        }

        const currentVariant = variantRef.current;
        const currentState = stateRef.current;
        const targetProgress = normalizedProgress;
        if (targetProgress !== undefined) {
          displayed += (targetProgress - displayed) * 0.14;
          if (Math.abs(targetProgress - displayed) < 0.0005) displayed = targetProgress;
        }
        const elapsed = now - start;
        const time = elapsed / 1000;
        const glyph = currentState === "success" ? CHECK : currentState === "error" ? CROSS_POINTS : null;
        const stateAge = currentState === "loading" ? 0 : now - stateStart;

        if (currentState !== "loading" && stateAge > 1150) {
          if (!settledAt) {
            settledAt = now;
            paintStatic();
          }
          if (now - settledAt > 80) {
            cancelAnimationFrame(frame);
            return;
          }
        }

        DOTS.forEach((dot, index) => {
          const circle = circles.current[index];
          if (!circle) return;
          const baseX = dot.x * 10 + 5;
          const baseY = dot.y * 10 + 5;
          let opacity = 0;
          let radius = 2.05;
          let cx = baseX;
          let cy = baseY;

          if (!glyph) {
            const pattern = patternFor(currentVariant, dot, time);
            if (targetProgress === undefined) {
              opacity = 0.1 + pattern * 0.9;
              radius = 1.75 + pattern * 0.75;
            } else {
              const lead = 0.055;
              const fill = fillRank(currentVariant, dot);
              if (fill <= displayed - lead) {
                opacity = 0.72;
                radius = 2.05;
              } else if (fill <= displayed + lead) {
                opacity = 1;
                radius = 2.6;
              } else {
                opacity = 0.07 + pattern * 0.2;
                radius = 1.45 + pattern * 0.35;
              }
            }
          } else {
            const point = glyph.points[index];
            if (point) {
              const rank = index / Math.max(1, glyph.points.length - 1);
              const reveal = rank * 620;
              if (stateAge >= reveal) {
                const land = clamp01((stateAge - reveal) / 260);
                const eased = 1 - (1 - land) ** 3;
                cx = baseX + (point.x - baseX) * eased;
                cy = baseY + (point.y - baseY) * eased;
                opacity = 0.3 + land * 0.7;
                radius = 2.05 + Math.sin(land * Math.PI) * 0.55 + land * 0.5;
              }
            } else {
              const fade = clamp01(1 - stateAge / 420);
              const centerFade = clamp01(1 - dot.distance / 3.6);
              opacity = 0.03 + fade * 0.16 * (0.4 + centerFade * 0.6);
              radius = 1.35;
            }
          }

          circle.setAttribute("cx", cx.toFixed(2));
          circle.setAttribute("cy", cy.toFixed(2));
          circle.setAttribute("opacity", opacity.toFixed(3));
          circle.setAttribute("r", radius.toFixed(2));
        });

        if (group.current) {
          if (currentState === "error" && stateAge < 420) {
            const decay = 1 - stateAge / 420;
            group.current.style.transform = `translateX(${(Math.sin(stateAge * 0.055) * 2.4 * decay).toFixed(2)}px)`;
          } else {
            group.current.style.transform = "";
          }
        }
      };

      paintStatic();
      frame = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(frame);
    }, [normalizedProgress, state]);

    const accessibleName =
      state === "success" ? successLabel : state === "error" ? errorLabel : label;
    const progressValue = normalizedProgress === undefined ? undefined : Math.round(normalizedProgress * 100);
    const ariaProps: React.HTMLAttributes<HTMLDivElement> = decorative
      ? { "aria-hidden": true }
      : state === "loading"
        ? {
            role: "progressbar",
            "aria-label": label,
            "aria-valuemin": 0,
            "aria-valuemax": 100,
            ...(progressValue === undefined
              ? {}
              : { "aria-valuenow": progressValue, "aria-valuetext": `${progressValue}%` }),
          }
        : { role: "img", "aria-label": accessibleName };

    return (
      <div
        ref={ref}
        className={cx(styles.root, className)}
        data-state={state}
        style={{ width: size, height: size, ...style, ...(accent ? { "--dot-accent": accent } : {}) } as React.CSSProperties}
        {...ariaProps}
      >
        <svg className={styles.svg} viewBox="0 0 50 50" aria-hidden="true" focusable="false">
          <g ref={group}>
            {DOTS.map((dot, index) => (
              <circle
                key={`${dot.x}-${dot.y}`}
                ref={(node) => {
                  circles.current[index] = node;
                }}
                className={styles.dot}
                cx={dot.x * 10 + 5}
                cy={dot.y * 10 + 5}
                r={2.05}
                opacity={0.15}
              />
            ))}
          </g>
        </svg>
        {decorative ? null : (
          <span className={styles.srOnly} role="status" aria-live="polite">
            {announcement}
          </span>
        )}
      </div>
    );
  },
);

export default DotMatrixLoader;
