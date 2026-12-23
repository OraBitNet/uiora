"use client";

import {
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type Ref,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  arcPath,
  formatNumber,
  seriesColor,
  useElementWidth,
} from "../chart-primitives/chart-primitives";
import { cx as classNames } from "../lib/cx";
import styles from "./chord-diagram.module.css";

export interface ChordGroup {
  /** Stable identity so an arc keeps its place across datasets. */
  id: string;
  label: string;
  /** Optional category id used for its color and legend grouping. */
  category?: string;
}

export interface ChordCategory {
  id: string;
  label: string;
}

export interface ChordDiagramProps {
  /** Groups around the ring, in order. */
  groups: ChordGroup[];
  /** matrix[i][j] is the flow from groups[i] to groups[j]. The diagonal is ignored. */
  matrix: number[][];
  /** What flows. Names the chart, summary, and data table. */
  label: string;
  categories?: ChordCategory[];
  formatValue?: (value: number) => string;
  /** Largest diameter in pixels. */
  size?: number;
  /** Controlled isolated group. */
  active?: string | null;
  defaultActive?: string | null;
  onActiveChange?: (id: string | null) => void;
  /** Shows groups with what each sends. */
  legend?: boolean;
  emptyLabel?: string;
  ref?: Ref<HTMLElement>;
  className?: string;
}

interface ArcDatum {
  group: ChordGroup;
  index: number;
  start: number;
  end: number;
  outgoing: number;
  incoming: number;
  total: number;
  color: string;
}

interface RibbonDatum {
  source: number;
  target: number;
  value: number;
  sourceStart: number;
  sourceEnd: number;
  targetStart: number;
  targetEnd: number;
  color: string;
}

const TAU = Math.PI * 2;
const GAP = 0.018;

function point(
  cx: number,
  cy: number,
  radius: number,
  angle: number,
): [number, number] {
  return [cx + Math.sin(angle) * radius, cy - Math.cos(angle) * radius];
}

function ribbonPath(
  ribbon: RibbonDatum,
  cx: number,
  cy: number,
  radius: number,
): string {
  const sourceA = point(cx, cy, radius, ribbon.sourceStart);
  const sourceB = point(cx, cy, radius, ribbon.sourceEnd);
  const targetA = point(cx, cy, radius, ribbon.targetStart);
  const targetB = point(cx, cy, radius, ribbon.targetEnd);
  const f = (value: number) => value.toFixed(2);
  return [
    `M${f(sourceA[0])} ${f(sourceA[1])}`,
    `C${f(cx + (sourceA[0] - cx) * 0.34)} ${f(
      cy + (sourceA[1] - cy) * 0.34,
    )} ${f(cx + (targetA[0] - cx) * 0.34)} ${f(
      cy + (targetA[1] - cy) * 0.34,
    )} ${f(targetA[0])} ${f(targetA[1])}`,
    `Q${f(cx)} ${f(cy)} ${f(targetB[0])} ${f(targetB[1])}`,
    `C${f(cx + (targetB[0] - cx) * 0.34)} ${f(
      cy + (targetB[1] - cy) * 0.34,
    )} ${f(cx + (sourceB[0] - cx) * 0.34)} ${f(
      cy + (sourceB[1] - cy) * 0.34,
    )} ${f(sourceB[0])} ${f(sourceB[1])}`,
    `Q${f(cx)} ${f(cy)} ${f(sourceA[0])} ${f(sourceA[1])}`,
    "Z",
  ].join(" ");
}

