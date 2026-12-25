"use client";

import * as React from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import {
  AppWindow,
  Bell,
  Database,
  LayoutDashboard,
  Warehouse,
  Zap,
} from "lucide-react";
import { cx } from "../lib/cx";
import styles from "./data-flow.module.css";

export interface DataFlowNode {
  id?: string;
  label: string;
  /** Secondary line, hidden in the stacked layout. */
  meta?: string;
  /** Optional mark rendered in place of the built-in source or destination icon. */
  icon?: ReactNode;
  /** Optional sentence shown in a hover tag. */
  detail?: string;
}

export interface DataFlowCore {
  label?: string;
  detail?: string;
  countLabel?: string;
  /** Count already processed when the illustration mounts. */
  startCount?: number;
}

export interface DataFlowProps {
  sources: DataFlowNode[];
  destinations: DataFlowNode[];
  core?: DataFlowCore;
  /** Multiplies the flow speed. 0 holds the illustration still. */
  speed?: number;
  paused?: boolean;
  accent?: string;
  label?: string;
  caption?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

interface Point {
  x: number;
  y: number;
}

interface FlowNodeBox {
  node: DataFlowNode;
  index: number;
  left: number;
  top: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

interface FlowPath {
  id: string;
  kind: "in" | "out";
  slot: number;
  d: string;
  points: Point[];
  cumulative: number[];
  total: number;
}

interface FlowLayout {
  width: number;
  height: number;
  stacked: boolean;
  sources: FlowNodeBox[];
  destinations: FlowNodeBox[];
  core: { cx: number; cy: number; radius: number };
  paths: FlowPath[];
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));
const round = (value: number) => Math.round(value * 10) / 10;
const formatCount = (value: number) =>
  new Intl.NumberFormat("en-US").format(Math.max(0, Math.floor(value)));

function cubicPoint(start: Point, first: Point, second: Point, end: Point, t: number): Point {
  const inverse = 1 - t;
  return {
    x: inverse ** 3 * start.x + 3 * inverse ** 2 * t * first.x + 3 * inverse * t ** 2 * second.x + t ** 3 * end.x,
    y: inverse ** 3 * start.y + 3 * inverse ** 2 * t * first.y + 3 * inverse * t ** 2 * second.y + t ** 3 * end.y,
  };
}

/** Samples a cubic once per layout. Packet position is then a lookup, never a measurement. */
function makePath(
  id: string,
  kind: "in" | "out",
  slot: number,
  start: Point,
  first: Point,
  second: Point,
  end: Point,
): FlowPath {
  const points: Point[] = [];
  const cumulative: number[] = [];
  let total = 0;
  for (let step = 0; step <= 48; step += 1) {
    const point = cubicPoint(start, first, second, end, step / 48);
    if (step > 0) {
      const previous = points[step - 1];
      if (previous) total += Math.hypot(point.x - previous.x, point.y - previous.y);
    }
    points.push(point);
    cumulative.push(total);
  }
  return {
    id,
    kind,
    slot,
    d: `M ${round(start.x)} ${round(start.y)} C ${round(first.x)} ${round(first.y)}, ${round(second.x)} ${round(second.y)}, ${round(end.x)} ${round(end.y)}`,
    points,
    cumulative,
    total: Math.max(total, 1),
  };
}

function pointAt(path: FlowPath, t: number): Point {
  const target = clamp(t, 0, 1) * path.total;
  let low = 0;
  let high = path.cumulative.length - 1;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if ((path.cumulative[middle] ?? 0) < target) low = middle + 1;
    else high = middle;
  }
  const index = Math.max(1, low);
  const before = path.cumulative[index - 1] ?? 0;
  const after = path.cumulative[index] ?? before + 1;
  const span = Math.max(after - before, 0.0001);
  const ratio = clamp((target - before) / span, 0, 1);
  const a = path.points[index - 1] ?? path.points[0] ?? { x: 0, y: 0 };
  const b = path.points[index] ?? a;
  return { x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio };
}

