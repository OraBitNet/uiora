"use client";

import {
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ChartTooltip,
  VisuallyHidden,
  areaPath,
  chartSpring,
  formatCompact,
  formatNumber,
  kde,
  linearScale,
  niceTicks,
  useElementWidth,
  type Point,
} from "../chart-primitives/chart-primitives";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./ridgeline.module.css";

const SAMPLES = 96;
const FALLBACK_WIDTH = 640;
const LIFT = 6;

interface RidgelineSeriesInput {
  id: string;
  label: string;
  values: readonly number[];
}

interface RidgelineProps {
  /** Distributions drawn top to bottom; each item is one raw observation set. */
  series: readonly RidgelineSeriesInput[];
  /** Accessible figure name and table caption. */
  label: string;
  /** Appended to every reading unless `formatValue` is provided. */
  unit?: string;
  /** Overrides the default number + unit formatting. */
  formatValue?: (value: number) => string;
  /** Shared axis domain; defaults to the combined range of all observations. */
  domain?: readonly [number, number];
  /** Ridge peak height, measured in row heights. */
  overlap?: number;
  /** Vertical distance between two ridge baselines, in pixels. */
  rowHeight?: number;
  /** Gaussian kernel bandwidth; defaults to Silverman's rule per series. */
  bandwidth?: number;
  /** Colours ridges by their median, from light to full series color. */
  tint?: boolean;
  /** Controlled lifted ridge id. */
  active?: string | null;
  defaultActive?: string | null;
  onActiveChange?: (id: string | null) => void;
  emptyLabel?: string;
  className?: string;
}

interface RidgeModel {
  id: string;
  label: string;
  points: Point[];
  sampleCount: number;
  min: number;
  max: number;
  median: number;
  q1: number;
  q3: number;
  tint: number;
  maxDensity: number;
}

function quantile(sorted: readonly number[], position: number): number {
  if (sorted.length === 0) return Number.NaN;
  const index = (sorted.length - 1) * position;
  const base = Math.floor(index);
  const rest = index - base;
  const next = sorted[Math.min(base + 1, sorted.length - 1)];
  return sorted[base] + (next - sorted[base]) * rest;
}

function densityAt(points: readonly Point[], value: number): number {
  if (points.length === 0) return 0;
  if (value <= points[0][0]) return points[0][1];
  const last = points[points.length - 1];
  if (value >= last[0]) return last[1];
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    if (value <= current[0]) {
      const span = current[0] - previous[0];
      const ratio = span === 0 ? 0 : (value - previous[0]) / span;
      return previous[1] + (current[1] - previous[1]) * ratio;
    }
  }
  return last[1];
}

