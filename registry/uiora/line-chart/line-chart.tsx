"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  areaPath,
  ChartTooltip,
  chartSpring,
  formatCompact,
  formatNumber,
  linePath,
  linearScale,
  niceTicks,
  seriesColor,
  useElementWidth,
  VisuallyHidden,
} from "../chart-primitives/chart-primitives";
import styles from "./line-chart.module.css";

export interface LineChartDatum {
  /** Stable id used to match the same point across updates. */
  key: string;
  /** Visible axis label for this point. */
  label: string;
  /** Longer description used in tooltips and the hidden table. */
  axisLabel?: string;
  /** One value per series key. Missing values leave a gap. */
  values: Record<string, number | undefined>;
}

export interface LineChartSeries {
  /** Matches the keys inside each datum's values. */
  key: string;
  /** Legend name. */
  label: string;
  /** Overrides the automatic series colour. */
  color?: string;
  /** Draws a dashed line for comparisons. */
  dashed?: boolean;
  /** Fills the area under the line. */
  area?: boolean;
}

interface LineChartProps {
  data: readonly LineChartDatum[];
  series: readonly LineChartSeries[];
  /** Accessible name for the whole figure. */
  label: string;
  /** Suffix written after every value, such as "人". */
  unit?: string;
  /** Chart height in pixels. */
  height?: number;
  /** Formats a value for the rail, tooltip, and table. */
  formatValue?: (value: number) => string;
  /** Formats y-axis ticks. Defaults to a compact number. */
  formatTick?: (value: number) => string;
  /** Controlled list of hidden series keys. */
  hiddenSeries?: readonly string[];
  /** Initial hidden series when uncontrolled. */
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  onActiveChange?: (index: number | null, datum: LineChartDatum | null) => void;
  /** Dims the chart and shows placeholder grid while data loads. */
  loading?: boolean;
  emptyLabel?: string;
  /** Shows the clickable legend; defaults to on for two or more series. */
  legend?: boolean;
  /** Category name used in the accessible value text and table. */
  categoryLabel?: string;
  curve?: "smooth" | "linear";
  className?: string;
}

interface Sample {
  t: number;
  value: number;
}

const STEPS = 121;
const PAD_LEFT = 40;
const PAD_RIGHT = 12;
const PAD_TOP = 12;
const PAD_BOTTOM = 24;

/** Resamples a series onto a fixed number of x steps so path geometry keeps a stable command count and can morph. */
function resample(values: readonly (number | undefined)[], steps: number): Sample[] {
  const known = values.map((value) =>
    typeof value === "number" && Number.isFinite(value) ? value : undefined,
  );
  const first = known.find((value) => value !== undefined) ?? 0;
  const filled = known.map((value) => value ?? first);
  const count = filled.length;
  if (count === 0) return [];
  if (count === 1) {
    return Array.from({ length: steps }, () => ({ t: 0, value: filled[0] }));
  }
  return Array.from({ length: steps }, (_, index) => {
    const t = steps === 1 ? 0 : index / (steps - 1);
    const position = t * (count - 1);
    const low = Math.floor(position);
    const high = Math.min(count - 1, low + 1);
    const mix = position - low;
    const value = filled[low] + (filled[high] - filled[low]) * mix;
    return { t, value };
  });
}

function nearestSeries(
  data: readonly LineChartDatum[],
  visible: readonly LineChartSeries[],
): number[] {
  const values: number[] = [];
  for (const item of data) {
    for (const entry of visible) {
      const value = item.values[entry.key];
      if (typeof value === "number" && Number.isFinite(value)) {
        values.push(value);
      }
    }
  }
  return values;
}

function safeCell(
  datum: LineChartDatum,
  seriesKey: string,
  formatValue: (value: number) => string,
): string {
  const value = datum.values[seriesKey];
  return typeof value === "number" && Number.isFinite(value)
    ? formatValue(value)
    : "—";
}

