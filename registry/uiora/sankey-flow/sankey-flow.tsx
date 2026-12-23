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
import { useReducedMotion } from "motion/react";
import {
  formatNumber,
  formatShare,
  seriesColor,
  useElementWidth,
} from "../chart-primitives/chart-primitives";
import { cx as classNames } from "../lib/cx";
import styles from "./sankey-flow.module.css";

export interface SankeyNode {
  id: string;
  label: string;
  /** Stage index. Defaults to the node's longest distance from a source. */
  column?: number;
}

export interface SankeyLink {
  source: string;
  target: string;
  value: number;
}

export interface SankeyFlowProps {
  /** Nodes in the order they stack within a column. */
  nodes: SankeyNode[];
  links: SankeyLink[];
  /** Names the chart, summary, and hidden table. */
  label: string;
  /** Stage names printed above each column. */
  columns?: string[];
  unit?: string;
  /** What the first column adds up to, used in share labels. */
  totalLabel?: string;
  formatValue?: (value: number) => string;
  height?: number;
  /** Controlled particles along ribbons. */
  particles?: boolean;
  defaultParticles?: boolean;
  onParticlesChange?: (on: boolean) => void;
  /** Shows the built-in Flow toggle. */
  particleToggle?: boolean;
  emptyLabel?: string;
  ref?: Ref<HTMLElement>;
  className?: string;
}

