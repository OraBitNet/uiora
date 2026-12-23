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
  chartSpring,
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
const PLOT_PADDING = 128;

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
  const viewWidth = useElementWidth(frame, size + PLOT_PADDING);
  const chartSize = Math.max(0, Math.min(size, viewWidth - VIEW_PAD_X));
  const viewHeight = Math.min(viewWidth, size + PLOT_PADDING);
  const cx = viewWidth / 2;
  const cy = viewHeight / 2;
  const radius = chartSize / 2;

  const [ownActive, setOwnActive] = useState<string | null>(defaultActiveAxis);
  const [hoverSeries, setHoverSeries] = useState<string | null>(null);
  const [pinnedSeries, setPinnedSeries] = useState<string | null>(null);
  const visibleSeries = series.slice(0, 3);
  const focusSeries = visibleSeries.some((profile) => profile.key === (hoverSeries ?? pinnedSeries))
    ? hoverSeries ?? pinnedSeries
    : null;
  const currentActive = activeAxis === undefined ? ownActive : activeAxis;
  const validAxes = axes.length >= 3 && axes.length <= 8;
  const empty = !validAxes || visibleSeries.length === 0;
  const activeIndex = axes.findIndex((axis) => axis.key === currentActive);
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
    if (currentActive === key) return;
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
    const distanceFromCenter = Math.hypot(chartX - cx, chartY - cy);
    if (distanceFromCenter > radius + 30 || distanceFromCenter < 5) {
      if (currentActive !== null) setActive(null);
      return;
    }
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
    if (activeIndex !== nearest) setActive(axes[nearest]?.key ?? null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (empty) return;
    const keys: Record<string, number> = {
      ArrowRight: activeIndex + 1,
      ArrowDown: activeIndex + 1,
      ArrowLeft: Math.max(0, activeIndex) - 1,
      ArrowUp: Math.max(0, activeIndex) - 1,
      Home: 0,
      End: axes.length - 1,
    };
    if (event.key === "Escape") {
      event.preventDefault();
      setActive(null);
      setPinnedSeries(null);
      return;
    }
    if (!Object.hasOwn(keys, event.key)) return;
    const next = keys[event.key];
    event.preventDefault();
    setActive(axes[(next + axes.length) % axes.length]?.key ?? null);
  };

  const format = (value: number, axis: RadarAxis) =>
    formatValue ? formatValue(value, axis) : formatNumber(value);

  const readings = currentAxis
    ? visibleSeries.map((profile, index) => ({
        profile,
        value: profile.values[currentAxis.key] ?? 0,
        color: seriesColor(index, profile.color),
      })).sort((first, second) => second.value - first.value)
    : [];
  const best = readings[0]?.value ?? 0;
  const [axisX, axisY] = polar(cx, cy, radius, (activeIndex / (axes.length || 1)) * TAU);
  const tooltipX = cx + (axisX <= cx ? 1 : -1) * Math.max(0, Math.min(142, cx - 84));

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
            onPointerDown={nearestAxis}
            onPointerLeave={() => setActive(null)}
            onFocus={(event) => {
              if (currentActive === null && event.currentTarget.matches(":focus-visible")) setActive(axes[0]?.key ?? null);
            }}
            onBlur={() => setActive(null)}
            onKeyDown={onKeyDown}
          >
            <svg
              className={styles.svg}
              viewBox={`0 0 ${viewWidth} ${viewHeight}`}
              width={viewWidth}
              height={viewHeight}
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
                      data-active={axis.key === currentAxis?.key || undefined}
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
                    key={index}
                    className={styles.profile}
                    data-focused={focusSeries === null ? undefined : focusSeries === profile.key}
                    style={{ "--radar-color": color } as CSSProperties}
                    initial={false}
                    animate={{ d: path }}
                    transition={reduced ? { duration: 0 } : chartSpring.morph}
                  />
                );
              })}

              {readings.map(({ profile, value, color }) => {
                const amount = Math.max(0, Math.min(1, value / (maxes[activeIndex] || 1)));
                return (
                  <circle
                    key={profile.key}
                    className={styles.profileDot}
                    cx={cx + (axisX - cx) * amount}
                    cy={cy + (axisY - cy) * amount}
                    r={4.5}
                    style={{ "--radar-color": color } as CSSProperties}
                  />
                );
              })}

              {axes.map((axis, index) => {
                const angle = (index / axes.length) * TAU;
                const [x, y] = polar(cx, cy, radius + (Math.abs(Math.sin(angle)) < 0.24 ? 20 : 10), angle);
                const anchor =
                  Math.sin(angle) > 0.24
                    ? "start"
                    : Math.sin(angle) < -0.24
                      ? "end"
                      : "middle";
                const available = anchor === "middle" ? viewWidth : Math.min(x, viewWidth - x) + 12;
                const lines = axis.label.split(/\s+/);
                const split =
                  anchor !== "middle" && lines.length > 1 && axis.label.length > (viewWidth < 350 ? 9 : 13)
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
                    opacity={currentAxis && currentAxis.key !== axis.key ? 0.5 : 1}
                    textAnchor={anchor}
                    dominantBaseline="middle"
                  >
                    {split.map((line, lineIndex) => (
                      <tspan
                        key={`${line}-${lineIndex}`}
                        x={x}
                        textLength={line.length * 6 > available ? Math.max(1, available) : undefined}
                        lengthAdjust="spacingAndGlyphs"
                        dy={lineIndex === 0 ? 0 : 14}
                      >
                        {line}
                      </tspan>
                    ))}
                  </text>
                );
              })}
            </svg>

            {currentAxis && (
              <ChartTooltip
                x={tooltipX}
                y={axisY <= cy ? 0 : viewHeight}
                visible
                placement={axisY <= cy ? "bottom" : "top"}
                className={styles.tooltip}
              >
                <span className={styles.tooltipTitle}>{currentAxis.label}</span>
                {readings.map(({ profile, value, color }) => (
                  <span key={profile.key} className={styles.tooltipRow}>
                    <span className={styles.tooltipLine} style={{ "--radar-color": color } as CSSProperties} />
                    <span>{profile.label}</span>
                    <strong>{format(value, currentAxis)}</strong>
                    <span>{value < best ? `−${format(best - value, currentAxis)}` : ""}</span>
                  </span>
                ))}
              </ChartTooltip>
            )}
          </div>
        )}
      </div>

      {legend && !empty && (
        <div className={styles.legend} role="group" aria-label={`${label} profiles`}>
          {visibleSeries.map((profile, index) => (
            <button
              key={profile.key}
              type="button"
              className={styles.legendItem}
              aria-pressed={pinnedSeries === profile.key}
              data-dim={(focusSeries !== null && focusSeries !== profile.key) || undefined}
              onPointerEnter={() => setHoverSeries(profile.key)}
              onPointerLeave={() => setHoverSeries(null)}
              onFocus={() => setHoverSeries(profile.key)}
              onBlur={() => setHoverSeries(null)}
              onClick={() => setPinnedSeries(pinnedSeries === profile.key ? null : profile.key)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setHoverSeries(null);
                  setPinnedSeries(null);
                }
              }}
              style={{ "--radar-color": seriesColor(index, profile.color) } as CSSProperties}
            >
              <span className={styles.legendLine} aria-hidden="true" />
              {profile.label}
            </button>
          ))}
        </div>
      )}
      <p className={styles.srOnly}>{summary}</p>
      {!empty && (
        <div className={styles.srOnly}>
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">Measure</th>
                {series.map((profile) => (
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
                  {series.map((profile) => (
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
