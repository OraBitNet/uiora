"use client";

import {
  forwardRef,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ChartTooltip,
  chartSpring,
  formatCompact,
  formatNumber,
  linePath,
  linearScale,
  niceTicks,
  useElementWidth,
  VisuallyHidden,
  type Point,
} from "../chart-primitives/chart-primitives";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./brush-chart.module.css";

export interface BrushChartDatum {
  /** Point date. Dates are read in UTC so server and browser print the same labels. */
  date: Date | number;
  value: number;
}

export interface BrushChartAnnotation {
  /** Day the note belongs to. Normalized to epoch ms before rendering. */
  date: Date | number;
  label: string;
  description?: string;
}

export interface BrushChartProps {
  /** Points in ascending date order; the chart needs at least two to draw. */
  data: readonly BrushChartDatum[];
  /** Names the figure and the three sliders. */
  label: string;
  /** Appended to values in the tooltip, the spoken readout and the hidden table. */
  unit?: string;
  formatValue?: (value: number) => string;
  formatTick?: (value: number) => string;
  /** Formats dates for the axis, the handles and the spoken readouts. Defaults to Chinese month and day. */
  formatDate?: (date: Date) => string;
  /** Notes drawn on the main chart with the second series hue and a text label. */
  annotations?: readonly BrushChartAnnotation[];
  /** Controlled window as [start, end] epoch ms. */
  range?: readonly [number, number];
  /** Starting window when uncontrolled. Defaults to the full domain. */
  defaultRange?: readonly [number, number];
  onRangeChange?: (range: [number, number]) => void;
  /** Narrowest window as end minus start, in ms. Defaults to seven days. */
  minSpan?: number;
  /** Height of the main chart in px. */
  height?: number;
  /** Height of the overview strip in px. */
  overviewHeight?: number;
  emptyLabel?: string;
  className?: string;
}

interface Sample {
  t: number;
  value: number;
}

interface RollingPoint {
  t: number;
  mean: number;
  low: number;
  high: number;
}

interface DragState {
  part: "window" | "start" | "end" | "create";
  pointerId: number;
  /** Pointer time when the gesture began. */
  anchorT: number;
  /** Time between the window start and the pointer, so a pan keeps its grip. */
  grab: number;
  /** Window when the gesture began; edges resize against this snapshot. */
  origin: readonly [number, number];
  startClientX: number;
  moved: boolean;
}

const DAY = 86_400_000;
const PAD_LEFT = 40;
const PAD_RIGHT = 12;
const PAD_TOP = 12;
const PAD_BOTTOM = 24;
const HANDLE = 10;
const FALLBACK_WIDTH = 320;
const MEAN_WINDOW = 7;
const SMOOTH_MIN_POINTS = 56;

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

function toEpoch(value: Date | number): number {
  return value instanceof Date ? value.getTime() : value;
}

function fitRange(
  input: readonly [number, number],
  low: number,
  high: number,
  minSpan: number,
): [number, number] {
  const safeLow = Math.min(input[0], input[1]);
  const safeHigh = Math.max(input[0], input[1]);
  const start = clamp(safeLow, low, Math.max(low, high - minSpan));
  const end = clamp(safeHigh, start + minSpan, high);
  return [start, end];
}

function defaultDayLabel(ms: number, withYear: boolean): string {
  const date = new Date(ms);
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  return withYear
    ? `${date.getUTCFullYear()}年${month}月${day}日`
    : `${month}月${day}日`;
}

function lowerBound(samples: readonly Sample[], target: number): number {
  let low = 0;
  let high = samples.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    const sample = samples[mid];
    if (sample && sample.t < target) low = mid + 1;
    else high = mid;
  }
  return low;
}

function nearestIndex(samples: readonly Sample[], target: number): number {
  if (samples.length === 0) return -1;
  const at = lowerBound(samples, target);
  if (at <= 0) return 0;
  if (at >= samples.length) return samples.length - 1;
  const before = samples[at - 1];
  const after = samples[at];
  if (!before || !after) return Math.max(0, Math.min(samples.length - 1, at));
  return target - before.t <= after.t - target ? at - 1 : at;
}