function buildChord(
  groups: ChordGroup[],
  matrix: number[][],
  categories: ChordCategory[] | undefined,
): { arcs: ArcDatum[]; ribbons: RibbonDatum[] } {
  const outgoing = groups.map((_, row) =>
    groups.reduce(
      (sum, __, column) =>
        row === column
          ? sum
          : sum + Math.max(0, matrix[row]?.[column] ?? 0),
      0,
    ),
  );
  const incoming = groups.map((_, column) =>
    groups.reduce(
      (sum, __, row) =>
        row === column
          ? sum
          : sum + Math.max(0, matrix[row]?.[column] ?? 0),
      0,
    ),
  );
  const units = groups.map(
    (_, index) => (outgoing[index] ?? 0) + (incoming[index] ?? 0),
  );
  const total = units.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return { arcs: [], ribbons: [] };

  let angle = 0;
  const arcs = groups.map((group, index): ArcDatum => {
    const span =
      ((units[index] ?? 0) / total) * (TAU - GAP * groups.length);
    const start = angle + GAP / 2;
    const end = start + span;
    angle = end + GAP / 2;
    const categoryIndex = categories?.findIndex(
      (category) => category.id === (group.category ?? categories[0]?.id),
    );
    return {
      group,
      index,
      start,
      end,
      outgoing: outgoing[index] ?? 0,
      incoming: incoming[index] ?? 0,
      total: units[index] ?? 0,
      color: seriesColor(Math.max(0, categoryIndex ?? index)),
    };
  });

  const outOffsets = arcs.map(() => 0);
  const inOffsets = arcs.map(() => 0);
  const ribbons: RibbonDatum[] = [];
  groups.forEach((_, source) => {
    groups.forEach((__, target) => {
      if (source === target) return;
      const value = Math.max(0, matrix[source]?.[target] ?? 0);
      if (value <= 0) return;
      const sourceArc = arcs[source];
      const targetArc = arcs[target];
      if (!sourceArc || !targetArc) return;
      const sourceSpan = sourceArc.end - sourceArc.start;
      const targetSpan = targetArc.end - targetArc.start;
      const sourceUnit = sourceArc.total || 1;
      const targetUnit = targetArc.total || 1;
      const sourceOffset = outOffsets[source] ?? 0;
      const targetOffset = inOffsets[target] ?? 0;
      const sourceStart =
        sourceArc.start + (sourceOffset / sourceUnit) * sourceSpan;
      const sourceEnd =
        sourceArc.start +
        ((sourceOffset + value) / sourceUnit) * sourceSpan;
      const targetStart =
        targetArc.start +
        ((targetArc.outgoing + targetOffset) / targetUnit) *
          targetSpan;
      const targetEnd =
        targetArc.start +
        ((targetArc.outgoing + targetOffset + value) / targetUnit) *
          targetSpan;
      outOffsets[source] = sourceOffset + value;
      inOffsets[target] = targetOffset + value;
      ribbons.push({
        source,
        target,
        value,
        sourceStart,
        sourceEnd,
        targetStart,
        targetEnd,
        color: sourceArc.color,
      });
    });
  });

  return { arcs, ribbons };
}