export const LineChart = forwardRef<HTMLElement, LineChartProps>(function LineChart({
  data,
  series,
  label,
  unit = "",
  height = 220,
  formatValue,
  formatTick,
  hiddenSeries,
  defaultHiddenSeries,
  onHiddenSeriesChange,
  onActiveChange,
  loading = false,
  emptyLabel = "暂无该区间的数据",
  legend,
  categoryLabel = "日期",
  curve = "smooth",
  className,
}: LineChartProps, ref) {
  const reduce = !!useReducedMotion();
  const plotRef = useRef<HTMLDivElement>(null);
  const pressed = useRef(false);
  const clipSeed = useId().replace(/:/g, "");
  const clipId = `line-clip-${clipSeed}`;

  const width = useElementWidth(plotRef, 220);
  const [internalHidden, setInternalHidden] = useState<string[]>(() => [
    ...(defaultHiddenSeries ?? []),
  ]);
  const [active, setActive] = useState<number | null>(null);
  const [liveMessage, setLiveMessage] = useState("");
  const dataRef = useRef<readonly LineChartDatum[]>(data);
  dataRef.current = data;
  const activeChangeRef = useRef(onActiveChange);
  activeChangeRef.current = onActiveChange;

  const hidden = hiddenSeries ?? internalHidden;
  const hiddenSet = new Set(hidden);
  const visible = series.filter((entry) => !hiddenSet.has(entry.key));
  const showLegend = legend ?? series.length > 1;

  useEffect(() => {
    if (active !== null && active >= data.length) setActive(null);
  }, [active, data.length]);

  const activeDatum = active !== null ? (data[active] ?? null) : null;

  useEffect(() => {
    const datum = active === null ? null : (dataRef.current[active] ?? null);
    activeChangeRef.current?.(active, datum);
  }, [active]);

  const format = formatValue ?? ((value: number) => formatNumber(value, "en-US"));
  const tickFormat =
    formatTick ?? ((value: number) => formatCompact(value, "en-US"));

  const plotW = Math.max(10, width - PAD_LEFT - PAD_RIGHT);
  const plotH = Math.max(10, height - PAD_TOP - PAD_BOTTOM);
  const bottom = PAD_TOP + plotH;
  const count = data.length;

  const numeric = nearestSeries(data, visible);
  const rawMin = numeric.length ? Math.min(...numeric) : 0;
  const rawMax = numeric.length ? Math.max(...numeric) : 0;
  const yMin = Math.min(rawMin, 0);
  let yMax = Math.max(rawMax, 0);
  if (yMax === yMin) yMax = yMin + (yMin === 0 ? 1 : Math.abs(yMin) * 0.5);
  const tickCount = Math.max(2, Math.min(6, Math.round(height / 48)));
  const ticks = niceTicks(yMin, yMax, tickCount);
  const domainMin = ticks[0] ?? yMin;
  const domainMax = ticks[ticks.length - 1] ?? yMax;
  const yScale = linearScale(
    [domainMin, domainMax === domainMin ? domainMin + 1 : domainMax],
    [bottom, PAD_TOP],
  );
  const xFor = (index: number) =>
    count <= 1 ? PAD_LEFT + plotW / 2 : PAD_LEFT + (plotW * index) / (count - 1);

  const hiddenMessage = (key: string, nextHidden: boolean) => {
    const entry = series.find((item) => item.key === key);
    setLiveMessage(`${entry?.label ?? key}${nextHidden ? "已隐藏" : "已显示"}`);
  };

  const toggleSeries = (key: string) => {
    const isHidden = hidden.includes(key);
    const next = isHidden ? hidden.filter((item) => item !== key) : [...hidden, key];
    if (hiddenSeries === undefined) setInternalHidden([...next]);
    onHiddenSeriesChange?.([...next]);
    hiddenMessage(key, !isHidden);
  };

  const moveTo = useCallback(
    (index: number | null) => {
      setActive(index === null ? null : Math.max(0, Math.min(count - 1, index)));
    },
    [count],
  );

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (count === 0) return;
    if (event.pointerType !== "mouse" && !pressed.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left - PAD_LEFT) / (plotW || 1);
    const index = Math.round(ratio * (count - 1));
    moveTo(index);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pressed.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    onPointerMove(event);
  };

  const releasePointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    pressed.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (count === 0) return;
    const base = active ?? count - 1;
    const jump = Math.max(1, Math.round(count / 6));
    let next: number | null = null;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = base - 1;
    else if (event.key === "ArrowRight" || event.key === "ArrowUp") next = base + 1;
    else if (event.key === "PageUp") next = base - jump;
    else if (event.key === "PageDown") next = base + jump;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = count - 1;
    else if (event.key === "Escape") {
      event.preventDefault();
      moveTo(null);
      return;
    } else return;
    event.preventDefault();
    moveTo(next);
  };

  const railIndex = active ?? (count - 1);
  const railDatum = railIndex >= 0 ? data[railIndex] : undefined;

  const valueText = (() => {
    if (!activeDatum) return `共 ${count} 个${categoryLabel}`;
    const parts = visible.map((entry) => {
      const value = activeDatum.values[entry.key];
      return `${entry.label} ${typeof value === "number" ? format(value) : "无数据"}${unit}`;
    });
    return `${categoryLabel} ${activeDatum.axisLabel ?? activeDatum.label}: ${parts.join("，")}`;
  })();

  const anchorY = (() => {
    if (active === null || !activeDatum) return PAD_TOP + plotH / 2;
    for (const entry of visible) {
      const value = activeDatum.values[entry.key];
      if (typeof value === "number" && Number.isFinite(value)) return yScale(value);
    }
    return PAD_TOP + plotH / 2;
  })();
  const anchorX = active !== null ? xFor(active) : PAD_LEFT;
  const tooltipX =
    width > 240 ? Math.max(100, Math.min(width - 100, anchorX)) : width / 2;
  const tooltipPlacement = anchorY < 90 ? "bottom" : "top";
  const showTooltip = active !== null && !!activeDatum && !loading;
  const flatPoints = Array.from(
    { length: STEPS },
    (_, index) =>
      [PAD_LEFT + (plotW * index) / (STEPS - 1), bottom] as const,
  );
  const flatLine = linePath(flatPoints, curve);

  return (
    <figure
      ref={ref}
      className={[styles.root, className].filter(Boolean).join(" ")}
      aria-label={label}
      aria-busy={loading || undefined}
    >
      {showLegend && (
        <ul className={styles.legend}>
          {series.map((entry, index) => {
            const on = !hiddenSet.has(entry.key);
            const color = seriesColor(index, entry.color);
            return (
              <li key={entry.key}>
                <button
                  type="button"
                  className={styles.legendButton}
                  data-on={on ? "true" : "false"}
                  aria-pressed={on}
                  onClick={() => toggleSeries(entry.key)}
                >
                  <span
                    className={styles.swatch}
                    style={{ "--swatch": color } as CSSProperties}
                    aria-hidden="true"
                  />
                  <span className={styles.legendLabel}>{entry.label}</span>
                  {entry.dashed && <span className={styles.legendDash} aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {count === 0 ? (
        <div className={styles.empty} style={{ height }}>
          {loading ? "" : emptyLabel}
        </div>
      ) : (
        <div
          className={styles.canvas}
          data-loading={loading ? "true" : undefined}
        >
          <div className={styles.plot} ref={plotRef}>
            <svg
              className={styles.svg}
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              aria-hidden="true"
            >
              <defs>
                <clipPath id={clipId}>
                  <motion.rect
                    x={PAD_LEFT}
                    y={PAD_TOP}
                    height={plotH}
                    initial={{ width: reduce ? plotW : 0 }}
                    animate={{ width: plotW }}
                    transition={
                      reduce
                        ? { duration: 0 }
                        : {
                            duration: Math.max(0.5, height / 260),
                            ease: [0.16, 1, 0.3, 1],
                          }
                    }
                  />
                </clipPath>
              </defs>
              <g>
                {ticks.map((tick) => {
                  const y = yScale(tick);
                  return (
                    <motion.line
                      key={`grid-${tick}`}
                      className={styles.gridLine}
                      x1={PAD_LEFT}
                      x2={PAD_LEFT + plotW}
                      initial={false}
                      animate={{ y1: y, y2: y }}
                      transition={reduce ? { duration: 0 } : chartSpring.glide}
                    />
                  );
                })}
                <line
                  className={styles.baseline}
                  x1={PAD_LEFT}
                  x2={PAD_LEFT + plotW}
                  y1={bottom}
                  y2={bottom}
                />
                {ticks.map((tick) => {
                  const y = yScale(tick);
                  return (
                    <motion.text
                      key={`tick-${tick}`}
                      className={styles.axisLabel}
                      x={PAD_LEFT - 6}
                      textAnchor="end"
                      initial={false}
                      animate={{ y: y + 3 }}
                      transition={reduce ? { duration: 0 } : chartSpring.glide}
                    >
                      {tickFormat(tick)}
                    </motion.text>
                  );
                })}
              </g>
              {series.map((entry, index) => {
                const color = seriesColor(index, entry.color);
                const values = data.map((datum) => datum.values[entry.key]);
                if (count === 1) return null;
                const isHidden = hiddenSet.has(entry.key);
                const samples = resample(values, STEPS);
                const points = samples.map(
                  (sample) =>
                    [PAD_LEFT + plotW * sample.t, yScale(sample.value)] as const,
                );
                if (points.length < 2) return null;
                const line = linePath(points, curve);
                const area =
                  entry.area ? areaPath(points, bottom, curve) : "";
                return (
                  <g key={entry.key} clipPath={`url(#${clipId})`}>
                    {entry.area && area && (
                      <motion.path
                        className={styles.area}
                        style={{ "--series": color } as CSSProperties}
                        initial={false}
                        animate={{ d: area, opacity: isHidden ? 0 : 1 }}
                        transition={reduce ? { duration: 0 } : chartSpring.morph}
                      />
                    )}
                    <motion.path
                      className={styles.line}
                      data-dashed={entry.dashed ? "true" : undefined}
                      style={{ stroke: color }}
                      initial={false}
                      animate={{
                        d: isHidden ? flatLine : line,
                        opacity: isHidden ? 0 : 1,
                      }}
                      transition={reduce ? { duration: 0 } : chartSpring.morph}
                    />
                  </g>
                );
              })}
              <g>
                {count === 1 &&
                  series.map((entry, index) => {
                    if (hiddenSet.has(entry.key)) return null;
                    const value = data[0]?.values[entry.key];
                    if (typeof value !== "number" || !Number.isFinite(value)) return null;
                    return (
                      <circle
                        key={`single-${entry.key}`}
                        className={styles.singleDot}
                        cx={xFor(0)}
                        cy={yScale(value)}
                        r={4}
                        style={{
                          fill: seriesColor(index, entry.color),
                        }}
                      />
                    );
                  })}
                {active !== null && (
                  <motion.line
                    className={styles.crosshair}
                    y1={PAD_TOP}
                    y2={bottom}
                    initial={false}
                    animate={{ x1: anchorX, x2: anchorX, opacity: loading ? 0 : 1 }}
                    transition={reduce ? { duration: 0 } : chartSpring.snappy}
                  />
                )}
                {active !== null &&
                  activeDatum &&
                  series.map((entry, index) => {
                    if (hiddenSet.has(entry.key)) return null;
                    const value = activeDatum.values[entry.key];
                    if (typeof value !== "number" || !Number.isFinite(value)) return null;
                    return (
                      <motion.circle
                        key={`active-${entry.key}`}
                        className={styles.activeDot}
                        r={3.5}
                        initial={false}
                        animate={{ cx: xFor(active), cy: yScale(value) }}
                        transition={reduce ? { duration: 0 } : chartSpring.snappy}
                        style={{ fill: seriesColor(index, entry.color) }}
                      />
                    );
                  })}
              </g>
            </svg>
            <div
              className={styles.slider}
              role="slider"
              tabIndex={0}
              aria-label={label}
              aria-valuemin={0}
              aria-valuemax={Math.max(0, count - 1)}
              aria-valuenow={active ?? 0}
              aria-valuetext={valueText}
              onKeyDown={onKeyDown}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={releasePointer}
              onPointerCancel={releasePointer}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse" && !pressed.current) moveTo(null);
              }}
              onFocus={() => {
                if (active === null) moveTo(count - 1);
              }}
            />
          </div>
          <ChartTooltip
            x={tooltipX}
            y={anchorY}
            visible={showTooltip}
            placement={tooltipPlacement}
          >
            {activeDatum && (
              <span className={styles.tooltipBody}>
                <span className={styles.tooltipHead}>{activeDatum.label}</span>
                {visible.map((entry) => {
                  const value = activeDatum.values[entry.key];
                  return (
                    <span key={entry.key} className={styles.tooltipRow}>
                      <span className={styles.tooltipName}>{entry.label}</span>
                      <span className={styles.tooltipValue}>
                        {typeof value === "number" && Number.isFinite(value)
                          ? `${format(value)}${unit}`
                          : "—"}
                      </span>
                    </span>
                  );
                })}
              </span>
            )}
          </ChartTooltip>
          <div className={styles.rail} aria-hidden="true">
            {visible.map((entry) => {
              const value = railDatum?.values[entry.key];
              return (
                <div
                  key={entry.key}
                  className={styles.railRow}
                  data-hidden={hiddenSet.has(entry.key) ? "true" : undefined}
                >
                  <span
                    className={styles.railDot}
                    style={{
                      "--rail": seriesColor(series.indexOf(entry), entry.color),
                    } as CSSProperties}
                  />
                  <span
                    className={styles.railValue}
                    data-active={active !== null ? "true" : undefined}
                  >
                    {typeof value === "number" && Number.isFinite(value)
                      ? `${format(value)}${unit}`
                      : "—"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <VisuallyHidden>
          <p aria-live="polite">{loading ? "加载中" : liveMessage}</p>
          <p>
            {label}：{count} 个{categoryLabel}
          </p>
          <table className={styles.dataTable}>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">{categoryLabel}</th>
                {series.map((entry) => (
                  <th key={entry.key} scope="col">
                    {entry.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((datum) => (
                <tr key={datum.key}>
                  <th scope="row">{datum.axisLabel ?? datum.label}</th>
                  {series.map((entry) => (
                    <td key={entry.key}>
                      {safeCell(datum, entry.key, format)}
                      {typeof datum.values[entry.key] === "number" ? unit : ""}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </VisuallyHidden>
    </figure>
  );
});