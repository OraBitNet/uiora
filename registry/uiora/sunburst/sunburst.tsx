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
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ChartTooltip,
  chartSpring,
  formatNumber,
  formatShare,
  RollingNumber,
  seriesColor,
  useElementWidth,
} from "../chart-primitives/chart-primitives";
import { cx as classNames } from "../lib/cx";
import styles from "./sunburst.module.css";

export interface SunburstNode {
  id: string;
  label: string;
  /** Optional leaf value. A branch total is always the sum of its children. */
  value?: number;
  children?: SunburstNode[];
}

export interface SunburstProps {
  /** Root node. Branch totals are derived from children. */
  data: SunburstNode;
  /** Names the chart, summary, and hidden table. */
  label: string;
  formatValue?: (value: number) => string;
  /** Number of rings visible around the center at once. */
  depth?: number;
  /** Largest diameter in pixels. */
  size?: number;
  /** Controlled focused node id. */
  focus?: string;
  defaultFocus?: string;
  onFocusChange?: (id: string) => void;
  legend?: boolean;
  emptyLabel?: string;
  ref?: Ref<HTMLElement>;
  className?: string;
}

interface TreeNode {
  node: SunburstNode;
  parent: TreeNode | null;
  children: TreeNode[];
  total: number;
  topIndex: number;
  depth: number;
}

interface ArcDatum {
  node: TreeNode;
  depth: number;
  start: number;
  end: number;
  color: string;
}

const TAU = Math.PI * 2;
function nodeColor(node: TreeNode) {
  const base = node.topIndex === 4 ? "color-mix(in oklab, var(--text-muted) 60%, var(--surface))" : seriesColor(node.topIndex);
  const strength = Math.max(30, 100 - 25 * (node.depth - 1));
  return `color-mix(in oklab, ${base} ${strength}%, var(--surface))`;
}

function pathTo(node: TreeNode) {
  const path: TreeNode[] = [];
  let current: TreeNode | null = node;
  while (current) {
    path.unshift(current);
    current = current.parent;
  }
  return path;
}

/**
 * Ring band built from four cubic segments. Keeping the command structure
 * constant lets Motion interpolate the path without SVG arc flags, which
 * cannot be interpolated as fractional values.
 */
function arcBandPath(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  start: number,
  end: number,
): string {
  const sweep = Math.max(
    0.0001,
    Math.min(end - start, TAU - 0.0001),
  );
  const segments = 4;
  const step = sweep / segments;
  const handle = (4 / 3) * Math.tan(step / 4);
  const inner = Math.max(0, Math.min(rInner, rOuter));
  const point = (radius: number, angle: number) =>
    [
      cx + radius * Math.sin(angle),
      cy - radius * Math.cos(angle),
    ] as const;
  const fmt = (value: number) => value.toFixed(2);
  const commands: string[] = [];

  const outerStart = point(rOuter, start);
  commands.push(`M${fmt(outerStart[0])} ${fmt(outerStart[1])}`);
  for (let index = 0; index < segments; index += 1) {
    const from = start + index * step;
    const to = from + step;
    const p0 = point(rOuter, from);
    const p1 = point(rOuter, to);
    commands.push(
      `C${fmt(p0[0] + handle * rOuter * Math.cos(from))} ${fmt(
        p0[1] + handle * rOuter * Math.sin(from),
      )} ${fmt(p1[0] - handle * rOuter * Math.cos(to))} ${fmt(
        p1[1] - handle * rOuter * Math.sin(to),
      )} ${fmt(p1[0])} ${fmt(p1[1])}`,
    );
  }

  const innerEnd = point(inner, start + sweep);
  commands.push(`L${fmt(innerEnd[0])} ${fmt(innerEnd[1])}`);
  for (let index = segments - 1; index >= 0; index -= 1) {
    const from = start + index * step;
    const to = from + step;
    const p0 = point(inner, from);
    const p1 = point(inner, to);
    commands.push(
      `C${fmt(p1[0] - handle * inner * Math.cos(to))} ${fmt(
        p1[1] - handle * inner * Math.sin(to),
      )} ${fmt(p0[0] + handle * inner * Math.cos(from))} ${fmt(
        p0[1] + handle * inner * Math.sin(from),
      )} ${fmt(p0[0])} ${fmt(p0[1])}`,
    );
  }
  commands.push("Z");

  return commands.join(" ");
}

