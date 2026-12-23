"use client";

import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ChartTooltip,
  formatNumber,
  linearScale,
  niceTicks,
  seriesColor,
  useElementWidth,
} from "../chart-primitives/chart-primitives";
import { cx } from "../lib/cx";
import styles from "./beeswarm.module.css";

export interface BeeswarmItem {
  /** Stable identity so a dot can flow to its new place across data changes. */
  id: string;
  label: string;
  category: string;
  values: Record<string, number>;
  groups?: Record<string, string>;
}

export interface BeeswarmMetric {
  key: string;
  label: string;
  scale?: "linear" | "log";
  format?: (value: number) => string;
  formatTick?: (value: number) => string;
}

export interface BeeswarmCategory {
  key: string;
  label: string;
  color?: string;
}

export interface BeeswarmProps {
  data: BeeswarmItem[];
  metrics: BeeswarmMetric[];
  metric: string;
  categories: BeeswarmCategory[];
  groupBy?: string | null;
  groupOrder?: Record<string, string[]>;
  /** Names the chart for assistive technology. */
  label: string;
  brush?: [number, number] | null;
  defaultBrush?: [number, number] | null;
  onBrushChange?: (range: [number, number] | null, selected: BeeswarmItem[]) => void;
  hiddenCategories?: string[];
  defaultHiddenCategories?: string[];
  onHiddenCategoriesChange?: (hidden: string[]) => void;
  summarize?: (items: BeeswarmItem[], brushed: boolean) => string;
  height?: number;
  emptyLabel?: string;
  ref?: Ref<HTMLElement>;
  className?: string;
}

export interface BeeswarmPosition {
  id: string;
  x: number;
  y: number;
  row: string;
}

const DOT_RADIUS = 4.15;
const DOT_STEP = 8.7;

