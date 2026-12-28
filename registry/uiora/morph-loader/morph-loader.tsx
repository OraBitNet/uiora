"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import styles from "./morph-loader.module.css";

export type MorphLoaderVariant = "dots" | "bars" | "ring" | "square";
export type MorphLoaderStatus = "loading" | "success" | "error";

export interface MorphLoaderProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children" | "role"> {
  /** Loading shape. Changing it while loading morphs the strokes into the new shape. */
  variant?: MorphLoaderVariant;
  /** Success folds the strokes into a check, error into a cross, loading gathers them back. */
  status?: MorphLoaderStatus;
  /** Rendered size in px. The drawing uses a 24 unit grid. */
  size?: number;
  /** Stroke thickness in grid units. */
  strokeWidth?: number;
  /** Colors the result with semantic success and danger roles. */
  tone?: boolean;
  /** Announced while loading. */
  label?: string;
  /** Announced on success. */
  successLabel?: string;
  /** Announced on failure. */
  errorLabel?: string;
  /** Drops the status role and text for a loader inside another control. */
  decorative?: boolean;
}

export interface MorphStrokeDescriptor {
  centerX: number;
  centerY: number;
  length: number;
  angle: number;
  bend: number;
  opacity: number;
  draw: number;
}

type StrokeVelocity = Omit<MorphStrokeDescriptor, "opacity" | "draw"> & {
  opacity: number;
  draw: number;
};

type EngineState = {
  strokes: MorphStrokeDescriptor[];
  velocities: StrokeVelocity[];
  groupAngle: number;
  groupAngleVelocity: number;
  scale: number;
};

const TAU = Math.PI * 2;
const SQUARE_CYCLE_MS = 920;
const RING_CYCLE_MS = 1340;
const RING_TURN = 300;
const SPRING = { stiffness: 420, damping: 34 };
const DRAW_DELAY = 105;

const hidden = (centerX = 12, centerY = 12, opacity = 0): MorphStrokeDescriptor => ({
  centerX,
  centerY,
  length: 0,
  angle: 0,
  bend: 0,
  opacity,
  draw: 0,
});

function squareProgress(timeMs: number) {
  const cycle = Math.floor(timeMs / SQUARE_CYCLE_MS);
  const progress = Math.min(1, Math.max(0, ((timeMs % SQUARE_CYCLE_MS) - 100) / (SQUARE_CYCLE_MS - 200)));
  return {
    length: 10 + 4 * Math.cos(progress * TAU),
    angle: (cycle + (1 - Math.cos(progress * Math.PI)) / 2) * 90,
  };
}

export function morphLoaderTargets(
  variant: MorphLoaderVariant,
  timeMs = 0,
): MorphStrokeDescriptor[] {
  const phase = (timeMs / 1000) * TAU;

  if (variant === "dots") {
    return [
      { ...hidden(5, 12 + Math.sin(phase) * 0.55), length: 0.05, opacity: 0.76, draw: 1 },
      { ...hidden(12, 12 + Math.sin(phase + Math.PI / 2) * 0.65), length: 0.06, opacity: 1, draw: 1 },
      { ...hidden(12, 12 + Math.sin(phase + Math.PI / 2) * 0.65), length: 0.06, opacity: 1, draw: 1 },
      { ...hidden(19, 12 + Math.sin(phase + Math.PI) * 0.55), length: 0.05, opacity: 0.76, draw: 1 },
    ];
  }

  if (variant === "bars") {
    return [0, 1, 2, 3].map((index) => {
      const amplitude = index === 1 || index === 2 ? 5.2 : 3.7;
      return {
        ...hidden(4.5 + index * 5, 12),
        length: amplitude + Math.sin(phase + index * 0.9) * amplitude * 0.76,
        angle: 90,
        opacity: 1,
        draw: 1,
      };
    });
  }

  if (variant === "ring") {
    const length = 7.4 + 1.6 * Math.sin(TAU * timeMs / RING_CYCLE_MS);
    const centers: Array<[number, number]> = [
      [12, 4.79],
      [19.21, 12],
      [12, 19.21],
      [4.79, 12],
    ];
    return centers.map(([centerX, centerY], index) => ({
      ...hidden(centerX, centerY),
      length,
      angle: index * 90,
      bend: -(length ** 2) / 48,
      opacity: 1,
      draw: 1,
    }));
  }

  const { length } = squareProgress(timeMs);
  const centers: Array<[number, number]> = [
    [12, 5],
    [19, 12],
    [12, 19],
    [5, 12],
  ];
  return centers.map(([centerX, centerY], index) => ({
    ...hidden(centerX, centerY),
    length,
    angle: index * 90,
    bend: 0,
    opacity: 1,
    draw: 1,
  }));
}

