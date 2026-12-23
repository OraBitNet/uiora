"use client";

import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
} from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import {
  chartSpring,
  formatNumber,
  formatShare,
  seriesColor,
  useElementWidth,
  VisuallyHidden,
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
  id: string;
  from: PositionedNode;
  to: PositionedNode;
  start: number;
  end: number;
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
      result.set(node.id, clamp(Math.floor(node.column), 0, Math.max(1, nodes.length - 1)));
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
  const gap = 14;
  const size = 10;
  const crossSize = Math.max(1, (vertical ? width : height) - 4);
  const gutter = clamp(32 + Math.max(0, ...byColumn[count - 1].map((node) => node.label.length)) * 9.75, 88, width * 0.25);
  const axisSize = vertical ? height - 50 : width - gutter;
  const scale = Math.min(...byColumn.map((entries) => {
    const sum = entries.reduce((total, node) => total + (values.get(node.id) ?? 0), 0);
    return Math.max(1, crossSize - gap * (entries.length - 1)) / Math.max(1, sum);
  }));
  const positioned: PositionedNode[] = [];
  byColumn.forEach((entries, column) => {
    const total = entries.reduce((sum, node) => sum + (values.get(node.id) ?? 0) * scale, 0);
    let offset = crossSize + 4 - total - gap * (entries.length - 1);
    entries.forEach((node, index) => {
      const value = values.get(node.id) ?? 0;
      if (!value) return;
      positioned.push({
        ...node,
        column,
        value,
        x: column * axisSize / (count - 1),
        y: offset,
        width: size,
        height: value * scale,
        color: column === 0 ? seriesColor(index) : "var(--text-secondary)",
      });
      offset += value * scale + gap;
    });
  });
  const byId = new Map(positioned.map((node) => [node.id, node]));
  const usedSource = new Map<string, number>();
  const usedTarget = new Map<string, number>();
  const positionedLinks: PositionedLink[] = [];
  for (const link of validLinks) {
    const from = byId.get(link.source);
    const to = byId.get(link.target);
    if (!from || !to || from.column >= to.column) continue;
    const start = usedSource.get(from.id) ?? from.y;
    const end = usedTarget.get(to.id) ?? to.y;
    const thickness = link.value * scale;
    usedSource.set(from.id, start + thickness);
    usedTarget.set(to.id, end + thickness);
    positionedLinks.push({
      ...link,
      id: `${link.source}:${link.target}:${positionedLinks.length}`,
      from, to, start, end, thickness,
    });
  }
  positionedLinks.sort((left, right) => left.from.column - right.from.column);
  return { nodes: positioned, links: positionedLinks, count };
}

function ribbon(link: PositionedLink, share: number) {
  const left = link.from.x + link.from.width;
  const right = link.to.x;
  const middle = (left + right) / 2;
  const top = link.start;
  const end = link.end;
  const depth = share * link.thickness;
  return `M${left} ${top} C${middle} ${top} ${middle} ${end} ${right} ${end} L${right} ${end + depth} C${middle} ${end + depth} ${middle} ${top + depth} ${left} ${top + depth} Z`;
}

function trace(links: PositionedLink[], node?: PositionedNode, link?: PositionedLink) {
  const portions = new Map<string, number>();
  const paths = new Map<string, number>();
  if (node) portions.set(node.id, 1);
  if (link) {
    paths.set(link.id, 1);
    portions.set(link.source, link.value / link.from.value);
    portions.set(link.target, link.value / link.to.value);
  }
  if (!node && !link) return { portions, paths };
  for (const entry of links) {
    if (entry.from.column < (node?.column ?? link?.to.column ?? 0)) continue;
    const share = portions.get(entry.source) ?? 0;
    if (!share) continue;
    paths.set(entry.id, share);
    portions.set(entry.target, (portions.get(entry.target) ?? 0) + share * entry.value / entry.to.value);
  }
  for (const entry of [...links].reverse()) {
    if (entry.to.column > (node?.column ?? link?.from.column ?? 0)) continue;
    const share = portions.get(entry.target) ?? 0;
    if (!share) continue;
    paths.set(entry.id, share);
    portions.set(entry.source, (portions.get(entry.source) ?? 0) + share * entry.value / entry.from.value);
  }
  return { portions, paths };
}

