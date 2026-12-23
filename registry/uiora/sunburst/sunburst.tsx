"use client";

import {
  useId,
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
const ANGLE_GAP = 0.012;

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
    : Math.max(0, node.value ?? 0);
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
  colors: readonly string[],
  result: ArcDatum[],
) {
  if (depth > maxDepth || node.total <= 0) return;
  const fullSpan = end - start;
  const gap = Math.min(ANGLE_GAP, fullSpan * 0.08);
  let cursor = start + gap / 2;
  const usable = Math.max(0, fullSpan - gap * node.children.length);
  for (const child of node.children) {
    if (child.total <= 0) continue;
    const span = (child.total / node.total) * usable;
    const childStart = cursor;
    const childEnd = cursor + span;
    result.push({
      node: child,
      depth,
      start: childStart,
      end: childEnd,
      color:
        colors[child.topIndex % colors.length] ??
        colors[0] ??
        "var(--series-1)",
    });
    layoutNode(
      child,
      childStart,
      childEnd,
      depth + 1,
      maxDepth,
      colors,
      result,
    );
    cursor = childEnd + gap;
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
  useImperativeHandle(ref, () => figure.current as HTMLElement);
  const reduced = !!useReducedMotion();
  const measured = useElementWidth(frame, size + 20);
  const chartSize = Math.max(240, Math.min(size, measured - 8));
  const uid = `sun-${useId().replace(/:/g, "")}`;
  const tree = useMemo(() => createTree(data, null, 0), [data]);
  const nodes = useMemo(() => flatten(tree), [tree]);
  const [ownFocus, setOwnFocus] = useState(
    defaultFocus ?? data.id,
  );
  const currentFocus = focus ?? ownFocus;
  const focusNode =
    nodes.find((node) => node.node.id === currentFocus) ?? tree;
  const visibleDepth = Math.max(1, Math.min(6, depth));
  const cx = chartSize / 2;
  const cy = chartSize / 2;
  const outer = chartSize * 0.39;
  const centerRadius = chartSize * 0.18;
  const ringWidth = (outer - centerRadius) / visibleDepth;
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeNode =
    nodes.find((node) => node.node.id === activeId) ?? null;
  const colors = Array.from({ length: 4 }, (_, index) =>
    seriesColor(index),
  );
  const arcs: ArcDatum[] = [];
  layoutNode(
    focusNode,
    0,
    TAU,
    1,
    visibleDepth,
    colors,
    arcs,
  );
  const total = focusNode.total;
  const empty = total <= 0;
  const format = (value: number) =>
    formatValue ? formatValue(value) : formatNumber(value);

  const setFocus = (id: string) => {
    if (focus === undefined) setOwnFocus(id);
    onFocusChange?.(id);
  };

  const pathFor = (arc: ArcDatum) => {
    const inner = centerRadius + (arc.depth - 1) * ringWidth;
    const outerRadius = inner + ringWidth - 2;
    return arcBandPath(
      cx,
      cy,
      outerRadius,
      inner,
      arc.start,
      Math.min(arc.end, TAU - 1e-4),
    );
  };

  const ancestors: TreeNode[] = [];
  let ancestor: TreeNode | null = focusNode;
  while (ancestor) {
    ancestors.unshift(ancestor);
    ancestor = ancestor.parent;
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (empty || focusNode.children.length === 0) return;
    const index = Math.max(
      0,
      focusNode.children.findIndex(
        (child) => child.node.id === activeId,
      ),
    );
    const keys: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      Home: 0,
      End: focusNode.children.length - 1,
    };
    if (event.key === "Escape") {
      event.preventDefault();
      setActiveId(null);
      return;
    }
    if (event.key === "Backspace" && focusNode.parent) {
      event.preventDefault();
      setFocus(focusNode.parent.node.id);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const child =
        focusNode.children.find(
          (candidate) => candidate.node.id === activeId,
        ) ?? focusNode.children[0];
      if (child) setFocus(child.node.id);
      return;
    }
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActiveId(
      focusNode.children[
        (next + focusNode.children.length) % focusNode.children.length
      ]?.node.id ?? null,
    );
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
    ? `${activeNode.node.label}, ${format(activeNode.total)}, ${formatShare(
        total > 0 ? activeNode.total / total : 0,
      )} of ${focusNode.node.label}`
    : emptyLabel;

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
            <button
              type="button"
              className={styles.crumb}
              aria-current={
                node.node.id === focusNode.node.id ? "page" : undefined
              }
              onClick={() => setFocus(node.node.id)}
            >
              {node.node.label}
            </button>
          </span>
        ))}
      </nav>

      <div ref={frame} className={styles.frame}>
        {empty ? (
          <p className={styles.empty}>{emptyLabel}</p>
        ) : (
          <div
            className={styles.plot}
            role="application"
            tabIndex={0}
            aria-label={`${label}, explore levels. ${activeReading}`}
            onFocus={() => {
              if (!activeId) {
                setActiveId(focusNode.children[0]?.node.id ?? null);
              }
            }}
            onBlur={() => setActiveId(null)}
            onKeyDown={onKeyDown}
          >
            <svg
              className={styles.svg}
              viewBox={`0 0 ${chartSize} ${chartSize}`}
              width={Math.min(measured, chartSize)}
              height={Math.min(measured, chartSize)}
              aria-hidden="true"
            >
              <defs>
                <clipPath id={uid}>
                  <circle cx={cx} cy={cy} r={outer} />
                </clipPath>
              </defs>
              <g clipPath={`url(#${uid})`}>
                {arcs.map((arc) => {
                  const isActive =
                    activeId === arc.node.node.id ||
                    activeId === null;
                  return (
                    <motion.path
                      key={arc.node.node.id}
                      className={styles.arc}
                      initial={false}
                      animate={{
                        d: pathFor(arc),
                        opacity: isActive ? 1 : 0.35,
                      }}
                      style={
                        {
                          "--sun-color": arc.color,
                        } as CSSProperties
                      }
                      data-level={arc.depth}
                      data-active={
                        activeId === arc.node.node.id || undefined
                      }
                      data-dim={!isActive || undefined}
                      transition={{
                        d: reduced
                          ? { duration: 0 }
                          : {
                              type: "spring",
                              stiffness: 250,
                              damping: 30,
                            },
                        opacity: {
                          duration: reduced ? 0 : 0.16,
                        },
                      }}
                      onPointerEnter={() =>
                        setActiveId(arc.node.node.id)
                      }
                      onPointerLeave={() => setActiveId(null)}
                      onClick={() => setFocus(arc.node.node.id)}
                    />
                  );
                })}
              </g>
              <circle
                className={styles.centerHalo}
                cx={cx}
                cy={cy}
                r={centerRadius - 3}
              />
            </svg>

            <button
              type="button"
              className={styles.center}
              aria-label={
                focusNode.parent
                  ? `Back to ${focusNode.parent.node.label}`
                  : focusNode.node.label
              }
              onClick={() =>
                focusNode.parent
                  ? setFocus(focusNode.parent.node.id)
                  : undefined
              }
            >
              <span className={styles.centerLabel}>
                {focusNode.node.label}
              </span>
              <strong>
                {formatValue ? (
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={format(total)}
                      initial={reduced ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: reduced ? 0 : 0.14 }}
                    >
                      {format(total)}
                    </motion.span>
                  </AnimatePresence>
                ) : (
                  <RollingNumber
                    value={total}
                    format={{
                      notation: total >= 10_000 ? "compact" : "standard",
                      maximumFractionDigits: 1,
                    }}
                  />
                )}
              </strong>
              <span className={styles.centerMeta}>
                {focusNode.children.length}{" "}
                {focusNode.children.length === 1 ? "group" : "groups"}
              </span>
            </button>

            {activeNode && activeNode !== focusNode && (
              <p className={styles.readout} aria-live="polite">
                <strong>{activeNode.node.label}</strong>
                <span>
                  {format(activeNode.total)} ·{" "}
                  {formatShare(total > 0 ? activeNode.total / total : 0)}
                </span>
              </p>
            )}
          </div>
        )}
      </div>

      {legend && focusNode.children.length > 0 && !empty && (
        <div className={styles.legend}>
          {focusNode.children.map((child) => (
            <button
              key={child.node.id}
              type="button"
              className={styles.legendRow}
              data-active={
                activeId === child.node.id || undefined
              }
              onPointerEnter={() => setActiveId(child.node.id)}
              onPointerLeave={() => setActiveId(null)}
              onFocus={() => setActiveId(child.node.id)}
              onBlur={() => setActiveId(null)}
              onClick={() => setFocus(child.node.id)}
            >
              <span
                className={styles.legendDot}
                style={
                  {
                    "--sun-color":
                      colors[child.topIndex % colors.length],
                  } as CSSProperties
                }
                aria-hidden="true"
              />
              <span>{child.node.label}</span>
              <strong>{format(child.total)}</strong>
              <span>
                {formatShare(
                  total > 0 ? child.total / total : 0,
                )}
              </span>
            </button>
          ))}
        </div>
      )}

      <p className={styles.srOnly}>{summary}</p>
      <div className={styles.srOnly}>
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Path</th>
              <th scope="col">Value</th>
              <th scope="col">Share of root</th>
            </tr>
          </thead>
          <tbody>
            {nodes.map((node) => {
              const path: string[] = [];
              let parent: TreeNode | null = node;
              while (parent) {
                path.unshift(parent.node.label);
                parent = parent.parent;
              }
              return (
                <tr key={node.node.id}>
                  <th scope="row">{path.join(" / ")}</th>
                  <td>{format(node.total)}</td>
                  <td>
                    {formatShare(
                      tree.total > 0 ? node.total / tree.total : 0,
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
