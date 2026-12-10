"use client";

import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ChartTooltip,
  chartSpring,
  formatNumber,
  RollingNumber,
  seriesColor,
  useElementWidth,
  VisuallyHidden,
} from "../chart-primitives/chart-primitives";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./slope-chart.module.css";

export interface SlopeChartDatum {
  /** Stable identity, kept across updates. */
  key: string;
  /** Category name shown beside the start point. */
  label: string;
  start: number;
  end: number;
  /** Overrides the automatic series colour. */
  color?: string;
}

export interface SlopeChartProps {
  data: readonly SlopeChartDatum[];
  /** Accessible name for the whole figure. */
  label: string;
  /** Column title over the start points. */
  startLabel: string;
  /** Column title over the end points. */
  endLabel: string;
  /** Formats values in labels, the tooltip, and the table. */
  formatValue?: (value: number) => string;
  /** Formats the signed change; defaults to a signed number. */
  formatChange?: (change: number, item: SlopeChartDatum) => string;
  /** Plot height in pixels; defaults to 44 per row. */
  height?: number;
  /** Key kept prominent when nothing is active. */
  highlightKey?: string | null;
  /** Controlled active key. */
  activeKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  /** Shows the rank arrow and number. */
  ranks?: boolean;
  emptyLabel?: string;
  className?: string;
}

interface Item extends SlopeChartDatum {
  index: number;
}

const ROW_HEIGHT = 44;
const WIDTH_FALLBACK = 560;
const STAGGER = motionTokens.stagger.item;
const LABEL_GAP = 20;

/** Push overlapping labels apart while keeping them inside the plot. */
function declutter(ys: number[], gap: number, min: number, max: number): number[] {
  const order = ys.map((y, index) => ({ y, index })).sort((a, b) => a.y - b.y);
  let prev = Number.NEGATIVE_INFINITY;
  for (const item of order) {
    item.y = Math.max(item.y, prev + gap, min);
    prev = item.y;
  }
  let next = Number.POSITIVE_INFINITY;
  for (let i = order.length - 1; i >= 0; i -= 1) {
    const item = order[i];
    item.y = Math.min(item.y, next - gap, max);
    next = item.y;
  }
  const out = new Array<number>(ys.length);
  for (const item of order) out[item.index] = Math.max(min, Math.min(max, item.y));
  return out;
}

