"use client";

import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  areaPath,
  ChartTooltip,
  chartSpring,
  formatNumber,
  linePath,
  RollingNumber,
  useElementWidth,
  VisuallyHidden,
  type Point,
} from "../chart-primitives/chart-primitives";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./sparkline.module.css";

type SparklineTone = "accent" | "success" | "warning" | "danger";

export interface SparklineProps {
  /** Values, oldest first. */
  data: readonly number[];
  /** Accessible name for the series. */
  label: string;
  /** Headline value; defaults to the last point. */
  value?: number;
  /** Change from the previous period, as a fraction (0.12 reads as 12%). */
  change?: number;
  /** Line colour. Status tones also colour the change chip. */
  tone?: SparklineTone;
  /** Fallback width used for the first render before the container is measured. */
  width?: number;
  /** Plot height in pixels. */
  height?: number;
  /** One label per point, shown in the tooltip and read by the slider. */
  labels?: readonly string[];
  /** Formats every value. Defaults to a number with up to two decimals. */
  formatValue?: (value: number) => string;
  /** Fills the area under the line. */
  area?: boolean;
  /** Enables hover, drag, and keyboard readout. */
  interactive?: boolean;
  className?: string;
}

const NUMBER_FORMAT: Intl.NumberFormatOptions = { maximumFractionDigits: 2 };
const CHANGE_FORMAT = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
  signDisplay: "always",
  numberingSystem: "latn",
});
/** Structural margins that keep the stroke and the end dot inside the view box. */
const PAD_X = 4;
const PAD_Y = 7;
const DOT_RADIUS = 3;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function Sparkline({
  data,
  label,
  value,
  change,
  tone = "accent",
  width = 160,
  height = 52,
  labels,
  formatValue,
  area = true,
  interactive = true,
  className,
}: SparklineProps) {
  const reduce = !!useReducedMotion();
  const plotRef = useRef<HTMLDivElement>(null);
  const pressed = useRef(false);
  const clipSeed = useId().replace(/:/g, "");
  const clipId = `sparkline-clip-${clipSeed}`;

  const measured = useElementWidth(plotRef, width);
  const plotWidth = Math.max(24, measured);
  const count = data.length;
  const series = data.map((item) => (Number.isFinite(item) ? item : 0));
  const last = count - 1;
  const min = count > 0 ? Math.min(...series) : 0;
  const max = count > 0 ? Math.max(...series) : 0;
  const flat = max === min;

  const innerW = Math.max(1, plotWidth - PAD_X * 2);
  const innerH = Math.max(1, height - PAD_Y * 2);
  const bottom = PAD_Y + innerH;
  const xFor = (index: number) =>
    count <= 1 ? plotWidth - PAD_X : PAD_X + (innerW * index) / last;
  const yFor = (item: number) =>
    flat ? PAD_Y + innerH / 2 : PAD_Y + (1 - (item - min) / (max - min)) * innerH;

  const points: Point[] = series.map((item, index) => [xFor(index), yFor(item)] as const);
  const line = count >= 2 ? linePath(points, "smooth") : "";
  const fill = count >= 2 && area ? areaPath(points, bottom, "smooth") : "";

  const [active, setActive] = useState<number | null>(null);
  const activeIndex =
    active !== null && active >= 0 && active < count ? active : null;
  const canInteract = interactive && count > 0;

  const format = formatValue ?? ((item: number) => formatNumber(item, "en-US"));
  const restingValue =
    value !== undefined && Number.isFinite(value)
      ? value
      : count > 0
        ? series[last]
        : null;
  const shownValue = activeIndex !== null ? series[activeIndex] : restingValue;

  const hasChange = change !== undefined && Number.isFinite(change);
  const changeDirection =
    !hasChange || change === undefined ? undefined : change > 0 ? "up" : change < 0 ? "down" : "flat";
  const changeText = !hasChange || change === undefined ? "" : CHANGE_FORMAT.format(change);

  const moveTo = (index: number | null) => {
    setActive(index === null ? null : clamp(Math.round(index), 0, last));
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!canInteract) return;
    if (event.pointerType !== "mouse" && !pressed.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = (event.clientX - rect.left - PAD_X) / innerW;
    moveTo(ratio * last);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!canInteract) return;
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
    if (event.pointerType !== "mouse") setActive(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!canInteract) return;
    const base = activeIndex ?? last;
    const jump = Math.max(1, Math.round(count / 6));
    let next: number;
    if (event.key === "ArrowLeft") next = base - 1;
    else if (event.key === "ArrowRight") next = base + 1;
    else if (event.key === "PageUp") next = base - jump;
    else if (event.key === "PageDown") next = base + jump;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else if (event.key === "Escape") {
      event.preventDefault();
      setActive(null);
      return;
    } else return;
    event.preventDefault();
    moveTo(next);
  };

  const anchorX = activeIndex !== null ? xFor(activeIndex) : 0;
  const anchorY = activeIndex !== null ? yFor(series[activeIndex]) : 0;
  const showTooltip = activeIndex !== null;
  const tooltipMargin = Math.min(56, plotWidth / 2);
  const tooltipX = clamp(anchorX, tooltipMargin, plotWidth - tooltipMargin);
  const tooltipPlacement = anchorY < height / 2 ? "bottom" : "top";

  const valueText = (() => {
    if (count === 0) return "暂无数据";
    if (activeIndex === null) return `最新一点，${format(series[last])}`;
    const name = labels?.[activeIndex];
    return `${name ? `${name}，` : ""}${format(series[activeIndex])}`;
  })();

  const summary = (() => {
    if (count === 0) return `${label}：暂无数据`;
    const latest = format(series[last]);
    if (count === 1) return `${label}：1 个点，${latest}`;
    return `${label}：共 ${count} 个点，最低 ${format(min)}，最高 ${format(max)}，最新 ${latest}`;
  })();

  return (
    <figure
      className={[styles.sparkline, className].filter(Boolean).join(" ")}
      data-tone={tone}
      aria-label={label}
    >
      <div className={styles.head}>
        {activeIndex !== null ? (
          <>
            <span className={styles.headLabel}>{labels?.[activeIndex] ?? label}</span>
            <span className={styles.headValue}>{format(series[activeIndex])}</span>
          </>
        ) : (
          <>
            <span className={styles.headValue}>
              {shownValue === null ? (
                "—"
              ) : formatValue ? (
                format(shownValue)
              ) : (
                <RollingNumber value={shownValue} format={NUMBER_FORMAT} />
              )}
            </span>
            {hasChange && (
              <span className={styles.change} data-direction={changeDirection}>
                {changeText}
              </span>
            )}
          </>
        )}
      </div>
      <div className={styles.plot} ref={plotRef}>
        <svg
          className={styles.svg}
          width={plotWidth}
          height={height}
          viewBox={`0 0 ${plotWidth} ${height}`}
          aria-hidden="true"
        >
          <defs>
            <clipPath id={clipId}>
              <motion.rect
                x={0}
                y={0}
                height={height}
                initial={false}
                animate={{ width: activeIndex !== null ? anchorX : plotWidth }}
                transition={reduce ? { duration: 0 } : chartSpring.snappy}
              />
            </clipPath>
          </defs>
          {count >= 2 && (
            <path className={styles.fadedLine} d={line} />
          )}
          <g clipPath={`url(#${clipId})`}>
            {fill && (
              <motion.path
                className={styles.area}
                initial={false}
                animate={{ d: fill }}
                transition={reduce ? { duration: 0 } : chartSpring.morph}
              />
            )}
            {line && (
              <motion.path
                className={styles.line}
                initial={{ pathLength: reduce ? 1 : 0 }}
                animate={{ d: line, pathLength: 1 }}
                transition={
                  reduce
                    ? { duration: 0 }
                    : {
                        pathLength: {
                          duration: motionTokens.duration.considered + 0.2,
                          ease: [...motionTokens.ease.enter],
                        },
                        d: chartSpring.morph,
                      }
                }
              />
            )}
          </g>
          <g>
            {count === 1 && (
              <circle
                className={styles.endDot}
                cx={points[0][0]}
                cy={points[0][1]}
                r={DOT_RADIUS}
              />
            )}
            {count >= 2 && (
              <motion.circle
                className={styles.endDot}
                initial={false}
                animate={{
                  cx: points[last][0],
                  cy: points[last][1],
                  r: DOT_RADIUS,
                  opacity: activeIndex === null ? 1 : 0,
                }}
                transition={reduce ? { duration: 0 } : chartSpring.snappy}
              />
            )}
            {activeIndex !== null && (
              <>
                <motion.line
                  className={styles.cursor}
                  y1={PAD_Y}
                  y2={bottom}
                  initial={false}
                  animate={{ x1: anchorX, x2: anchorX }}
                  transition={reduce ? { duration: 0 } : chartSpring.snappy}
                />
                <motion.circle
                  className={styles.cursorDot}
                  r={DOT_RADIUS + 1}
                  initial={false}
                  animate={{ cx: anchorX, cy: anchorY }}
                  transition={reduce ? { duration: 0 } : chartSpring.snappy}
                />
              </>
            )}
          </g>
        </svg>
        {canInteract && (
          <div
            className={styles.slider}
            role="slider"
            tabIndex={0}
            aria-label={label}
            aria-orientation="horizontal"
            aria-valuemin={0}
            aria-valuemax={Math.max(0, last)}
            aria-valuenow={activeIndex ?? Math.max(0, last)}
            aria-valuetext={valueText}
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={releasePointer}
            onPointerCancel={releasePointer}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse" && !pressed.current) setActive(null);
            }}
          />
        )}
        <ChartTooltip
          x={tooltipX}
          y={anchorY}
          visible={showTooltip}
          placement={tooltipPlacement}
        >
          <span className={styles.tip}>
            {activeIndex !== null && labels?.[activeIndex] && (
              <span className={styles.tipLabel}>{labels[activeIndex]}</span>
            )}
            <span className={styles.tipValue}>
              {activeIndex !== null ? format(series[activeIndex]) : ""}
            </span>
          </span>
        </ChartTooltip>
      </div>
      <VisuallyHidden>
        <p>{summary}</p>
      </VisuallyHidden>
    </figure>
  );
}