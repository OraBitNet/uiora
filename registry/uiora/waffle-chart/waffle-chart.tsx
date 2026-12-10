"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { motion, useAnimationControls, useReducedMotion } from "motion/react";
import {
  ChartTooltip,
  RollingNumber,
  VisuallyHidden,
  chartSpring,
  formatNumber,
  formatShare,
  seriesColor,
  useElementWidth,
} from "../chart-primitives/chart-primitives";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./waffle-chart.module.css";

export interface WaffleCategory {
  /** Stable identity, matched across updates. */
  key: string;
  label: string;
  value: number;
  color?: string;
}

/** Use a waffle chart to show how a whole splits into a few categories when every unit should read as one cell. */
export interface WaffleChartProps {
  data: readonly WaffleCategory[];
  label: string;
  unit?: string;
  formatValue?: (value: number) => string;
  rows?: number;
  columns?: number;
  /** The category drawn in the accent tone. Defaults to the first category. */
  accentKey?: string;
  activeKey?: string | null;
  defaultActiveKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  legend?: boolean;
  decimals?: number;
  emptyLabel?: string;
  className?: string;
}

interface Cell {
  fill: number;
  row: number;
  col: number;
  categoryIndex: number;
  color: string;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const toCount = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0);

/** Largest-remainder split, so rounding never invents or loses a cell. */
function allocateCells(values: number[], cellCount: number): number[] {
  const total = values.reduce((sum, value) => sum + value, 0);
  if (total <= 0 || cellCount <= 0) return values.map(() => 0);
  const exact = values.map((value) => (value / total) * cellCount);
  const counts = exact.map((value) => Math.floor(value));
  const rest = cellCount - counts.reduce((sum, count) => sum + count, 0);
  exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index)
    .slice(0, rest)
    .forEach(({ index }) => {
      counts[index] += 1;
    });
  return counts;
}

interface WaffleCellProps {
  row: number;
  col: number;
  rows: number;
  columns: number;
  color: string;
  delay: number;
  categoryKey: string;
  reduce: boolean;
  live: boolean;
  pinned: boolean;
}

function WaffleCell({
  row,
  col,
  rows,
  columns,
  color,
  delay,
  categoryKey,
  reduce,
  live,
  pinned,
}: WaffleCellProps) {
  const controls = useAnimationControls();
  const previous = useRef(categoryKey);

  useEffect(() => {
    if (reduce) {
      controls.set({ opacity: 1, scale: 1 });
      return;
    }
    controls.start({
      opacity: 1,
      scale: 1,
      transition: { ...chartSpring.glide, delay },
    });
  }, [controls, delay, reduce]);

  useEffect(() => {
    if (previous.current === categoryKey) return;
    previous.current = categoryKey;
    if (reduce) {
      controls.set({ scale: 1 });
      return;
    }
    controls.start({ scale: [0.86, 1], transition: chartSpring.snappy });
  }, [categoryKey, controls, reduce]);

  return (
    <span
      className={styles.cell}
      style={{
        left: `${(col / columns) * 100}%`,
        top: `${(row / rows) * 100}%`,
        width: `${100 / columns}%`,
        height: `${100 / rows}%`,
      }}
      data-live={live ? "" : undefined}
      data-pinned={pinned ? "" : undefined}
      aria-hidden="true"
    >
      <motion.span
        className={styles.fill}
        style={
          {
            background: color,
            "--cell-delay": `${delay}s`,
          } as CSSProperties
        }
        initial={reduce ? false : { opacity: 0, scale: 0.35 }}
        animate={controls}
      />
    </span>
  );
}

