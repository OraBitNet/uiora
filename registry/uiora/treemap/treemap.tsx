"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ChartTooltip,
  RollingNumber,
  VisuallyHidden,
  chartSpring,
  formatNumber,
  formatShare,
  seriesColor,
  squarify,
  useElementWidth,
  type ChartRect,
} from "../chart-primitives/chart-primitives";
import styles from "./treemap.module.css";

export interface TreemapNode {
  id: string;
  label: string;
  value?: number;
  color?: string;
  children?: readonly TreemapNode[];
}

export interface TreemapProps {
  data: readonly TreemapNode[];
  label: string;
  formatValue?: (value: number) => string;
  /** Name of the metric encoded by tile fill. Omit to tint by branch and depth. */
  colorLabel?: string;
  formatColor?: (value: number) => string;
  /** Color domain for the metric. Defaults to the leaf value range. */
  colorDomain?: readonly [number, number];
  /** Controlled focus node id; null or undefined is the root level. */
  focus?: string | null;
  defaultFocus?: string | null;
  onFocusChange?: (id: string | null) => void;
  height?: number;
  emptyLabel?: string;
  className?: string;
}

interface Prepared {
  source: TreemapNode;
  value: number;
  depth: number;
  /** Index of the top-level branch this node belongs to. */
  top: number;
  children: Prepared[];
}

interface Zoom {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function toValue(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) return 0;
  return Math.max(0, value);
}

function prepare(
  nodes: readonly TreemapNode[],
  depth: number,
  top: number | null,
): Prepared[] {
  return nodes.map((node, index) => {
    const branchTop = top ?? index;
    const children = node.children?.length
      ? prepare(node.children, depth + 1, branchTop)
      : [];
    const value = children.length
      ? children.reduce((sum, child) => sum + child.value, 0)
      : toValue(node.value);
    return { source: node, value, depth, top: branchTop, children };
  });
}

function findPrepared(nodes: readonly Prepared[], id: string): Prepared | null {
  for (const node of nodes) {
    if (node.source.id === id) return node;
    const inner = findPrepared(node.children, id);
    if (inner) return inner;
  }
  return null;
}

function pathTo(nodes: readonly Prepared[], id: string): Prepared[] | null {
  for (const node of nodes) {
    if (node.source.id === id) return [node];
    const inner = pathTo(node.children, id);
    if (inner) return [node, ...inner];
  }
  return null;
}

function collectLeafValues(nodes: readonly Prepared[], out: number[]): void {
  for (const node of nodes) {
    if (node.children.length) collectLeafValues(node.children, out);
    else out.push(node.value);
  }
}

function usableChildren(nodes: readonly Prepared[]): Prepared[] {
  return nodes.filter((node) => node.value > 0);
}

function hasChildren(node: Prepared): boolean {
  return node.children.some((child) => child.value > 0);
}

/** One affine transform that squeezes the whole stage into a layout rect. */
function zoomFor(rect: ChartRect, width: number, height: number): Zoom | null {
  if (rect.width < 1 || rect.height < 1) return null;
  return {
    x: rect.x,
    y: rect.y,
    scaleX: rect.width / width,
    scaleY: rect.height / height,
  };
}

