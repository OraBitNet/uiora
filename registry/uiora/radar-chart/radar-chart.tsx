"use client";

import {
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ChartTooltip,
  formatNumber,
  seriesColor,
  useElementWidth,
} from "../chart-primitives/chart-primitives";
import { cx as classNames } from "../lib/cx";
import styles from "./radar-chart.module.css";

export interface RadarAxis {
  /** Stable axis identity. */
  key: string;
  /** Name shown around the web and in the data table. */
  label: string;
  /** Top of this axis. Defaults to the chart max. */
  max?: number;
}

export interface RadarSeries {
  /** Stable profile identity. Replacing a value at the same position morphs the shape. */
  key: string;
  /** Name in the legend, tooltip, and data table. */
  label: string;
  /** One value per axis key. */
  values: Record<string, number>;
  /** Any CSS color. Defaults to the categorical series palette. */
  color?: string;
}

export interface RadarChartProps {
  /** Measures around the web, clockwise from the top. Three to eight axes are supported. */
  axes: RadarAxis[];
  /** Up to three profiles. Additional profiles remain readable in the hidden table but are not drawn. */
  series: RadarSeries[];
  /** What is compared. Names the chart, summary, and data table. */
  label: string;
  /** Default top of every axis that does not set its own max. */
  max?: number;
  /** Number of concentric guides. */
  rings?: number;
  /** Largest web diameter in pixels. The chart shrinks to fit its container. */
  size?: number;
  formatValue?: (value: number, axis: RadarAxis) => string;
  /** Controlled axis in focus. */
  activeAxis?: string | null;
  defaultActiveAxis?: string | null;
  onActiveAxisChange?: (key: string | null) => void;
  /** Profile names with a line key. */
  legend?: boolean;
  emptyLabel?: string;
  ref?: Ref<HTMLElement>;
  className?: string;
}

const TAU = Math.PI * 2;
const DEFAULT_SIZE = 320;
const VIEW_PAD_X = 92;
const VIEW_PAD_Y = 66;

function polar(
  cx: number,
  cy: number,
  radius: number,
  angle: number,
): [number, number] {
  return [cx + Math.sin(angle) * radius, cy - Math.cos(angle) * radius];
}