function buildLayout(
  sources: DataFlowNode[],
  destinations: DataFlowNode[],
  width: number,
): FlowLayout {
  const stacked = width < 600;
  const height = stacked ? 470 : 300;
  const nodeHeight = stacked ? 54 : 52;
  const nodeWidth = stacked
    ? Math.max(72, (width - 24 - (sources.length - 1) * 8) / Math.max(1, sources.length))
    : Math.min(133, Math.max(120, width * 0.18));
  const columnPadding = stacked ? 12 : 56;
  const rowTop = stacked ? 14 : 32;
  const rowBottom = stacked ? height - 14 - nodeHeight : height - 32 - nodeHeight;
  const slot = stacked
    ? Math.max(1, width - columnPadding * 2)
    : Math.max(1, height - rowTop * 2);

  const buildColumn = (list: DataFlowNode[], side: "source" | "destination") =>
    list.map((node, index) => {
      let left: number;
      let top: number;
      if (stacked) {
        left = columnPadding + index * (nodeWidth + 8);
        top = side === "source" ? rowTop : rowBottom;
      } else {
        left = side === "source" ? columnPadding : width - columnPadding - nodeWidth;
        top = rowTop + (slot / Math.max(1, list.length)) * (index + 0.5) - nodeHeight / 2;
      }
      return {
        node,
        index,
        left,
        top,
        width: nodeWidth,
        height: nodeHeight,
        cx: left + nodeWidth / 2,
        cy: top + nodeHeight / 2,
      };
    });

  const sourceBoxes = buildColumn(sources, "source");
  const destinationBoxes = buildColumn(destinations, "destination");
  const radius = stacked ? 54 : 42;
  const core = { cx: width / 2, cy: height / 2, radius };
  const paths: FlowPath[] = [];

  sourceBoxes.forEach((box, index) => {
    const spread = sources.length > 1 ? (index / (sources.length - 1) - 0.5) * 2 : 0;
    if (stacked) {
      const targetX = core.cx + spread * radius * 0.55;
      const targetY = core.cy - Math.sqrt(Math.max(radius ** 2 - (targetX - core.cx) ** 2, 0)) + 4;
      const start = { x: box.cx, y: box.top + box.height };
      const first = { x: box.cx, y: start.y + (targetY - start.y) * 0.42 };
      const second = { x: targetX, y: targetY - (targetY - start.y) * 0.25 };
      paths.push(makePath(`in-${index}`, "in", index, start, first, second, { x: targetX, y: targetY }));
    } else {
      const targetY = core.cy + spread * radius * 0.34;
      const edge = Math.sqrt(Math.max(radius ** 2 - (targetY - core.cy) ** 2, 0));
      const start = { x: box.left + box.width, y: box.cy };
      const end = { x: core.cx - edge + 4, y: targetY };
      const first = { x: start.x + (end.x - start.x) * 0.45, y: start.y };
      const second = { x: end.x - (end.x - start.x) * 0.28, y: end.y };
      paths.push(makePath(`in-${index}`, "in", index, start, first, second, end));
    }
  });

  destinationBoxes.forEach((box, index) => {
    const spread = destinations.length > 1 ? (index / (destinations.length - 1) - 0.5) * 2 : 0;
    if (stacked) {
      const startX = core.cx + spread * radius * 0.55;
      const startY = core.cy + Math.sqrt(Math.max(radius ** 2 - (startX - core.cx) ** 2, 0)) - 4;
      const end = { x: box.cx, y: box.top };
      const first = { x: startX, y: startY + (end.y - startY) * 0.25 };
      const second = { x: end.x, y: end.y - (end.y - startY) * 0.42 };
      paths.push(makePath(`out-${index}`, "out", index, { x: startX, y: startY }, first, second, end));
    } else {
      const startY = core.cy + spread * radius * 0.34;
      const edge = Math.sqrt(Math.max(radius ** 2 - (startY - core.cy) ** 2, 0));
      const start = { x: core.cx + edge - 4, y: startY };
      const end = { x: box.left, y: box.cy };
      const first = { x: start.x + (end.x - start.x) * 0.28, y: start.y };
      const second = { x: end.x - (end.x - start.x) * 0.45, y: end.y };
      paths.push(makePath(`out-${index}`, "out", index, start, first, second, end));
    }
  });

  return {
    width,
    height,
    stacked,
    sources: sourceBoxes,
    destinations: destinationBoxes,
    core,
    paths,
  };
}