export function Treemap({
  data,
  label,
  formatValue,
  colorLabel,
  formatColor,
  colorDomain,
  focus,
  defaultFocus = null,
  onFocusChange,
  height = 420,
  emptyLabel = "暂无数据",
  className,
}: TreemapProps) {
  const reduce = !!useReducedMotion();
  const helpId = useId();
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pendingZoom = useRef<Zoom | null>(null);
  const hadFocus = useRef(false);
  const width = useElementWidth(frameRef, 640);
  const layoutWidth = Math.max(1, width);
  const layoutHeight = Math.max(1, height);

  const tree = prepare(data, 1, null);
  const total = tree.reduce((sum, node) => sum + node.value, 0);

  const [innerFocus, setInnerFocus] = useState<string | null>(defaultFocus);
  const currentFocus = focus !== undefined ? focus : innerFocus;
  const focusedNode = currentFocus ? findPrepared(tree, currentFocus) : null;
  const activeNode =
    focusedNode && hasChildren(focusedNode) ? focusedNode : null;
  const focusId = activeNode?.source.id ?? null;

  const path = focusId ? (pathTo(tree, focusId) ?? []) : [];
  const level = activeNode ? usableChildren(activeNode.children) : usableChildren(tree);
  const levelTotal = activeNode ? activeNode.value : total;

  const rects = squarify(
    level.map((node) => node.value),
    { x: 0, y: 0, width: layoutWidth, height: layoutHeight },
  );

  const leafValues: number[] = [];
  collectLeafValues(tree, leafValues);
  const leafMin = leafValues.length ? Math.min(...leafValues) : 0;
  const leafMax = leafValues.length ? Math.max(...leafValues) : 1;
  const domain: readonly [number, number] = colorDomain
    ? colorDomain
    : [leafMin, leafMax > leafMin ? leafMax : leafMin + 1];

  const valueText = formatValue ?? ((value: number) => formatNumber(value));
  const colorText = formatColor ?? valueText;

  const tileFill = (node: Prepared): string => {
    if (node.source.color) return node.source.color;
    if (colorLabel) {
      const span = domain[1] - domain[0] || 1;
      const ratio = clamp((node.value - domain[0]) / span, 0, 1);
      return `color-mix(in oklab, var(--series-1) ${Math.round(24 + ratio * 56)}%, var(--surface-muted))`;
    }
    const strength = Math.max(26, 90 - (node.depth - 1) * 20);
    return `color-mix(in oklab, ${seriesColor(node.top)} ${strength}%, var(--surface-muted))`;
  };

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zooming, setZooming] = useState(false);

  useEffect(() => {
    setSelectedId(null);
    setHoveredId(null);
    pendingZoom.current = null;
  }, [focusId]);

  // The stage remounts on every drill, so keep keyboard focus on the new level.
  useEffect(() => {
    if (hadFocus.current) stageRef.current?.focus({ preventScroll: true });
  }, [focusId]);

  const selectedIndex = level.findIndex((node) => node.source.id === selectedId);
  const hoveredIndex = level.findIndex((node) => node.source.id === hoveredId);

  const commitFocus = (id: string | null) => {
    if (focus === undefined) setInnerFocus(id);
    onFocusChange?.(id);
  };

  const drillInto = (node: Prepared, index: number) => {
    const zoom = zoomFor(rects[index], layoutWidth, layoutHeight);
    pendingZoom.current = reduce ? null : zoom;
    setZooming(!!pendingZoom.current);
    commitFocus(node.source.id);
  };

  const rectsFor = (nodes: readonly Prepared[]): ChartRect[] =>
    squarify(
      nodes.map((node) => node.value),
      { x: 0, y: 0, width: layoutWidth, height: layoutHeight },
    );

  const goTo = (targetId: string | null) => {
    if (targetId === focusId) return;
    const target = targetId ? findPrepared(tree, targetId) : null;
    const targetIndex = targetId
      ? path.findIndex((item) => item.source.id === targetId)
      : -1;
    // The child of the target that contains the current focus anchors the reverse zoom.
    const anchorId =
      targetId === null
        ? path[0]?.source.id
        : path[targetIndex + 1]?.source.id;
    const nextLevel = usableChildren(target ? target.children : tree);
    pendingZoom.current = null;
    if (anchorId) {
      const anchorIndex = nextLevel.findIndex(
        (node) => node.source.id === anchorId,
      );
      const rect = anchorIndex >= 0 ? rectsFor(nextLevel)[anchorIndex] : undefined;
      if (rect) {
        pendingZoom.current = reduce
          ? null
          : zoomFor(rect, layoutWidth, layoutHeight);
      }
    }
    setZooming(!!pendingZoom.current);
    commitFocus(targetId);
  };

  const hitTest = (clientX: number, clientY: number): number => {
    const node = stageRef.current;
    if (!node) return -1;
    const box = node.getBoundingClientRect();
    if (!box.width || !box.height) return -1;
    const x = ((clientX - box.left) / box.width) * layoutWidth;
    const y = ((clientY - box.top) / box.height) * layoutHeight;
    for (let index = 0; index < rects.length; index += 1) {
      const rect = rects[index];
      if (
        x >= rect.x &&
        x <= rect.x + rect.width &&
        y >= rect.y &&
        y <= rect.y + rect.height
      ) {
        return index;
      }
    }
    return -1;
  };

  const nearestIndex = (
    index: number,
    horizontal: number,
    vertical: number,
  ): number => {
    const base = rects[index];
    if (!base) return index;
    const cx = base.x + base.width / 2;
    const cy = base.y + base.height / 2;
    let best = index;
    let bestScore = Number.POSITIVE_INFINITY;
    rects.forEach((rect, candidate) => {
      if (candidate === index) return;
      const x = rect.x + rect.width / 2;
      const y = rect.y + rect.height / 2;
      const along = horizontal
        ? (x - cx) * horizontal
        : (y - cy) * vertical;
      const cross = horizontal ? Math.abs(y - cy) : Math.abs(x - cx);
      if (along <= 1) return;
      const score = along + cross * 2;
      if (score < bestScore) {
        bestScore = score;
        best = candidate;
      }
    });
    return best;
  };

  const announce = (node: Prepared | undefined) => {
    if (!node) return "";
    const trail = pathTo(tree, node.source.id);
    const names = trail?.map((item) => item.source.label).join(" / ") ?? "";
    const share = levelTotal > 0 ? node.value / levelTotal : 0;
    const colorPart = colorLabel
      ? `；${colorLabel} ${colorText(node.value)}`
      : "";
    return `路径：${names}；数值 ${valueText(node.value)}；占比 ${formatShare(share)}${colorPart}`;
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!level.length) return;
    const current = Math.max(selectedIndex, 0);
    let next: number | null = null;
    if (event.key === "ArrowLeft") next = nearestIndex(current, -1, 0);
    else if (event.key === "ArrowRight") next = nearestIndex(current, 1, 0);
    else if (event.key === "ArrowUp") next = nearestIndex(current, 0, -1);
    else if (event.key === "ArrowDown") next = nearestIndex(current, 0, 1);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = level.length - 1;
    else if (event.key === "Enter" || event.key === " ") {
      const node = level[current];
      if (node && hasChildren(node)) {
        event.preventDefault();
        setSelectedId(node.source.id);
        drillInto(node, current);
      }
      return;
    } else if (event.key === "Escape" || event.key === "Backspace") {
      if (focusId) {
        event.preventDefault();
        const parent = path.length >= 2 ? path[path.length - 2] : null;
        goTo(parent?.source.id ?? null);
      }
      return;
    } else {
      return;
    }
    event.preventDefault();
    setSelectedId(level[next].source.id);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const index = hitTest(event.clientX, event.clientY);
    setHoveredId(index >= 0 ? level[index].source.id : null);
  };

  const handleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    const index = hitTest(event.clientX, event.clientY);
    if (index < 0) return;
    const node = level[index];
    setSelectedId(node.source.id);
    if (hasChildren(node)) drillInto(node, index);
  };

  const rows: { path: string; value: number; share: number }[] = [];
  const walk = (nodes: readonly Prepared[], trail: readonly string[]) => {
    for (const node of nodes) {
      const labels = [...trail, node.source.label];
      rows.push({
        path: labels.join(" / "),
        value: node.value,
        share: total > 0 ? node.value / total : 0,
      });
      walk(node.children, labels);
    }
  };
  walk(tree, []);

  const hoveredNode = hoveredIndex >= 0 ? level[hoveredIndex] : undefined;
  const hoveredRect = hoveredIndex >= 0 ? rects[hoveredIndex] : undefined;
  const liveNode =
    selectedIndex >= 0 ? level[selectedIndex] : hoveredNode;
  const liveText = announce(liveNode);
  const pathLabel = path.map((item) => item.source.label).join(" / ");

  const crumbs = (
    <nav className={styles.crumbs} aria-label="层级路径">
      <button
        type="button"
        className={styles.crumb}
        aria-current={focusId === null ? "page" : undefined}
        onClick={() => goTo(null)}
      >
        全部
      </button>
      {path.map((item) => (
        <span key={item.source.id} className={styles.crumbItem}>
          <span className={styles.crumbSep} aria-hidden="true">
            /
          </span>
          <button
            type="button"
            className={styles.crumb}
            aria-current={focusId === item.source.id ? "page" : undefined}
            onClick={() => goTo(item.source.id)}
          >
            {item.source.label}
          </button>
        </span>
      ))}
    </nav>
  );

  const initial = reduce ? false : pendingZoom.current;

  return (
    <figure
      className={[styles.root, className].filter(Boolean).join(" ")}
      aria-label={label}
    >
      <div className={styles.head}>
        <span className={styles.name}>{label}</span>
        <span className={styles.total}>
          <span className={styles.totalLabel}>合计</span>
          <RollingNumber
            className={styles.value}
            value={levelTotal}
            format={{ maximumFractionDigits: 0 }}
          />
        </span>
      </div>
      {crumbs}
      {total > 0 ? (
        <div className={styles.frame} ref={frameRef} style={{ height }}>
          <motion.div
            key={focusId ?? "root"}
            ref={stageRef}
            className={styles.stage}
            role="group"
            aria-roledescription="树图"
            aria-label={`${label}：${pathLabel || "全部"}，合计 ${valueText(levelTotal)}`}
            aria-describedby={`${helpId}-help`}
            tabIndex={0}
            initial={
              initial
                ? {
                    x: initial.x,
                    y: initial.y,
                    scaleX: initial.scaleX,
                    scaleY: initial.scaleY,
                  }
                : false
            }
            animate={{ x: 0, y: 0, scaleX: 1, scaleY: 1 }}
            transition={
              reduce ? { duration: 0 } : chartSpring.morph
            }
            style={{ transformOrigin: "0 0" }}
            onAnimationComplete={() => setZooming(false)}
            onKeyDown={handleKeyDown}
            onFocus={() => {
              hadFocus.current = true;
              if (selectedIndex < 0 && level.length)
                setSelectedId(level[0].source.id);
            }}
            onBlur={() => {
              hadFocus.current = false;
              setHoveredId(null);
            }}
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setHoveredId(null)}
            onClick={handleClick}
          >
            {level.map((node, index) => {
              const rect = rects[index];
              const tileWidth = Math.max(0, rect.width - 2);
              const tileHeight = Math.max(0, rect.height - 2);
              const showLabel = !zooming && tileWidth >= 58 && tileHeight >= 24;
              const showValue = !zooming && tileWidth >= 58 && tileHeight >= 46;
              return (
                <motion.div
                  key={node.source.id}
                  className={styles.tile}
                  aria-hidden="true"
                  data-active={
                    node.source.id === selectedId ? "" : undefined
                  }
                  data-hovered={node.source.id === hoveredId ? "" : undefined}
                  initial={false}
                  animate={{
                    left: rect.x + 1,
                    top: rect.y + 1,
                    width: tileWidth,
                    height: tileHeight,
                  }}
                  transition={
                    reduce ? { duration: 0 } : chartSpring.glide
                  }
                  style={
                    {
                      background: tileFill(node),
                    } as CSSProperties
                  }
                >
                  {showLabel ? (
                    <span className={styles.tileLabel}>
                      {node.source.label}
                    </span>
                  ) : null}
                  {showValue ? (
                    <span className={styles.tileValue}>
                      {valueText(node.value)}
                    </span>
                  ) : null}
                </motion.div>
              );
            })}
            {hoveredNode && hoveredRect ? (
              <ChartTooltip
                x={hoveredRect.x + hoveredRect.width / 2}
                y={hoveredRect.y + 4}
                visible
                placement={hoveredRect.y < 56 ? "bottom" : "top"}
              >
                <span className={styles.tipHead}>
                  {hoveredNode.source.label}
                </span>
                <span className={styles.tipRow}>
                  <span>{valueText(hoveredNode.value)}</span>
                  <span className={styles.tipShare}>
                    {formatShare(
                      levelTotal > 0 ? hoveredNode.value / levelTotal : 0,
                    )}
                  </span>
                </span>
                {colorLabel ? (
                  <span className={styles.tipRow}>
                    <span>{colorLabel}</span>
                    <span>{colorText(hoveredNode.value)}</span>
                  </span>
                ) : null}
              </ChartTooltip>
            ) : null}
          </motion.div>
        </div>
      ) : (
        <div className={styles.empty} style={{ height }}>
          {emptyLabel}
        </div>
      )}
      <VisuallyHidden>
        <p id={`${helpId}-help`}>
          树图。使用方向键选择瓦片，Home 与 End 跳到首个或末个瓦片，Enter
          或空格进入下一级，Escape 或 Backspace 返回上一级。
        </p>
        <p>
          {`${label}：合计 ${valueText(levelTotal)}，当前层级 ${
            pathLabel || "全部"
          }，共 ${level.length} 个瓦片。`}
        </p>
        <table className={styles.dataTable}>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">节点</th>
              <th scope="col">数值</th>
              <th scope="col">占比</th>
              {colorLabel ? <th scope="col">{colorLabel}</th> : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.path}>
                <th scope="row">{row.path}</th>
                <td>{valueText(row.value)}</td>
                <td>{formatShare(row.share)}</td>
                {colorLabel ? <td>{colorText(row.value)}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </VisuallyHidden>
      <VisuallyHidden>
        <div role="status" aria-live="polite">
          {liveText}
        </div>
      </VisuallyHidden>
    </figure>
  );
}