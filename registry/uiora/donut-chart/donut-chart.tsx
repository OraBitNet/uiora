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
  arcPath,
  chartSpring,
  formatNumber,
  formatShare,
  RollingNumber,
  seriesColor,
  useElementWidth,
  VisuallyHidden,
} from "../chart-primitives/chart-primitives";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./donut-chart.module.css";

export interface DonutChartDatum {
  /** Stable identity, kept across updates. */
  key: string;
  /** Legend name. */
  label: string;
  /** Positive amount; zero and below are dropped. */
  value: number;
  /** Overrides the automatic series colour. */
  color?: string;
}

export interface DonutChartProps {
  data: readonly DonutChartDatum[];
  /** Accessible name for the whole figure. */
  label: string;
  /** Suffix written after every value, such as "次". */
  unit?: string;
  /** Formats values in the center, legend, and table. */
  formatValue?: (value: number) => string;
  /** Name of the summed value shown in the center while nothing is active. */
  totalLabel?: string;
  /** Diameter of the ring in pixels. */
  size?: number;
  /** Width of the ring band in pixels. */
  thickness?: number;
  /** Share below which a category folds into the other slice. */
  groupBelow?: number;
  /** Maximum slices drawn, including the other slice. */
  maxSegments?: number;
  otherLabel?: string;
  /** Controlled active slice key. */
  activeKey?: string | null;
  defaultActiveKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  /** Controlled hidden category keys. */
  hiddenKeys?: readonly string[];
  defaultHiddenKeys?: readonly string[];
  onHiddenKeysChange?: (keys: string[]) => void;
  /** Whether a legend row hides its slice or pins it as active. */
  legendAction?: "toggle" | "select";
  legend?: boolean;
  emptyLabel?: string;
  className?: string;
}

interface Member {
  key: string;
  label: string;
  value: number;
}

interface Segment {
  key: string;
  label: string;
  value: number;
  color: string;
  members: Member[];
}

interface Arc extends Segment {
  /** Radians, clockwise from twelve o'clock. */
  start: number;
  end: number;
  mid: number;
}

interface Row {
  key: string;
  label: string;
  value: number;
  color: string;
  members: Member[];
  hidden: boolean;
  isOther: boolean;
  /** Denominator for the row's share, so a hidden row keeps its old share. */
  base: number;
}

const OTHER_KEY = "__other";
const RING_GAP_PX = 2;
const ARC_LIFT_PX = 3;
const SLIVER = 0.002;
const STAGGER = motionTokens.stagger.item;
/** A path of near-zero sweep, used as the start of a first-paint sweep. */
function sliver(cx: number, cy: number, outer: number, inner: number, at: number) {
  return arcPath(cx, cy, outer, inner, at, at + SLIVER);
}

/** Turn the positive, visible data into slices no wider than `maxSegments`, folding the rest into one "other" slice. */
function buildSegments(
  data: readonly DonutChartDatum[],
  hidden: ReadonlySet<string>,
  groupBelow: number,
  maxSegments: number,
  otherLabel: string,
): { segments: Segment[]; total: number } {
  const visible = data
    .map((datum, index) => ({ ...datum, index }))
    .filter((datum) => datum.value > 0 && Number.isFinite(datum.value) && !hidden.has(datum.key));
  const total = visible.reduce((sum, datum) => sum + datum.value, 0);
  if (visible.length === 0 || total <= 0) return { segments: [], total: 0 };

  const threshold = groupBelow * total;
  const fold = new Set<string>();
  const ascending = [...visible].sort((a, b) => a.value - b.value);
  const remaining = () => visible.length - fold.size;
  const displayed = () => remaining() + (fold.size > 0 ? 1 : 0);

  // Below-threshold slices fold first, but always keep one single slice.
  for (const datum of ascending) {
    if (datum.value < threshold && remaining() > 1) fold.add(datum.key);
  }
  // Then fold the smallest survivors until the cap is met, reserving one slot for "other".
  for (const datum of ascending) {
    if (displayed() <= maxSegments || remaining() <= 1) break;
    if (!fold.has(datum.key)) fold.add(datum.key);
  }

  const segments: Segment[] = [];
  const members: Member[] = [];
  for (const datum of visible) {
    if (fold.has(datum.key)) {
      members.push({ key: datum.key, label: datum.label, value: datum.value });
    } else {
      segments.push({
        key: datum.key,
        label: datum.label,
        value: datum.value,
        color: seriesColor(datum.index, datum.color),
        members: [{ key: datum.key, label: datum.label, value: datum.value }],
      });
    }
  }
  if (members.length > 0) {
    segments.push({
      key: OTHER_KEY,
      label: otherLabel,
      value: members.reduce((sum, member) => sum + member.value, 0),
      color: "var(--neutral-6)",
      members,
    });
  }
  return { segments, total };
}