function useWidth(ref: React.RefObject<HTMLElement | null>) {
  const [width, setWidth] = useState(720);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const read = () => setWidth(Math.max(1, element.getBoundingClientRect().width));
    read();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

function SourceMark({ index }: { index: number }) {
  const Icon = [AppWindow, Database, Zap][index % 3] ?? AppWindow;
  return <Icon size={16} strokeWidth={1.75} aria-hidden="true" />;
}

function DestinationMark({ index }: { index: number }) {
  const Icon = [Warehouse, LayoutDashboard, Bell][index % 3] ?? Warehouse;
  return <Icon size={16} strokeWidth={1.75} aria-hidden="true" />;
}

export const DataFlow = React.forwardRef<HTMLElement, DataFlowProps>(function DataFlow({
  sources,
  destinations,
  core,
  speed = 1,
  paused = false,
  accent,
  label,
  caption,
  className,
  style,
}, ref) {
  const rootRef = useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => rootRef.current as HTMLElement, []);
  const reduced = !!useReducedMotion();
  const width = useWidth(rootRef);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const element = rootRef.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { threshold: 0.2 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const markerId = useId().replace(/:/g, "");

  const layout = useMemo(
    () => buildLayout(sources, destinations, width),
    [destinations, sources, width],
  );
  const empty = sources.length === 0 || destinations.length === 0;
  const coreLabel = core?.label ?? "Processing";
  const countLabel = core?.countLabel ?? "records processed";
  const ariaLabel = label ?? (empty
    ? "Data flow illustration. No pipeline to display."
    : `Data flows from ${sources.map((node) => node.label).join(", ")} through ${coreLabel} to ${destinations.map((node) => node.label).join(", ")}.`);

  const packets = useMemo(() => {
    const list: Array<{
      key: string;
      path: FlowPath;
      phase: number;
      inbound: boolean;
    }> = [];
    layout.paths.forEach((path) => {
      for (let copy = 0; copy < 2; copy += 1) {
        list.push({
          key: `${path.id}-${copy}`,
          path,
          phase: (path.slot * 0.31 + copy * 0.5 + (path.kind === "in" ? 0.08 : 0.17)) % 1,
          inbound: path.kind === "in",
        });
      }
    });
    return list;
  }, [layout.paths]);

  const [hovered, setHovered] = useState<string | null>(null);
  const packetRefs = useRef<Array<SVGGElement | null>>([]);
  const trailRefs = useRef<Array<SVGLineElement | null>>([]);
  const countRef = useRef<HTMLSpanElement>(null);
  const transformCache = useRef<string[]>([]);
  const trailCache = useRef<string[]>([]);
  const countCache = useRef(-1);
  const frameRef = useRef(0);
  const clockRef = useRef(Math.max(0, core?.startCount ?? 0) * 780);
  const motionSpeedRef = useRef(paused ? 0 : speed);

  useEffect(() => {
    if (empty || reduced || !inView) return;
    let last = performance.now();
    const step = (now: number) => {
      const delta = Math.min(64, now - last);
      last = now;
      const target = paused ? 0 : speed;
      motionSpeedRef.current += (target - motionSpeedRef.current) * (1 - Math.exp(-delta / 180));
      if (Math.abs(target - motionSpeedRef.current) < 0.001) motionSpeedRef.current = target;
      clockRef.current += delta * motionSpeedRef.current;
      const clock = clockRef.current;

      packets.forEach((packet, index) => {
        const duration = packet.inbound ? 2300 : 2550;
        const progress = ((clock / duration + packet.phase) % 1 + 1) % 1;
        const fade = Math.min(1, progress / 0.08, (1 - progress) / 0.1);
        const point = pointAt(packet.path, progress);
        const transform = `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})`;
        if (transformCache.current[index] !== transform) {
          transformCache.current[index] = transform;
          packetRefs.current[index]?.setAttribute("transform", transform);
        }
        packetRefs.current[index]?.setAttribute("opacity", String(clamp(fade, 0, 0.95)));

        const tail = pointAt(packet.path, Math.max(0, progress - 0.05));
        const trail = `${tail.x.toFixed(1)} ${tail.y.toFixed(1)} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
        if (trailCache.current[index] !== trail) {
          trailCache.current[index] = trail;
          const line = trailRefs.current[index];
          if (line) {
            line.setAttribute("x1", String(tail.x));
            line.setAttribute("y1", String(tail.y));
            line.setAttribute("x2", String(point.x));
            line.setAttribute("y2", String(point.y));
          }
        }
      });

      const count = Math.floor(clock / 780);
      if (count !== countCache.current && countRef.current) {
        countCache.current = count;
        countRef.current.textContent = formatCount(count);
      }
      if (target === 0 && Math.abs(motionSpeedRef.current) < 0.001) return;
      frameRef.current = requestAnimationFrame(step);
    };
    const start = () => {
      last = performance.now();
      cancelAnimationFrame(frameRef.current);
      frameRef.current = requestAnimationFrame(step);
    };
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = 0;
      } else {
        start();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    if (!document.hidden) start();
    return () => {
      cancelAnimationFrame(frameRef.current);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [empty, inView, packets, paused, reduced, speed]);

  const hoveredSource = hovered?.startsWith("source-") ? layout.sources[Number(hovered.split("-")[1])] : undefined;
  const hoveredDestination = hovered?.startsWith("destination-") ? layout.destinations[Number(hovered.split("-")[1])] : undefined;
  const hoveredCore = hovered === "core" ? core : undefined;
  const tagNode = hoveredSource ?? hoveredDestination;
  const tagDetail = tagNode?.node.detail ?? hoveredCore?.detail;

  const nodeStyle = (box: FlowNodeBox): CSSProperties => ({
    left: box.left,
    top: box.top,
    width: box.width,
    height: box.height,
  });

  return (
    <figure
      ref={rootRef}
      className={cx(styles.figure, className)}
      style={{ ...style, "--flow-accent": accent ?? "var(--accent)" } as CSSProperties}
      data-stacked={layout.stacked || undefined}
      data-empty={empty || undefined}
    >
      {empty ? (
        <div className={styles.empty} role="img" aria-label={ariaLabel}>No pipeline to display</div>
      ) : (
        <div
          className={styles.stage}
          style={{ height: layout.height }}
          role="img"
          aria-label={ariaLabel}
          onPointerLeave={() => setHovered(null)}
        >
          <svg
            className={styles.svg}
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            width="100%"
            height={layout.height}
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <marker id={markerId} viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 0 L 8 4 L 0 8 z" fill="var(--border-strong)" />
              </marker>
            </defs>
            {layout.paths.map((path) => (
              <path
                key={path.id}
                className={styles.path}
                d={path.d}
                data-kind={path.kind}
                markerEnd={path.kind === "out" ? `url(#${markerId})` : undefined}
              />
            ))}

            <g className={styles.coreRings}>
              <circle
                className={styles.coreDash}
                cx={layout.core.cx}
                cy={layout.core.cy}
                r={20.16}
              />
            </g>

            {!reduced && packets.map((packet, index) => {
              const start = pointAt(packet.path, 0);
              return (
                <g key={packet.key}>
                  <line
                    ref={(node) => {
                      trailRefs.current[index] = node;
                    }}
                    className={styles.trail}
                    data-kind={packet.inbound ? "in" : "out"}
                  />
                  <g
                    ref={(node) => {
                      packetRefs.current[index] = node;
                    }}
                    className={styles.packet}
                    transform={`translate(${start.x} ${start.y})`}
                    data-kind={packet.inbound ? "in" : "out"}
                    opacity={0}
                  >
                    {packet.inbound ? (
                      <rect className={styles.rawPacket} x={-4} y={-4} width={8} height={8} rx={4} />
                    ) : (
                      <rect className={styles.donePacket} x={-4.5} y={-4.5} width={9} height={9} rx={2.5} />
                    )}
                  </g>
                </g>
              );
            })}

            {reduced && packets.map((packet) => {
              const point = pointAt(packet.path, packet.inbound ? 0.42 : 0.52);
              return (
                <g key={`still-${packet.key}`} className={styles.packet} data-kind={packet.inbound ? "in" : "out"} transform={`translate(${point.x} ${point.y})`}>
                  {packet.inbound ? <rect className={styles.rawPacket} x={-4} y={-4} width={8} height={8} rx={4} /> : <rect className={styles.donePacket} x={-4.5} y={-4.5} width={9} height={9} rx={2.5} />}
                </g>
              );
            })}
          </svg>

          {layout.sources.map((box) => (
            <div
              key={box.node.id ?? `source-${box.index}`}
              className={styles.node}
              data-side="source"
              style={nodeStyle(box)}
              onPointerEnter={() => setHovered(`source-${box.index}`)}
              onPointerLeave={() => setHovered((current) => current === `source-${box.index}` ? null : current)}
            >
              <span className={styles.nodeMark}>
                {box.node.icon ?? <SourceMark index={box.index} />}
              </span>
              <span className={styles.nodeText}>
                <span className={styles.nodeLabel}>{box.node.label}</span>
                {box.node.meta && <span className={styles.nodeMeta}>{box.node.meta}</span>}
              </span>
            </div>
          ))}

          {layout.destinations.map((box) => (
            <div
              key={box.node.id ?? `destination-${box.index}`}
              className={styles.node}
              data-side="destination"
              style={nodeStyle(box)}
              onPointerEnter={() => setHovered(`destination-${box.index}`)}
              onPointerLeave={() => setHovered((current) => current === `destination-${box.index}` ? null : current)}
            >
              <span className={styles.nodeMark}>
                {box.node.icon ?? <DestinationMark index={box.index} />}
              </span>
              <span className={styles.nodeText}>
                <span className={styles.nodeLabel}>{box.node.label}</span>
                {box.node.meta && <span className={styles.nodeMeta}>{box.node.meta}</span>}
              </span>
            </div>
          ))}

          <div
            className={styles.core}
            data-running={!paused && !reduced || undefined}
            style={{
              left: layout.core.cx - layout.core.radius,
              top: layout.core.cy - layout.core.radius,
              width: layout.core.radius * 2,
              height: layout.core.radius * 2,
            }}
            onPointerEnter={() => setHovered("core")}
            onPointerLeave={() => setHovered((current) => current === "core" ? null : current)}
          >
            <span className={styles.coreGlyph} aria-hidden="true">
              <i />
            </span>
          </div>
          <div className={styles.coreCaption} style={{ left: layout.core.cx - 130, top: layout.core.cy + layout.core.radius + 10, width: 260 }}>
            <span className={styles.coreLabel}>{coreLabel}</span>
            <span className={styles.coreMeta}><span ref={countRef}>{formatCount(core?.startCount ?? 0)}</span> {countLabel}</span>
          </div>

          {tagDetail && (
            <div
              className={styles.tag}
              aria-hidden="true"
              data-core={hoveredCore ? "" : undefined}
              style={{
                left: hoveredCore
                  ? Math.min(Math.max(layout.core.cx - 140, 8), Math.max(8, layout.width - 360))
                  : Math.min(Math.max(tagNode?.left ?? 0, 8), Math.max(8, layout.width - 360)),
                top: hoveredCore
                  ? Math.max(4, layout.core.cy - layout.core.radius - 28)
                  : (tagNode?.top ?? 0) + (tagNode?.height ?? 0) + 26 <= layout.height - 4
                    ? (tagNode?.top ?? 0) + (tagNode?.height ?? 0) + 5
                    : Math.max(4, (tagNode?.top ?? 0) - 25),
              }}
            >
              {tagDetail}
            </div>
          )}
        </div>
      )}
      {caption && <figcaption className={styles.caption}>{caption}</figcaption>}
    </figure>
  );
});