function createTree(
  node: SunburstNode,
  parent: TreeNode | null,
  topIndex: number,
): TreeNode {
  const result: TreeNode = {
    node,
    parent,
    children: [],
    total: 0,
    topIndex,
    depth: parent ? parent.depth + 1 : 0,
  };
  result.children = (node.children ?? []).map((child, index) =>
    createTree(child, result, parent ? topIndex : index),
  );
  result.total = result.children.length
    ? result.children.reduce((sum, child) => sum + child.total, 0)
    : Number.isFinite(node.value) ? Math.max(0, node.value ?? 0) : 0;
  return result;
}

function flatten(root: TreeNode): TreeNode[] {
  const result: TreeNode[] = [];
  const visit = (node: TreeNode) => {
    result.push(node);
    node.children.forEach(visit);
  };
  visit(root);
  return result;
}

function layoutNode(
  node: TreeNode,
  start: number,
  end: number,
  depth: number,
  maxDepth: number,
  result: ArcDatum[],
) {
  if (depth > maxDepth || node.total <= 0) return;
  const fullSpan = end - start;
  let cursor = start;
  for (const child of node.children) {
    if (child.total <= 0) continue;
    const span = (child.total / node.total) * fullSpan;
    const childStart = cursor;
    const childEnd = cursor + span;
    result.push({
      node: child,
      depth,
      start: childStart,
      end: childEnd,
      color: nodeColor(child),
    });
    layoutNode(
      child,
      childStart,
      childEnd,
      depth + 1,
      maxDepth,
      result,
    );
    cursor = childEnd;
  }
}

