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

type DotPoint = {
  x: number;
  y: number;
  rho: number;
  theta: number;
};

const GRID = 5;
const CELL_COUNT = GRID * GRID;
const BASE_RADIUS = 3.1;

const DOTS: DotPoint[] = Array.from({ length: CELL_COUNT }, (_, index) => {
  const x = index % GRID;
  const y = Math.floor(index / GRID);
  const dx = x - 2;
  const dy = y - 2;
  return { x, y, rho: Math.hypot(dx, dy), theta: Math.atan2(dy, dx) };
});

const noise = (seed: number) => {
  const value = 43758.5453 * Math.sin(127.1 * seed + 311.7);
  return value - Math.floor(value);
};

const mod = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (value: number) => {
  const clamped = clamp01(value);
  return clamped * clamped * (3 - 2 * clamped);
};

function buildOrder(score: (index: number) => number) {
  const indices = DOTS.map((_, index) => index);
  indices.sort((left, right) => score(left) - score(right));
  const ranks = Array<number>(CELL_COUNT);
  indices.forEach((index, rank) => {
    ranks[index] = rank;
  });
  return ranks;
}

const RINGS = (() => {
  const rings: number[][] = [];
  for (let ring = 0; ring <= 2; ring += 1) {
    const min = ring;
    const max = GRID - 1 - ring;
    const indices: number[] = [];
    if (min === max) {
      indices.push(GRID * min + min);
      rings.push(indices);
      break;
    }
    for (let x = min; x < max; x += 1) indices.push(GRID * min + x);
    for (let y = min; y < max; y += 1) indices.push(GRID * y + max);
    for (let x = max; x > min; x -= 1) indices.push(GRID * max + x);
    for (let y = max; y > min; y -= 1) indices.push(GRID * y + min);
    rings.push(indices);
  }
  return rings;
})();

const RING_INDEX = Array<[number, number]>(CELL_COUNT);
RINGS.forEach((ring, ringIndex) => {
  ring.forEach((dotIndex, indexInRing) => {
    RING_INDEX[dotIndex] = [ringIndex, indexInRing];
  });
});
const RING_ORDER = RINGS.flat();

const normalizedAngle = (index: number) =>
  mod(DOTS[index].theta + Math.PI / 2, Math.PI * 2) / (Math.PI * 2);
const isCross = (index: number) => DOTS[index].x === 2 || DOTS[index].y === 2;
const isDiagonal = (index: number) => {
  const dot = DOTS[index];
  return dot.x === dot.y || dot.x + dot.y === 4;
};

const VARIANT_ORDER: Record<DotMatrixVariant, number[]> = {
  wave: buildOrder((index) => DOTS[index].x + 0.42 * DOTS[index].y),
  spiral: buildOrder((index) =>
    DOTS[index].rho === 0 ? -1 : normalizedAngle(index) + 0.001 * DOTS[index].rho,
  ),
  rain: buildOrder((index) => 4 - DOTS[index].y + 0.92 * noise(3.1 * index)),
  ripple: buildOrder((index) => DOTS[index].rho + 0.02 * normalizedAngle(index)),
  snake: buildOrder((index) => RING_ORDER.indexOf(index)),
  orbit: buildOrder((index) => RING_ORDER.indexOf(index)),
  scan: buildOrder((index) => {
    const dot = DOTS[index];
    return GRID * dot.y + (dot.y % 2 ? GRID - 1 - dot.x : dot.x);
  }),
  bars: buildOrder((index) => GRID * DOTS[index].x + (GRID - 1 - DOTS[index].y)),
  spin: buildOrder((index) => {
    const dot = DOTS[index];
    const group = dot.rho === 0 ? 0 : isCross(index) ? 1 : isDiagonal(index) ? 2 : 3;
    return group * 10 + dot.rho;
  }),
};