interface PositionedNode extends SankeyNode {
  column: number;
  value: number;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

interface PositionedLink extends SankeyLink {
  path: string;
  color: string;
  thickness: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function inferColumns(
  nodes: SankeyNode[],
  links: SankeyLink[],
): Map<string, number> {
  const ids = new Set(nodes.map((node) => node.id));
  const result = new Map<string, number>();
  const locked = new Set<string>();
  nodes.forEach((node) => {
    if (node.column !== undefined) {
      result.set(node.id, Math.max(0, Math.floor(node.column)));
      locked.add(node.id);
    } else {
      result.set(node.id, 0);
    }
  });
  const validLinks = links.filter(
    (link) =>
      ids.has(link.source) &&
      ids.has(link.target) &&
      link.source !== link.target &&
      link.value > 0,
  );
  for (let pass = 0; pass < nodes.length; pass += 1) {
    let changed = false;
    for (const link of validLinks) {
      if (locked.has(link.target)) continue;
      const next = clamp(
        (result.get(link.source) ?? 0) + 1,
        0,
        Math.max(1, nodes.length - 1),
      );
      if (next > (result.get(link.target) ?? 0)) {
        result.set(link.target, next);
        changed = true;
      }
    }
    if (!changed) break;
  }
  nodes.forEach((node) => {
    if (node.column === undefined) {
      const incoming = validLinks.some((link) => link.target === node.id);
      if (!incoming) result.set(node.id, 0);
    }
  });
  return result;
}

function sankeyLayout(
  nodes: SankeyNode[],
  links: SankeyLink[],
  width: number,
  height: number,
  vertical: boolean,
): { nodes: PositionedNode[]; links: PositionedLink[]; count: number } {
  const ids = new Set(nodes.map((node) => node.id));
  const validLinks = links.filter(
    (link) =>
      ids.has(link.source) &&
      ids.has(link.target) &&
      link.source !== link.target &&
      Number.isFinite(link.value) &&
      link.value > 0,
  );
  const columns = inferColumns(nodes, validLinks);
  const count = Math.max(1, ...columns.values()) + 1;
  const inbound = new Map<string, number>();
  const outbound = new Map<string, number>();
  for (const link of validLinks) {
    outbound.set(
      link.source,
      (outbound.get(link.source) ?? 0) + link.value,
    );
    inbound.set(
      link.target,
      (inbound.get(link.target) ?? 0) + link.value,
    );
  }
  const byColumn = Array.from({ length: count }, () => [] as SankeyNode[]);
  nodes.forEach((node) => {
    const column = clamp(columns.get(node.id) ?? 0, 0, count - 1);
    columns.set(node.id, column);
    byColumn[column]?.push(node);
  });
  const values = new Map(
    nodes.map((node) => [
      node.id,
      Math.max(inbound.get(node.id) ?? 0, outbound.get(node.id) ?? 0),
    ]),
  );
  const positioned: PositionedNode[] = [];
  const marginX = vertical ? 10 : 12;
  const marginY = vertical ? 28 : 30;
  const plotWidth = Math.max(40, width - marginX * 2);
  const plotHeight = Math.max(80, height - marginY - 12);

  byColumn.forEach((columnNodes, columnIndex) => {
    const gap = Math.min(
      vertical ? 9 : 8,
      (vertical ? plotWidth : plotHeight) /
        Math.max(12, columnNodes.length * 5),
    );
    const total = columnNodes.reduce(
      (sum, node) => sum + (values.get(node.id) ?? 0),
      0,
    );
    const available =
      (vertical ? plotWidth : plotHeight) - gap * (columnNodes.length - 1);
    let offset = 0;
    for (const node of columnNodes) {
      const amount = values.get(node.id) ?? 0;
      const size =
        total > 0 ? Math.max(3, (amount / total) * available) : 3;
      const stagePosition = vertical
        ? marginY +
          (columnIndex / Math.max(1, count - 1)) * plotHeight
        : marginX +
          (columnIndex / Math.max(1, count - 1)) * plotWidth;
      const crossPosition =
        (vertical ? marginX : marginY) + offset;
      const firstColumn = columnIndex === 0;
      positioned.push({
        ...node,
        column: columnIndex,
        value: amount,
        x: vertical ? crossPosition : stagePosition,
        y: vertical ? stagePosition : crossPosition,
        width: vertical ? size : 8,
        height: vertical ? 8 : size,
        color: firstColumn
          ? seriesColor(
              columnNodes.findIndex((item) => item.id === node.id),
            )
          : "color-mix(in oklab, var(--foreground) 52%, var(--surface))",
      });
      offset += size + gap;
    }
  });

  const byId = new Map(positioned.map((node) => [node.id, node]));
  const outOffsets = new Map<string, number>();
  const inOffsets = new Map<string, number>();
  const positionedLinks: PositionedLink[] = [];
  for (const link of validLinks) {
    const source = byId.get(link.source);
    const target = byId.get(link.target);
    if (!source || !target) continue;
    const sourceTotal = Math.max(1, values.get(source.id) ?? 1);
    const targetTotal = Math.max(1, values.get(target.id) ?? 1);
    const sourceOffset = outOffsets.get(source.id) ?? 0;
    const targetOffset = inOffsets.get(target.id) ?? 0;
    const sourceThickness =
      link.value * (vertical ? source.width : source.height) / sourceTotal;
    const targetThickness =
      link.value * (vertical ? target.width : target.height) / targetTotal;
    const sourceStart = sourceOffset;
    const targetStart = targetOffset;
    outOffsets.set(source.id, sourceOffset + sourceThickness);
    inOffsets.set(target.id, targetOffset + targetThickness);
    const f = (value: number) => value.toFixed(2);
    let path = "";
    if (vertical) {
      const sx0 = source.x + sourceStart;
      const sx1 = sx0 + sourceThickness;
      const tx0 = target.x + targetStart;
      const tx1 = tx0 + targetThickness;
      const sy = source.y + source.height;
      const ty = target.y;
      const middle = (sy + ty) / 2;
      path = `M${f(sx0)} ${f(sy)} C${f(sx0)} ${f(middle)} ${f(tx0)} ${f(middle)} ${f(tx0)} ${f(ty)} L${f(tx1)} ${f(ty)} C${f(tx1)} ${f(middle)} ${f(sx1)} ${f(middle)} ${f(sx1)} ${f(sy)} Z`;
    } else {
      const sy0 = source.y + sourceStart;
      const sy1 = sy0 + sourceThickness;
      const ty0 = target.y + targetStart;
      const ty1 = ty0 + targetThickness;
      const sx = source.x + source.width;
      const tx = target.x;
      const middle = (sx + tx) / 2;
      path = `M${f(sx)} ${f(sy0)} C${f(middle)} ${f(sy0)} ${f(middle)} ${f(ty0)} ${f(tx)} ${f(ty0)} L${f(tx)} ${f(ty1)} C${f(middle)} ${f(ty1)} ${f(middle)} ${f(sy1)} ${f(sx)} ${f(sy1)} Z`;
    }
    positionedLinks.push({
      ...link,
      path,
      color: source.color,
      thickness: sourceThickness,
    });
  }

  return { nodes: positioned, links: positionedLinks, count };
}

export function SankeyFlow({
  nodes,
  links,
  label,
  columns,
  unit = "",
  totalLabel = "the total",
  formatValue,
  height = 340,
  particles,
  defaultParticles = true,
  onParticlesChange,
  particleToggle = true,
  emptyLabel = "No flows yet",
  ref,
  className,
}: SankeyFlowProps) {
  const figure = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => figure.current as HTMLElement);
  const reduced = !!useReducedMotion();
  const measured = useElementWidth(frame, 720);
  const vertical = measured < 420;
  const width = Math.max(240, measured);
  const chartHeight = vertical ? Math.max(480, height) : height;
  const [ownParticles, setOwnParticles] = useState(defaultParticles);
  const animated = particles === undefined ? ownParticles : particles;
  const [activeId, setActiveId] = useState<string | null>(null);
  const layout = useMemo(
    () => sankeyLayout(nodes, links, width, chartHeight, vertical),
    [chartHeight, links, nodes, vertical, width],
  );
  const positive = layout.links.length > 0;
  const firstTotal = Math.max(
    1,
    layout.nodes
      .filter((node) => node.column === 0)
      .reduce((sum, node) => sum + node.value, 0),
  );
  const active = layout.nodes.find((node) => node.id === activeId) ?? null;
  const activeIndex = Math.max(
    0,
    layout.nodes.findIndex((node) => node.id === activeId),
  );