function polygonPath(
  values: readonly number[],
  maxes: readonly number[],
  cx: number,
  cy: number,
  radius: number,
): string {
  if (values.length === 0) return "";
  const points = values.map((value, index) => {
    const top = maxes[index] || 1;
    const amount = Math.max(0, Math.min(1, value / top));
    return polar(cx, cy, radius * amount, (index / values.length) * TAU);
  });
  return `${points
    .map(
      ([x, y], index) =>
        `${index === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`,
    )
    .join(" ")} Z`;
}

function niceMax(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  const normalized = value / power;
  const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return step * power;
}

export function RadarChart({
  axes,
  series,
  label,
  max = 100,
  rings = 4,
  size = DEFAULT_SIZE,
  formatValue,
  activeAxis,
  defaultActiveAxis = null,
  onActiveAxisChange,
  legend = true,
  emptyLabel = "No data",
  ref,
  className,
}: RadarChartProps) {
  const figure = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => figure.current as HTMLElement);

  const reduced = !!useReducedMotion();
  const measured = useElementWidth(frame, size + VIEW_PAD_X);
  const chartSize = Math.max(220, Math.min(size, measured - VIEW_PAD_X));
  const viewWidth = chartSize + VIEW_PAD_X;
  const viewHeight = chartSize + VIEW_PAD_Y;
  const cx = viewWidth / 2;
  const cy = viewHeight / 2;
  const radius = chartSize * 0.37;
  const actualWidth = Math.min(measured, viewWidth);
  const actualHeight = (actualWidth / viewWidth) * viewHeight;
  const scale = actualWidth / viewWidth;

  const [ownActive, setOwnActive] = useState<string | null>(defaultActiveAxis);
  const [focusSeries, setFocusSeries] = useState<string | null>(null);
  const currentActive = activeAxis === undefined ? ownActive : activeAxis;
  const validAxes = axes.length >= 3 && axes.length <= 8;
  const visibleSeries = series.slice(0, 3);
  const empty = !validAxes || visibleSeries.length === 0;
  const activeIndex =
    currentActive === null
      ? -1
      : Math.max(
          0,
          axes.findIndex((axis) => axis.key === currentActive),
        );
  const currentAxis = validAxes && activeIndex >= 0 ? axes[activeIndex] : null;

  const maxes = useMemo(
    () =>
      axes.map((axis) => {
        const explicit = axis.max ?? max;
        if (Number.isFinite(explicit) && explicit > 0) return explicit;
        const highest = Math.max(
          0,
          ...series.map((profile) => profile.values[axis.key] ?? 0),
        );
        return niceMax(highest || 1);
      }),
    [axes, max, series],
  );

  const setActive = (key: string | null) => {
    if (activeAxis === undefined) setOwnActive(key);
    onActiveAxisChange?.(key);
  };

  const nearestAxis = (event: PointerEvent<HTMLDivElement>) => {
    if (empty) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const chartX = (x / Math.max(1, bounds.width)) * viewWidth;
    const chartY = (y / Math.max(1, bounds.height)) * viewHeight;
    let nearest = 0;
    let distance = Number.POSITIVE_INFINITY;
    axes.forEach((_, index) => {
      const [axisX, axisY] = polar(
        cx,
        cy,
        radius,
        (index / axes.length) * TAU,
      );
      const next = (axisX - chartX) ** 2 + (axisY - chartY) ** 2;
      if (next < distance) {
        distance = next;
        nearest = index;
      }
    });
    setActive(axes[nearest]?.key ?? null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (empty) return;
    const keys: Record<string, number> = {
      ArrowRight: activeIndex + 1,
      ArrowDown: activeIndex + 1,
      ArrowLeft: activeIndex - 1,
      ArrowUp: activeIndex - 1,
      Home: 0,
      End: axes.length - 1,
    };
    if (event.key === "Escape") {
      event.preventDefault();
      setActive(null);
      return;
    }
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(axes[(next + axes.length) % axes.length]?.key ?? null);
  };

  const format = (value: number, axis: RadarAxis) =>
    formatValue ? formatValue(value, axis) : formatNumber(value);

  const activePoint =
    currentAxis && !empty
      ? polar(
          cx,
          cy,
          radius + 14,
          (activeIndex / axes.length) * TAU,
        )
      : null;

  const valueText =
    currentAxis && !empty
      ? `${currentAxis.label}: ${visibleSeries
          .map(
            (profile) =>
              `${profile.label} ${format(
                profile.values[currentAxis.key] ?? 0,
                currentAxis,
              )}`,
          )
          .join(", ")}`
      : empty
        ? emptyLabel
        : "No axis selected";

  const summary = empty
    ? `${label}. ${emptyLabel}.`
    : `${label}. ${visibleSeries
        .map((profile) => {
          const strongest = axes.reduce<RadarAxis | null>((best, axis) => {
            if (!best) return axis;
            const value = profile.values[axis.key] ?? 0;
            const bestValue = profile.values[best.key] ?? 0;
            return value > bestValue ? axis : best;
          }, null);
          if (!strongest) return profile.label;
          return `${profile.label}, strongest at ${strongest.label}: ${format(
            profile.values[strongest.key] ?? 0,
            strongest,
          )}`;
        })
        .join(". ")}.`;

  return (
    <figure
      ref={figure}
      className={classNames(styles.figure, className)}
      aria-label={label}
    >
      {legend && !empty && (
        <div className={styles.legend} role="group" aria-label={`${label} profiles`}>
          {visibleSeries.map((profile, index) => (
            <button
              key={profile.key}
              type="button"
              className={styles.legendItem}
              data-dim={focusSeries !== null && focusSeries !== profile.key}
              onPointerEnter={() => setFocusSeries(profile.key)}
              onPointerLeave={() => setFocusSeries(null)}
              onFocus={() => setFocusSeries(profile.key)}
              onBlur={() => setFocusSeries(null)}
              style={
                {
                  "--radar-color": seriesColor(index, profile.color),
                } as CSSProperties
              }
            >
              <span className={styles.legendLine} aria-hidden="true" />
              {profile.label}
            </button>
          ))}
        </div>
      )}

      <div
        ref={frame}
        className={styles.frame}
        data-empty={empty || undefined}
        data-active={currentAxis?.key ?? undefined}
      >
        {empty ? (
          <p className={styles.empty}>{emptyLabel}</p>
        ) : (
          <div
            className={styles.plot}
            role="slider"
            tabIndex={0}
            aria-label={`${label}, explore axes`}
            aria-orientation="horizontal"
            aria-valuemin={1}
            aria-valuemax={axes.length}
            aria-valuenow={Math.max(1, activeIndex + 1)}
            aria-valuetext={valueText}
            onPointerMove={nearestAxis}
            onPointerLeave={() => setActive(null)}
            onFocus={() => {
              if (currentActive === null) setActive(axes[0]?.key ?? null);
            }}
            onBlur={() => setActive(null)}
            onKeyDown={onKeyDown}
          >
            <svg
              className={styles.svg}
              viewBox={`0 0 ${viewWidth} ${viewHeight}`}
              width={actualWidth}
              height={actualHeight}
              aria-hidden="true"
            >
              <g className={styles.rings}>
                {Array.from({ length: Math.max(1, rings) }, (_, index) => {
                  const ratio = (index + 1) / Math.max(1, rings);
                  return (
                    <path
                      key={ratio}
                      d={polygonPath(
                        axes.map(() => ratio),
                        axes.map(() => 1),
                        cx,
                        cy,
                        radius,
                      )}
                    />
                  );
                })}
                {axes.map((axis, index) => {
                  const [x, y] = polar(
                    cx,
                    cy,
                    radius,
                    (index / axes.length) * TAU,
                  );
                  return (
                    <line
                      key={axis.key}
                      className={styles.spoke}
                      x1={cx}
                      y1={cy}
                      x2={x}
                      y2={y}
                    />
                  );
                })}
              </g>

              {visibleSeries.map((profile, index) => {
                const color = seriesColor(index, profile.color);
                const path = polygonPath(
                  axes.map((axis) => profile.values[axis.key] ?? 0),
                  maxes,
                  cx,
                  cy,
                  radius,
                );
                return (
                  <motion.path
                    key={profile.key}
                    className={styles.profile}
                    data-focused={
                      focusSeries === null || focusSeries === profile.key
                        ? undefined
                        : "false"
                    }
                    d={path}
                    style={{ "--radar-color": color } as CSSProperties}
                    initial={false}
                    animate={{ d: path, opacity: 1 }}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 280, damping: 32 }
                    }
                  />
                );
              })}

              {visibleSeries.map((profile, index) =>
                axes.map((axis, axisIndex) => {
                  const value = profile.values[axis.key] ?? 0;
                  const amount = Math.max(
                    0,
                    Math.min(1, value / (maxes[axisIndex] || 1)),
                  );
                  const [x, y] = polar(
                    cx,
                    cy,
                    radius * amount,
                    (axisIndex / axes.length) * TAU,
                  );
                  return (
                    <circle
                      key={`${profile.key}:${axis.key}`}
                      className={styles.profileDot}
                      cx={x}
                      cy={y}
                      r={axis.key === currentAxis?.key ? 3.2 : 2.2}
                      style={
                        {
                          "--radar-color": seriesColor(index, profile.color),
                        } as CSSProperties
                      }
                    />
                  );
                }),
              )}

              {axes.map((axis, index) => {
                const angle = (index / axes.length) * TAU;
                const [x, y] = polar(cx, cy, radius + 22, angle);
                const anchor =
                  Math.sin(angle) > 0.24
                    ? "start"
                    : Math.sin(angle) < -0.24
                      ? "end"
                      : "middle";
                const lines = axis.label.split(/\s+/);
                const split =
                  lines.length > 2
                    ? [lines.slice(0, Math.ceil(lines.length / 2)).join(" "), lines.slice(Math.ceil(lines.length / 2)).join(" ")]
                    : [axis.label];
                return (
                  <text
                    key={axis.key}
                    className={styles.axisLabel}
                    data-active={
                      axis.key === currentAxis?.key ? true : undefined
                    }
                    x={x}
                    y={y - (split.length - 1) * 7}
                    textAnchor={anchor}
                    dominantBaseline="middle"
                  >
                    {split.map((line, lineIndex) => (
                      <tspan
                        key={`${line}-${lineIndex}`}
                        x={x}
                        dy={lineIndex === 0 ? 0 : 14}
                      >
                        {line}
                      </tspan>
                    ))}
                  </text>
                );
              })}
            </svg>

            {activePoint && currentAxis && (
              <ChartTooltip
                x={activePoint[0] * scale}
                y={activePoint[1] * scale}
                visible
                placement={activePoint[1] < viewHeight / 2 ? "bottom" : "top"}
                className={styles.tooltip}
              >
                <span className={styles.tooltipTitle}>{currentAxis.label}</span>
                {visibleSeries.map((profile, index) => (
                  <span key={profile.key} className={styles.tooltipRow}>
                    <span
                      className={styles.tooltipLine}
                      style={
                        {
                          "--radar-color": seriesColor(index, profile.color),
                        } as CSSProperties
                      }
                    />
                    <span>{profile.label}</span>
                    <strong>
                      {format(profile.values[currentAxis.key] ?? 0, currentAxis)}
                    </strong>
                  </span>
                ))}
              </ChartTooltip>
            )}
          </div>
        )}
      </div>

      <p className={styles.srOnly}>{summary}</p>
      {!empty && (
        <div className={styles.srOnly}>
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">Measure</th>
                {visibleSeries.map((profile) => (
                  <th key={profile.key} scope="col">
                    {profile.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {axes.map((axis) => (
                <tr key={axis.key}>
                  <th scope="row">{axis.label}</th>
                  {visibleSeries.map((profile) => (
                    <td key={profile.key}>
                      {format(profile.values[axis.key] ?? 0, axis)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </figure>
  );
}
