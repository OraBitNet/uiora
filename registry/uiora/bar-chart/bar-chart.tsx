"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  chartSpring,
  formatCompact,
  formatNumber,
  linearScale,
  niceTicks,
  RollingNumber,
  useElementWidth,
  VisuallyHidden,
} from "../chart-primitives/chart-primitives";
import styles from "./bar-chart.module.css";

interface BarChartDatum {
  /** Stable id used to match the same bar across updates. */
  key: string;
  /** Short axis label under the bar. */
  label: string;
  /** Longer description used in the slider text and table. */
  axisLabel?: string;
  value: number;
}

interface BarChartProps {
  data: readonly BarChartDatum[];
  /** Accessible name for the whole figure. */
  label: string;
  /** Caption under the headline, such as a date range. */
  period: string;
  unit?: string;
  averageLabel?: string;
  valueLabel?: string;
  categoryLabel?: string;
  showAverage?: boolean;
  /** Chart height in pixels. */
  height?: number;
  /** Formats a value for the summary, slider text, and table. */
  formatValue?: (value: number) => string;
  className?: string;
}

const PAD_LEFT = 32;
const PAD_RIGHT = 8;
const PAD_TOP = 12;
const PAD_BOTTOM = 22;
const MAX_TICKS = 4;
const MAX_BAR = 28;

function shortLabel(label: string, max = 6): string {
  return label.length > max ? `${label.slice(0, max - 1)}…` : label;
}

function finiteValues(data: readonly BarChartDatum[]): number[] {
  return data
    .map((datum) => datum.value)
    .filter((value) => Number.isFinite(value));
}