/** Keep at most two points per pixel: the low and high of each column, in time order. */
function thinSamples(
  samples: readonly Sample[],
  xFor: (t: number) => number,
): Sample[] {
  if (samples.length <= 2) return [...samples];
  const first = samples[0];
  const last = samples[samples.length - 1];
  if (!first || !last) return [...samples];
  const pixelCount = Math.max(1, Math.round(xFor(last.t) - xFor(first.t)));
  if (samples.length <= pixelCount * 2) return [...samples];
  const columns = new Map<number, { min: Sample; max: Sample }>();
  for (const sample of samples) {
    const key = Math.round(xFor(sample.t));
    const column = columns.get(key);
    if (!column) columns.set(key, { min: sample, max: sample });
    else {
      if (sample.value < column.min.value) column.min = sample;
      if (sample.value > column.max.value) column.max = sample;
    }
  }
  const result: Sample[] = [];
  for (const column of columns.values()) {
    if (column.min.t <= column.max.t) result.push(column.min, column.max);
    else result.push(column.max, column.min);
  }
  return result;
}

function rollingStats(samples: readonly Sample[]): RollingPoint[] {
  const half = Math.floor(MEAN_WINDOW / 2);
  return samples.map((sample, index) => {
    const from = Math.max(0, index - half);
    const to = Math.min(samples.length, index + half + 1);
    let sum = 0;
    let low = Number.POSITIVE_INFINITY;
    let high = Number.NEGATIVE_INFINITY;
    for (let cursor = from; cursor < to; cursor += 1) {
      const value = samples[cursor]?.value ?? sample.value;
      sum += value;
      low = Math.min(low, value);
      high = Math.max(high, value);
    }
    const size = Math.max(1, to - from);
    return { t: sample.t, mean: sum / size, low, high };
  });
}

function bandPath(
  points: readonly RollingPoint[],
  xFor: (t: number) => number,
  yFor: (value: number) => number,
): string {
  if (points.length < 2) return "";
  const top = points.map(
    (point): Point => [xFor(point.t), yFor(point.high)],
  );
  const bottom = [...points]
    .reverse()
    .map((point): Point => [xFor(point.t), yFor(point.low)]);
  const shape = [...top, ...bottom];
  const first = shape[0];
  if (!first) return "";
  let path = `M${first[0].toFixed(2)} ${first[1].toFixed(2)}`;
  for (let index = 1; index < shape.length; index += 1) {
    const point = shape[index];
    if (!point) continue;
    path += ` L${point[0].toFixed(2)} ${point[1].toFixed(2)}`;
  }
  return `${path} Z`;
}

/**
 * A main line chart with a brush underneath. Drag the window to pan, drag either handle to zoom,
 * drag the empty track to start a new window, and double-click to reset. The line follows the
 * window one to one while pointing devices drag, and springs there when keys or a preset move it.
 */
