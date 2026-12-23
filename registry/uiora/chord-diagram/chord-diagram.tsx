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
  ChartTooltip,
  chartSpring,
  formatShare,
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
  color: string;
}

interface Endpoint {
  index: number;
  value: number;
  start: number;
  end: number;
}

interface RibbonDatum {
  source: Endpoint;
  target: Endpoint;
  color: string;
}

const TAU = Math.PI * 2;

function point(center: number, radius: number, angle: number) {
  return [center + Math.sin(angle) * radius, center - Math.cos(angle) * radius];
}

function ribbonPath({ source, target }: RibbonDatum, center: number, radius: number) {
  const at = (angle: number) => point(center, radius, angle).map((value) => value.toFixed(2)).join(" ");
  const edge = ({ start, end }: Endpoint) =>
    `A${radius} ${radius} 0 ${end - start > Math.PI ? 1 : 0} 1 ${at(end)}`;
  return `M${at(source.start)} ${edge(source)} Q${center} ${center} ${at(target.start)} ${edge(target)} Q${center} ${center} ${at(source.start)} Z`;
}

function buildChord(groups: ChordGroup[], matrix: number[][], categories?: ChordCategory[]) {
  const flows = groups.map((_, row) => groups.map((__, column) => {
    const value = matrix[row]?.[column];
    return row !== column && Number.isFinite(value) && value > 0 ? value : 0;
  }));
  const sent = flows.map((row) => row.reduce((sum, value) => sum + value, 0));
  const total = sent.reduce((sum, value) => sum + value, 0);
  const ribbons: RibbonDatum[] = [];
  const gap = Math.min(0.06, Math.PI / groups.length);
  const unit = total ? (TAU - gap * groups.length) / total : 0;
  let cursor = gap / 2;
  const arcs = groups.map((group, index): ArcDatum => {
    const start = cursor;
    const end = start + sent[index] * unit;
    cursor = end + gap;
    const category = categories?.findIndex((entry) => entry.id === group.category) ?? -1;
    return {
      group, index, start, end,
      outgoing: sent[index],
      incoming: flows.reduce((sum, row) => sum + row[index], 0),
      color: seriesColor(category < 0 ? index : category),
    };
  });
  const edges = flows.map((row, index) => {
    let angle = arcs[index].start;
    const targets: Endpoint[] = [];
    for (let offset = 1; offset < row.length; offset++) {
      const column = (index + offset) % row.length;
      const value = row[column];
      const start = angle;
      angle += value * unit;
      targets[column] = { index, value, start, end: angle };
    }
    return targets;
  });
  for (const arc of arcs) {
    for (let column = arc.index + 1; column < arcs.length; column++) {
      const source = edges[arc.index][column];
      const target = edges[column][arc.index];
      if (source.value || target.value) {
        const color = source.value >= target.value ? arc.color : arcs[column].color;
        ribbons.push({ source, target, color });
      }
    }
  }
  return { arcs, ribbons, total, flows };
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
  const measured = useElementWidth(frame, size);
  const chartSize = Math.max(1, Math.min(size, measured));
  const center = chartSize / 2;
  const outer = Math.max(1, center - 34);
  const inner = Math.max(1, outer - 12);
  const [ownActive, setOwnActive] = useState<string | null>(defaultActive);
  const currentActive = active === undefined ? ownActive : active;
  const [pinned, setPinned] = useState<string | null>(active === undefined ? defaultActive : active);
  const [flow, setFlow] = useState<readonly [string, string] | null>(null);
  const { arcs, ribbons, total, flows } = useMemo(
    () => buildChord(groups, matrix, categories),
    [categories, groups, matrix],
  );
  const empty = total === 0;
  const currentFlow = flow && ribbons.find(({ source, target }) =>
    arcs[source.index].group.id === flow[0] && arcs[target.index].group.id === flow[1],
  );
  const showFlow = ({ source, target }: RibbonDatum) => {
    setFlow([arcs[source.index].group.id, arcs[target.index].group.id]);
  };
  const activeArc = arcs.find((arc) => arc.group.id === currentActive);
  const activeIndex = activeArc?.index ?? 0;
  const related = useMemo(() => ribbons.filter(({ source, target }) =>
    source.index === activeIndex || target.index === activeIndex,
  ).sort((first, second) =>
    second.source.value + second.target.value - first.source.value - first.target.value,
  ), [activeIndex, ribbons]);
  const strongest = related[0];
  const partner = strongest && arcs[strongest.source.index === activeIndex
    ? strongest.target.index : strongest.source.index];
  const format = (value: number) => formatValue ? formatValue(value) : formatNumber(value);
  const setActive = (id: string | null) => {
    setFlow(null);
    if (active === undefined) setOwnActive(id);
    if (currentActive !== id) onActiveChange?.(id);
  };
  const clearPreview = () => {
    setActive(pinned);
  };
  const pin = (id: string | null) => {
    const next = id === pinned ? null : id;
    setPinned(next);
    setActive(next);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (empty) return;
    const keys: Record<string, number> = {
      ArrowRight: activeIndex + 1,
      ArrowLeft: activeIndex - 1,
      Home: 0,
      End: arcs.length - 1,
    };
    if (event.key === "Escape") {
      event.preventDefault();
      pin(null);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      pin(arcs[activeIndex].group.id);
    } else if ((event.key === "ArrowUp" || event.key === "ArrowDown") && related.length) {
      event.preventDefault();
      const index = currentFlow ? related.indexOf(currentFlow) : -1;
      const next = event.key === "ArrowDown" ? index + 1 : Math.max(0, index) - 1;
      setActive(arcs[activeIndex].group.id);
      showFlow(related[(next + related.length) % related.length]);
    } else if (Object.hasOwn(keys, event.key)) {
      event.preventDefault();
      setActive(arcs[(keys[event.key] + arcs.length) % arcs.length].group.id);
    }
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

  const sourceLabel = currentFlow && arcs[currentFlow.source.index].group.label;
  const targetLabel = currentFlow && arcs[currentFlow.target.index].group.label;
  const valueText = currentFlow
    ? `${sourceLabel} to ${targetLabel}: ${format(currentFlow.source.value)}, ${targetLabel} to ${sourceLabel}: ${format(currentFlow.target.value)}`
    : activeArc ? `${activeArc.group.label}: sends ${format(activeArc.outgoing)}, receives ${format(activeArc.incoming)}`
    : empty ? emptyLabel : "No group selected";
  const anchor = currentFlow?.source ?? activeArc;
  const [anchorX, anchorY] = anchor ? point(center, inner, (anchor.start + anchor.end) / 2) : [center, center];
  const tooltipX = Math.min(center, 102);
  const transition = reduced ? { duration: 0 } : chartSpring.morph;

  return (
    <figure
      ref={figure}
      className={classNames(styles.figure, className)}
      aria-label={label}
    >
      <div className={styles.body}>
        <div ref={frame} className={styles.frame} style={{ width: size }}>
          {empty ? (
            <p className={styles.empty}>{emptyLabel}</p>
          ) : (
            <div
              className={styles.plot}
              role="slider"
              tabIndex={0}
              aria-label={`${label}, explore groups. Left and right change groups, up and down read flows, Enter isolates a group.`}
              aria-valuemin={1}
              aria-valuemax={arcs.length}
              aria-valuenow={activeIndex + 1}
              aria-valuetext={valueText}
              onKeyDown={onKeyDown}
              onFocus={(event) => {
                if (event.currentTarget.matches(":focus-visible") && !activeArc) setActive(arcs[0].group.id);
              }}
              onBlur={clearPreview}
              onPointerLeave={clearPreview}
            >
              <svg className={styles.svg} viewBox={`0 0 ${chartSize} ${chartSize}`} aria-hidden="true">
                <circle className={styles.track} cx={center} cy={center} r={inner + 6} />
                {ribbons.map((ribbon) => {
                  const { source, target } = ribbon;
                  const touches = activeArc && (source.index === activeIndex || target.index === activeIndex);
                  const highlighted = currentFlow ? currentFlow === ribbon : touches;
                  const sourceId = arcs[source.index].group.id;
                  const targetId = arcs[target.index].group.id;
                  return (
                    <motion.path
                      key={`${sourceId}:${targetId}:${source.end - source.start > Math.PI}:${target.end - target.start > Math.PI}`}
                      className={styles.ribbon}
                      initial={false}
                      animate={{ d: ribbonPath(ribbon, center, Math.max(1, inner - 3)) }}
                      transition={transition}
                      style={{ "--chord-color": ribbon.color } as CSSProperties}
                      data-active={highlighted ? currentFlow ? "flow" : "group" : undefined}
                      data-dim={!highlighted && (activeArc || currentFlow) ? true : undefined}
                      onPointerEnter={() => showFlow(ribbon)}
                      onPointerLeave={() => setFlow(null)}
                      onClick={() => pin(source.value >= target.value ? sourceId : targetId)}
                    />
                  );
                })}
                {arcs.map((arc) => {
                  const mid = (arc.start + arc.end) / 2;
                  const [labelX, labelY] = point(center, outer + 13, mid);
                  const rotation = mid * 180 / Math.PI + (Math.cos(mid) < 0 ? 180 : 0);
                  const highlighted = currentFlow
                    ? [currentFlow.source.index, currentFlow.target.index].includes(arc.index)
                    : activeArc === arc;
                  const canLabel = (arc.end - arc.start) * (outer + 13) >= arc.group.label.length * 6;
                  return (
                    <g
                      key={arc.group.id}
                      data-active={highlighted || undefined}
                      data-dim={!highlighted && (activeArc || currentFlow) ? true : undefined}
                      onPointerEnter={() => setActive(arc.group.id)}
                      onPointerLeave={clearPreview}
                      onClick={() => pin(arc.group.id)}
                    >
                      {arc.outgoing > 0 && (
                        <motion.path
                          key={String(arc.end - arc.start > Math.PI)}
                          className={styles.arc}
                          initial={false}
                          animate={{ d: arcPath(center, center, outer, inner, arc.start, arc.end) }}
                          transition={transition}
                          style={{ "--chord-color": arc.color } as CSSProperties}
                        />
                      )}
                      {canLabel && (
                        <text
                          className={styles.arcLabel}
                          transform={`translate(${labelX} ${labelY}) rotate(${rotation})`}
                          textAnchor="middle"
                          dominantBaseline="middle"
                        >
                          {arc.group.label}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
              {anchor && (
                <ChartTooltip
                  x={anchorX > center ? tooltipX : chartSize - tooltipX}
                  y={anchorY}
                  placement={anchorY < center ? "bottom" : "top"}
                  className={styles.tooltip}
                  visible
                >
                  {currentFlow ? (
                    <>
                      <span>{sourceLabel} → {targetLabel} <strong>{format(currentFlow.source.value)}</strong></span>
                      <span>{targetLabel} → {sourceLabel} <strong>{format(currentFlow.target.value)}</strong></span>
                      <small>{formatShare((currentFlow.source.value + currentFlow.target.value) / total, "en-US", 0)} of all flows</small>
                    </>
                  ) : activeArc && (
                    <>
                      <small>{activeArc.group.label}</small>
                      <span>Sent <strong>{format(activeArc.outgoing)}</strong></span>
                      <span>Received <strong>{format(activeArc.incoming)}</strong></span>
                      {partner && <small>Most with {partner.group.label}</small>}
                    </>
                  )}
                </ChartTooltip>
              )}
            </div>
          )}
        </div>
        {legend && !empty && (
          <div className={styles.legendGrid} role="group" aria-label={`${label} senders`}>
            {arcs.map((arc) => (
              <button
                key={arc.group.id}
                type="button"
                className={styles.legendRow}
                aria-pressed={(active === undefined ? pinned : active) === arc.group.id}
                data-active={(activeArc === arc && !currentFlow) || undefined}
                data-dim={(activeArc && activeArc !== arc && !currentFlow) || undefined}
                onPointerEnter={() => setActive(arc.group.id)}
                onPointerLeave={clearPreview}
                onFocus={() => setActive(arc.group.id)}
                onBlur={clearPreview}
                onClick={() => pin(arc.group.id)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") pin(null);
                }}
              >
                <span className={styles.legendDot} style={{ "--chord-color": arc.color } as CSSProperties} aria-hidden="true" />
                <span>{arc.group.label}</span>
                <strong>{format(arc.outgoing)}</strong>
              </button>
            ))}
          </div>
        )}
      </div>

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
          <caption>{label}, rows send to columns</caption>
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
                    {row === column ? null : format(flows[row][column])}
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