export const BarChart = forwardRef<HTMLElement, BarChartProps>(function BarChart(
  {
    data,
    label,
    period,
    unit = "",
    averageLabel = "日均",
    valueLabel = "合计",
    categoryLabel = "日期",
    showAverage = true,
    height = 176,
    formatValue,
    className,
  },
  ref,
) {
  const reduce = !!useReducedMotion();
  const plotRef = useRef<HTMLDivElement>(null);
  const pressed = useRef(false);
  const width = useElementWidth(plotRef, 176);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    if (active !== null && active >= data.length) setActive(null);
  }, [active, data.length]);

  const format = formatValue ?? ((value: number) => formatNumber(value, "en-US"));
  const count = data.length;
  const values = finiteValues(data);
  const total = values.reduce((sum, value) => sum + value, 0);
  const average = values.length ? total / values.length : 0;
  const peak = values.length ? Math.max(...values) : 0;
  const trough = values.length ? Math.min(...values) : 0;
  const peakDatum = data.find((datum) => datum.value === peak);
  const troughDatum = data.find((datum) => datum.value === trough);

  const plotW = Math.max(10, width - PAD_LEFT - PAD_RIGHT);
  const plotH = Math.max(10, height - PAD_TOP - PAD_BOTTOM);
  const bottom = PAD_TOP + plotH;

  const rawMax = Math.max(peak, 0);
  const ticks = niceTicks(0, rawMax === 0 ? 1 : rawMax, Math.min(MAX_TICKS, Math.max(2, Math.round(height / 44))));
  const domainMax = ticks[ticks.length - 1] ?? 1;
  const yScale = linearScale([0, domainMax === 0 ? 1 : domainMax], [bottom, PAD_TOP]);

  const band = count > 0 ? plotW / count : plotW;
  const barW = count > 0 ? Math.min(MAX_BAR, band * 0.62) : 0;
  const radius = Math.min(4, barW / 2);
  const centerFor = (index: number) => PAD_LEFT + band * (index + 0.5);
  const barX = (index: number) => centerFor(index) - barW / 2;
  const labelStride = Math.max(1, Math.ceil(46 / Math.max(band, 1)));

  const activeDatum = active !== null ? (data[active] ?? null) : null;
  const headlineValue = activeDatum ? activeDatum.value : total;

  const summary = (() => {
    if (!values.length) return `${label}：暂无数据`;
    const peakText = peakDatum
      ? `${format(peak)}${unit}（${peakDatum.label}）`
      : `${format(peak)}${unit}`;
    const troughText = troughDatum
      ? `${format(trough)}${unit}（${troughDatum.label}）`
      : `${format(trough)}${unit}`;
    return `${label}：${valueLabel} ${format(total)}${unit}，${averageLabel} ${format(average)}${unit}，最高 ${peakText}，最低 ${troughText}`;
  })();

  const valueText = (() => {
    if (!activeDatum) {
      return `${valueLabel} ${format(total)}${unit}，${averageLabel} ${format(average)}${unit}`;
    }
    return `${categoryLabel} ${activeDatum.axisLabel ?? activeDatum.label}：${format(activeDatum.value)}${unit}`;
  })();

  const moveTo = useCallback(
    (index: number | null) => {
      setActive(index === null ? null : Math.max(0, Math.min(count - 1, index)));
    },
    [count],
  );

  const indexFromPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left - PAD_LEFT) / (plotW || 1);
    return Math.max(0, Math.min(count - 1, Math.floor(ratio * count)));
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (count === 0) return;
    if (event.pointerType !== "mouse" && !pressed.current) return;
    moveTo(indexFromPointer(event));
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (count === 0) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pressed.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    moveTo(indexFromPointer(event));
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
    let next: number | null = null;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = base - 1;
    else if (event.key === "ArrowRight" || event.key === "ArrowUp") next = base + 1;
    else if (event.key === "PageUp") next = base - Math.min(7, count);
    else if (event.key === "PageDown") next = base + Math.min(7, count);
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

  return (
    <figure
      ref={ref}
      className={[styles.root, className].filter(Boolean).join(" ")}
      aria-label={label}
    >
      <div className={styles.head}>
        <div className={styles.headTop}>
          <span className={styles.name}>{label}</span>
          <span className={styles.caption}>
            {activeDatum ? activeDatum.label : valueLabel}
          </span>
        </div>
        <div className={styles.valueRow}>
          <RollingNumber
            value={headlineValue}
            className={styles.value}
            format={{ maximumFractionDigits: 0 }}
          />
          {unit && <span className={styles.unit}>{unit}</span>}
        </div>
        <p className={styles.period}>{period}</p>
      </div>
      {count === 0 ? (
        <div className={styles.empty} style={{ height }}>
          暂无数据
        </div>
      ) : (
        <div className={styles.canvas} ref={plotRef}>
          <svg
            className={styles.svg}
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={summary}
          >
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
                    {formatCompact(tick, "en-US")}
                  </motion.text>
                );
              })}
              {active !== null && (
                <motion.rect
                  className={styles.cursor}
                  y={PAD_TOP}
                  height={plotH}
                  rx={radius}
                  initial={false}
                  animate={{
                    x: barX(active) - 2,
                    width: barW + 4,
                    opacity: 1,
                  }}
                  transition={reduce ? { duration: 0 } : chartSpring.snappy}
                />
              )}
              {data.map((datum, index) => {
                const value = Math.max(0, Number.isFinite(datum.value) ? datum.value : 0);
                const y = yScale(value);
                const barHeight = Math.max(0, bottom - y);
                const dim = active !== null && active !== index;
                return (
                  <motion.rect
                    key={datum.key}
                    className={styles.bar}
                    rx={radius}
                    initial={
                      reduce
                        ? false
                        : { x: barX(index), y: bottom, height: 0, opacity: 0 }
                    }
                    animate={{
                      x: barX(index),
                      y,
                      height: barHeight,
                      opacity: dim ? 0.45 : 1,
                    }}
                    transition={
                      reduce
                        ? { duration: 0 }
                        : {
                            ...chartSpring.gentle,
                            delay: Math.min(index * 0.02, 0.28),
                            opacity: { duration: 0.18, delay: 0 },
                          }
                    }
                  />
                );
              })}
              {showAverage && (
                <motion.g
                  initial={false}
                  animate={{ opacity: values.length ? 1 : 0 }}
                  transition={reduce ? { duration: 0 } : { duration: 0.2 }}
                >
                  <motion.line
                    className={styles.averageLine}
                    x1={PAD_LEFT}
                    x2={PAD_LEFT + plotW}
                    initial={false}
                    animate={{ y1: yScale(average), y2: yScale(average) }}
                    transition={reduce ? { duration: 0 } : chartSpring.gentle}
                  />
                  <motion.text
                    className={styles.averageLabel}
                    x={PAD_LEFT + plotW}
                    textAnchor="end"
                    initial={false}
                    animate={{ y: Math.max(PAD_TOP + 10, yScale(average) - 6) }}
                    transition={reduce ? { duration: 0 } : chartSpring.gentle}
                  >
                    {`${averageLabel} ${format(average)}${unit}`}
                  </motion.text>
                </motion.g>
              )}
              {data.map((datum, index) => {
                if (index % labelStride !== 0 && index !== count - 1) return null;
                return (
                  <motion.text
                    key={`x-${datum.key}`}
                    className={styles.xLabel}
                    textAnchor="middle"
                    initial={false}
                    animate={{ x: centerFor(index), y: height - 6 }}
                    transition={reduce ? { duration: 0 } : chartSpring.glide}
                  >
                    {shortLabel(datum.label)}
                  </motion.text>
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
          />
        </div>
      )}
      <VisuallyHidden>
        <p aria-live="polite">{activeDatum ? valueText : ""}</p>
        <p>{summary}</p>
        <table className={styles.dataTable}>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">{categoryLabel}</th>
              <th scope="col">{valueLabel}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((datum) => (
              <tr key={datum.key}>
                <th scope="row">{datum.axisLabel ?? datum.label}</th>
                <td>{`${format(datum.value)}${unit}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </VisuallyHidden>
    </figure>
  );
});