function Particles({ width, height, vertical, links, paths, focused }: {
  width: number;
  height: number;
  vertical: boolean;
  links: PositionedLink[];
  paths: Map<string, number>;
  focused: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const visible = useInView(canvas);
  useEffect(() => {
    const element = canvas.current;
    if (!element || !visible) return;
    const context = element.getContext("2d");
    if (!context) return;
    const density = Math.min(3, window.devicePixelRatio);
    element.width = Math.round(width * density);
    element.height = Math.round(height * density);
    if (vertical) context.setTransform(0, density, density, 0, 0, 0);
    else context.scale(density, density);
    const theme = getComputedStyle(element);
    let animation = 0;
    const draw = (now: number) => {
      context.clearRect(0, 0, vertical ? height : width, vertical ? width : height);
      links.forEach((link, index) => {
        const count = Math.min(34, Math.ceil(link.thickness / 2.5));
        const span = link.to.x - link.from.x - link.from.width;
        if (span <= 0) return;
        const share = paths.get(link.id) ?? 0;
        context.beginPath();
        context.fillStyle = share ? theme.color : theme.getPropertyValue("--foreground");
        context.globalAlpha = focused ? share ? 0.9 : 0.12 : 0.42;
        for (let particle = 0; particle < count; particle++) {
          const phase = (now * 0.045 / span + particle * 0.618 + index * 0.382) % 1;
          const along = link.from.x + link.from.width + span * phase;
          const blend = phase * phase * (3 - 2 * phase);
          const lane = ((particle * 0.423 + index * 0.74) % 1) * 0.9 + 0.05;
          const cross = link.start + (link.end - link.start) * blend + lane * link.thickness * (share || 1);
          context.moveTo(along + 1.2, cross);
          context.arc(along, cross, 1.2, 0, Math.PI * 2);
        }
        context.fill();
      });
      animation = requestAnimationFrame(draw);
    };
    animation = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animation);
  }, [width, height, vertical, links, paths, focused, visible]);
  return <canvas ref={canvas} className={styles.particles} />;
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
  const width = Math.max(1, measured);
  const chartHeight = vertical ? Math.max(480, height) : Math.max(height, 120);
  const [ownParticles, setOwnParticles] = useState(defaultParticles);
  const animated = particles ?? ownParticles;
  const [activeId, setActiveId] = useState<string | null>(null);
  const [cursor, setCursor] = useState<[number, number] | null>(null);
  const layout = useMemo(
    () => sankeyLayout(nodes, links, width, chartHeight, vertical),
    [chartHeight, links, nodes, vertical, width],
  );
  const positive = layout.links.length > 0;
  const total = Math.max(1, layout.nodes.reduce((sum, node) => sum + (node.column === 0 ? node.value : 0), 0));
  const active = layout.nodes.find((node) => node.id === activeId);
  const selected = layout.links.find((link) => link.id === activeId);
  const focused = Boolean(active || selected);
  const { paths, portions } = useMemo(
    () => trace(layout.links, active, selected),
    [layout.links, active, selected],
  );
  const format = formatValue ?? formatNumber;
  const share = (value: number) => formatShare(value, "en-US", 0);
  const transition = reduced ? { duration: 0 } : chartSpring.morph;
  const setParticles = (on: boolean) => {
    if (particles === undefined) setOwnParticles(on);
    onParticlesChange?.(on);
  };
  const clear = () => {
    setActiveId(null);
    setCursor(null);
  };
  const pick = (event: PointerEvent, id: string) => {
    const rect = frame.current?.getBoundingClientRect();
    if (!rect) return;
    if (event.pointerType === "touch" && activeId === id) {
      clear();
      return;
    }
    setActiveId(id);
    setCursor([event.clientX - rect.left, event.clientY - rect.top]);
  };
  const handlers = (id: string) => ({
    onPointerMove: (event: PointerEvent) => {
      if (event.pointerType !== "touch") pick(event, id);
    },
    onPointerDown: (event: PointerEvent) => pick(event, id),
    onPointerLeave: (event: PointerEvent) => {
      if (event.pointerType !== "touch") clear();
    },
  });
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!positive) return;
    if (event.key === "Escape") {
      event.preventDefault();
      clear();
      return;
    }
    const node = active ?? selected?.from ?? layout.nodes[0];
    const nextStage = vertical ? "ArrowDown" : "ArrowRight";
    const prevStage = vertical ? "ArrowUp" : "ArrowLeft";
    const nextNode = vertical ? "ArrowRight" : "ArrowDown";
    const prevNode = vertical ? "ArrowLeft" : "ArrowUp";
    const key = event.key;
    if (![nextStage, prevStage, nextNode, prevNode, "Home", "End"].includes(key)) return;
    event.preventDefault();
    setCursor(null);
    if (key === nextNode || key === prevNode) {
      const siblings = layout.nodes.filter((entry) => entry.column === node.column);
      const index = siblings.indexOf(node) + (key === nextNode ? 1 : -1);
      setActiveId(siblings[clamp(index, 0, siblings.length - 1)].id);
      return;
    }
    const stage = key === "Home" ? 0 : key === "End" ? layout.count - 1 : node.column + (key === nextStage ? 1 : -1);
    const distance = (entry: PositionedNode) => Math.abs(entry.y + entry.height / 2 - node.y - node.height / 2);
    const nearest = layout.nodes.filter((entry) => entry.column === stage)
      .sort((left, right) => distance(left) - distance(right))[0];
    if (nearest) setActiveId(nearest.id);
  };
  const center = active ? active.y + active.height / 2 : 0;
  const anchor = cursor ?? (vertical ? [center, active?.x ?? 0] : [active?.x ?? 0, center]);
  const tipWidth = Math.min(width, 214);
  const destination = active && layout.links.filter((link) => link.source === active.id)
    .map((link) => `${link.to.label}: ${format(link.value)}`).join(", ");
  return (
    <figure ref={figure} className={classNames(styles.figure, className)} aria-label={label}>
      {positive && columns && !vertical && (
        <div className={styles.columns} aria-hidden="true">
          {columns.slice(0, layout.count).map((name, index) => {
            const start = layout.nodes.find((node) => node.column === index)?.x ?? 0;
            const next = layout.nodes.find((node) => node.column === index + 1)?.x ?? width;
            return <span key={name} style={{ left: start, width: next - start }}>{name}</span>;
          })}
        </div>
      )}
      <div
        ref={frame}
        className={styles.frame}
        role="application"
        tabIndex={positive ? 0 : -1}
        aria-label={`${label}, use the arrow keys to explore flows. Escape clears the selection.`}
        onFocus={() => {
          if (positive && !activeId) setActiveId(layout.nodes[0].id);
        }}
        onBlur={clear}
        onKeyDown={onKeyDown}
        style={{ height: chartHeight }}
      >
        {!positive ? <p className={styles.empty}>{emptyLabel}</p> : (
          <div aria-hidden="true">
            <svg className={styles.svg} width="100%" height={chartHeight} aria-hidden="true">
              <g transform={vertical ? "matrix(0 1 1 0 0 0)" : undefined}>
                {layout.links.map((link) => (
                  <motion.g
                    key={link.id}
                    initial={reduced ? false : { scaleY: 0 }}
                    whileInView={{ scaleY: 1 }}
                    viewport={{ once: true }}
                    transition={transition}
                    {...handlers(link.id)}
                  >
                    <motion.path
                      fill={link.from.color}
                      initial={false}
                      animate={{ d: ribbon(link, 1), opacity: (link.from.column ? 0.12 : 0.22) * (focused ? 0.4 : 1) }}
                      transition={transition}
                    />
                    <motion.path
                      fill="var(--series-1)"
                      opacity={0.4}
                      initial={false}
                      animate={{ d: ribbon(link, paths.get(link.id) ?? 0) }}
                      transition={transition}
                    />
                  </motion.g>
                ))}
                {layout.nodes.map((node) => (
                  <motion.g
                    key={node.id}
                    {...handlers(node.id)}
                    initial={reduced ? false : { scaleY: 0 }}
                    whileInView={{ scaleY: 1 }}
                    viewport={{ once: true }}
                    transition={transition}
                  >
                    <motion.rect
                      width={node.width}
                      rx={2.5}
                      fill={node.color}
                      initial={false}
                      animate={{ x: node.x, y: node.y, height: node.height, opacity: focused ? 0.42 : 1 }}
                      transition={transition}
                    />
                    <motion.rect
                      width={node.width}
                      rx={2.5}
                      fill="var(--series-1)"
                      initial={false}
                      animate={{ x: node.x, y: node.y, height: node.height * (portions.get(node.id) ?? 0) }}
                      transition={transition}
                    />
                  </motion.g>
                ))}
              </g>
            </svg>
            {animated && !reduced && (
              <Particles width={width} height={chartHeight} vertical={vertical} links={layout.links} paths={paths} focused={focused} />
            )}
            {layout.nodes.map((node) => {
              const left = vertical ? Math.max(0, Math.min(node.y, width - 32)) : node.x + node.width + 7;
              const next = layout.nodes.find((entry) => entry.column === node.column + 1)?.x ?? width;
              return (
                <motion.div
                  key={vertical ? `vertical-${node.id}` : node.id}
                  className={styles.nodeLabel}
                  data-inline={!vertical && node.height < 32 || undefined}
                  style={{ width: vertical ? Math.max(32, node.height + 8) : Math.max(0, next - left - 4) }}
                  initial={false}
                  animate={{ x: left, y: vertical ? node.x + 15 : node.y + node.height / 2 }}
                  transition={transition}
                  data-upright={vertical || undefined}
                  {...handlers(node.id)}
                >
                  <span>{node.label}</span>
                  <span>{format(node.value)}</span>
                </motion.div>
              );
            })}
          </div>
        )}
        {focused && (
          <div
            className={styles.tip}
            style={{
              width: tipWidth,
              left: clamp(anchor[0] + tipWidth + 16 <= width ? anchor[0] + 16 : anchor[0] - tipWidth - 16, 0, width - tipWidth),
              top: clamp(anchor[1] + 16, 0, chartHeight - 100),
            }}
            aria-live="polite"
            aria-atomic="true"
          >
            {active && (
              <>
                <strong>{active.label}</strong>
                <span>{format(active.value)} {unit}</span>
                <span>{share(active.value / total)} of {totalLabel}</span>
                {destination && <VisuallyHidden>Flows to {destination}</VisuallyHidden>}
              </>
            )}
            {selected && (
              <>
                <strong>{selected.from.label} to {selected.to.label}</strong>
                <span>{format(selected.value)} {unit}</span>
                <span>{share(selected.value / selected.from.value)} of {selected.from.label}, {share(selected.value / selected.to.value)} of {selected.to.label}</span>
              </>
            )}
          </div>
        )}
      </div>
      {particleToggle && positive && (!reduced || particles !== undefined) && (
        <button
          type="button"
          className={styles.flowButton}
          aria-pressed={animated}
          onClick={() => setParticles(!animated)}
        >
          <svg width="14" height="12" aria-hidden="true" fill="currentColor">
            <circle cx="2" cy="7" r="1.5" /><circle cx="7" cy="6" r="1.5" /><circle cx="12" cy="5" r="1.5" />
          </svg>
          Flow
        </button>
      )}
      <VisuallyHidden>
        {positive && !focused && <p>{label}. {format(total)} {unit}, 100% of {totalLabel}.</p>}
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">From</th>
              <th scope="col">To</th>
              <th scope="col">Value</th>
              <th scope="col">Share of source</th>
            </tr>
          </thead>
          <tbody>
            {layout.links.map((link) => (
              <tr key={link.id}>
                <th scope="row">{link.from.label}</th>
                <td>{link.to.label}</td>
                <td>{format(link.value)} {unit}</td>
                <td>{share(link.value / link.from.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </VisuallyHidden>
    </figure>
  );
}