export const BrushChart = forwardRef<HTMLElement, BrushChartProps>(
  function BrushChart(
    {
      data,
      label,
      unit = "",
      formatValue,
      formatTick,
      formatDate,
      annotations = [],
      range,
      defaultRange,
      onRangeChange,
      minSpan = 7 * DAY,
      height = 240,
      overviewHeight = 52,
      emptyLabel = "暂无数据",
      className,
    },
    ref,
  ) {
    const reduce = !!useReducedMotion();
    const clipId = `brush-clip-${useId().replace(/[:]/g, "")}`;
    const plotRef = useRef<HTMLDivElement>(null);
    const overviewRef = useRef<HTMLDivElement>(null);
    const dragRef = useRef<DragState | null>(null);
    const pressed = useRef(false);

    const samples = useMemo<Sample[]>(() => {
      const list: Sample[] = [];
      for (const datum of data) {
        const t = toEpoch(datum.date);
        if (Number.isFinite(t) && Number.isFinite(datum.value)) {
          list.push({ t, value: datum.value });
        }
      }
      return list.sort((a, b) => a.t - b.t);
    }, [data]);

    const count = samples.length;
    const firstT = samples[0]?.t ?? 0;
    const lastT = samples[count - 1]?.t ?? 1;
    const domainStart = Math.min(firstT, lastT);
    const domainEnd = Math.max(lastT, firstT + 1);
    const domainSpan = Math.max(1, domainEnd - domainStart);
    const spanFloor = Math.min(domainSpan, Math.max(1, minSpan));

    const initialRange = fitRange(
      defaultRange ?? [domainStart, domainEnd],
      domainStart,
      domainEnd,
      spanFloor,
    );
    const [internalRange, setInternalRange] = useState<[number, number]>(
      () => initialRange,
    );
    const [dragRange, setDragRange] = useState<[number, number] | null>(null);
    const [activeT, setActiveT] = useState<number | null>(null);
    const [liveMessage, setLiveMessage] = useState("");

    const controlledRange = range
      ? fitRange(range, domainStart, domainEnd, spanFloor)
      : null;
    const displayRange = dragRange ?? controlledRange ?? internalRange;
    const [rangeStart, rangeEnd] = fitRange(
      displayRange,
      domainStart,
      domainEnd,
      spanFloor,
    );
    const rangeSpan = Math.max(1, rangeEnd - rangeStart);

    const width = useElementWidth(plotRef, FALLBACK_WIDTH);
    const plotW = Math.max(10, width - PAD_LEFT - PAD_RIGHT);
    const plotH = Math.max(10, height - PAD_TOP - PAD_BOTTOM);
    const baseline = PAD_TOP + plotH;

    const xForT = (t: number) => PAD_LEFT + ((t - rangeStart) / rangeSpan) * plotW;
    const overviewX = (t: number) => PAD_LEFT + ((t - domainStart) / domainSpan) * plotW;

    const insideStart = lowerBound(samples, rangeStart);
    const insideEnd = lowerBound(samples, rangeEnd + 1);
    const inside = samples.slice(insideStart, insideEnd);

    let valueMin = 0;
    let valueMax = 0;
    for (const sample of inside) {
      valueMin = Math.min(valueMin, sample.value);
      valueMax = Math.max(valueMax, sample.value);
    }
    const paddedLow = Math.min(0, valueMin * 1.08);
    const paddedHigh = Math.max(0, valueMax * 1.08);
    const tickLow = paddedLow;
    const tickHigh = paddedHigh > paddedLow ? paddedHigh : paddedLow + 1;
    const tickCount = Math.max(2, Math.min(5, Math.round(plotH / 48)));
    const ticks = niceTicks(tickLow, tickHigh, tickCount);
    const yLow = Math.min(tickLow, ticks[0] ?? tickLow);
    const yHigh = Math.max(tickHigh, ticks[ticks.length - 1] ?? tickHigh);
    const yScale = linearScale([yLow, yHigh === yLow ? yLow + 1 : yHigh], [
      baseline,
      PAD_TOP,
    ]);

    const drawPoints =
      inside.length > 0
        ? samples.slice(
            Math.max(0, insideStart - 1),
            Math.min(count, insideEnd + 1),
          )
        : [];
    const rawPath = linePath(
      thinSamples(drawPoints, xForT).map(
        (sample): Point => [xForT(sample.t), yScale(sample.value)],
      ),
      "smooth",
    );

    const smooth = inside.length >= SMOOTH_MIN_POINTS;
    const stats = smooth ? rollingStats(inside) : [];
    const meanPath = linePath(
      thinSamples(
        stats.map((point) => ({ t: point.t, value: point.mean })),
        xForT,
      ).map((sample): Point => [xForT(sample.t), yScale(sample.value)]),
      "smooth",
    );
    const bandStride = Math.max(
      1,
      Math.ceil(stats.length / Math.max(2, Math.round(plotW))),
    );
    const bandStats = stats.filter(
      (_, index) => index % bandStride === 0 || index === stats.length - 1,
    );
    const band = bandPath(bandStats, xForT, yScale);

    const overviewFirst = samples[0]?.value ?? 0;
    let overviewLow = overviewFirst;
    let overviewHigh = overviewFirst;
    for (const sample of samples) {
      overviewLow = Math.min(overviewLow, sample.value);
      overviewHigh = Math.max(overviewHigh, sample.value);
    }
    const overviewSpan = Math.max(1, overviewHigh - overviewLow);
    const overviewPath = useMemo(() => {
      if (samples.length < 2 || plotW <= 0) return "";
      const x = (t: number) =>
        PAD_LEFT + ((t - domainStart) / domainSpan) * plotW;
      const y = (value: number) =>
        6 + (1 - (value - overviewLow) / overviewSpan) * (overviewHeight - 12);
      return linePath(
        thinSamples(samples, x).map(
          (sample): Point => [x(sample.t), y(sample.value)],
        ),
        "linear",
      );
    }, [
      samples,
      domainStart,
      domainSpan,
      overviewLow,
      overviewSpan,
      overviewHeight,
      plotW,
    ]);

    const multiYear =
      new Date(domainStart).getUTCFullYear() !==
      new Date(domainEnd).getUTCFullYear();
    const formatDay = (ms: number) =>
      formatDate ? formatDate(new Date(ms)) : defaultDayLabel(ms, multiYear);
    const formatPoint =
      formatValue ?? ((value: number) => formatNumber(value));
    const tickOf = formatTick ?? ((value: number) => formatCompact(value));

    const marks = annotations
      .map((annotation) => ({ annotation, t: toEpoch(annotation.date) }))
      .filter(
        (mark) =>
          Number.isFinite(mark.t) &&
          mark.t >= domainStart &&
          mark.t <= domainEnd,
      )
      .sort((a, b) => a.t - b.t);
    const windowMarks = marks.filter(
      (mark) => mark.t >= rangeStart && mark.t <= rangeEnd,
    );

    const activeIndex = activeT === null ? -1 : nearestIndex(inside, activeT);
    const activePoint = inside[activeIndex] ?? null;
    const activeAnnotation = activePoint
      ? marks.find(
          (mark) => Math.floor(mark.t / DAY) === Math.floor(activePoint.t / DAY),
        )?.annotation
      : undefined;

    const activeX = activePoint ? xForT(activePoint.t) : PAD_LEFT;
    const activeY = activePoint ? yScale(activePoint.value) : PAD_TOP + plotH / 2;
    const tooltipX = width > 240 ? clamp(activeX, 100, width - 100) : width / 2;
    const activeLabel = activePoint
      ? `${formatDay(activePoint.t)}：${formatPoint(activePoint.value)}${unit}${
          activeAnnotation ? `；注释 ${activeAnnotation.label}` : ""
        }`
      : `窗口 ${formatDay(rangeStart)} 至 ${formatDay(rangeEnd)}，${inside.length} 个数据点`;

    const startX = overviewX(rangeStart);
    const endX = overviewX(rangeEnd);
    const windowWidth = Math.max(0, endX - startX);
    const pressing = dragRange !== null;
    const settle = pressing || reduce ? { duration: 0 } : chartSpring.glide;
    const shapeTransition = pressing || reduce
      ? { duration: 0 }
      : chartSpring.morph;
    const revealTransition = reduce
      ? { duration: 0 }
      : {
          duration: motionTokens.duration.considered,
          ease: motionTokens.ease.enter,
        };
    const fadeTransition = reduce
      ? { duration: 0 }
      : { duration: motionTokens.duration.fast, ease: motionTokens.ease.inOut };

    const xTickCount = Math.max(2, Math.min(6, Math.floor(plotW / 84)));
    const xTicks = Array.from({ length: xTickCount }, (_, index) =>
      rangeStart + (rangeSpan * index) / (xTickCount - 1),
    );

    function commitRange(next: readonly [number, number], announce: boolean) {
      const fitted = fitRange(next, domainStart, domainEnd, spanFloor);
      if (range === undefined) setInternalRange(fitted);
      onRangeChange?.([fitted[0], fitted[1]]);
      if (announce) {
        setLiveMessage(
          `窗口 ${formatDay(fitted[0])} 至 ${formatDay(fitted[1])}`,
        );
      }
    }

    function resetRange() {
      commitRange(
        defaultRange ?? [domainStart, domainEnd],
        true,
      );
      setDragRange(null);
    }

    function panTo(amount: number) {
      const span = rangeEnd - rangeStart;
      const start = clamp(rangeStart + amount, domainStart, domainEnd - span);
      commitRange([start, start + span], true);
    }

    function zoomBy(factor: number) {
      const span = rangeEnd - rangeStart;
      const nextSpan = clamp(span * factor, spanFloor, domainSpan);
      const center = (rangeStart + rangeEnd) / 2;
      const start = clamp(
        center - nextSpan / 2,
        domainStart,
        domainEnd - nextSpan,
      );
      commitRange([start, start + nextSpan], true);
    }

    function timeAt(clientX: number): number {
      const rect = overviewRef.current?.getBoundingClientRect();
      if (!rect) return domainStart;
      const ratio = clamp((clientX - rect.left - PAD_LEFT) / plotW, 0, 1);
      return domainStart + ratio * domainSpan;
    }

    function onOverviewPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
      if (count < 2) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const target = event.target as Element | null;
      const partElement = target?.closest<HTMLElement>("[data-part]") ?? null;
      const part = partElement?.dataset.part;
      const kind: DragState["part"] =
        part === "window" || part === "start" || part === "end"
          ? part
          : "create";
      const t = timeAt(event.clientX);
      event.currentTarget.setPointerCapture(event.pointerId);
      dragRef.current = {
        part: kind,
        pointerId: event.pointerId,
        anchorT: t,
        grab: kind === "window" ? t - rangeStart : 0,
        origin: [rangeStart, rangeEnd],
        startClientX: event.clientX,
        moved: false,
      };
      partElement?.focus({ preventScroll: true });
      event.preventDefault();
    }

    function onOverviewPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      if (Math.abs(event.clientX - drag.startClientX) > 2) drag.moved = true;
      if (drag.part === "create" && !drag.moved) return;
      const t = timeAt(event.clientX);
      const [originStart, originEnd] = drag.origin;
      let next: [number, number];
      if (drag.part === "window") {
        const span = originEnd - originStart;
        const start = clamp(t - drag.grab, domainStart, domainEnd - span);
        next = [start, start + span];
      } else if (drag.part === "start") {
        next = [clamp(t, domainStart, originEnd - spanFloor), originEnd];
      } else if (drag.part === "end") {
        next = [originStart, clamp(t, originStart + spanFloor, domainEnd)];
      } else {
        let low = Math.min(drag.anchorT, t);
        let high = Math.max(drag.anchorT, t);
        if (high - low < spanFloor) {
          if (t >= drag.anchorT) high = low + spanFloor;
          else low = high - spanFloor;
        }
        low = clamp(
          low,
          domainStart,
          Math.max(domainStart, domainEnd - spanFloor),
        );
        high = clamp(high, low + spanFloor, domainEnd);
        next = [low, high];
      }
      const fitted = fitRange(next, domainStart, domainEnd, spanFloor);
      setDragRange(fitted);
      commitRange(fitted, false);
    }

    function onOverviewPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      dragRef.current = null;
      if (drag.part === "create" && !drag.moved) {
        const start = clamp(
          drag.anchorT - spanFloor / 2,
          domainStart,
          Math.max(domainStart, domainEnd - spanFloor),
        );
        commitRange([start, start + spanFloor], true);
      }
      setDragRange(null);
    }

    function onWindowKeyDown(event: KeyboardEvent<HTMLDivElement>) {
      const span = rangeEnd - rangeStart;
      const tenth = span / 10;
      const half = span / 2;
      let handled = true;
      switch (event.key) {
        case "ArrowLeft":
          panTo(event.shiftKey ? -half : -tenth);
          break;
        case "ArrowRight":
          panTo(event.shiftKey ? half : tenth);
          break;
        case "PageUp":
          panTo(-half);
          break;
        case "PageDown":
          panTo(half);
          break;
        case "Home":
          commitRange([domainStart, domainStart + span], true);
          break;
        case "End":
          commitRange([domainEnd - span, domainEnd], true);
          break;
        case "+":
        case "=":
          zoomBy(0.9);
          break;
        case "-":
        case "_":
          zoomBy(1.1);
          break;
        case "Escape":
        case "0":
          resetRange();
          break;
        default:
          handled = false;
      }
      if (handled) event.preventDefault();
    }

    function onHandleKeyDown(
      event: KeyboardEvent<HTMLDivElement>,
      side: "start" | "end",
    ) {
      const step = (event.shiftKey ? 10 : 1) * DAY;
      let handled = true;
      switch (event.key) {
        case "ArrowLeft":
        case "ArrowRight": {
          const direction = event.key === "ArrowLeft" ? -1 : 1;
          if (side === "start") {
            commitRange(
              [
                clamp(rangeStart + direction * step, domainStart, rangeEnd - spanFloor),
                rangeEnd,
              ],
              true,
            );
          } else {
            commitRange(
              [
                rangeStart,
                clamp(rangeEnd + direction * step, rangeStart + spanFloor, domainEnd),
              ],
              true,
            );
          }
          break;
        }
        case "Home":
          if (side === "start") commitRange([domainStart, rangeEnd], true);
          else commitRange([rangeStart, rangeStart + spanFloor], true);
          break;
        case "End":
          if (side === "start") commitRange([rangeEnd - spanFloor, rangeEnd], true);
          else commitRange([rangeStart, domainEnd], true);
          break;
        case "Escape":
        case "0":
          resetRange();
          break;
        default:
          handled = false;
      }
      if (handled) event.preventDefault();
    }

    function onMainKeyDown(event: KeyboardEvent<HTMLDivElement>) {
      if (inside.length === 0) return;
      const current =
        activeT === null ? inside.length - 1 : nearestIndex(inside, activeT);
      let next: number | null = null;
      if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
        next = Math.max(0, current - 1);
      } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
        next = Math.min(inside.length - 1, current + 1);
      } else if (event.key === "Home") {
        next = 0;
      } else if (event.key === "End") {
        next = inside.length - 1;
      } else if (event.key === "Escape") {
        event.preventDefault();
        setActiveT(null);
        return;
      }
      if (next === null) return;
      event.preventDefault();
      const point = inside[next];
      if (point) setActiveT(point.t);
    }

    function onMainPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
      if (inside.length === 0) return;
      if (event.pointerType !== "mouse" && !pressed.current) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const ratio = clamp((event.clientX - rect.left - PAD_LEFT) / plotW, 0, 1);
      const t = rangeStart + ratio * rangeSpan;
      const point = inside[nearestIndex(inside, t)];
      if (point) setActiveT(point.t);
    }

    return (
      <figure
        ref={ref}
        className={[styles.root, className].filter(Boolean).join(" ")}
        aria-label={label}
      >
        {count < 2 ? (
          <div
            className={styles.empty}
            style={{ minHeight: height + overviewHeight }}
          >
            {emptyLabel}
          </div>
        ) : (
          <>
            <div className={styles.canvas}>
              <div className={styles.main} ref={plotRef}>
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
                        transition={revealTransition}
                      />
                    </clipPath>
                  </defs>
                  {ticks.map((tick) => (
                    <motion.line
                      key={tick}
                      className={styles.gridLine}
                      x1={PAD_LEFT}
                      x2={PAD_LEFT + plotW}
                      y1={0}
                      y2={0}
                      initial={false}
                      animate={{ y1: yScale(tick), y2: yScale(tick) }}
                      transition={reduce ? { duration: 0 } : chartSpring.glide}
                    />
                  ))}
                  <line
                    className={styles.baseline}
                    x1={PAD_LEFT}
                    x2={PAD_LEFT + plotW}
                    y1={baseline}
                    y2={baseline}
                  />
                  {ticks.map((tick) => (
                    <motion.text
                      key={tick}
                      className={styles.axisLabel}
                      x={PAD_LEFT - 8}
                      textAnchor="end"
                      dominantBaseline="middle"
                      initial={false}
                      animate={{ y: yScale(tick) }}
                      transition={reduce ? { duration: 0 } : chartSpring.glide}
                    >
                      {tickOf(tick)}
                    </motion.text>
                  ))}
                  {xTicks.map((tick, index) => {
                    const anchor =
                      index === 0
                        ? "start"
                        : index === xTicks.length - 1
                          ? "end"
                          : "middle";
                    return (
                      <text
                        key={tick}
                        className={styles.xLabel}
                        x={xForT(tick)}
                        y={baseline + 16}
                        textAnchor={anchor}
                      >
                        {formatDay(tick)}
                      </text>
                    );
                  })}
                  <g clipPath={`url(#${clipId})`}>
                    <motion.path
                      className={styles.band}
                      initial={false}
                      animate={{ d: band, opacity: smooth ? 0.55 : 0 }}
                      transition={{
                        d: shapeTransition,
                        opacity: fadeTransition,
                      }}
                    />
                    <motion.path
                      className={styles.line}
                      initial={false}
                      animate={{ d: rawPath, opacity: smooth ? 0.3 : 1 }}
                      transition={{
                        d: shapeTransition,
                        opacity: fadeTransition,
                      }}
                    />
                    <motion.path
                      className={styles.meanLine}
                      initial={false}
                      animate={{ d: meanPath, opacity: smooth ? 1 : 0 }}
                      transition={{
                        d: shapeTransition,
                        opacity: fadeTransition,
                      }}
                    />
                    {windowMarks.map((mark, index) => {
                      const x = xForT(mark.t);
                      const anchor =
                        x < PAD_LEFT + 36
                          ? "start"
                          : x > PAD_LEFT + plotW - 36
                            ? "end"
                            : "middle";
                      return (
                        <g key={`${mark.t}-${index}`}>
                          <line
                            className={styles.annotationLine}
                            x1={x}
                            x2={x}
                            y1={PAD_TOP}
                            y2={baseline}
                          />
                          <circle
                            className={styles.annotationDot}
                            cx={x}
                            cy={PAD_TOP}
                            r={3}
                          />
                          <text
                            className={styles.annotationLabel}
                            x={x}
                            y={PAD_TOP + 15}
                            textAnchor={anchor}
                          >
                            {mark.annotation.label}
                          </text>
                        </g>
                      );
                    })}
                    {inside.length === 0 ? (
                      <text
                        className={styles.plotEmpty}
                        x={PAD_LEFT + plotW / 2}
                        y={PAD_TOP + plotH / 2}
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        {emptyLabel}
                      </text>
                    ) : null}
                    {activePoint ? (
                      <>
                        <motion.line
                          className={styles.crosshair}
                          x1={PAD_LEFT}
                          x2={PAD_LEFT}
                          y1={PAD_TOP}
                          y2={baseline}
                          initial={false}
                          animate={{ x1: activeX, x2: activeX }}
                          transition={
                            reduce ? { duration: 0 } : chartSpring.snappy
                          }
                        />
                        <motion.circle
                          className={styles.dot}
                          r={4}
                          initial={false}
                          animate={{ cx: activeX, cy: activeY }}
                          transition={
                            reduce ? { duration: 0 } : chartSpring.snappy
                          }
                        />
                      </>
                    ) : null}
                  </g>
                </svg>
                <div
                  className={styles.slider}
                  role="slider"
                  tabIndex={0}
                  aria-label={label}
                  aria-valuemin={0}
                  aria-valuemax={Math.max(0, inside.length - 1)}
                  aria-valuenow={Math.max(0, activeIndex)}
                  aria-valuetext={activeLabel}
                  onKeyDown={onMainKeyDown}
                  onPointerDown={(event) => {
                    pressed.current = true;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    onMainPointerMove(event);
                  }}
                  onPointerMove={onMainPointerMove}
                  onPointerUp={(event) => {
                    pressed.current = false;
                    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                      event.currentTarget.releasePointerCapture(event.pointerId);
                    }
                  }}
                  onPointerCancel={() => {
                    pressed.current = false;
                  }}
                  onPointerLeave={(event) => {
                    if (event.pointerType === "mouse" && !pressed.current) {
                      setActiveT(null);
                    }
                  }}
                  onFocus={() => {
                    if (activeT === null && inside.length > 0) {
                      const point = inside[inside.length - 1];
                      if (point) setActiveT(point.t);
                    }
                  }}
                />
              </div>
              <ChartTooltip
                visible={activePoint !== null}
                x={tooltipX}
                y={activeY}
                placement={activeY < 90 ? "bottom" : "top"}
              >
                {activePoint ? (
                  <span className={styles.tooltipBody}>
                    <span className={styles.tooltipHead}>
                      {formatDay(activePoint.t)}
                    </span>
                    <span className={styles.tooltipValue}>
                      {formatPoint(activePoint.value)}
                      {unit}
                    </span>
                    {activeAnnotation ? (
                      <span className={styles.tooltipNote}>
                        {activeAnnotation.label}
                      </span>
                    ) : null}
                  </span>
                ) : null}
              </ChartTooltip>
            </div>
            <div
              className={styles.overview}
              ref={overviewRef}
              style={{ height: overviewHeight }}
              onPointerDown={onOverviewPointerDown}
              onPointerMove={onOverviewPointerMove}
              onPointerUp={onOverviewPointerUp}
              onPointerCancel={onOverviewPointerUp}
              onDoubleClick={resetRange}
            >
              <svg
                className={styles.overviewSvg}
                width={width}
                height={overviewHeight}
                viewBox={`0 0 ${width} ${overviewHeight}`}
                aria-hidden="true"
              >
                <path className={styles.overviewLine} d={overviewPath} />
              </svg>
              <motion.div
                className={styles.window}
                data-part="window"
                role="slider"
                tabIndex={0}
                aria-label={`${label} 窗口`}
                aria-valuemin={domainStart}
                aria-valuemax={domainEnd - spanFloor}
                aria-valuenow={rangeStart}
                aria-valuetext={`${formatDay(rangeStart)} 至 ${formatDay(rangeEnd)}`}
                initial={false}
                animate={{ x: startX, width: windowWidth }}
                transition={settle}
                onKeyDown={onWindowKeyDown}
              />
              <motion.div
                className={styles.handle}
                data-part="start"
                role="slider"
                tabIndex={0}
                aria-label={`${label} 起点`}
                aria-valuemin={domainStart}
                aria-valuemax={rangeEnd - spanFloor}
                aria-valuenow={rangeStart}
                aria-valuetext={formatDay(rangeStart)}
                initial={false}
                animate={{ x: startX - HANDLE / 2 }}
                transition={settle}
                onKeyDown={(event) => onHandleKeyDown(event, "start")}
              >
                <span className={styles.grip} aria-hidden="true" />
              </motion.div>
              <motion.div
                className={styles.handle}
                data-part="end"
                role="slider"
                tabIndex={0}
                aria-label={`${label} 终点`}
                aria-valuemin={rangeStart + spanFloor}
                aria-valuemax={domainEnd}
                aria-valuenow={rangeEnd}
                aria-valuetext={formatDay(rangeEnd)}
                initial={false}
                animate={{ x: endX - HANDLE / 2 }}
                transition={settle}
                onKeyDown={(event) => onHandleKeyDown(event, "end")}
              >
                <span className={styles.grip} aria-hidden="true" />
              </motion.div>
            </div>
            <VisuallyHidden>
              <p>
                {label}：窗口 {formatDay(rangeStart)} 至 {formatDay(rangeEnd)}，
                共 {count} 个数据点，窗口内 {inside.length} 个。
              </p>
              <table>
                <caption>{label} 窗口内数据</caption>
                <thead>
                  <tr>
                    <th scope="col">日期</th>
                    <th scope="col">数值</th>
                  </tr>
                </thead>
                <tbody>
                  {inside.map((point, index) => (
                    <tr key={`${point.t}-${index}`}>
                      <th scope="row">{formatDay(point.t)}</th>
                      <td>
                        {formatPoint(point.value)}
                        {unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {windowMarks.length > 0 ? (
                <ul>
                  {windowMarks.map((mark, index) => (
                    <li key={`${mark.t}-${index}`}>
                      {formatDay(mark.t)}：{mark.annotation.label}
                      {mark.annotation.description
                        ? `，${mark.annotation.description}`
                        : ""}
                    </li>
                  ))}
                </ul>
              ) : null}
              <p aria-live="polite">{liveMessage}</p>
            </VisuallyHidden>
          </>
        )}
      </figure>
    );
  },
);