  const setParticles = (on: boolean) => {
    if (particles === undefined) setOwnParticles(on);
    onParticlesChange?.(on);
  };

  const format = (value: number) =>
    formatValue
      ? formatValue(value)
      : formatNumber(value, "en-US", { maximumFractionDigits: 0 });

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!positive) return;
    const keys: Record<string, number> = {
      ArrowRight: activeIndex + 1,
      ArrowDown: activeIndex + 1,
      ArrowLeft: activeIndex - 1,
      ArrowUp: activeIndex - 1,
      Home: 0,
      End: layout.nodes.length - 1,
    };
    if (event.key === "Escape") {
      event.preventDefault();
      setActiveId(null);
      return;
    }
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActiveId(
      layout.nodes[
        (next + layout.nodes.length) % layout.nodes.length
      ]?.id ?? null,
    );
  };

  const summary = !positive
    ? `${label}. ${emptyLabel}.`
    : `${label}. ${layout.nodes
        .filter((node) => node.value > 0)
        .map(
          (node) =>
            `${node.label} ${format(node.value)}${unit ? ` ${unit}` : ""}`,
        )
        .join(". ")}.`;

  const reading = active
    ? `${active.label}, ${format(active.value)}${
        unit ? ` ${unit}` : ""
      }, ${formatShare(active.value / firstTotal)} of ${totalLabel}`
    : emptyLabel;

  return (
    <figure
      ref={figure}
      className={classNames(
        styles.figure,
        vertical && styles.vertical,
        className,
      )}
      aria-label={label}
    >
      <div
        ref={frame}
        className={styles.frame}
        role="application"
        tabIndex={positive ? 0 : -1}
        aria-label={`${label}, explore nodes. ${reading}`}
        onFocus={() => {
          if (!activeId) {
            setActiveId(
              layout.nodes.find((node) => node.value > 0)?.id ?? null,
            );
          }
        }}
        onBlur={() => setActiveId(null)}
        onKeyDown={onKeyDown}
      >
        {!positive ? (
          <p className={styles.empty}>{emptyLabel}</p>
        ) : (
          <svg
            className={styles.svg}
            viewBox={`0 0 ${width} ${chartHeight}`}
            width="100%"
            height={chartHeight}
            aria-hidden="true"
          >
            {columns?.slice(0, layout.count).map((column, index) => {
              if (vertical) {
                if (index === 0) return null;
                const y =
                  28 +
                  (index / Math.max(1, layout.count - 1)) *
                    (chartHeight - 40);
                return (
                  <text
                    key={`${column}-${index}`}
                    className={styles.columnLabel}
                    x={10}
                    y={y - 8}
                  >
                    {column}
                  </text>
                );
              }
              const x =
                12 +
                (index / Math.max(1, layout.count - 1)) *
                  Math.max(1, width - 24);
              return (
                <text
                  key={`${column}-${index}`}
                  className={styles.columnLabel}
                  x={x}
                  y={14}
                  textAnchor={
                    index === 0
                      ? "start"
                      : index === layout.count - 1
                        ? "end"
                        : "middle"
                  }
                >
                  {column}
                </text>
              );
            })}

            <g>
              {layout.links.map((link, index) => {
                const touches =
                  !active ||
                  link.source === active.id ||
                  link.target === active.id;
                return (
                  <g key={`${link.source}:${link.target}:${index}`}>
                    <path
                      className={styles.ribbon}
                      d={link.path}
                      data-dim={touches ? undefined : "true"}
                      data-active={
                        active && touches ? "true" : undefined
                      }
                      style={
                        {
                          "--sankey-color": link.color,
                        } as CSSProperties
                      }
                    >
                      <title>
                        {`${link.source} to ${link.target}: ${format(
                          link.value,
                        )}`}
                      </title>
                    </path>
                    {animated && !reduced && (
                      <>
                        <circle
                          className={styles.particle}
                          r={1.35}
                          data-dim={touches ? undefined : "true"}
                        >
                          <animateMotion
                            dur={`${2.8 + (index % 4) * 0.35}s`}
                            repeatCount="indefinite"
                            path={link.path}
                          />
                        </circle>
                        <circle
                          className={styles.particle}
                          r={1.15}
                          data-dim={touches ? undefined : "true"}
                        >
                          <animateMotion
                            dur={`${2.8 + (index % 4) * 0.35}s`}
                            begin="-1.3s"
                            repeatCount="indefinite"
                            path={link.path}
                          />
                        </circle>
                      </>
                    )}
                  </g>
                );
              })}
            </g>

            {layout.nodes.map((node) => {
              const siblings = layout.nodes.filter(
                (item) => item.column === node.column,
              );
              const siblingIndex = siblings.findIndex(
                (item) => item.id === node.id,
              );
              const labelLift =
                vertical && siblingIndex % 2 === 1 ? 20 : 8;
              return (
                <g
                  key={node.id}
                  className={styles.nodeGroup}
                  data-active={active?.id === node.id || undefined}
                  onPointerEnter={() => setActiveId(node.id)}
                  onPointerLeave={() => setActiveId(null)}
                >
                <rect
                  className={styles.node}
                  x={node.x}
                  y={node.y}
                  width={Math.max(3, node.width)}
                  height={Math.max(3, node.height)}
                  rx={Math.min(4, node.width / 2, node.height / 2)}
                  style={
                    {
                      "--sankey-node": node.color,
                    } as CSSProperties
                  }
                />
                <text
                  className={styles.nodeLabel}
                  x={vertical ? node.x + node.width / 2 : node.x + 12}
                  y={
                    vertical
                      ? node.y - labelLift
                      : node.y + Math.min(14, node.height / 2)
                  }
                  textAnchor={vertical ? "middle" : "start"}
                >
                  <tspan>{node.label}</tspan>
                  {!vertical && (
                    <tspan
                      x={node.x + 12}
                      dy={13}
                      className={styles.nodeValue}
                    >
                      {format(node.value)}
                    </tspan>
                  )}
                </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>

      <div className={styles.footer}>
        <p className={styles.readout} aria-live="polite">
          {active ? (
            <>
              <strong>{active.label}</strong>
              <span>
                {format(active.value)}
                {unit ? ` ${unit}` : ""} ·{" "}
                {formatShare(active.value / firstTotal)} of {totalLabel}
              </span>
            </>
          ) : (
            <span>Trace a node to read its incoming and outgoing share.</span>
          )}
        </p>
        {particleToggle && positive && (
          <button
            type="button"
            className={styles.flowButton}
            aria-pressed={animated}
            onClick={() => setParticles(!animated)}
          >
            <span className={styles.flowDots} aria-hidden="true">
              ···
            </span>
            Flow
          </button>
        )}
      </div>

      <p className={styles.srOnly}>{summary}</p>
      <div className={styles.srOnly}>
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">From</th>
              <th scope="col">To</th>
              <th scope="col">Value</th>
              <th scope="col">Share of {totalLabel}</th>
            </tr>
          </thead>
          <tbody>
            {layout.links.map((link, index) => (
              <tr key={`${link.source}:${link.target}:${index}`}>
                <th scope="row">
                  {layout.nodes.find((node) => node.id === link.source)
                    ?.label ?? link.source}
                </th>
                <td>
                  {layout.nodes.find((node) => node.id === link.target)
                    ?.label ?? link.target}
                </td>
                <td>
                  {format(link.value)} {unit}
                </td>
                <td>{formatShare(link.value / firstTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
