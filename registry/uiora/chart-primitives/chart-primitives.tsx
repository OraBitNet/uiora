"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./chart-primitives.module.css";

/** Series colors in priority order. The last two stay neutral so a fifth series never borrows a status hue. */
export const SERIES_COLORS = [
  "var(--series-1)",
  "var(--series-2)",
  "var(--series-3)",
  "var(--series-4)",
  "var(--neutral-7)",
  "var(--neutral-5)",
] as const;

export function seriesColor(index: number, override?: string): string {
  return override ?? SERIES_COLORS[index % SERIES_COLORS.length];
}

export function formatNumber(
  value: number,
  locale = "en-US",
  format?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
    ...format,
    numberingSystem: "latn",
  }).format(value);
}

export function formatCompact(value: number, locale = "en-US"): string {
  return new Intl.NumberFormat(locale, {
    notation: "compact",
    maximumFractionDigits: 1,
    numberingSystem: "latn",
  }).format(value);
}

/** A 0 to 1 share written as a percentage. */
export function formatShare(
  share: number,
  locale = "en-US",
  digits = 1,
): string {
  return new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: digits,
    numberingSystem: "latn",
  }).format(share);
}

function tickStep(span: number, count: number): number {
  const rough = span / Math.max(1, count);
  const power = Math.floor(Math.log10(rough));
  const base = rough / 10 ** power;
  const multiplier = base >= 5 ? 10 : base >= 2 ? 5 : base >= 1 ? 2 : 1;
  return multiplier * 10 ** power;
}

/** Round axis ticks that bracket the domain. */
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (min === max) return [min];
  const step = tickStep(max - min, count);
  const start = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let value = start; value <= max + step * 1e-9; value += step) {
    ticks.push(Number(value.toFixed(10)));
  }
  return ticks;
}

/** Map a value from one numeric interval to another. */
export function linearScale(
  domain: readonly [number, number],
  range: readonly [number, number],
): (value: number) => number {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const span = d1 - d0 || 1;
  return (value) => r0 + ((value - d0) / span) * (r1 - r0);
}

/** Center of each band in a band scale laid over a width. */
export function bandCenters(count: number, width: number): number[] {
  if (count <= 0) return [];
  const band = width / count;
  return Array.from({ length: count }, (_, index) => (index + 0.5) * band);
}

export type Point = readonly [number, number];
export type Curve = "smooth" | "linear";