function resultTargets(status: "success" | "error"): MorphStrokeDescriptor[] {
  if (status === "success") {
    return [
      { centerX: 7.9, centerY: 15.3, length: 5.95, angle: 45, bend: 0, opacity: 1, draw: 1 },
      { centerX: 14.4, centerY: 12.3, length: 13.48, angle: -49.2, bend: 0, opacity: 1, draw: 1 },
      hidden(),
      hidden(),
    ];
  }
  return [
    { centerX: 12, centerY: 12, length: 16.97, angle: 45, bend: 0, opacity: 1, draw: 1 },
    { centerX: 12, centerY: 12, length: 16.97, angle: 135, bend: 0, opacity: 1, draw: 1 },
    hidden(),
    hidden(),
  ];
}

function loadingGroupAngle(variant: MorphLoaderVariant, timeMs: number) {
  if (variant === "ring") return (timeMs / 1000) * RING_TURN;
  if (variant === "square") return squareProgress(timeMs).angle;
  return 0;
}

function nearestFullTurn(angle: number) {
  return Math.round(angle / 360) * 360;
}

function nearestEquivalentAngle(target: number, current: number) {
  return target + Math.round((current - target) / 360) * 360;
}

export function morphLoaderPath(stroke: Pick<MorphStrokeDescriptor, "centerX" | "centerY" | "length" | "angle" | "bend">) {
  const radians = (stroke.angle * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const point = (x: number, y: number) => ({
    x: stroke.centerX + x * cos - y * sin,
    y: stroke.centerY + x * sin + y * cos,
  });
  const half = Math.max(0.025, stroke.length) / 2;
  const control = half / 3 + Math.abs(stroke.bend) * 0.16;
  const start = point(-half, 0);
  const controlOne = point(-control, stroke.bend);
  const controlTwo = point(control, stroke.bend);
  const end = point(half, 0);
  const format = (value: number) => value.toFixed(2);
  return `M${format(start.x)} ${format(start.y)} C${format(controlOne.x)} ${format(controlOne.y)} ${format(controlTwo.x)} ${format(controlTwo.y)} ${format(end.x)} ${format(end.y)}`;
}

function initialStroke(status: MorphLoaderStatus, variant: MorphLoaderVariant) {
  if (status === "loading") return morphLoaderTargets(variant, 0);
  return resultTargets(status);
}

function createEngine(status: MorphLoaderStatus, variant: MorphLoaderVariant): EngineState {
  const strokes = initialStroke(status, variant).map((stroke) => ({ ...stroke }));
  return {
    strokes,
    velocities: strokes.map(() => ({
      centerX: 0,
      centerY: 0,
      length: 0,
      angle: 0,
      bend: 0,
      opacity: 0,
      draw: 0,
    })),
    groupAngle: status === "loading" ? loadingGroupAngle(variant, 0) : 0,
    groupAngleVelocity: 0,
    scale: 1,
  };
}

function springTo(current: number, velocity: number, target: number, delta: number) {
  const acceleration = -SPRING.stiffness * (current - target) - SPRING.damping * velocity;
  const nextVelocity = velocity + acceleration * delta;
  return { value: current + nextVelocity * delta, velocity: nextVelocity };
}

function applyPath(
  path: SVGPathElement | null,
  stroke: MorphStrokeDescriptor,
) {
  if (!path) return;
  path.setAttribute("d", morphLoaderPath(stroke));
  const draw = Math.max(0, Math.min(1, stroke.draw));
  const visible = stroke.opacity > 0.01 && draw > 0.01 && stroke.length > 0.01;
  path.setAttribute("opacity", visible ? Math.min(1, stroke.opacity).toFixed(3) : "0");
  path.setAttribute("stroke-dasharray", draw >= 0.999 ? "none" : `${draw} 2`);
  path.setAttribute("stroke-dashoffset", "0");
}

export const MorphLoader = React.forwardRef<HTMLSpanElement, MorphLoaderProps>(function MorphLoader(
  {
    variant = "dots",
    status = "loading",
    size = 24,
    strokeWidth = 2.5,
    tone = true,
    label = "Loading",
    successLabel = "Done",
    errorLabel = "Failed",
    decorative = false,
    className,
    style,
    ...props
  },
  ref,
) {
  const reduced = useReducedMotion() ?? false;
  const pathRefs = React.useRef<Array<SVGPathElement | null>>([]);
  const groupRef = React.useRef<SVGGElement>(null);
  const engineRef = React.useRef<EngineState | null>(null);
  const loadingTimeRef = React.useRef(0);
  const previousStatusRef = React.useRef(status);
  const resultStartRef = React.useRef(0);
  const message = status === "success" ? successLabel : status === "error" ? errorLabel : label;

  if (!engineRef.current) engineRef.current = createEngine(status, variant);

  React.useLayoutEffect(() => {
    const engine = engineRef.current;
    if (!engine || !groupRef.current) return;

    const changedResult = previousStatusRef.current !== status && status !== "loading";
    previousStatusRef.current = status;
    if (changedResult) {
      resultStartRef.current = performance.now();
      const targets = resultTargets(status);
      targets.forEach((target, index) => {
        const stroke = engine.strokes[index];
        const velocity = engine.velocities[index];
        if (!stroke || !velocity) return;
        velocity.draw = 0;
        if (target.opacity > 0) stroke.draw = 0;
        applyPath(pathRefs.current[index] ?? null, stroke);
      });
    }

    const paintStatic = () => {
      const targets =
        status === "loading" ? morphLoaderTargets(variant, 0) : resultTargets(status);
      targets.forEach((target, index) => {
        engine.strokes[index] = { ...target };
        applyPath(pathRefs.current[index] ?? null, target);
      });
      engine.groupAngle = 0;
      engine.groupAngleVelocity = 0;
      engine.scale = 1;
      groupRef.current?.setAttribute(
        "transform",
        "translate(12 12) rotate(0) scale(1) translate(-12 -12)",
      );
    };

    if (reduced || (status !== "loading" && previousStatusRef.current === status && resultStartRef.current === 0)) {
      if (status !== "loading" && resultStartRef.current === 0) resultStartRef.current = performance.now();
      paintStatic();
      return;
    }

    let frame = 0;
    let previousTime = performance.now();
    let settledFrames = 0;

    const tick = (now: number) => {
      const delta = Math.min(0.032, Math.max(0.001, (now - previousTime) / 1000));
      previousTime = now;
      if (status === "loading") loadingTimeRef.current += delta * 1000;
      const timeMs = loadingTimeRef.current;

      const targets =
        status === "loading" ? morphLoaderTargets(variant, timeMs) : resultTargets(status);
      const resultElapsed = status === "loading" ? 0 : now - resultStartRef.current;
      let maxSpeed = 0;

      targets.forEach((target, index) => {
        const stroke = engine.strokes[index];
        const velocity = engine.velocities[index];
        if (!stroke || !velocity) return;
        const drawTarget =
          status !== "loading" && target.draw > 0 && resultElapsed < index * DRAW_DELAY
            ? 0
            : target.draw;
        const fields: Array<keyof MorphStrokeDescriptor> = [
          "centerX",
          "centerY",
          "length",
          "angle",
          "bend",
          "opacity",
          "draw",
        ];
        for (const field of fields) {
          const nextTarget = field === "draw" ? drawTarget : target[field];
          const next = springTo(stroke[field], velocity[field], nextTarget, delta);
          stroke[field] = next.value;
          velocity[field] = next.velocity;
          maxSpeed = Math.max(maxSpeed, Math.abs(next.velocity));
        }
        applyPath(pathRefs.current[index] ?? null, stroke);
      });

      const rawGroupTarget =
        status === "loading"
          ? loadingGroupAngle(variant, timeMs)
          : nearestFullTurn(engine.groupAngle);
      const groupTarget =
        status === "loading"
          ? nearestEquivalentAngle(rawGroupTarget, engine.groupAngle)
          : rawGroupTarget;
      const angle = springTo(
        engine.groupAngle,
        engine.groupAngleVelocity,
        groupTarget,
        delta,
      );
      engine.groupAngle = angle.value;
      engine.groupAngleVelocity = angle.velocity;
      maxSpeed = Math.max(maxSpeed, Math.abs(angle.velocity));

      const targetScale =
        status === "loading"
          ? 1
          : resultElapsed > 120
            ? 1 + 0.07 * Math.exp(-(((resultElapsed - 255) / 78) ** 2))
            : 1;
      const scale = springTo(engine.scale, 0, targetScale, delta);
      engine.scale = scale.value;
      groupRef.current?.setAttribute(
        "transform",
        `translate(12 12) rotate(${engine.groupAngle.toFixed(2)}) scale(${engine.scale.toFixed(4)}) translate(-12 -12)`,
      );

      if (status !== "loading" && resultElapsed > 520 && maxSpeed < 0.02) {
        settledFrames += 1;
      } else {
        settledFrames = 0;
      }

      if (settledFrames < 3) frame = window.requestAnimationFrame(tick);
      else paintStatic();
    };

    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [reduced, status, variant]);

  return (
    <span
      ref={ref}
      className={cx(styles.root, className)}
      data-loading={status === "loading" || undefined}
      data-status={status}
      data-variant={variant}
      data-reduced={reduced || undefined}
      data-tone={tone || undefined}
      style={{
        ...style,
        width: size,
        height: size,
        "--loader-size": `${size}px`,
      } as React.CSSProperties}
      {...(decorative
        ? { "aria-hidden": true }
        : { role: "status", "aria-live": "polite", "aria-atomic": true })}
      {...props}
    >
      <svg
        className={styles.icon}
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <g ref={groupRef} className={styles.strokes}>
          {engineRef.current.strokes.map((stroke, index) => (
            <path
              key={index}
              ref={(node) => {
                pathRefs.current[index] = node;
              }}
              d={morphLoaderPath(stroke)}
              pathLength={1}
              strokeDasharray={stroke.draw >= 0.999 ? "none" : `${Math.max(0, stroke.draw)} 2`}
              strokeDashoffset={0}
              opacity={stroke.opacity}
            />
          ))}
        </g>
      </svg>
      {!decorative && <span className={styles.srOnly}>{message}</span>}
    </span>
  );
});