/** Place each slice around the ring in data order, clockwise from the top. */
function layoutArcs(segments: Segment[], total: number, gapAngle: number): Arc[] {
  const single = segments.length === 1;
  let cursor = 0;
  return segments.map((segment) => {
    const sweep = total > 0 ? (segment.value / total) * Math.PI * 2 : 0;
    const from = cursor;
    cursor += sweep;
    const mid = from + sweep / 2;
    if (single) {
      // Keep a hairline open so the path is never a full circle with different commands.
      return { ...segment, start: 0, end: Math.PI * 2 - SLIVER, mid };
    }
    if (sweep <= gapAngle) {
      return { ...segment, start: mid, end: mid + SLIVER, mid };
    }
    return {
      ...segment,
      start: from + gapAngle / 2,
      end: from + sweep - gapAngle / 2,
      mid,
    };
  });
}

/** The slice under an angle; a pointer that lands in a gap takes the nearest slice. */
function keyAtAngle(arcs: Arc[], angle: number): string | null {
  for (const arc of arcs) {
    if (angle >= arc.start && angle <= arc.end) return arc.key;
  }
  let best: Arc | null = null;
  let bestGap = Number.POSITIVE_INFINITY;
  for (const arc of arcs) {
    const raw = Math.abs(angle - arc.mid);
    const gap = Math.min(raw, Math.PI * 2 - raw);
    if (gap < bestGap) {
      bestGap = gap;
      best = arc;
    }
  }
  return best ? best.key : null;
}

