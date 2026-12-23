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
  chartSpring,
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

function metricDomain(items: readonly BeeswarmItem[], metric: BeeswarmMetric) {
  const values = items.map((item) => item.values[metric.key]).filter((value) =>
    Number.isFinite(value) && (metric.scale !== "log" || value > 0),
  );
  if (!values.length) return { min: metric.scale === "log" ? 1 : 0, max: 10 };
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (metric.scale === "log") {
    const padding = Math.max(1.1, (max / min) ** 0.038);
    return {
      min: min === max || !Number.isInteger(Math.log10(min)) ? min / padding : min,
      max: max * padding,
    };
  }
  const low = Math.min(0, min);
  const high = Math.max(0, max) || 1;
  const ticks = niceTicks(low, high, 5);
  const step = ticks.length > 1 ? ticks[1] - ticks[0] : 1;
  return { min: Math.floor(low / step) * step, max: Math.ceil(high / step) * step };
}

function logTicks(min: number, max: number) {
  const first = Math.ceil(Math.log10(min));
  const last = Math.floor(Math.log10(max));
  if (last < first) return [min, max];
  const stride = Math.max(1, Math.ceil((last - first) / 5));
  return Array.from({ length: Math.floor((last - first) / stride) + 1 }, (_, index) =>
    10 ** (first + index * stride),
  );
}