/** KDE ridges over a shared grid; recomputed only when data, bandwidth, or domain change. */
export function Ridgeline({
  series,
  label,
  unit = "",
  formatValue,
  domain,
  overlap = 2.4,
  rowHeight = 30,
  bandwidth,
  tint = true,
  active,
  defaultActive = null,
  onActiveChange,
  emptyLabel = "暂无数据",
  className,
}: RidgelineProps) {
  const reduce = !!useReducedMotion();
  const canvasRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(canvasRef, FALLBACK_WIDTH);
  const [internalActive, setInternalActive] = useState<string | null>(
    defaultActive,
  );
  const activeId = active !== undefined ? active : internalActive;
  const [cursor, setCursor] = useState<{
    sample: number;
    x: number;
    y: number;
  } | null>(null);

  const format = (value: number): string => {
    if (!Number.isFinite(value)) return "—";
    if (formatValue) return formatValue(value);
    return `${formatNumber(value)}${unit ? ` ${unit}` : ""}`;
  };

  const model = useMemo(() => {
    const cleaned = series
      .map((item) => ({
        ...item,
        values: item.values.filter((value) => Number.isFinite(value)),
      }))
      .filter((item) => item.values.length > 0);

    if (cleaned.length === 0) {
      return { ridges: [] as RidgeModel[], domain: [0, 1] as const };
    }

    let dataMin = Number.POSITIVE_INFINITY;
    let dataMax = Number.NEGATIVE_INFINITY;
    for (const item of cleaned) {
      for (const value of item.values) {
        if (value < dataMin) dataMin = value;
        if (value > dataMax) dataMax = value;
      }
    }

    let start = domain?.[0] ?? dataMin;
    let end = domain?.[1] ?? dataMax;
    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      start = 0;
      end = 1;
    }
    if (end <= start) {
      const padding = Math.abs(start) > 0 ? Math.abs(start) * 0.1 : 1;
      start -= padding;
      end += padding;
    }

    const ridges: RidgeModel[] = cleaned.map((item) => {
      const sorted = [...item.values].sort((a, b) => a - b);
      const points = kde(item.values, bandwidth, SAMPLES, [start, end]);
      return {
        id: item.id,
        label: item.label,
        points,
        sampleCount: item.values.length,
        min: sorted[0],
        max: sorted[sorted.length - 1],
        median: quantile(sorted, 0.5),
        q1: quantile(sorted, 0.25),
        q3: quantile(sorted, 0.75),
        tint: 0,
        maxDensity: points.reduce((peak, point) => Math.max(peak, point[1]), 1e-9),
      };
    });

    const medians = ridges.map((ridge) => ridge.median);
    const low = Math.min(...medians);
    const high = Math.max(...medians);
    const span = high - low || 1;
    for (const ridge of ridges) {
      ridge.tint = (ridge.median - low) / span;
    }

    return { ridges, domain: [start, end] as const };
  }, [series, bandwidth, domain?.[0], domain?.[1]]);

  const gutter = width < 440 ? 64 : 92;
  const plotLeft = gutter;
  const plotRight = Math.max(plotLeft + 20, width - 12);
  const plotWidth = Math.max(20, plotRight - plotLeft);
  const step = rowHeight;
  const amplitude = rowHeight * overlap;
  const firstBaseline = LIFT + 2 + amplitude;

  const layout = useMemo(() => {
    if (model.ridges.length === 0) return [];
    const x = linearScale(model.domain, [plotLeft, plotRight]);
    return model.ridges.map((ridge, index) => {
      const baseline = firstBaseline + index * step;
      const upper = ridge.points.map(
        ([value, density]) =>
          [
            x(value),
            baseline - (density / ridge.maxDensity) * amplitude,
          ] as Point,
      );
      const half = ridge.points
        .filter(([value]) => value >= ridge.q1 && value <= ridge.q3)
        .map(
          ([value, density]) =>
            [
              x(value),
              baseline - (density / ridge.maxDensity) * amplitude,
            ] as Point,
        );
      const medianDensity = densityAt(ridge.points, ridge.median);
      return {
        ...ridge,
        index,
        baseline,
        upper,
        path: areaPath(upper, baseline, "smooth"),
        halfPath:
          half.length > 1 ? areaPath(half, baseline, "smooth") : "",
        medianX: x(ridge.median),
        medianY: baseline - (medianDensity / ridge.maxDensity) * amplitude,
        q1X: x(ridge.q1),
        q3X: x(ridge.q3),
      };
    });
  }, [model, plotLeft, plotRight, firstBaseline, step, amplitude]);

  const rows = layout.length;
  const plotHeight = rows === 0 ? 0 : firstBaseline + (rows - 1) * step;
  const stripTop = plotHeight + 12;
  const stripHeight = rows * 4;
  const tickY = stripTop + stripHeight + 13;
  const svgHeight = tickY + 7;

  const activeRidge =
    rows > 0 ? (layout.find((ridge) => ridge.id === activeId) ?? null) : null;

  const xTicks = useMemo(() => {
    if (rows === 0) return [];
    const count = width < 400 ? 3 : width < 560 ? 4 : 5;
    return niceTicks(model.domain[0], model.domain[1], count);
  }, [model, width, rows]);

  const tickScale = linearScale(model.domain, [plotLeft, plotRight]);
  const tickLabel = (value: number): string =>
    formatValue
      ? formatValue(value)
      : `${formatCompact(value)}${unit ? ` ${unit}` : ""}`;

  const tintStrength = (fraction: number): number =>
    Math.round(tint ? 22 + 78 * fraction : 62);

  const readValue = cursor
    ? model.domain[0] +
      ((model.domain[1] - model.domain[0]) * cursor.sample) / (SAMPLES - 1)
    : null;

  const xForSample = (sample: number): number =>
    plotLeft + (plotWidth * sample) / (SAMPLES - 1);

  const yForSample = (ridge: (typeof layout)[number], sample: number): number => {
    const value =
      model.domain[0] +
      ((model.domain[1] - model.domain[0]) * sample) / (SAMPLES - 1);
    const density = densityAt(ridge.points, value);
    return ridge.baseline - (density / ridge.maxDensity) * amplitude;
  };

  const commitActive = (id: string | null): void => {
    if (active === undefined) setInternalActive(id);
    onActiveChange?.(id);
  };

  const readPointer = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (rows === 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (x < plotLeft - 8 || x > plotRight + 8 || y > plotHeight + 8) {
      if (event.pointerType === "mouse") {
        commitActive(null);
        setCursor(null);
      }
      return;
    }
    const sample = Math.round(
      ((Math.min(Math.max(x, plotLeft), plotRight) - plotLeft) / plotWidth) *
        (SAMPLES - 1),
    );
    const rowIndex = Math.max(
      0,
      Math.min(rows - 1, Math.round((y - firstBaseline) / step)),
    );
    const row = layout[rowIndex];
    if (!row) return;
    if (activeId !== row.id) commitActive(row.id);
    setCursor({ sample, x, y: Math.max(LIFT, y - 6) });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (rows === 0) return;
    const currentRow = activeRidge ? activeRidge.index : -1;
    const sample = cursor ? cursor.sample : SAMPLES - 1;
    let rowIndex = currentRow;
    let nextSample = sample;
    let clear = false;
    switch (event.key) {
      case "ArrowUp":
        rowIndex = currentRow <= 0 ? 0 : currentRow - 1;
        break;
      case "ArrowDown":
        rowIndex =
          currentRow < 0 ? 0 : Math.min(rows - 1, currentRow + 1);
        break;
      case "PageUp":
        rowIndex = Math.max(0, currentRow < 0 ? 0 : currentRow - 5);
        break;
      case "PageDown":
        rowIndex = Math.min(
          rows - 1,
          currentRow < 0 ? 0 : currentRow + 5,
        );
        break;
      case "ArrowLeft":
        nextSample = Math.max(0, sample - 1);
        break;
      case "ArrowRight":
        nextSample = Math.min(SAMPLES - 1, sample + 1);
        break;
      case "Home":
        nextSample = 0;
        break;
      case "End":
        nextSample = SAMPLES - 1;
        break;
      case "Escape":
        clear = true;
        break;
      default:
        return;
    }
    event.preventDefault();
    if (clear) {
      commitActive(null);
      setCursor(null);
      return;
    }
    const row = layout[Math.max(rowIndex, 0)];
    if (!row) return;
    if (!activeRidge || activeRidge.id !== row.id) commitActive(row.id);
    setCursor({
      sample: nextSample,
      x: xForSample(nextSample),
      y: Math.max(LIFT, yForSample(row, nextSample) - 8),
    });
  };

  const announcement = activeRidge
    ? `${activeRidge.label}：中位数 ${format(activeRidge.median)}，中间半区 ${format(activeRidge.q1)} 至 ${format(activeRidge.q3)}，范围 ${format(activeRidge.min)} 至 ${format(activeRidge.max)}，样本 ${activeRidge.sampleCount} 个${
        readValue !== null ? `；当前 ${format(readValue)}` : ""
      }`
    : "";

  const summary =
    rows === 0
      ? `${label}。${emptyLabel}`
      : `${label}。${rows} 条分布。中位数越高颜色越深。使用上下方向键切换山脊，左右方向键沿线读数。`;

  const tooltipX = cursor
    ? Math.max(70, Math.min(width - 70, cursor.x))
    : 0;

  return (
    <figure
      className={[styles.figure, className].filter(Boolean).join(" ")}
      aria-label={label}
    >
      <div
        ref={canvasRef}
        className={styles.canvas}
        tabIndex={0}
        role="group"
        aria-roledescription="山脊图"
        aria-label={`${label}。使用上下方向键切换山脊，左右方向键沿线读数，Home 与 End 跳到两端，Esc 收起。`}
        onKeyDown={handleKeyDown}
        onPointerMove={readPointer}
        onPointerDown={readPointer}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") {
            commitActive(null);
            setCursor(null);
          }
        }}
        style={{ "--gutter": `${gutter}px` } as CSSProperties}
      >
        {rows === 0 ? (
          <div className={styles.empty}>{emptyLabel}</div>
        ) : (
          <>
            <svg
              className={styles.svg}
              width={width}
              height={svgHeight}
              viewBox={`0 0 ${width} ${svgHeight}`}
              aria-hidden="true"
            >
              <line
                className={styles.axis}
                x1={plotLeft}
                x2={plotRight}
                y1={plotHeight}
                y2={plotHeight}
              />
              {xTicks.map((value) => (
                <text
                  key={value}
                  className={styles.tick}
                  x={tickScale(value)}
                  y={tickY}
                  textAnchor="middle"
                >
                  {tickLabel(value)}
                </text>
              ))}
              {[...layout].reverse().map((ridge) => (
                <motion.path
                  key={ridge.id}
                  className={styles.ridge}
                  d={ridge.path}
                  style={
                    {
                      "--ridge-tint": `${tintStrength(ridge.tint)}%`,
                    } as CSSProperties
                  }
                  initial={
                    reduce ? false : { opacity: 0, y: 8, d: ridge.path }
                  }
                  animate={{ opacity: 1, y: 0, d: ridge.path }}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : {
                          d: chartSpring.morph,
                          opacity: {
                            duration: motionTokens.duration.standard,
                            delay: ridge.index * motionTokens.stagger.item,
                          },
                          y: {
                            ...chartSpring.gentle,
                            delay: ridge.index * motionTokens.stagger.item,
                          },
                        }
                  }
                />
              ))}
              {layout.map((ridge) => (
                <rect
                  key={`step-${ridge.id}`}
                  className={styles.step}
                  x={ridge.q1X}
                  y={stripTop + ridge.index * 4}
                  width={Math.max(1, ridge.q3X - ridge.q1X)}
                  height={3}
                  style={
                    {
                      "--ridge-tint": `${tintStrength(ridge.tint)}%`,
                    } as CSSProperties
                  }
                />
              ))}
              {activeRidge ? (
                <motion.g
                  key={activeRidge.id}
                  initial={reduce ? false : { y: 0, opacity: 0 }}
                  animate={{ y: -LIFT, opacity: 1 }}
                  transition={
                    reduce ? { duration: 0 } : chartSpring.snappy
                  }
                >
                  <path
                    className={styles.lifted}
                    d={activeRidge.path}
                  />
                  {activeRidge.halfPath ? (
                    <path
                      className={styles.halfShadow}
                      d={activeRidge.halfPath}
                    />
                  ) : null}
                  <line
                    className={styles.median}
                    x1={activeRidge.medianX}
                    x2={activeRidge.medianX}
                    y1={activeRidge.medianY}
                    y2={activeRidge.baseline}
                  />
                </motion.g>
              ) : null}
              {cursor && activeRidge ? (
                <line
                  className={styles.cursor}
                  x1={xForSample(cursor.sample)}
                  x2={xForSample(cursor.sample)}
                  y1={LIFT + 2}
                  y2={plotHeight}
                />
              ) : null}
            </svg>
            <div className={styles.labels} aria-hidden="true">
              {layout.map((ridge) => (
                <span
                  key={ridge.id}
                  className={styles.label}
                  data-active={
                    activeRidge && activeRidge.id === ridge.id
                      ? ""
                      : undefined
                  }
                  style={{ top: ridge.baseline - 17 }}
                >
                  {ridge.label}
                </span>
              ))}
            </div>
            {cursor && activeRidge ? (
              <ChartTooltip
                x={tooltipX}
                y={cursor.y}
                visible
                placement={cursor.y < 56 ? "bottom" : "top"}
              >
                <div className={styles.tipLabel}>{activeRidge.label}</div>
                <div className={styles.tipValue}>
                  {readValue !== null ? format(readValue) : "—"}
                </div>
                <div className={styles.tipMeta}>
                  中位数 {format(activeRidge.median)}
                </div>
              </ChartTooltip>
            ) : null}
          </>
        )}
        <VisuallyHidden>
          <p>{summary}</p>
          <span aria-live="polite">{announcement}</span>
          <table>
            <caption>{`${label} 分布统计`}</caption>
            <thead>
              <tr>
                <th scope="col">序列</th>
                <th scope="col">中位数</th>
                <th scope="col">下四分位</th>
                <th scope="col">上四分位</th>
                <th scope="col">最小值</th>
                <th scope="col">最大值</th>
                <th scope="col">样本数</th>
              </tr>
            </thead>
            <tbody>
              {series.map((item) => {
                const ridge = layout.find(
                  (entry) => entry.id === item.id,
                );
                if (!ridge) {
                  return (
                    <tr key={item.id}>
                      <th scope="row">{item.label}</th>
                      <td colSpan={6}>暂无数据</td>
                    </tr>
                  );
                }
                return (
                  <tr key={item.id}>
                    <th scope="row">{item.label}</th>
                    <td>{format(ridge.median)}</td>
                    <td>{format(ridge.q1)}</td>
                    <td>{format(ridge.q3)}</td>
                    <td>{format(ridge.min)}</td>
                    <td>{format(ridge.max)}</td>
                    <td>{ridge.sampleCount}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </VisuallyHidden>
      </div>
    </figure>
  );
}