export function Sunburst({
  data,
  label,
  formatValue,
  depth = 3,
  size = 340,
  focus,
  defaultFocus,
  onFocusChange,
  legend = true,
  emptyLabel = "No data yet",
  ref,
  className,
}: SunburstProps) {
  const figure = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => figure.current as HTMLElement);
  const reduced = !!useReducedMotion();
  const measured = useElementWidth(frame, size);
  const chartSize = Math.max(1, size);
  const scale = measured / chartSize;
  const tree = useMemo(() => createTree(data, null, 0), [data]);
  const nodes = useMemo(() => flatten(tree), [tree]);
  const [ownFocus, setOwnFocus] = useState(
    defaultFocus ?? data.id,
  );
  const currentFocus = focus ?? ownFocus;
  const focused = nodes.find((node) => node.node.id === currentFocus);
  const focusNode = focused?.children.length ? focused : focused?.parent ?? tree;
  const arcs = useMemo(() => {
    const result: ArcDatum[] = [];
    layoutNode(focusNode, 0, TAU, 1, Math.max(1, Math.min(6, depth)), result);
    return result;
  }, [depth, focusNode]);
  const levels = arcs.reduce((maxDepth, arc) => Math.max(maxDepth, arc.depth), 1);
  const cx = chartSize / 2;
  const cy = chartSize / 2;
  const outer = Math.max(1, cx - 2);
  const centerRadius = chartSize * 0.18;
  const ringWidth = (outer - centerRadius) / levels;
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeArc = arcs.find((arc) => arc.node.node.id === activeId);
  const activeNode = activeArc?.node;
  const highlighted = activeNode ? pathTo(activeNode) : [];
  const reading = activeNode ?? focusNode;
  const total = focusNode.total;
  const empty = total <= 0;
  const format = (value: number) =>
    formatValue ? formatValue(value) : formatNumber(value);

  const setFocus = (id: string) => {
    if (figure.current?.contains(document.activeElement) && document.activeElement?.matches(":focus-visible")) {
      plot.current?.focus({ preventScroll: true });
    }
    setActiveId(null);
    if (focus === undefined) setOwnFocus(id);
    onFocusChange?.(id);
  };

  const pathFor = (arc: ArcDatum) => {
    const inner = centerRadius + (arc.depth - 1) * ringWidth;
    const outerRadius = inner + ringWidth;
    return arcBandPath(
      cx,
      cy,
      outerRadius,
      inner,
      arc.start,
      arc.end,
    );
  };

  const ancestors = pathTo(focusNode);
  const activate = (node: TreeNode) => {
    if (node.children.length > 0) setFocus(node.node.id);
    else setActiveId(node.node.id);
  };
  const share = (node: TreeNode, parent = tree) =>
    formatShare(parent.total > 0 ? node.total / parent.total : 0);
  const readingShare = `${share(reading)} of total`;
  const tipDetail = reading.parent && reading.parent !== tree
    ? `${share(reading, reading.parent)} of ${reading.parent.node.label}, ${readingShare}`
    : readingShare;
  const tipAngle = activeArc ? (activeArc.start + activeArc.end) / 2 : 0;
  const tipRadius = centerRadius + ((activeArc?.depth ?? 1) - 0.5) * ringWidth;
  const tipX = Math.min(measured / 2, 102);
  const tipY = (cy - Math.cos(tipAngle) * tipRadius) * scale;
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (empty || !arcs.length) return;
    if (event.target !== event.currentTarget && event.key !== "Escape" && event.key !== "Backspace") return;
    const current = activeNode ?? arcs[0].node;
    const siblings = arcs.filter((arc) => arc.node.parent === current.parent);
    const index = siblings.findIndex((arc) => arc.node === current);
    const keys: Record<string, TreeNode | undefined> = {
      ArrowRight: siblings[(index + 1) % siblings.length].node,
      ArrowLeft: siblings[(index + siblings.length - 1) % siblings.length].node,
      ArrowDown: arcs.find((arc) => arc.node.parent === current)?.node,
      ArrowUp: current.parent === focusNode ? undefined : current.parent ?? undefined,
      Home: siblings[0].node,
      End: siblings[siblings.length - 1].node,
    };
    if (event.key === "Escape" || event.key === "Backspace") {
      event.preventDefault();
      if (focusNode.parent) setFocus(focusNode.parent.node.id);
      else setActiveId(null);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      activate(current);
    } else if (Object.hasOwn(keys, event.key)) {
      event.preventDefault();
      setActiveId(keys[event.key]?.node.id ?? current.node.id);
    }
  };

  const summary = empty
    ? `${label}. ${emptyLabel}.`
    : `${label}. ${focusNode.node.label} total ${format(
        total,
      )}. ${focusNode.children
        .map(
          (child) =>
            `${child.node.label} ${format(child.total)}, ${formatShare(
              total > 0 ? child.total / total : 0,
            )}`,
        )
        .join(". ")}.`;

  const activeReading = activeNode
    ? `${reading.node.label}, ${format(reading.total)}, ${tipDetail}`
    : summary;
  const transition = reduced ? { duration: 0 } : chartSpring.morph;

  return (
    <figure
      ref={figure}
      className={classNames(styles.figure, className)}
      aria-label={label}
    >
      <nav className={styles.breadcrumbs} aria-label={`${label} path`}>
        {ancestors.map((node, index) => (
          <span key={node.node.id} className={styles.crumbGroup}>
            {index > 0 && (
              <span className={styles.crumbSep} aria-hidden="true">
                /
              </span>
            )}
            {node === focusNode ? (
              <strong className={styles.crumb} aria-current="location">{node.node.label}</strong>
            ) : (
              <button type="button" className={styles.crumb} onClick={() => setFocus(node.node.id)}>
                {node.node.label}
              </button>
            )}
          </span>
        ))}
      </nav>

      <div className={styles.body}>
        <div ref={frame} className={styles.frame} style={{ width: chartSize }}>
          {empty ? (
            <p className={styles.empty}>{emptyLabel}</p>
          ) : (
            <div
              ref={plot}
              className={styles.plot}
              role="application"
              tabIndex={0}
              aria-label={`${label}, explore levels. Left and right move between siblings, up and down change rings, Enter zooms in, Escape zooms out.`}
              onFocus={(event) => {
                if (event.target === event.currentTarget && event.currentTarget.matches(":focus-visible")) {
                  setActiveId(arcs[0]?.node.node.id ?? null);
                }
              }}
              onBlur={() => setActiveId(null)}
              onKeyDown={onKeyDown}
            >
              <svg className={styles.svg} viewBox={`0 0 ${chartSize} ${chartSize}`} aria-hidden="true">
                {arcs.map((arc) => {
                  const selected = highlighted.includes(arc.node);
                  return (
                    <motion.path
                      key={arc.node.node.id}
                      className={styles.arc}
                      initial={false}
                      animate={{ d: pathFor(arc) }}
                      transition={transition}
                      style={{ "--sun-color": selected ? seriesColor(arc.node.topIndex) : arc.color } as CSSProperties}
                      data-branch={arc.node.children.length > 0 || undefined}
                      data-dim={(activeNode && !selected) || undefined}
                      onPointerEnter={() => setActiveId(arc.node.node.id)}
                      onPointerLeave={() => setActiveId(null)}
                      onClick={() => activate(arc.node)}
                    />
                  );
                })}
                {arcs.map((arc) => {
                  const angle = (arc.start + arc.end) / 2;
                  const radius = centerRadius + (arc.depth - 0.5) * ringWidth;
                  const length = (arc.end - arc.start) * radius;
                  const width = arc.node.node.label.length * 6 + 18;
                  if (length < Math.max(70, width) || ringWidth < 18) return null;
                  const labelX = cx + Math.sin(angle) * radius;
                  const labelY = cy - Math.cos(angle) * radius;
                  const rotation = angle * 180 / Math.PI + (Math.cos(angle) < 0 ? 180 : 0);
                  return (
                    <motion.text
                      key={arc.node.node.id}
                      className={styles.arcLabel}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      initial={false}
                      animate={{
                        transform: `translate(${labelX}px, ${labelY}px) rotate(${rotation}deg)`,
                        opacity: activeNode && !highlighted.includes(arc.node) ? 0 : 1,
                      }}
                      transition={transition}
                    >
                      {arc.node.node.label}
                    </motion.text>
                  );
                })}
              </svg>
              <button
                type="button"
                className={styles.center}
                disabled={!focusNode.parent}
                aria-label={focusNode.parent ? `Back to ${focusNode.parent.node.label}` : focusNode.node.label}
                onClick={() => {
                  if (focusNode.parent) setFocus(focusNode.parent.node.id);
                }}
              >
                <span className={styles.centerLabel}>{reading.node.label}</span>
                <strong>
                  {formatValue ? (
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        className={styles.amount}
                        key={format(reading.total)}
                        initial={reduced ? false : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -3 }}
                        transition={transition}
                      >
                        {format(reading.total)}
                      </motion.span>
                    </AnimatePresence>
                  ) : (
                    <RollingNumber value={reading.total} format={{ notation: reading.total >= 10_000 ? "compact" : "standard", maximumFractionDigits: 1 }} />
                  )}
                </strong>
                <span className={styles.centerMeta}>
                  {reading === tree
                    ? `${tree.children.length} ${tree.children.length === 1 ? "group" : "groups"}`
                    : readingShare}
                </span>
              </button>
              {activeNode && (
                <ChartTooltip
                  x={Math.sin(tipAngle) > 0 ? tipX : measured - tipX}
                  y={tipY < measured / 2 ? Math.min(measured / 2 - 104, tipY) : Math.max(measured / 2 + 104, tipY)}
                  placement={tipY < measured / 2 ? "bottom" : "top"}
                  className={styles.tooltip}
                  visible
                >
                  <small>{activeNode.parent?.node.label}</small>
                  <span>{reading.node.label} <strong>{format(reading.total)}</strong></span>
                  <small>{tipDetail}</small>
                </ChartTooltip>
              )}
            </div>
          )}
        </div>
        {legend && !empty && focusNode.children.length > 0 && (
          <div className={styles.legend}>
            {focusNode.children.map((child) => (
              <button
                key={child.node.id}
                type="button"
                className={styles.legendRow}
                disabled={child.total <= 0}
                data-active={highlighted.includes(child) || undefined}
                data-dim={(activeNode && !highlighted.includes(child)) || undefined}
                onPointerEnter={() => setActiveId(child.node.id)}
                onPointerLeave={() => setActiveId(null)}
                onFocus={() => setActiveId(child.node.id)}
                onBlur={() => setActiveId(null)}
                onClick={() => activate(child)}
              >
                <span className={styles.legendDot} style={{ "--sun-color": nodeColor(child) } as CSSProperties} aria-hidden="true" />
                <span>{child.node.label}</span>
                <strong>{format(child.total)}</strong>
                <span>{share(child, focusNode)}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <p className={styles.srOnly} aria-live="polite">{activeReading}</p>
      <div className={styles.srOnly}>
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Path</th>
              <th scope="col">Value</th>
              <th scope="col">Share of parent</th>
            </tr>
          </thead>
          <tbody>
            {nodes.slice(1).map((node) => (
              <tr key={node.node.id}>
                <th scope="row">{pathTo(node).slice(1).map((item) => item.node.label).join(" / ")}</th>
                <td>{format(node.total)}</td>
                <td>{share(node, node.parent ?? tree)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