export const WaffleChart = forwardRef<HTMLElement, WaffleChartProps>(
  function WaffleChart(
    {
      data,
      label,
      unit = "",
      formatValue,
      rows = 10,
      columns = 10,
      accentKey,
      activeKey,
      defaultActiveKey = null,
      onActiveChange,
      legend = true,
      decimals = 0,
      emptyLabel = "暂无数据",
      className,
    },
    forwardedRef,
  ) {
    const reduce = !!useReducedMotion();
    const instructionsId = useId();
    const frameRef = useRef<HTMLDivElement>(null);
    const bodyRef = useRef<HTMLDivElement>(null);
    const gridNodeRef = useRef<HTMLDivElement>(null);
    const width = useElementWidth(frameRef, 300);
    const bodyWidth = useElementWidth(bodyRef, 320);
    const wide = bodyWidth >= 420;

    const [internalActive, setInternalActive] = useState<string | null>(defaultActiveKey);
    const resolvedActive = activeKey !== undefined ? activeKey : internalActive;
    const [cursor, setCursor] = useState<{ row: number; col: number } | null>(null);

    const rowsSafe = Math.max(1, Math.round(rows));
    const columnsSafe = Math.max(1, Math.round(columns));
    const cellCount = rowsSafe * columnsSafe;
    const values = data.map((item) => toCount(item.value));
    const total = values.reduce((sum, value) => sum + value, 0);
    const counts = allocateCells(values, cellCount);
    const accent = accentKey ?? data[0]?.key;
    const colors = data.map(
      (item, index) =>
        item.color ?? (item.key === accent ? "var(--accent)" : seriesColor(index)),
    );

    const cells: Cell[] = [];
    data.forEach((_, index) => {
      for (let step = 0; step < counts[index]; step += 1) {
        const fill = cells.length;
        cells.push({
          fill,
          row: rowsSafe - 1 - (fill % rowsSafe),
          col: Math.floor(fill / rowsSafe),
          categoryIndex: index,
          color: colors[index],
        });
      }
    });

    const starts: number[] = [];
    let running = 0;
    for (const count of counts) {
      starts.push(running);
      running += count;
    }

    const activeIndex = data.findIndex((item) => item.key === resolvedActive);
    const fillAt = (point: { row: number; col: number }) =>
      point.col * rowsSafe + (rowsSafe - 1 - point.row);
    const cursorCell = cursor ? cells[fillAt(cursor)] : undefined;
    const pinnedCell =
      activeIndex >= 0 && counts[activeIndex] > 0 ? cells[starts[activeIndex]] : undefined;
    const liveCell = cursorCell ?? pinnedCell;

    const valueText = (index: number) =>
      formatValue
        ? formatValue(data[index].value)
        : `${formatNumber(data[index].value)}${unit ? ` ${unit}` : ""}`;
    const shareOf = (index: number) => (total > 0 ? values[index] / total : 0);
    const shareText = (index: number) => formatShare(shareOf(index), "en-US", decimals);

    const categoryIndex = liveCell?.categoryIndex ?? -1;
    const announcement =
      categoryIndex >= 0
        ? `${data[categoryIndex].label}，${valueText(categoryIndex)}，${shareText(categoryIndex)}`
        : "";

    const toggleActive = (key: string) => {
      const next = resolvedActive === key ? null : key;
      if (activeKey === undefined) setInternalActive(next);
      onActiveChange?.(next);
    };

    const pointFromPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
      const node = gridNodeRef.current;
      if (!node) return null;
      const rect = node.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return {
        row: clamp(
          Math.floor(((event.clientY - rect.top) / rect.height) * rowsSafe),
          0,
          rowsSafe - 1,
        ),
        col: clamp(
          Math.floor(((event.clientX - rect.left) / rect.width) * columnsSafe),
          0,
          columnsSafe - 1,
        ),
      };
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      const current = cursor ?? { row: rowsSafe - 1, col: 0 };
      const currentFill = fillAt(current);
      const currentCategory =
        cursorCell?.categoryIndex ?? Math.max(activeIndex, 0);
      let nextFill: number | null = null;

      if (event.key === "ArrowLeft") nextFill = currentFill - rowsSafe;
      else if (event.key === "ArrowRight") nextFill = currentFill + rowsSafe;
      else if (event.key === "ArrowUp") nextFill = currentFill + 1;
      else if (event.key === "ArrowDown") nextFill = currentFill - 1;
      else if (event.key === "PageUp") nextFill = starts[Math.max(0, currentCategory - 1)];
      else if (event.key === "PageDown")
        nextFill = starts[Math.min(data.length - 1, currentCategory + 1)];
      else if (event.key === "Home") nextFill = 0;
      else if (event.key === "End") nextFill = cellCount - 1;
      else if (event.key === "Escape") {
        event.preventDefault();
        setCursor(null);
        if (activeKey === undefined) setInternalActive(null);
        onActiveChange?.(null);
        return;
      }

      if (nextFill === null) return;
      event.preventDefault();
      const fill = clamp(nextFill, 0, cellCount - 1);
      setCursor({ row: rowsSafe - 1 - (fill % rowsSafe), col: Math.floor(fill / rowsSafe) });
    };

    const cellWidth = width / columnsSafe;
    const cellHeight = width / rowsSafe;
    const tooltipX = liveCell ? (liveCell.col + 0.5) * cellWidth : 0;
    const tooltipY = liveCell ? (liveCell.row + 0.5) * cellHeight : 0;

    return (
      <figure
        ref={forwardedRef}
        className={`${styles.waffle}${className ? ` ${className}` : ""}`}
        aria-label={label}
      >
        {total > 0 ? (
          <div className={styles.body} data-wide={wide ? "" : undefined} ref={bodyRef}>
            <div className={styles.gridFrame} ref={frameRef}>
              <div
                ref={gridNodeRef}
                className={styles.grid}
                role="group"
                aria-roledescription="华夫图"
                aria-label={`${label} 网格`}
                aria-describedby={instructionsId}
                tabIndex={0}
                onKeyDown={handleKeyDown}
                onFocus={() =>
                  setCursor(
                    (current) =>
                      current ??
                      (activeIndex >= 0
                        ? {
                            row: rowsSafe - 1 - (starts[activeIndex] % rowsSafe),
                            col: Math.floor(starts[activeIndex] / rowsSafe),
                          }
                        : { row: rowsSafe - 1, col: 0 }),
                  )
                }
                onBlur={() => setCursor(null)}
                onPointerMove={(event) => {
                  const point = pointFromPointer(event);
                  if (!point) return;
                  setCursor((current) =>
                    current && current.row === point.row && current.col === point.col
                      ? current
                      : point,
                  );
                }}
                onPointerLeave={() => setCursor(null)}
              >
                {cells.map((cell) => (
                  <WaffleCell
                    key={cell.fill}
                    row={cell.row}
                    col={cell.col}
                    rows={rowsSafe}
                    columns={columnsSafe}
                    color={cell.color}
                    delay={Math.min(cell.fill * motionTokens.stagger.item, 0.32)}
                    categoryKey={data[cell.categoryIndex].key}
                    reduce={reduce}
                    live={liveCell === cell}
                    pinned={activeIndex >= 0 && cell.categoryIndex === activeIndex}
                  />
                ))}
              </div>
              <ChartTooltip
                x={tooltipX}
                y={tooltipY}
                visible={!!liveCell}
                placement={liveCell && liveCell.row === 0 ? "bottom" : "top"}
              >
                {liveCell ? (
                  <>
                    <span className={styles.tipHead}>
                      <span
                        className={styles.tipSwatch}
                        style={{ background: liveCell.color }}
                      />
                      {data[liveCell.categoryIndex].label}
                    </span>
                    <span className={styles.tipRow}>
                      <span>{valueText(liveCell.categoryIndex)}</span>
                      <span className={styles.tipShare}>
                        {shareText(liveCell.categoryIndex)}
                      </span>
                    </span>
                  </>
                ) : null}
              </ChartTooltip>
            </div>
            {legend ? (
              <ul className={styles.legend}>
                {data.map((item, index) => (
                  <li key={item.key}>
                    <button
                      type="button"
                      className={styles.legendButton}
                      aria-pressed={resolvedActive === item.key}
                      onClick={() => toggleActive(item.key)}
                    >
                      <span
                        className={styles.swatch}
                        style={{ background: colors[index] }}
                        aria-hidden="true"
                      />
                      <span className={styles.legendLabel}>{item.label}</span>
                      <span className={styles.legendShare} aria-hidden="true">
                        <RollingNumber
                          value={shareOf(index)}
                          format={{ style: "percent", maximumFractionDigits: decimals }}
                        />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : (
          <p className={styles.empty}>{emptyLabel}</p>
        )}
        <VisuallyHidden>
          <p id={instructionsId}>
            华夫图网格。使用方向键逐格移动，PageUp 与 PageDown 跳到上一分类或下一分类的首格，Home 与 End 跳到首格或末格，Escape 清除。
          </p>
          <p>{`${label}：共 ${cellCount} 格，${data.length} 个分类。`}</p>
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">分类</th>
                <th scope="col">数值</th>
                <th scope="col">占比</th>
                <th scope="col">格子数</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item, index) => (
                <tr key={item.key}>
                  <th scope="row">{item.label}</th>
                  <td>{valueText(index)}</td>
                  <td>{shareText(index)}</td>
                  <td>{counts[index]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </VisuallyHidden>
        <VisuallyHidden>
          <div role="status" aria-live="polite">
            {announcement}
          </div>
        </VisuallyHidden>
      </figure>
    );
  },
);