function patternFor(variant: DotMatrixVariant, index: number, time: number) {
  const dot = DOTS[index];
  switch (variant) {
    case "spiral": {
      const wave = (Math.cos(dot.theta - 1.1 * dot.rho - 4 * time) + 1) / 2;
      return dot.rho === 0 ? 0.5 + 0.3 * Math.sin(4 * time) : wave ** 4;
    }
    case "rain": {
      const speed = 4 + 2.5 * noise(dot.x + 1);
      const spread = 1.5 + 4 * noise(dot.x + 9);
      const drop = mod(time * speed + 20 * noise(dot.x + 21), 7.5 + spread) - 1 - dot.y;
      if (drop < -0.5 || drop > 2.5) return 0;
      return drop < 0 ? 1 + 2 * drop : (1 - drop / 2.5) ** 1.4;
    }
    case "ripple": {
      let value = 0;
      for (let wave = 0; wave < 2; wave += 1) {
        const radius = mod(2.2 * time - (3.4 * wave) / 2, 3.4) - 0.3;
        value = Math.max(
          value,
          Math.exp(-((dot.rho - radius) ** 2) / 0.3) * (1 - 0.7 * clamp01(radius / 3.4)),
        );
      }
      return value;
    }
    case "snake":
    case "orbit": {
      const [ringIndex, indexInRing] = RING_INDEX[index];
      const ring = RINGS[ringIndex];
      if (!ring) return 0;
      if (ring.length === 1) return 0.25 + 0.3 * ((Math.sin(3.6 * time) + 1) / 2);
      const span = ringIndex === 0 ? 5 : 3;
      const direction = ringIndex % 2 ? -1 : 1;
      const head = mod((direction * time * ring.length) / 1.6, ring.length);
      const tail = mod(direction * (head - indexInRing), ring.length);
      return tail < span ? (1 - tail / span) ** 1.2 : 0;
    }
    case "scan":
      return (
        clamp01(1 - Math.abs(dot.y - (2 + 2.4 * Math.sin(2.6 * time))) / 0.9) ** 1.4
      );
    case "bars":
      return smoothstep(
        1.2 +
          3.6 *
            ((Math.sin(time * (3 + 2.2 * noise(dot.x + 3)) + 6.3 * noise(dot.x + 17)) + 1) /
              2) -
          (4 - dot.y),
      );
    case "spin": {
      if (dot.rho === 0) return 1;
      const pulse = smoothstep((Math.sin(4.4 * time) + 1) / 2);
      return Math.max(isCross(index) ? 1 - pulse : 0, isDiagonal(index) ? pulse : 0) *
        (dot.rho > 1.5 ? 0.7 : 1);
    }
    default:
      return ((Math.sin(4.2 * time - (dot.x + dot.y) * 0.62) + 1) / 2) ** 3.2;
  }
}

const parseMask = (rows: string[]) =>
  rows.join("").split("").map((cell) => cell === "#");

const SUCCESS_MASK = parseMask([
  ".....",
  "....#",
  "...#.",
  "#.#..",
  ".#...",
]);

const ERROR_MASK = parseMask([
  "#...#",
  ".#.#.",
  "..#..",
  ".#.#.",
  "#...#",
]);

type AnimationState = {
  clock: number;
  determinate: number;
  determinateVelocity: number;
  progress: number;
  progressVelocity: number;
  weight: Float32Array;
  weightVelocity: Float32Array;
  glyph: Float32Array;
  glyphVelocity: Float32Array;
  weightTarget: Float32Array;
  glyphTarget: Float32Array;
  glow: Float32Array;
  lastState: DotMatrixState | null;
  written: Float32Array;
  shakeAt: number;
  shake: number;
};

function createAnimationState(): AnimationState {
  return {
    clock: 0,
    determinate: 0,
    determinateVelocity: 0,
    progress: 0,
    progressVelocity: 0,
    weight: new Float32Array(CELL_COUNT),
    weightVelocity: new Float32Array(CELL_COUNT),
    glyph: new Float32Array(CELL_COUNT),
    glyphVelocity: new Float32Array(CELL_COUNT),
    weightTarget: new Float32Array(CELL_COUNT),
    glyphTarget: new Float32Array(CELL_COUNT),
    glow: new Float32Array(CELL_COUNT),
    lastState: null,
    written: new Float32Array(CELL_COUNT).fill(-1),
    shakeAt: -1,
    shake: 0,
  };
}