function smoothSegment(
  [x0, y0]: Point,
  [x1, y1]: Point,
  [x2, y2]: Point,
  [x3, y3]: Point,
): string {
  const tension = 0.18;
  const c1x = x1 + (x2 - x0) * tension;
  const c1y = y1 + (y2 - y0) * tension;
  const c2x = x2 - (x3 - x1) * tension;
  const c2y = y2 - (y3 - y1) * tension;
  return `C${c1x.toFixed(2)} ${c1y.toFixed(2)} ${c2x.toFixed(2)} ${c2y.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

export function linePath(points: readonly Point[], curve: Curve = "smooth"): string {
  if (points.length === 0) return "";
  const [startX, startY] = points[0];
  let path = `M${startX.toFixed(2)} ${startY.toFixed(2)}`;
  if (points.length === 1) return path;
  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    if (curve === "smooth") {
      const previous = points[index - 1] ?? current;
      const after = points[index + 2] ?? next;
      path += ` ${smoothSegment(previous, current, next, after)}`;
    } else {
      path += ` L${next[0].toFixed(2)} ${next[1].toFixed(2)}`;
    }
  }
  return path;
}

export function areaPath(
  points: readonly Point[],
  baseline: number,
  curve: Curve = "smooth",
): string {
  if (points.length === 0) return "";
  const line = linePath(points, curve);
  const first = points[0][0].toFixed(2);
  const last = points[points.length - 1][0].toFixed(2);
  return `${line} L${last} ${baseline.toFixed(2)} L${first} ${baseline.toFixed(2)} Z`;
}

/** Donut arc. Angles are radians measured clockwise from twelve o'clock. */
export function arcPath(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  start: number,
  end: number,
): string {
  const sweep = end - start;
  if (sweep <= 0) return "";
  const point = (radius: number, angle: number) =>
    `${(cx + radius * Math.sin(angle)).toFixed(2)} ${(cy - radius * Math.cos(angle)).toFixed(2)}`;
  const large = sweep > Math.PI ? 1 : 0;
  const inner = Math.max(0, Math.min(rInner, rOuter));
  if (sweep >= Math.PI * 2 - 1e-4) {
    return [
      `M${point(rOuter, 0)}`,
      `A${rOuter} ${rOuter} 0 1 1 ${point(rOuter, Math.PI)}`,
      `A${rOuter} ${rOuter} 0 1 1 ${point(rOuter, Math.PI * 2 - 1e-4)}`,
      `L${point(inner, Math.PI * 2 - 1e-4)}`,
      `A${inner} ${inner} 0 1 0 ${point(inner, Math.PI)}`,
      `A${inner} ${inner} 0 1 0 ${point(inner, 0)}`,
      "Z",
    ].join(" ");
  }
  return [
    `M${point(rOuter, start)}`,
    `A${rOuter} ${rOuter} 0 ${large} 1 ${point(rOuter, end)}`,
    `L${point(inner, end)}`,
    `A${inner} ${inner} 0 ${large} 0 ${point(inner, start)}`,
    "Z",
  ].join(" ");
}

export type StackOffset = "wiggle" | "silhouette" | "zero";
export interface StackLayer {
  lower: number[];
  upper: number[];
}

/**
 * Vertical positions for layered series. `wiggle` gives the stack a smooth
 * centered baseline, `silhouette` centers every column on zero, and `zero`
 * stacks upward from the axis.
 */
export function stackLayers(
  valuesBySeries: readonly (readonly number[])[],
  offset: StackOffset = "wiggle",
): StackLayer[] {
  const seriesCount = valuesBySeries.length;
  if (seriesCount === 0) return [];
  const pointCount = valuesBySeries[0].length;
  const totals = Array.from({ length: pointCount }, (_, index) =>
    valuesBySeries.reduce((sum, series) => sum + (series[index] ?? 0), 0),
  );

  const baseline = new Array<number>(pointCount).fill(0);
  if (offset === "silhouette") {
    for (let index = 0; index < pointCount; index += 1) {
      baseline[index] = -totals[index] / 2;
    }
  } else if (offset === "wiggle" && pointCount > 0) {
    baseline[0] = -totals[0] / 2;
    for (let index = 1; index < pointCount; index += 1) {
      baseline[index] =
        baseline[index - 1] - (totals[index - 1] + totals[index]) / 4;
    }
  }

  return valuesBySeries.map((series) => {
    const lower: number[] = [];
    const upper: number[] = [];
    let running = 0;
    for (let index = 0; index < pointCount; index += 1) {
      const value = Math.max(0, series[index] ?? 0);
      lower.push(baseline[index] + running);
      upper.push(baseline[index] + running + value);
      running += value;
    }
    return { lower, upper };
  });
}

/** Gaussian kernel density estimate with a Silverman bandwidth. */
export function kde(
  values: readonly number[],
  bandwidth?: number,
  samples = 96,
  domain?: readonly [number, number],
): Point[] {
  const data = values.filter((value) => Number.isFinite(value));
  if (data.length === 0) return [];
  const min = domain?.[0] ?? Math.min(...data);
  const max = domain?.[1] ?? Math.max(...data);
  const mean = data.reduce((sum, value) => sum + value, 0) / data.length;
  const variance =
    data.reduce((sum, value) => sum + (value - mean) ** 2, 0) / data.length;
  const sigma = Math.sqrt(variance) || 1;
  const width = Math.max(
    bandwidth ?? 1.06 * sigma * data.length ** (-1 / 5),
    1e-6,
  );
  const points: Point[] = [];
  for (let index = 0; index < samples; index += 1) {
    const x = samples === 1 ? min : min + ((max - min) * index) / (samples - 1);
    let density = 0;
    for (const value of data) {
      density += Math.exp(-((x - value) ** 2) / (2 * width ** 2));
    }
    density /= data.length * width * Math.sqrt(2 * Math.PI);
    points.push([x, density]);
  }
  return points;
}

export interface ChartRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function worstAspect(areas: readonly number[], side: number): number {
  if (areas.length === 0 || side <= 0) return Number.POSITIVE_INFINITY;
  let sum = 0;
  let max = Number.NEGATIVE_INFINITY;
  let min = Number.POSITIVE_INFINITY;
  for (const area of areas) {
    sum += area;
    max = Math.max(max, area);
    min = Math.min(min, area);
  }
  if (sum <= 0 || min <= 0) return Number.POSITIVE_INFINITY;
  const squaredSum = sum * sum;
  const squaredSide = side * side;
  return Math.max(
    (squaredSide * max) / squaredSum,
    squaredSum / (squaredSide * min),
  );
}

/** Squarified treemap layout; returns one rectangle per input value, in input order. */
export function squarify(
  values: readonly number[],
  rect: ChartRect,
): ChartRect[] {
  const result: ChartRect[] = values.map(() => ({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  }));
  const total = values.reduce((sum, value) => sum + Math.max(0, value), 0);
  if (total <= 0 || rect.width <= 0 || rect.height <= 0) return result;

  const areaPerUnit = (rect.width * rect.height) / total;
  let rest = values
    .map((value, index) => ({ area: Math.max(0, value) * areaPerUnit, index }))
    .filter((item) => item.area > 0)
    .sort((a, b) => b.area - a.area);
  let space = { ...rect };

  while (rest.length > 0) {
    const side = Math.min(space.width, space.height);
    let row = [rest[0]];
    for (let index = 1; index < rest.length; index += 1) {
      const candidate = [...row, rest[index]].map((item) => item.area);
      if (worstAspect(candidate, side) <= worstAspect(row.map((item) => item.area), side)) {
        row = [...row, rest[index]];
      } else {
        break;
      }
    }
    rest = rest.slice(row.length);
    const rowArea = row.reduce((sum, item) => sum + item.area, 0);
    if (space.width >= space.height) {
      const width = rowArea / space.height;
      let y = space.y;
      for (const item of row) {
        const height = item.area / width;
        result[item.index] = { x: space.x, y, width, height };
        y += height;
      }
      space = {
        x: space.x + width,
        y: space.y,
        width: Math.max(0, space.width - width),
        height: space.height,
      };
    } else {
      const height = rowArea / space.width;
      let x = space.x;
      for (const item of row) {
        const width = item.area / height;
        result[item.index] = { x, y: space.y, width, height };
        x += width;
      }
      space = {
        x: space.x,
        y: space.y + height,
        width: space.width,
        height: Math.max(0, space.height - height),
      };
    }
  }
  return result;
}

/** Measured width of an element, seeded with a fallback so the server render is stable. */
export function useElementWidth(
  ref: RefObject<HTMLElement | null>,
  fallback: number,
): number {
  const [width, setWidth] = useState(fallback);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const update = () => {
      const measured = node.getBoundingClientRect().width;
      setWidth(measured > 0 ? measured : fallback);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, fallback]);
  return width;
}

/** Named springs for chart geometry so every chart moves on the same rhythm. */
export const chartSpring = {
  snappy: motionTokens.spring.snappy,
  gentle: motionTokens.spring.gentle,
  glide: motionTokens.spring.smooth,
  morph: motionTokens.spring.morph,
} as const;

export interface ChartTooltipProps {
  x: number;
  y: number;
  visible: boolean;
  children: ReactNode;
  /** Which side of the anchor the bubble sits on. */
  placement?: "top" | "bottom";
  className?: string;
}

export function ChartTooltip({
  x,
  y,
  visible,
  children,
  placement = "top",
  className,
}: ChartTooltipProps) {
  const reduce = !!useReducedMotion();
  return (
    <motion.div
      aria-hidden="true"
      className={`${styles.tooltip}${className ? ` ${className}` : ""}`}
      data-placement={placement}
      initial={false}
      animate={{
        x,
        y,
        opacity: visible ? 1 : 0,
        scale: visible ? 1 : 0.97,
      }}
      transition={reduce ? { duration: 0 } : chartSpring.snappy}
      style={{ visibility: visible ? "visible" : "hidden" }}
    >
      {children}
    </motion.div>
  );
}

export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <div className={styles.visuallyHidden}>{children}</div>;
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

interface NumberPart {
  key: string;
  digit?: number;
  text?: string;
}

function numberParts(
  value: number,
  locale: string,
  format?: Intl.NumberFormatOptions,
): NumberPart[] {
  const parts = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
    ...format,
    numberingSystem: "latn",
  }).formatToParts(value);
  let place = parts.reduce(
    (count, part) => count + (part.type === "integer" ? part.value.length : 0),
    0,
  );
  let fraction = 0;
  return parts.flatMap((part): NumberPart[] => {
    if (part.type === "integer") {
      return [...part.value].map((char) => ({
        key: `i${--place}`,
        digit: Number(char),
      }));
    }
    if (part.type === "fraction") {
      return [...part.value].map((char) => ({
        key: `f${fraction++}`,
        digit: Number(char),
      }));
    }
    return [
      {
        key:
          part.type === "group"
            ? `g${place}`
            : part.type === "decimal"
              ? "d"
              : `${part.type}${part.value}`,
        text: part.value,
      },
    ];
  });
}

function WheelGlyph({
  position,
  digit,
  reduce,
}: {
  position: MotionValue<number>;
  digit: number;
  reduce: boolean;
}) {
  const offset = useTransform(
    position,
    (current) => ((((digit - current) % 10) + 15) % 10) - 5,
  );
  const y = useTransform(offset, (current) => `${current}em`);
  const opacity = useTransform(offset, (current) =>
    Math.max(0, 1 - Math.abs(current)),
  );
  const visibility = useTransform(offset, (current) =>
    Math.abs(current) >= 1 ? "hidden" : "visible",
  );
  const filter = useTransform(offset, (current) =>
    reduce || Math.abs(current) < 0.02 || Math.abs(current) >= 1
      ? "none"
      : `blur(${(Math.abs(current) * motionTokens.blur.subtle).toFixed(2)}px)`,
  );
  return (
    <motion.span
      className={styles.glyph}
      style={{ y, opacity, filter, visibility }}
    >
      {digit}
    </motion.span>
  );
}

function WheelColumn({
  digit,
  direction,
  reduce,
}: {
  digit: number;
  direction: number;
  reduce: boolean;
}) {
  const position = useMotionValue(digit);
  const wheel = useRef({ digit, target: digit });
  useEffect(() => {
    const state = wheel.current;
    if (state.digit === digit) return;
    state.target +=
      direction < 0
        ? -((state.digit - digit + 10) % 10)
        : (digit - state.digit + 10) % 10;
    state.digit = digit;
    if (reduce) position.jump(state.target);
    else animate(position, state.target, chartSpring.snappy);
  }, [digit, direction, position, reduce]);
  return (
    <motion.span
      className={styles.column}
      initial={reduce ? false : { width: 0, opacity: 0 }}
      animate={{ width: "auto", opacity: 1 }}
      exit={{ width: 0, opacity: 0 }}
      transition={reduce ? { duration: 0 } : chartSpring.morph}
    >
      <span className={styles.wheel}>
        <span className={styles.sizer}>0</span>
        {DIGITS.map((item) => (
          <WheelGlyph
            key={item}
            position={position}
            digit={item}
            reduce={reduce}
          />
        ))}
      </span>
    </motion.span>
  );
}

export interface RollingNumberProps {
  value: number;
  locale?: string;
  format?: Intl.NumberFormatOptions;
  className?: string;
  style?: CSSProperties;
}

/** Odometer-style number. The formatted string is exposed to assistive tech; the wheels are decorative. */
export function RollingNumber({
  value,
  locale = "en-US",
  format,
  className,
  style,
}: RollingNumberProps) {
  const reduce = !!useReducedMotion();
  const [previous, setPrevious] = useState(value);
  const [direction, setDirection] = useState(1);
  if (value !== previous) {
    setPrevious(value);
    setDirection(value >= previous ? 1 : -1);
  }
  const parts = numberParts(value, locale, format);
  return (
    <span
      className={`${styles.number}${className ? ` ${className}` : ""}`}
      style={style}
    >
      <span className={styles.digits} aria-hidden="true">
        {parts.map((part) =>
          part.digit !== undefined ? (
            <WheelColumn
              key={part.key}
              digit={part.digit}
              direction={direction}
              reduce={reduce}
            />
          ) : (
            <motion.span
              key={part.key}
              className={styles.symbol}
              initial={reduce ? false : { width: 0, opacity: 0 }}
              animate={{ width: "auto", opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={reduce ? { duration: 0 } : chartSpring.morph}
            >
              {part.text}
            </motion.span>
          ),
        )}
      </span>
      <span className={styles.visuallyHidden}>
        {formatNumber(value, locale, format)}
      </span>
    </span>
  );
}