export function layoutBeeswarm(
  items: readonly BeeswarmItem[],
  metric: BeeswarmMetric,
  groupBy: string | null,
  groupOrder: Record<string, string[]> | undefined,
  width: number,
  height: number,
): { positions: BeeswarmPosition[]; min: number; max: number; rows: string[] } {
  const values = items
    .map((item) => item.values[metric.key])
    .filter((value): value is number => Number.isFinite(value));
  const positive = values.filter((value) => value > 0);
  const source =
    metric.scale === "log" && positive.length > 0 ? positive : values;
  const min = source.length ? Math.min(...source) : 0;
  const max = source.length ? Math.max(...source) : 1;

  const appearances: string[] = [];
  if (groupBy) {
    for (const item of items) {
      const value = item.groups?.[groupBy] ?? "Other";
      if (!appearances.includes(value)) appearances.push(value);
    }
  }
  const ordered = groupOrder?.[groupBy ?? ""] ?? [];
  const rows = groupBy
    ? [
        ...ordered.filter((row) => appearances.includes(row)),
        ...appearances.filter((row) => !ordered.includes(row)),
      ]
    : ["all"];
  const rowCount = Math.max(1, rows.length);
  const rowHeight = height / rowCount;
  const positions: BeeswarmPosition[] = [];

  const scaleValue = (value: number) => {
    if (metric.scale === "log") {
      const low = Math.log(Math.max(min, Number.MIN_VALUE));
      const high = Math.log(Math.max(max, min * 1.0001));
      const safe = Math.log(Math.max(value, min, Number.MIN_VALUE));
      return linearScale([low, high], [0, Math.max(1, width)])(safe);
    }
    return linearScale([min, max], [0, Math.max(1, width)])(value);
  };

  for (const row of rows) {
    const members = items
      .filter(
        (item) =>
          !groupBy || (item.groups?.[groupBy] ?? "Other") === row,
      )
      .filter((item) => {
        const value = item.values[metric.key];
        return (
          Number.isFinite(value) &&
          (metric.scale !== "log" || (value ?? 0) > 0)
        );
      })
      .map((item) => ({
        item,
        x: scaleValue(item.values[metric.key] ?? min),
      }))
      .sort((a, b) => a.x - b.x || a.item.id.localeCompare(b.item.id));

    const placed: BeeswarmPosition[] = [];
    const center = (rows.indexOf(row) + 0.5) * rowHeight;
    for (const point of members) {
      let chosen = center;
      for (let rank = 0; rank < 60; rank += 1) {
        const offset =
          rank === 0 ? 0 : (rank % 2 === 1 ? 1 : -1) * Math.ceil(rank / 2);
        const candidate = center + offset * DOT_STEP;
        const inside =
          candidate - DOT_RADIUS >= rows.indexOf(row) * rowHeight &&
          candidate + DOT_RADIUS <=
            (rows.indexOf(row) + 1) * rowHeight;
        if (!inside) continue;
        const collides = placed.some(
          (position) =>
            (position.x - point.x) ** 2 + (position.y - candidate) ** 2 <
            (DOT_RADIUS * 2 + 0.8) ** 2,
        );
        if (!collides) {
          chosen = candidate;
          break;
        }
      }
      const position = {
        id: point.item.id,
        x: point.x,
        y: chosen,
        row,
      };
      placed.push(position);
      positions.push(position);
    }
  }

  return { positions, min, max, rows };
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function Beeswarm({
  data,
  metrics,
  metric,
  categories,
  groupBy = null,
  groupOrder,
  label,
  brush,
  defaultBrush = null,
  onBrushChange,
  hiddenCategories,
  defaultHiddenCategories = [],
  onHiddenCategoriesChange,
  summarize,
  height = 340,
  emptyLabel = "Nothing to show",
  ref,
  className,
}: BeeswarmProps) {
  const figure = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => figure.current as HTMLElement);
  const reduced = !!useReducedMotion();
  const measured = useElementWidth(frame, 680);
  const metricDefinition =
    metrics.find((candidate) => candidate.key === metric) ?? metrics[0];

  const [ownHidden, setOwnHidden] = useState(defaultHiddenCategories);
  const hidden = hiddenCategories ?? ownHidden;
  const [ownBrush, setOwnBrush] = useState<[number, number] | null>(
    defaultBrush,
  );
  const currentBrush = brush === undefined ? ownBrush : brush;
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const dragStart = useRef<number | null>(null);

  const toggleCategory = (key: string) => {
    const next = hidden.includes(key)
      ? hidden.filter((item) => item !== key)
      : [...hidden, key];
    if (hiddenCategories === undefined) setOwnHidden(next);
    onHiddenCategoriesChange?.(next);
  };

  const shownData = data.filter((item) => !hidden.includes(item.category));
  const left = groupBy ? 112 : 18;
  const right = 14;
  const top = 18;
  const bottom = 34;
  const plotWidth = Math.max(120, measured - left - right);
  const plotHeight = Math.max(100, height - top - bottom);
  const layout = useMemo(
    () =>
      metricDefinition
        ? layoutBeeswarm(
            shownData,
            metricDefinition,
            groupBy,
            groupOrder,
            plotWidth,
            plotHeight,
          )
        : { positions: [], min: 0, max: 1, rows: ["all"] },
    [groupBy, groupOrder, metricDefinition, plotHeight, plotWidth, shownData],
  );

  const setBrush = (
    range: [number, number] | null,
    items = data.filter((item) => {
      const value = item.values[metric] ?? 0;
      return (
        !hidden.includes(item.category) &&
        (!range ||
          (Math.min(...range) <= value && value <= Math.max(...range)))
      );
    }),
  ) => {
    if (brush === undefined) setOwnBrush(range);
    onBrushChange?.(range, items);
  };

  useEffect(() => {
    if (currentBrush !== null) setBrush(null, shownData);
  }, [metric]); // eslint-disable-line react-hooks/exhaustive-deps

  const inverse = (clientX: number) => {
    const bounds = frame.current?.getBoundingClientRect();
    if (!bounds) return layout.min;
    const ratio = clamp((clientX - bounds.left - left) / plotWidth, 0, 1);
    if (metricDefinition?.scale === "log") {
      const low = Math.log(Math.max(layout.min, Number.MIN_VALUE));
      const high = Math.log(Math.max(layout.max, layout.min * 1.0001));
      return Math.exp(low + ratio * (high - low));
    }
    return layout.min + ratio * (layout.max - layout.min);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (shownData.length === 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragStart.current = inverse(event.clientX);
    setBrush([dragStart.current, dragStart.current], []);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const itemId = (event.target as Element | null)?.closest<SVGCircleElement>(
      "[data-bee-id]",
    )?.dataset.beeId;
    setHoverId(itemId ?? null);
    if (dragStart.current === null) return;
    const next = inverse(event.clientX);
    const range: [number, number] = [
      Math.min(dragStart.current, next),
      Math.max(dragStart.current, next),
    ];
    setBrush(range);
  };

  const onPointerUp = () => {
    dragStart.current = null;
  };

  const ordered = [...shownData].sort(
    (a, b) =>
      (a.values[metric] ?? 0) - (b.values[metric] ?? 0) ||
      a.id.localeCompare(b.id),
  );
  const activeIndex = Math.max(
    0,
    ordered.findIndex((item) => item.id === activeId),
  );

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (ordered.length === 0) return;
    const item = ordered[activeIndex] ?? ordered[0];
    if (!item) return;
    const value = item.values[metric] ?? layout.min;
    const span = layout.max - layout.min || 1;
    if (event.key === "Escape") {
      event.preventDefault();
      setBrush(null, shownData);
      setActiveId(null);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      setActiveId(ordered[0]?.id ?? null);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      setActiveId(ordered[ordered.length - 1]?.id ?? null);
      return;
    }
    const direction =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;
    if (!direction) return;
    event.preventDefault();
    if (event.shiftKey) {
      const step = span * 0.06;
      const low = currentBrush ? currentBrush[0] : value - step;
      const high = currentBrush ? currentBrush[1] : value + step;
      const next: [number, number] =
        direction > 0
          ? [low, Math.min(layout.max, high + step)]
          : [Math.max(layout.min, low - step), high];
      setBrush(next);
      setActiveId(item.id);
      return;
    }
    const nextIndex = clamp(activeIndex + direction, 0, ordered.length - 1);
    setActiveId(ordered[nextIndex]?.id ?? null);
  };

  const formatMetric = (value: number) =>
    metricDefinition?.format?.(value) ??
    formatNumber(value, "en-US", { maximumFractionDigits: 1 });
  const activeItem =
    ordered.find((item) => item.id === (hoverId ?? activeId)) ?? null;
  const activePosition = layout.positions.find(
    (position) => position.id === (hoverId ?? activeId),
  );
  const visibleIds = new Set(
    shownData.map((item) => item.id),
  );
  const selected = data.filter((item) => {
    if (!currentBrush || !visibleIds.has(item.id)) return false;
    const value = item.values[metric] ?? 0;
    return (
      Math.min(...currentBrush) <= value &&
      value <= Math.max(...currentBrush)
    );
  });
  const summaryText =
    summarize?.(shownData, Boolean(currentBrush)) ??
    `${shownData.length} ${shownData.length === 1 ? "item" : "items"}`;
  const empty = shownData.length === 0;
  const valueToX = (value: number) =>
    metricDefinition?.scale === "log"
      ? linearScale(
          [
            Math.log(Math.max(layout.min, Number.MIN_VALUE)),
            Math.log(Math.max(layout.max, layout.min * 1.0001)),
          ],
          [0, plotWidth],
        )(Math.log(Math.max(value, layout.min)))
      : linearScale([layout.min, layout.max], [0, plotWidth])(value);
  const brushStart =
    currentBrush && metricDefinition ? valueToX(currentBrush[0]) : 0;
  const brushEnd =
    currentBrush && metricDefinition ? valueToX(currentBrush[1]) : 0;
  const ticks =
    metricDefinition?.scale === "log"
      ? [
          layout.min,
          layout.min * 2,
          layout.min * 5,
          layout.max,
        ].filter(
          (value, index, all) =>
            value <= layout.max &&
            all.findIndex((item) => Math.abs(item - value) < 1e-9) === index,
        )
      : niceTicks(layout.min, layout.max, 4);
  const ticksToX = valueToX;

  const summary =
    empty
      ? `${label}. ${emptyLabel}.`
      : `${label}. ${summaryText}. ${
          currentBrush
            ? `${selected.length} selected between ${formatMetric(
                currentBrush[0],
              )} and ${formatMetric(currentBrush[1])}.`
            : ""
        }`;

  return (
    <figure
      ref={figure}
      className={cx(styles.figure, className)}
      aria-label={label}
    >
      <div className={styles.legend} role="group" aria-label={`${label} categories`}>
        {categories.map((category, index) => {
          const count = data.filter(
            (item) => item.category === category.key,
          ).length;
          return (
            <button
              key={category.key}
              type="button"
              className={styles.legendItem}
              aria-pressed={!hidden.includes(category.key)}
              onClick={() => toggleCategory(category.key)}
              style={
                {
                  "--bee-color": seriesColor(index, category.color),
                } as CSSProperties
              }
            >
              <span className={styles.legendDot} aria-hidden="true" />
              <span>{category.label}</span>
              <span className={styles.count}>{count}</span>
            </button>
          );
        })}
      </div>

      <p className={styles.summary} aria-live="polite">
        {summaryText}
      </p>

      <div
        ref={frame}
        className={styles.frame}
        role="application"
        tabIndex={empty ? -1 : 0}
        aria-label={`${label}, ${summaryText}`}
        aria-describedby={undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => {
          onPointerUp();
          setHoverId(null);
        }}
        onFocus={() => {
          if (!activeId) setActiveId(ordered[0]?.id ?? null);
        }}
        onBlur={() => setActiveId(null)}
        onKeyDown={onKeyDown}
      >
        <svg
          className={styles.svg}
          viewBox={`0 0 ${measured} ${height}`}
          width="100%"
          height={height}
          aria-hidden="true"
        >
          <g transform={`translate(${left} ${top})`}>
            {ticks.map((tick) => (
              <g key={tick} transform={`translate(${ticksToX(tick)} 0)`}>
                <line
                  className={styles.grid}
                  y1={0}
                  y2={plotHeight}
                />
                <text
                  className={styles.tick}
                  y={plotHeight + 20}
                  textAnchor="middle"
                >
                  {metricDefinition?.formatTick?.(tick) ??
                    formatMetric(tick)}
                </text>
              </g>
            ))}

            {layout.rows.map((row, index) => (
              <g key={row}>
                {layout.rows.length > 1 && (
                  <>
                    <line
                      className={styles.rowLine}
                      x1={-left + 8}
                      x2={plotWidth}
                      y1={index * (plotHeight / layout.rows.length)}
                      y2={index * (plotHeight / layout.rows.length)}
                    />
                    <text
                      className={styles.rowLabel}
                      x={-12}
                      y={
                        (index + 0.5) *
                        (plotHeight / layout.rows.length)
                      }
                      textAnchor="end"
                      dominantBaseline="middle"
                    >
                      {row}
                    </text>
                  </>
                )}
              </g>
            ))}

            {currentBrush && (
              <rect
                className={styles.brush}
                x={Math.min(brushStart, brushEnd)}
                y={0}
                width={Math.abs(brushEnd - brushStart)}
                height={plotHeight}
              />
            )}

            <AnimatePresence initial={false}>
              {layout.positions.map((position) => {
                const item = data.find(
                  (candidate) => candidate.id === position.id,
                );
                const categoryIndex = categories.findIndex(
                  (category) => category.key === item?.category,
                );
                const isSelected =
                  currentBrush !== null &&
                  selected.some((candidate) => candidate.id === position.id);
                return (
                  <motion.circle
                    key={position.id}
                    data-bee-id={position.id}
                    className={styles.dot}
                    cx={position.x}
                    cy={position.y}
                    r={
                      position.id === (hoverId ?? activeId)
                        ? DOT_RADIUS + 1.2
                        : DOT_RADIUS
                    }
                    style={
                      {
                        "--bee-color": seriesColor(
                          categoryIndex,
                          item?.category
                            ? categories[categoryIndex]?.color
                            : undefined,
                        ),
                      } as CSSProperties
                    }
                    data-selected={isSelected ? "true" : undefined}
                    data-dim={
                      currentBrush !== null && !isSelected
                        ? "true"
                        : undefined
                    }
                    initial={false}
                    animate={{
                      cx: position.x,
                      cy: position.y,
                      opacity: 1,
                      scale: 1,
                    }}
                    exit={{ opacity: 0, scale: 0.2 }}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : {
                            type: "spring",
                            stiffness: 320,
                            damping: 30,
                          }
                    }
                  />
                );
              })}
            </AnimatePresence>
          </g>
        </svg>

        {activeItem && activePosition && (
          <ChartTooltip
            x={left + activePosition.x}
            y={top + activePosition.y}
            visible
            className={styles.tooltip}
          >
            <span className={styles.tooltipTitle}>{activeItem.label}</span>
            <span className={styles.tooltipValue}>
              {formatMetric(activeItem.values[metric] ?? 0)}
            </span>
            <span className={styles.tooltipMeta}>
              {categories.find(
                (category) => category.key === activeItem.category,
              )?.label ?? activeItem.category}
            </span>
          </ChartTooltip>
        )}

        {empty && <p className={styles.empty}>{emptyLabel}</p>}
      </div>

      <p className={styles.srOnly}>{summary}</p>
      <div className={styles.srOnly}>
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col">Category</th>
              {groupBy && <th scope="col">{groupBy}</th>}
              <th scope="col">{metricDefinition?.label ?? metric}</th>
            </tr>
          </thead>
          <tbody>
            {shownData.map((item) => (
              <tr key={item.id}>
                <th scope="row">{item.label}</th>
                <td>
                  {categories.find(
                    (category) => category.key === item.category,
                  )?.label ?? item.category}
                </td>
                {groupBy && <td>{item.groups?.[groupBy] ?? "Other"}</td>}
                <td>{formatMetric(item.values[metric] ?? 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