export function layoutBeeswarm(
  items: readonly BeeswarmItem[],
  metric: BeeswarmMetric,
  groupBy: string | null,
  groupOrder: Record<string, string[]> | undefined,
  width: number,
  height: number,
  domain = metricDomain(items, metric),
) {
  const { min, max } = domain;
  const project = metric.scale === "log" ? Math.log : (value: number) => value;
  const scale = linearScale([project(min), project(max)], [0, width]);
  const groups = new Map<string, Array<{ id: string; x: number }>>();
  for (const item of items) {
    const value = item.values[metric.key];
    if (!Number.isFinite(value) || (metric.scale === "log" && value <= 0)) continue;
    const row = groupBy ? item.groups?.[groupBy] ?? "Other" : "all";
    const group = groups.get(row) ?? [];
    group.push({ id: item.id, x: scale(project(value)) });
    groups.set(row, group);
  }
  const ordered = groupOrder?.[groupBy ?? ""] ?? [];
  const rows = [...new Set([...ordered, ...groups.keys()])].filter((row) => groups.has(row));
  const rowHeight = height / Math.max(1, rows.length);
  const labelHeight = groupBy ? Math.min(22, rowHeight * 0.3) : 0;
  const limit = (rowHeight - labelHeight) / 2;
  for (const group of groups.values()) {
    group.sort((first, second) => first.x - second.x || first.id.localeCompare(second.id));
  }

  const pack = (spacing: number) => {
    const positions: BeeswarmPosition[] = [];
    for (const [rowIndex, row] of rows.entries()) {
      const center = (rowIndex + 0.5) * rowHeight + labelHeight / 2;
      let nearby: BeeswarmPosition[] = [];
      for (const point of groups.get(row) ?? []) {
        nearby = nearby.filter((placed) => point.x - placed.x < spacing);
        const candidates = [center];
        for (const placed of nearby) {
          const offset = Math.sqrt(spacing ** 2 - (point.x - placed.x) ** 2);
          candidates.push(placed.y - offset, placed.y + offset);
        }
        candidates.sort((first, second) => Math.abs(first - center) - Math.abs(second - center));
        const vertical = candidates.find((candidate) =>
          Math.abs(candidate - center) + spacing / 2 <= limit &&
          nearby.every((placed) => (point.x - placed.x) ** 2 + (candidate - placed.y) ** 2 >= spacing ** 2 - 0.0001),
        );
        if (vertical === undefined) return null;
        const position = { ...point, row, y: vertical };
        nearby.push(position);
        positions.push(position);
      }
    }
    return positions;
  };
  let spacing = groupBy ? 5.2 : Math.min(10.25, 3.8 + width / 100);
  let positions = pack(spacing);
  while (!positions && spacing > 0.1) {
    spacing *= 0.93;
    positions = pack(spacing);
  }
  return { positions: positions ?? [], min, max, rows, radius: spacing * 0.44 };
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
  const oldMetric = useRef(metric);
  const keyboard = useRef(true);

  const toggleCategory = (key: string) => {
    const next = hidden.includes(key)
      ? hidden.filter((item) => item !== key)
      : [...hidden, key];
    if (hiddenCategories === undefined) setOwnHidden(next);
    onHiddenCategoriesChange?.(next);
  };

  const shownData = useMemo(() => data.filter((item) => {
    const value = item.values[metric];
    return Number.isFinite(value) && (metricDefinition?.scale !== "log" || value > 0) && !hidden.includes(item.category);
  }), [data, hidden, metric, metricDefinition]);
  const left = 8;
  const plotWidth = Math.max(1, measured - 2 * left);
  const plotHeight = Math.max(1, height - 28);
  const layout = useMemo(
    () => metricDefinition
      ? layoutBeeswarm(shownData, metricDefinition, groupBy, groupOrder, plotWidth, plotHeight, metricDomain(data, metricDefinition))
      : { positions: [], min: 0, max: 1, rows: [], radius: 0 },
    [data, groupBy, groupOrder, metricDefinition, plotHeight, plotWidth, shownData],
  );
  const itemsById = useMemo(() => new Map(data.map((item) => [item.id, item])), [data]);

  const setBrush = (
    range: [number, number] | null,
    items = shownData.filter((item) => {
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
    if (oldMetric.current === metric) return;
    oldMetric.current = metric;
    if (currentBrush !== null) setBrush(null, shownData);
  }, [metric]);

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
    if (!shownData.length || event.button !== 0) return;
    keyboard.current = false;
    setActiveId(null);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragStart.current = event.clientX;
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStart.current === null) {
      const bounds = event.currentTarget.getBoundingClientRect();
      const pointerX = event.clientX - bounds.left - left;
      const pointerY = event.clientY - bounds.top;
      let nearest: string | null = null;
      let threshold = Math.max(8, layout.radius * 1.5);
      for (const point of layout.positions) {
        const distance = Math.hypot(point.x - pointerX, point.y - pointerY);
        if (distance < threshold) {
          nearest = point.id;
          threshold = distance;
        }
      }
      setHoverId(nearest);
      return;
    }
    if (Math.abs(dragStart.current - event.clientX) < 3) return;
    setHoverId(null);
    const start = inverse(dragStart.current);
    const end = inverse(event.clientX);
    setBrush([Math.min(start, end), Math.max(start, end)]);
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStart.current !== null && Math.abs(dragStart.current - event.clientX) < 3) {
      if (currentBrush) setBrush(null);
      else setActiveId(hoverId);
    }
    dragStart.current = null;
    keyboard.current = true;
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
    setHoverId(null);
    const item = ordered[activeIndex] ?? ordered[0];
    if (!item) return;
    const value = item.values[metric] ?? layout.min;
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
      const next = ordered[clamp(activeIndex + direction, 0, ordered.length - 1)];
      const anchor = currentBrush && value === currentBrush[0]
        ? currentBrush[1]
        : currentBrush?.[0] ?? value;
      const end = next.values[metric];
      setBrush([Math.min(anchor, end), Math.max(anchor, end)]);
      setActiveId(next.id);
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
  const categoryIndex = categories.findIndex((category) => category.key === activeItem?.category);
  const category = categories[categoryIndex];
  const tooltipLabels = activeItem
    ? [...new Set([category?.label ?? activeItem.category, ...Object.values(activeItem.groups ?? {})])]
    : [];
  const tooltipAnchor = left + (activePosition?.x ?? 0);
  const tooltipCenter = measured < 200 ? measured / 2 : tooltipAnchor + (tooltipAnchor + 182 <= measured ? 100 : -100);
  const selected = currentBrush ? shownData.filter((item) => {
    const value = item.values[metric];
    return Math.min(...currentBrush) <= value && value <= Math.max(...currentBrush);
  }) : shownData;
  const selectedIds = new Set(selected.map((item) => item.id));
  const summaryText = summarize?.(selected, Boolean(currentBrush)) ??
    `${selected.length} ${selected.length === 1 ? "item" : "items"}${currentBrush ? " selected" : ""}`;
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
  const ticks = metricDefinition?.scale === "log"
    ? logTicks(layout.min, layout.max)
    : niceTicks(layout.min, layout.max, 5);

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
      <div className={styles.header}>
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
      </div>

      <div
        ref={frame}
        className={styles.frame}
        role="application"
        tabIndex={empty ? -1 : 0}
        aria-label={`${label}, ${summaryText}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => {
          setHoverId(null);
        }}
        onFocus={() => {
          if (keyboard.current && !activeId) setActiveId(ordered[0]?.id ?? null);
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
          <g transform={`translate(${left} 0)`}>
            {ticks.map((tick) => (
              <g key={tick} transform={`translate(${valueToX(tick)} 0)`}>
                <line
                  className={styles.grid}
                  y1={0}
                  y2={plotHeight}
                />
                <text
                  className={styles.tick}
                  y={plotHeight + 20}
                  textAnchor={valueToX(tick) < 25 ? "start" : valueToX(tick) > plotWidth - 25 ? "end" : "middle"}
                >
                  {metricDefinition?.formatTick?.(tick) ??
                    formatMetric(tick)}
                </text>
              </g>
            ))}

            <line className={styles.axis} x1={-left} x2={measured - left} y1={plotHeight} y2={plotHeight} />
            {groupBy && layout.rows.map((row, index) => {
              const rowTop = index * plotHeight / layout.rows.length;
              return (
                <g key={row}>
                  {index > 0 && <line className={styles.rowLine} x1={-left} x2={measured - left} y1={rowTop} y2={rowTop} />}
                  <text className={styles.rowLabel} x={-left} y={rowTop + 15}>
                    {row} {shownData.filter((item) => (item.groups?.[groupBy] ?? "Other") === row).length}
                  </text>
                </g>
              );
            })}

            {currentBrush && (
              <rect
                className={styles.brush}
                rx={6}
                x={Math.min(brushStart, brushEnd)}
                y={0}
                width={Math.abs(brushEnd - brushStart)}
                height={plotHeight}
              />
            )}

            <AnimatePresence initial={false}>
              {layout.positions.map((position) => {
                const item = itemsById.get(position.id);
                const categoryIndex = categories.findIndex(
                  (category) => category.key === item?.category,
                );
                const isSelected =
                  currentBrush !== null &&
                  selectedIds.has(position.id);
                return (
                  <motion.circle
                    key={position.id}
                    data-bee-id={position.id}
                    className={styles.dot}
                    cx={position.x}
                    cy={position.y}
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
                    initial={false}
                    animate={{
                      cx: position.x,
                      cy: position.y,
                      r: layout.radius + (position.id === (hoverId ?? activeId) ? 1.75 : 0),
                      opacity: !currentBrush || isSelected ? 1 : 0.18,
                    }}
                    exit={{ opacity: 0, r: 0 }}
                    transition={reduced ? { duration: 0 } : chartSpring.gentle}
                  />
                );
              })}
            </AnimatePresence>
          </g>
        </svg>

        {activeItem && activePosition && (
          <ChartTooltip
            x={clamp(tooltipCenter, Math.min(82, measured / 2), Math.max(measured - 82, measured / 2))}
            y={activePosition.y}
            placement={activePosition.y <= plotHeight / 2 ? "bottom" : "top"}
            visible
            className={styles.tooltip}
          >
            <span className={styles.tooltipTitle}>{activeItem.label}</span>
            <span className={styles.tooltipValue}>
              {formatMetric(activeItem.values[metric] ?? 0)} {metricDefinition?.label}
            </span>
            <span className={styles.tooltipMeta}>
              <span className={styles.legendDot} style={{ background: seriesColor(Math.max(categoryIndex, 0), category?.color) }} />
              {tooltipLabels.join(", ")}
            </span>
            {metrics.filter((entry) => entry.key !== metric && Number.isFinite(activeItem.values[entry.key])).map((entry) => (
              <span key={entry.key} className={styles.detail}>
                {entry.label}
                <span>{entry.format?.(activeItem.values[entry.key]) ?? activeItem.values[entry.key]}</span>
              </span>
            ))}
          </ChartTooltip>
        )}

        {empty && <p className={styles.empty}>{emptyLabel}</p>}
      </div>

      <p className={styles.srOnly} aria-live="polite">
        {activeItem ? `${activeItem.label}, ${formatMetric(activeItem.values[metric])}` : summary}
      </p>
      <div className={styles.srOnly}>
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Category</th>
              {groupBy && <th scope="col">{groupBy}</th>}
              {metrics.map((entry) => <th key={entry.key} scope="col">{entry.label}</th>)}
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
                {metrics.map((entry) => {
                  const value = item.values[entry.key];
                  return <td key={entry.key}>{Number.isFinite(value) ? entry.format?.(value) ?? value : ""}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