export function ChordDiagram({
  groups,
  matrix,
  label,
  categories,
  formatValue,
  size = 380,
  active,
  defaultActive = null,
  onActiveChange,
  legend = true,
  emptyLabel = "No flows yet",
  ref,
  className,
}: ChordDiagramProps) {
  const figure = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => figure.current as HTMLElement);
  const reduced = !!useReducedMotion();
  const measured = useElementWidth(frame, size + 24);
  const chartSize = Math.max(230, Math.min(size, measured - 16));
  const actual = Math.min(measured, chartSize + 16);
  const cx = chartSize / 2;
  const cy = chartSize / 2;
  const outer = chartSize * 0.37;
  const inner = outer - Math.max(8, chartSize * 0.036);
  const [ownActive, setOwnActive] = useState<string | null>(defaultActive);
  const currentActive = active === undefined ? ownActive : active;
  const { arcs, ribbons } = useMemo(
    () => buildChord(groups, matrix, categories),
    [categories, groups, matrix],
  );
  const empty = arcs.length === 0;
  const activeIndex = Math.max(
    0,
    arcs.findIndex((arc) => arc.group.id === currentActive),
  );
  const activeArc =
    currentActive === null ? null : arcs[activeIndex] ?? null;
  const format = (value: number) =>
    formatValue ? formatValue(value) : formatNumber(value);

  const setActive = (id: string | null) => {
    if (active === undefined) setOwnActive(id);
    onActiveChange?.(id);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (empty) return;
    const keys: Record<string, number> = {
      ArrowRight: activeIndex + 1,
      ArrowDown: activeIndex + 1,
      ArrowLeft: activeIndex - 1,
      ArrowUp: activeIndex - 1,
      Home: 0,
      End: arcs.length - 1,
    };
    if (event.key === "Escape") {
      event.preventDefault();
      setActive(null);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setActive(
        activeArc ? null : arcs[activeIndex]?.group.id ?? null,
      );
      return;
    }
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(
      arcs[(next + arcs.length) % arcs.length]?.group.id ?? null,
    );
  };

  const summary = empty
    ? `${label}. ${emptyLabel}.`
    : `${label}. ${arcs
        .map(
          (arc) =>
            `${arc.group.label} sends ${format(
              arc.outgoing,
            )} and receives ${format(arc.incoming)}`,
        )
        .join(". ")}.`;

  const valueText = activeArc
    ? `${activeArc.group.label}: sends ${format(
        activeArc.outgoing,
      )}, receives ${format(activeArc.incoming)}`
    : emptyLabel;

  return (
    <figure
      ref={figure}
      className={classNames(styles.figure, className)}
      aria-label={label}
    >
      <div ref={frame} className={styles.frame}>
        {empty ? (
          <p className={styles.empty}>{emptyLabel}</p>
        ) : (
          <div
            className={styles.plot}
            role="slider"
            tabIndex={0}
            aria-label={`${label}, explore groups`}
            aria-orientation="horizontal"
            aria-valuemin={1}
            aria-valuemax={arcs.length}
            aria-valuenow={activeIndex + 1}
            aria-valuetext={valueText}
            onKeyDown={onKeyDown}
            onFocus={() => {
              const first = arcs[0];
              if (!currentActive && first) setActive(first.group.id);
            }}
            onBlur={() => setActive(null)}
          >
            <svg
              className={styles.svg}
              viewBox={`0 0 ${chartSize} ${chartSize}`}
              width={actual}
              height={actual}
              aria-hidden="true"
            >
              <g className={styles.ribbons}>
                {ribbons.map((ribbon, index) => {
                  const touching =
                    !activeArc ||
                    ribbon.source === activeArc.index ||
                    ribbon.target === activeArc.index;
                  return (
                    <motion.path
                      key={`${ribbon.source}:${ribbon.target}:${index}`}
                      className={styles.ribbon}
                      d={ribbonPath(ribbon, cx, cy, inner)}
                      data-dim={touching ? undefined : "true"}
                      data-active={touching && activeArc ? "true" : undefined}
                      style={
                        {
                          "--chord-color": ribbon.color,
                        } as CSSProperties
                      }
                      initial={false}
                      animate={{ opacity: touching ? 1 : 0.08 }}
                      transition={{ duration: reduced ? 0 : 0.18 }}
                    >
                      <title>
                        {`${arcs[ribbon.source]?.group.label ?? ""} to ${
                          arcs[ribbon.target]?.group.label ?? ""
                        }: ${format(ribbon.value)}`}
                      </title>
                    </motion.path>
                  );
                })}
              </g>

              {arcs.map((arc, index) => {
                const mid = (arc.start + arc.end) / 2;
                const [labelX, labelY] = point(
                  cx,
                  cy,
                  outer + 15,
                  mid,
                );
                const anchor =
                  Math.sin(mid) > 0.22
                    ? "start"
                    : Math.sin(mid) < -0.22
                      ? "end"
                      : "middle";
                const isActive = activeArc?.index === index;
                return (
                  <g key={arc.group.id}>
                    <motion.path
                      className={styles.arc}
                      d={arcPath(
                        cx,
                        cy,
                        outer,
                        inner,
                        arc.start,
                        arc.end,
                      )}
                      style={
                        {
                          "--chord-color": arc.color,
                        } as CSSProperties
                      }
                      data-active={
                        isActive || undefined
                      }
                      data-dim={
                        activeArc && !isActive ? "true" : undefined
                      }
                      initial={false}
                      animate={{ opacity: activeArc && !isActive ? 0.32 : 1 }}
                      transition={{ duration: reduced ? 0 : 0.18 }}
                      onPointerEnter={() => setActive(arc.group.id)}
                      onClick={() =>
                        setActive(
                          currentActive === arc.group.id
                            ? null
                            : arc.group.id,
                        )
                      }
                    />
                    <text
                      className={styles.arcLabel}
                      data-active={
                        isActive || undefined
                      }
                      x={labelX}
                      y={labelY}
                      textAnchor={anchor}
                      dominantBaseline="middle"
                      transform={
                        Math.sin(mid) > 0.75
                          ? `rotate(28 ${labelX} ${labelY})`
                          : Math.sin(mid) < -0.75
                            ? `rotate(-28 ${labelX} ${labelY})`
                            : undefined
                      }
                    >
                      {arc.group.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        {activeArc && !empty && (
          <p className={styles.readout} aria-live="polite">
            <strong>{activeArc.group.label}</strong>
            <span>
              Sends {format(activeArc.outgoing)} · receives{" "}
              {format(activeArc.incoming)}
            </span>
          </p>
        )}
      </div>

      {legend && !empty && (
        <div className={styles.legendGrid}>
          {arcs.map((arc) => (
            <button
              key={arc.group.id}
              type="button"
              className={styles.legendRow}
              data-active={
                activeArc?.index === arc.index || undefined
              }
              onPointerEnter={() => setActive(arc.group.id)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(arc.group.id)}
              onBlur={() => setActive(null)}
              onClick={() =>
                setActive(
                  currentActive === arc.group.id
                    ? null
                    : arc.group.id,
                )
              }
            >
              <span
                className={styles.legendDot}
                style={
                  {
                    "--chord-color": arc.color,
                  } as CSSProperties
                }
                aria-hidden="true"
              />
              <span>{arc.group.label}</span>
              <strong>{format(arc.total)}</strong>
            </button>
          ))}
        </div>
      )}

      {categories && categories.length > 0 && !empty && (
        <div
          className={styles.categoryLegend}
          role="group"
          aria-label="Categories"
        >
          {categories.map((category, index) => (
            <span key={category.id} className={styles.categoryItem}>
              <span
                className={styles.legendDot}
                style={
                  {
                    "--chord-color": seriesColor(index),
                  } as CSSProperties
                }
                aria-hidden="true"
              />
              {category.label}
            </span>
          ))}
        </div>
      )}

      <p className={styles.srOnly}>{summary}</p>
      <div className={styles.srOnly}>
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">From</th>
              {groups.map((group) => (
                <th key={group.id} scope="col">
                  {group.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((group, row) => (
              <tr key={group.id}>
                <th scope="row">{group.label}</th>
                {groups.map((target, column) => (
                  <td key={target.id}>
                    {format(
                      row === column
                        ? 0
                        : Math.max(0, matrix[row]?.[column] ?? 0),
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