function truncate(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, Math.max(1, max - 1))}…` : text;
}

function rankGlyph(delta: number): string {
  if (delta > 0) return "↑";
  if (delta < 0) return "↓";
  return "→";
}

export const SlopeChart = forwardRef<HTMLElement, SlopeChartProps>(function SlopeChart(
  {
    data,
    label,
    startLabel,
    endLabel,
    formatValue,
    formatChange,
    height,
    highlightKey = null,
    activeKey,
    onActiveChange,
    ranks = true,
    emptyLabel = "暂无数据",
    className,
  },
  ref,
) {
  const reduce = !!useReducedMotion();
  const plotRef = useRef<HTMLDivElement>(null);
  const revealed = useRef(false);
  const pressed = useRef(false);

  const [internalActive, setInternalActive] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [live, setLive] = useState("");

  useEffect(() => {
    revealed.current = true;
  }, []);

  const items: Item[] = data
    .map((datum, index) => ({ ...datum, index }))
    .filter((datum) => Number.isFinite(datum.start) && Number.isFinite(datum.end));
  const plotHeight = height ?? ROW_HEIGHT * Math.max(1, items.length);
  const measured = useElementWidth(plotRef, WIDTH_FALLBACK);
  const width = Math.max(240, measured);

  const values = items.flatMap((item) => [item.start, item.end]);
  const lowRaw = values.length > 0 ? Math.min(...values) : 0;
  const highRaw = values.length > 0 ? Math.max(...values) : 1;
  const span = highRaw - lowRaw;
  const pad = span === 0 ? Math.max(1, Math.abs(lowRaw) * 0.1) : span * 0.08;
  const low = lowRaw - pad;
  const high = highRaw + pad;
  const padTop = 18;
  const padBottom = 18;
  const plotInner = Math.max(1, plotHeight - padTop - padBottom);
  const yOf = (value: number) => padTop + (1 - (value - low) / (high - low)) * plotInner;

  const compact = width < 440;
  const padX = 8;
  const rankW = ranks ? 26 : 0;
  const nameW = compact ? 56 : 92;
  const startValueW = compact ? 34 : 46;
  const endValueW = compact ? 40 : 50;
  const nameRight = padX + nameW;
  const startValueRight = nameRight + startValueW;
  const lineStartX = startValueRight + 8;
  const lineEndX = Math.max(lineStartX + 40, width - rankW - endValueW - padX);
  const endValueLeft = lineEndX + 6;
  const rankLeft = width - rankW - padX / 2;

  const yStart = items.map((item) => yOf(item.start));
  const yEnd = items.map((item) => yOf(item.end));
  const leftY = declutter(yStart, LABEL_GAP, padTop, plotHeight - padBottom);
  const rightY = declutter(yEnd, LABEL_GAP, padTop, plotHeight - padBottom);

  const endOrder = [...items].sort((a, b) => b.end - a.end);
  const startOrder = [...items].sort((a, b) => b.start - a.start);
  const endRank = new Map(endOrder.map((item, index) => [item.key, index + 1]));
  const startRank = new Map(startOrder.map((item, index) => [item.key, index + 1]));
  const highest = endOrder.length > 0 ? endOrder[0] : null;

  const fmt = formatValue ?? ((value: number) => formatNumber(value, "en-US"));
  const fmtChange =
    formatChange ??
    ((change: number) => {
      const sign = change > 0 ? "+" : change < 0 ? "-" : "";
      return `${sign}${formatNumber(Math.abs(change), "en-US")}`;
    });

  const active = activeKey !== undefined ? activeKey : internalActive;
  const previewKey = hovered ?? active;
  const emphasized = previewKey ?? highlightKey;
  const previewIndex = previewKey ? items.findIndex((item) => item.key === previewKey) : -1;
  const previewItem = previewIndex >= 0 ? items[previewIndex] : null;
  const activeIndex = items.findIndex((item) => item.key === active);

  const rankDelta = (item: Item) => (startRank.get(item.key) ?? 0) - (endRank.get(item.key) ?? 0);

  const describe = (item: Item) => {
    const end = endRank.get(item.key) ?? 0;
    const from = startRank.get(item.key) ?? 0;
    const change = item.end - item.start;
    const moved = from === end ? "名次未变" : `名次由 ${from} 变为 ${end}`;
    return `${item.label}，${startLabel} ${fmt(item.start)}，${endLabel} ${fmt(item.end)}，变化 ${fmtChange(change, item)}，${moved}`;
  };

  const setActive = (key: string | null) => {
    if (activeKey === undefined) setInternalActive(key);
    onActiveChange?.(key);
    if (key) {
      const item = items.find((entry) => entry.key === key);
      if (item) setLive(describe(item));
    } else {
      setLive("");
    }
  };

  const moveActive = (delta: number, edge: "first" | "last" | null) => {
    if (items.length === 0) return;
    if (edge === "first") {
      setActive(items[0].key);
      return;
    }
    if (edge === "last") {
      setActive(items[items.length - 1].key);
      return;
    }
    const base = activeIndex === -1 ? (delta > 0 ? -1 : 0) : activeIndex;
    const next = (base + delta + items.length) % items.length;
    setActive(items[next].key);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        event.preventDefault();
        moveActive(1, null);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        event.preventDefault();
        moveActive(-1, null);
        break;
      case "Home":
        event.preventDefault();
        moveActive(0, "first");
        break;
      case "End":
        event.preventDefault();
        moveActive(0, "last");
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (!active && highest) setActive(highest.key);
        break;
      case "Escape":
        event.preventDefault();
        setActive(null);
        setHovered(null);
        break;
      default:
        break;
    }
  };

  const previewAt = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0 || items.length === 0) return;
    const px = ((event.clientX - rect.left) / rect.width) * width;
    const py = ((event.clientY - rect.top) / rect.height) * plotHeight;
    if (px < lineStartX - 10 || px > lineEndX + 10) {
      setHovered(null);
      return;
    }
    const t = Math.max(0, Math.min(1, (px - lineStartX) / (lineEndX - lineStartX)));
    let best: string | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    items.forEach((item, index) => {
      const lineY = yStart[index] + (yEnd[index] - yStart[index]) * t;
      const distance = Math.abs(py - lineY);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = item.key;
      }
    });
    setHovered(best);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pressed.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    previewAt(event);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    pressed.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const rootClass = className ? `${styles.root} ${className}` : styles.root;
  const showRank = ranks && items.length > 0;
  const ariaInstruction = `${label}，${startLabel}与${endLabel}对比，可用方向键浏览，Esc 取消选择`;

  return (
    <figure ref={ref} className={rootClass} aria-label={label}>
      {items.length === 0 ? (
        <div className={styles.empty}>{emptyLabel}</div>
      ) : (
        <>
          <div className={styles.headers} aria-hidden="true">
            <span>{startLabel}</span>
            <span>{endLabel}</span>
          </div>
          <div
            ref={plotRef}
            className={styles.plot}
            style={{ height: plotHeight }}
            tabIndex={0}
            role="group"
            aria-roledescription="斜率图"
            aria-label={ariaInstruction}
            onKeyDown={onKeyDown}
            onFocus={() => {
              if (!active && highest) setActive(highest.key);
            }}
            onPointerMove={(event) => {
              if (event.pointerType === "mouse" || pressed.current) previewAt(event);
            }}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={() => {
              if (!pressed.current) setHovered(null);
            }}
          >
            <svg
              className={styles.svg}
              width={width}
              height={plotHeight}
              viewBox={`0 0 ${width} ${plotHeight}`}
              aria-hidden="true"
              focusable="false"
            >
              <g>
                {items.map((item, index) => {
                  const on = emphasized === item.key;
                  const dim = emphasized !== null && !on;
                  const color = seriesColor(item.index, item.color);
                  const delay = revealed.current ? 0 : index * STAGGER;
                  const transition = reduce
                    ? { duration: 0 }
                    : { ...chartSpring.morph, delay };
                  return (
                    <g key={item.key} style={{ "--line": color } as CSSProperties}>
                      <line
                        className={styles.leader}
                        x1={startValueRight}
                        y1={leftY[index]}
                        x2={lineStartX}
                        y2={yStart[index]}
                      />
                      <line
                        className={styles.leader}
                        x1={lineEndX}
                        y1={yEnd[index]}
                        x2={endValueLeft}
                        y2={rightY[index]}
                      />
                      <motion.line
                        className={styles.line}
                        data-active={on ? "true" : undefined}
                        x1={lineStartX}
                        initial={
                          reduce
                            ? false
                            : { x2: lineStartX, y1: yStart[index], y2: yStart[index], opacity: 0 }
                        }
                        animate={{ x2: lineEndX, y1: yStart[index], y2: yEnd[index], opacity: dim ? 0.28 : 1 }}
                        transition={transition}
                      />
                      <motion.circle
                        className={styles.dot}
                        cx={lineStartX}
                        initial={reduce ? false : { cy: yStart[index], opacity: 0 }}
                        animate={{ cy: yStart[index], opacity: dim ? 0.28 : 1 }}
                        transition={transition}
                        r={on ? 4 : 3}
                      />
                      <motion.circle
                        className={styles.dot}
                        cx={lineEndX}
                        initial={reduce ? false : { cy: yEnd[index], opacity: 0 }}
                        animate={{ cy: yEnd[index], opacity: dim ? 0.28 : 1 }}
                        transition={transition}
                        r={on ? 4 : 3}
                      />
                    </g>
                  );
                })}
              </g>
            </svg>
            <div className={styles.labels} aria-hidden="true">
              {items.map((item, index) => {
                const on = emphasized === item.key;
                return (
                  <div key={item.key} className={styles.labelRow} data-active={on ? "true" : undefined}>
                    <span
                      className={styles.name}
                      style={{ width: nameRight, top: leftY[index] }}
                      title={item.label}
                    >
                      {truncate(item.label, compact ? 7 : 12)}
                    </span>
                    <span
                      className={styles.startValue}
                      style={{ left: nameRight, width: startValueW, top: leftY[index] }}
                    >
                      {fmt(item.start)}
                    </span>
                    <span
                      className={styles.endValue}
                      style={{ left: endValueLeft, width: Math.max(0, rankLeft - endValueLeft - 4), top: rightY[index] }}
                    >
                      {fmt(item.end)}
                    </span>
                    {showRank ? (
                      <span
                        className={styles.rank}
                        style={{ left: rankLeft, top: rightY[index] }}
                        data-dir={rankDelta(item) > 0 ? "up" : rankDelta(item) < 0 ? "down" : "flat"}
                      >
                        <span className={styles.rankGlyph} aria-hidden="true">{rankGlyph(rankDelta(item))}</span>
                        <RollingNumber value={endRank.get(item.key) ?? 0} />
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <ChartTooltip
              x={lineEndX}
              y={previewIndex >= 0 ? yEnd[previewIndex] : 0}
              visible={previewItem !== null}
              placement={previewIndex >= 0 && yEnd[previewIndex] < plotHeight / 2 ? "bottom" : "top"}
            >
              {previewItem ? (
                <div className={styles.tip}>
                  <span className={styles.tipName}>{previewItem.label}</span>
                  <span className={styles.tipRow}>
                    <span>{startLabel}</span>
                    <span>{fmt(previewItem.start)}</span>
                  </span>
                  <span className={styles.tipRow}>
                    <span>{endLabel}</span>
                    <span>{fmt(previewItem.end)}</span>
                  </span>
                  <span
                    className={styles.tipChange}
                    data-dir={
                      previewItem.end > previewItem.start
                        ? "up"
                        : previewItem.end < previewItem.start
                          ? "down"
                          : "flat"
                    }
                  >
                    {fmtChange(previewItem.end - previewItem.start, previewItem)}
                  </span>
                </div>
              ) : null}
            </ChartTooltip>
          </div>
        </>
      )}
      <VisuallyHidden>
        <p>{`${label}，共 ${items.length} 项。`}</p>
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">名称</th>
              <th scope="col">{startLabel}</th>
              <th scope="col">{endLabel}</th>
              <th scope="col">变化值</th>
              {showRank ? <th scope="col">名次</th> : null}
            </tr>
          </thead>
          <tbody>
            {endOrder.map((item) => (
              <tr key={item.key}>
                <th scope="row">{item.label}</th>
                <td>{fmt(item.start)}</td>
                <td>{fmt(item.end)}</td>
                <td>{fmtChange(item.end - item.start, item)}</td>
                {showRank ? <td>{`${rankGlyph(rankDelta(item))} ${endRank.get(item.key) ?? 0}`}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </VisuallyHidden>
      <VisuallyHidden>
        <p aria-live="polite" aria-atomic="true">
          {live}
        </p>
      </VisuallyHidden>
    </figure>
  );
});