/** Critically damped spring used for every dot transition. */
function spring(
  current: number,
  velocity: number,
  target: number,
  delta: number,
  stiffness: number,
  damping: number,
) {
  const halfStep = delta / 2;
  for (let pass = 0; pass < 2; pass += 1) {
    velocity += (-stiffness * (current - target) - 2 * damping * velocity) * halfStep;
    current += velocity * halfStep;
  }
  return [current, velocity] as const;
}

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
    const rootRef = React.useRef<HTMLDivElement>(null);
    const groupRef = React.useRef<SVGGElement | null>(null);
    const circles = React.useRef<Array<SVGCircleElement | null>>([]);
    const visible = React.useRef(true);
    const animation = React.useRef(createAnimationState());
    const startDrawing = React.useRef<() => void>(() => undefined);
    const normalizedProgress =
      typeof progress === "number" && Number.isFinite(progress) ? clamp01(progress) : undefined;
    const snapshot = React.useRef({
      variant,
      state,
      progress: normalizedProgress,
      determinate: normalizedProgress !== undefined,
      reduced,
    });

    React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
    React.useLayoutEffect(() => {
      snapshot.current = {
        variant,
        state,
        progress: normalizedProgress,
        determinate: normalizedProgress !== undefined,
        reduced,
      };
    });

    React.useEffect(() => {
      let frame = 0;
      let last = 0;
      let running = false;

      const paint = (now: number) => {
        const anim = animation.current;
        const dt = Math.min(last ? (now - last) / 1000 : 1 / 60, 1 / 30);
        last = now;
        const current = snapshot.current;
        if (!current.reduced) anim.clock += dt;

        if (current.reduced) {
          anim.determinate = Number(current.determinate);
          anim.progress = current.progress ?? 0;
          anim.determinateVelocity = 0;
          anim.progressVelocity = 0;
        }

        [anim.determinate, anim.determinateVelocity] = spring(
          anim.determinate,
          anim.determinateVelocity,
          Number(current.determinate),
          dt,
          current.reduced ? 30 : 9,
          1,
        );
        [anim.progress, anim.progressVelocity] = spring(
          anim.progress,
          anim.progressVelocity,
          current.progress ?? anim.progress,
          dt,
          current.reduced ? 30 : 11,
          1,
        );

        const order =
          VARIANT_ORDER[current.variant in VARIANT_ORDER ? current.variant : "wave"];
        const threshold = CELL_COUNT * anim.progress;
        const glowDecay = Math.exp(-4.2 * dt);
        const stateChanging =
          (current.state === "loading" && !current.reduced) ||
          Math.abs(anim.determinate - Number(current.determinate)) > 0.002 ||
          (Math.abs(anim.progress - (current.progress ?? anim.progress)) > 0.002 &&
            current.determinate);
        let keepAnimating = stateChanging;

        for (let index = 0; index < CELL_COUNT; index += 1) {
          [anim.weight[index], anim.weightVelocity[index]] = spring(
            anim.weight[index] ?? 0,
            anim.weightVelocity[index] ?? 0,
            anim.weightTarget[index] ?? 0,
            dt,
            32,
            1,
          );
          [anim.glyph[index], anim.glyphVelocity[index]] = spring(
            anim.glyph[index] ?? 0,
            anim.glyphVelocity[index] ?? 0,
            anim.glyphTarget[index] ?? 0,
            dt,
            32,
            1,
          );

          if (
            Math.abs((anim.weight[index] ?? 0) - (anim.weightTarget[index] ?? 0)) > 0.002 ||
            Math.abs(anim.weightVelocity[index] ?? 0) > 0.01 ||
            Math.abs((anim.glyph[index] ?? 0) - (anim.glyphTarget[index] ?? 0)) > 0.002 ||
            Math.abs(anim.glyphVelocity[index] ?? 0) > 0.01
          ) {
            keepAnimating = true;
          }

          let target = 0;
          if ((anim.weight[index] ?? 0) < 0.999 || Math.abs(anim.weightVelocity[index] ?? 0) > 0.01) {
            let pattern = patternFor(
              current.variant,
              index,
              current.reduced ? 1.35 : anim.clock,
            );
            if (current.variant === "scan") {
              anim.glow[index] = Math.max(pattern, (anim.glow[index] ?? 0) * glowDecay);
              pattern = anim.glow[index] ?? pattern;
            }

            const position = threshold - (order[index] ?? 0);
            const fill = smoothstep(position + 0.5);
            const edge =
              anim.progress < 0.999
                ? 0.24 * Math.max(0, 1 - Math.abs(position - 0.4) / 1.6)
                : 0;
            const blended = 0.74 * fill + edge + (1 - fill) * pattern * 0.3;
            target = pattern + (blended - pattern) * anim.determinate;
          }

          const glyphWeight = anim.glyph[index] ?? 0;
          const weight = anim.weight[index] ?? 0;
          const opacity = 0.14 + 0.86 * clamp01(target + (glyphWeight - target) * weight);
          const rounded = Math.round(opacity * 1000) / 1000;
          const circle = circles.current[index];
          if (circle && anim.written[index] !== rounded) {
            circle.setAttribute("fill-opacity", String(rounded));
            anim.written[index] = rounded;
          }
        }

        let shake = 0;
        if (anim.shakeAt >= 0 && !current.reduced) {
          const age = anim.clock - anim.shakeAt;
          if (age > 0 && age < 0.7) {
            shake = 2.4 * Math.exp(-7.5 * age) * Math.sin(44 * age);
            keepAnimating = true;
          } else if (age >= 0.7) {
            anim.shakeAt = -1;
          } else {
            keepAnimating = true;
          }
        }
        if (shake !== anim.shake && groupRef.current) {
          groupRef.current.setAttribute("transform", `translate(${shake.toFixed(2)} 0)`);
          anim.shake = shake;
        }

        if (keepAnimating || (current.reduced && current.state === "loading")) {
          frame = requestAnimationFrame(tick);
        } else {
          running = false;
          last = 0;
        }
      };

      const tick = (now: number) => {
        frame = 0;
        if (!visible.current || document.hidden) {
          running = false;
          last = 0;
          return;
        }
        paint(now);
      };

      const start = () => {
        if (running || !visible.current || document.hidden) return;
        running = true;
        last = 0;
        frame = requestAnimationFrame(tick);
      };

      startDrawing.current = start;
      start();

      const onVisibility = () => {
        if (document.hidden) {
          cancelAnimationFrame(frame);
          running = false;
          last = 0;
        } else {
          start();
        }
      };
      document.addEventListener("visibilitychange", onVisibility);

      let observer: IntersectionObserver | null = null;
      const element = rootRef.current;
      if (element && typeof IntersectionObserver !== "undefined") {
        observer = new IntersectionObserver(
          ([entry]) => {
            visible.current = entry?.isIntersecting ?? true;
            if (visible.current) start();
          },
          { rootMargin: "80px" },
        );
        observer.observe(element);
      }

      return () => {
        cancelAnimationFrame(frame);
        document.removeEventListener("visibilitychange", onVisibility);
        observer?.disconnect();
        startDrawing.current = () => undefined;
      };
    }, []);

    React.useEffect(() => {
      const anim = animation.current;
      if (anim.lastState === state) return;
      const firstRender = anim.lastState === null;
      anim.lastState = state;
      const glyph = state === "success" ? SUCCESS_MASK : state === "error" ? ERROR_MASK : null;

      for (let index = 0; index < CELL_COUNT; index += 1) {
        if (firstRender) {
          anim.weight[index] = anim.weightTarget[index] = Number(Boolean(glyph));
          anim.glyph[index] = anim.glyphTarget[index] = Number(Boolean(glyph?.[index]));
          anim.weightVelocity[index] = 0;
          anim.glyphVelocity[index] = 0;
          continue;
        }
        anim.weightTarget[index] = Number(Boolean(glyph));
        if (glyph) anim.glyphTarget[index] = Number(Boolean(glyph[index]));
      }

      if (state === "error" && !firstRender && !reduced) {
        anim.shakeAt = anim.clock + 0.12;
      }
      startDrawing.current();
    }, [reduced, state]);

    React.useEffect(() => {
      startDrawing.current();
    }, [normalizedProgress, reduced, variant]);

    const accessibleName =
      state === "success" ? successLabel : state === "error" ? errorLabel : label;
    const progressValue =
      normalizedProgress === undefined ? undefined : Math.round(normalizedProgress * 100);
    const announcement = state === "success" ? successLabel : state === "error" ? errorLabel : "";
    const ariaProps: React.HTMLAttributes<HTMLDivElement> = decorative
      ? { "aria-hidden": true }
      : state === "loading"
        ? {
            role: "progressbar",
            "aria-label": label,
            "aria-valuemin": 0,
            "aria-valuemax": 100,
            "aria-busy": true,
            ...(progressValue === undefined
              ? {}
              : { "aria-valuenow": progressValue, "aria-valuetext": `${progressValue}%` }),
          }
        : { role: "img", "aria-label": accessibleName };

    return (
      <div
        ref={rootRef}
        className={cx(styles.root, className)}
        data-state={state}
        data-variant={variant}
        style={
          {
            width: size,
            height: size,
            ...style,
            ...(accent ? { "--dot-matrix-accent": accent } : {}),
          } as React.CSSProperties
        }
        {...ariaProps}
      >
        <svg
          className={styles.svg}
          viewBox={`0 0 ${GRID * 10} ${GRID * 10}`}
          width={size}
          height={size}
          aria-hidden="true"
          focusable="false"
        >
          <g ref={groupRef}>
            {DOTS.map((dot, index) => (
              <circle
                key={`${dot.x}-${dot.y}`}
                ref={(node) => {
                  circles.current[index] = node;
                }}
                className={styles.dot}
                cx={(dot.x + 0.5) * 10}
                cy={(dot.y + 0.5) * 10}
                r={BASE_RADIUS}
                fillOpacity={0.14}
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