export const DonutChart = forwardRef<HTMLElement, DonutChartProps>(function DonutChart(
  {
    data,
    label,
    unit = "",
    formatValue,
    totalLabel = "合计",
    size = 208,
    thickness = 24,
    groupBelow = 0.04,
    maxSegments = 6,
    otherLabel = "其他",
    activeKey,
    defaultActiveKey = null,
    onActiveChange,
    hiddenKeys,
    defaultHiddenKeys = [],
    onHiddenKeysChange,
    legendAction = "toggle",
    legend = true,
    emptyLabel = "暂无数据",
    className,
  },
  ref,
) {
  const reduce = !!useReducedMotion();
  const regionRef = useRef<HTMLDivElement>(null);
  const revealed = useRef(false);
  const pressed = useRef(false);
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [internalActive, setInternalActive] = useState<string | null>(defaultActiveKey);
  const [internalHidden, setInternalHidden] = useState<string[]>(() => [...defaultHiddenKeys]);
  const [hovered, setHovered] = useState<string | null>(null);
  const [roving, setRoving] = useState(0);
  const [live, setLive] = useState("");

  useEffect(() => {
    revealed.current = true;
  }, []);

  const active = activeKey !== undefined ? activeKey : internalActive;
  const hidden = hiddenKeys !== undefined ? hiddenKeys : internalHidden;
  const hiddenSet = new Set(hidden);

  const available = useElementWidth(regionRef, size);
  const diameter = Math.max(96, Math.min(size, available));
  const half = diameter / 2;
  const inner = Math.max(0, half - Math.min(thickness, half));
  const midRadius = (half + inner) / 2 || 1;
  const gapAngle = RING_GAP_PX / midRadius;

  const { segments, total } = buildSegments(data, hiddenSet, groupBelow, maxSegments, otherLabel);
  const arcs = layoutArcs(segments, total, gapAngle);
  const fullTotal = data.reduce(
    (sum, datum) => sum + (datum.value > 0 && Number.isFinite(datum.value) ? datum.value : 0),
    0,
  );

  const hiddenRows: Row[] = data
    .filter((datum) => datum.value > 0 && Number.isFinite(datum.value) && hiddenSet.has(datum.key))
    .map((datum) => ({
      key: datum.key,
      label: datum.label,
      value: datum.value,
      color: seriesColor(data.indexOf(datum), datum.color),
      members: [{ key: datum.key, label: datum.label, value: datum.value }],
      hidden: true,
      isOther: false,
      base: fullTotal,
    }));
  const rows: Row[] = [
    ...segments.map((segment) => ({
      key: segment.key,
      label: segment.label,
      value: segment.value,
      color: segment.color,
      members: segment.members,
      hidden: false,
      isOther: segment.key === OTHER_KEY,
      base: total,
    })),
    ...hiddenRows,
  ];

  const previewKey = hovered ?? active;
  const preview = previewKey ? rows.find((row) => row.key === previewKey && !row.hidden) ?? null : null;
  const activeIndex = segments.findIndex((segment) => segment.key === active);

  const format = formatValue ?? ((value: number) => formatNumber(value, "en-US"));
  const withUnit = (text: string) => (unit ? `${text} ${unit}` : text);

  const setActive = (key: string | null) => {
    if (activeKey === undefined) setInternalActive(key);
    onActiveChange?.(key);
  };

  const setHidden = (next: string[]) => {
    if (hiddenKeys === undefined) setInternalHidden(next);
    onHiddenKeysChange?.(next);
  };

  const toggleRow = (row: Row) => {
    if (row.hidden) {
      setHidden(hidden.filter((key) => key !== row.key));
      setLive(`${row.label}已显示，${totalLabel} ${withUnit(format(total + row.value))}`);
      return;
    }
    if (legendAction === "select") {
      setActive(active === row.key ? null : row.key);
      return;
    }
    const keys = row.members.map((member) => member.key);
    setHidden([...hidden.filter((key) => !keys.includes(key)), ...keys]);
    if (active && keys.includes(active)) setActive(null);
    setLive(`${row.label}已隐藏，${totalLabel} ${withUnit(format(Math.max(0, total - row.value)))}`);
  };

  const previewAt = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = rect.top + rect.height / 2 - event.clientY;
    const radius = (Math.hypot(dx, dy) / rect.width) * diameter;
    if (radius < inner - 8 || radius > half + 8) {
      setHovered(null);
      return;
    }
    const angle = (Math.atan2(dx, dy) + Math.PI * 2) % (Math.PI * 2);
    setHovered(keyAtAngle(arcs, angle));
  };

  const onRingMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" && !pressed.current) return;
    previewAt(event);
  };

  const onRingDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pressed.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    previewAt(event);
  };

  const onRingUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    pressed.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const cycleActive = (delta: number, edge: "first" | "last" | null) => {
    if (segments.length === 0) return;
    if (edge === "first") {
      setActive(segments[0].key);
      return;
    }
    if (edge === "last") {
      setActive(segments[segments.length - 1].key);
      return;
    }
    const current = activeIndex === -1 ? (delta > 0 ? -1 : 0) : activeIndex;
    const next = (current + delta + segments.length) % segments.length;
    setActive(segments[next].key);
  };

  const onRingKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        event.preventDefault();
        cycleActive(1, null);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        event.preventDefault();
        cycleActive(-1, null);
        break;
      case "Home":
        event.preventDefault();
        cycleActive(0, "first");
        break;
      case "End":
        event.preventDefault();
        cycleActive(0, "last");
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (!active && segments.length > 0) setActive(segments[0].key);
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

  const onLegendKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const count = rows.length;
    if (count === 0) return;
    let next = -1;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        next = (Math.min(roving, count - 1) + 1) % count;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        next = (Math.min(roving, count - 1) - 1 + count) % count;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = count - 1;
        break;
      case "Escape":
        event.preventDefault();
        setActive(null);
        setHovered(null);
        return;
      default:
        return;
    }
    event.preventDefault();
    setRoving(next);
    rowRefs.current[next]?.focus();
  };

  const rootClass = className ? `${styles.root} ${className}` : styles.root;

  return (
    <figure ref={ref} className={rootClass} aria-label={label}>
      <div className={styles.grid}>
        {segments.length === 0 ? (
          <div className={styles.empty} style={{ minHeight: diameter }}>
            {emptyLabel}
          </div>
        ) : (
          <div className={styles.region} ref={regionRef}>
            <div
              className={styles.ringBox}
              style={{ width: diameter, height: diameter }}
              {...(legend
                ? {}
                : {
                    tabIndex: 0,
                    role: "group" as const,
                    "aria-roledescription": "环形图",
                    "aria-label": `${label}，可用方向键浏览各扇区`,
                    onKeyDown: onRingKeyDown,
                  })}
              onPointerMove={onRingMove}
              onPointerDown={onRingDown}
              onPointerUp={onRingUp}
              onPointerCancel={onRingUp}
              onPointerLeave={() => {
                if (!pressed.current) setHovered(null);
              }}
            >
              <svg
                className={styles.svg}
                width={diameter}
                height={diameter}
                viewBox={`0 0 ${diameter} ${diameter}`}
                aria-hidden="true"
                focusable="false"
              >
                <g>
                  {arcs.map((arc, index) => {
                    const on = previewKey === arc.key;
                    const dim = previewKey !== null && !on;
                    const lift = on ? ARC_LIFT_PX : 0;
                    const style = {
                      "--arc": arc.color,
                      "--lift-x": `${lift * Math.sin(arc.mid)}px`,
                      "--lift-y": `${-lift * Math.cos(arc.mid)}px`,
                    } as CSSProperties;
                    return (
                      <motion.path
                        key={arc.key}
                        className={styles.arc}
                        style={style}
                        data-dim={dim ? "true" : undefined}
                        data-active={on ? "true" : undefined}
                        initial={reduce ? false : { d: sliver(half, half, half, inner, arc.start) }}
                        animate={{ d: arcPath(half, half, half, inner, arc.start, arc.end) }}
                        transition={
                          reduce
                            ? { duration: 0 }
                            : { ...chartSpring.morph, delay: revealed.current ? 0 : index * STAGGER }
                        }
                      />
                    );
                  })}
                </g>
              </svg>
              <div className={styles.center} aria-hidden="true">
                <span className={styles.centerValue}>
                  {preview ? (
                    <RollingNumber
                      value={total > 0 ? preview.value / total : 0}
                      format={{ style: "percent", maximumFractionDigits: 1 }}
                    />
                  ) : formatValue ? (
                    <span className={styles.centerText}>{withUnit(format(total))}</span>
                  ) : (
                    <>
                      <RollingNumber value={total} />
                      {unit ? <span className={styles.centerUnit}>{unit}</span> : null}
                    </>
                  )}
                </span>
                <span className={styles.centerLabel}>{preview ? preview.label : totalLabel}</span>
              </div>
            </div>
          </div>
        )}
        {legend && rows.length > 0 ? (
          <div className={styles.legend} onKeyDown={onLegendKeyDown}>
            <ul className={styles.list}>
              {rows.map((row, index) => {
                const isPreview = previewKey === row.key;
                const pressed =
                  row.hidden ? false : legendAction === "select" ? active === row.key : true;
                return (
                  <li key={row.key}>
                    <button
                      ref={(node) => {
                        rowRefs.current[index] = node;
                      }}
                      type="button"
                      className={styles.row}
                      aria-pressed={pressed}
                      data-preview={isPreview ? "true" : undefined}
                      data-hidden={row.hidden ? "true" : undefined}
                      tabIndex={index === Math.min(roving, rows.length - 1) ? 0 : -1}
                      onClick={() => toggleRow(row)}
                      onFocus={() => {
                        setRoving(index);
                        setHovered(row.key);
                      }}
                      onBlur={() => setHovered(null)}
                      onPointerEnter={(event) => {
                        if (event.pointerType === "mouse") setHovered(row.key);
                      }}
                      onPointerLeave={(event) => {
                        if (event.pointerType === "mouse") setHovered(null);
                      }}
                    >
                      <span
                        className={styles.swatch}
                        style={{ "--swatch": row.color } as CSSProperties}
                        aria-hidden="true"
                      />
                      <span className={styles.rowBody}>
                        <span className={styles.rowText}>
                          <span className={styles.rowLabel}>{row.label}</span>
                          {row.members.length > 1 ? (
                            <span className={styles.rowMembers}>
                              {row.members.map((member) => member.label).join("、")}
                            </span>
                          ) : null}
                        </span>
                        <span className={styles.rowValue}>
                          <span>{withUnit(format(row.value))}</span>
                          <span className={styles.rowShare}>
                            {formatShare(row.base > 0 ? row.value / row.base : 0)}
                          </span>
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </div>
      <VisuallyHidden>
        <p>{`${label}，${totalLabel} ${withUnit(format(total))}。`}</p>
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">分类</th>
              <th scope="col">数值</th>
              <th scope="col">占比</th>
            </tr>
          </thead>
          <tbody>
            {segments.map((segment) => (
              <tr key={segment.key}>
                <td>
                  {segment.members.length > 1
                    ? `${segment.label}（${segment.members.map((member) => member.label).join("、")}）`
                    : segment.label}
                </td>
                <td>{withUnit(format(segment.value))}</td>
                <td>{formatShare(total > 0 ? segment.value / total : 0)}</td>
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