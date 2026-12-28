"use client";

import * as React from "react";
import {
  Box,
  ChartSpline,
  ChevronRight,
  Database,
  Globe2,
  Mail,
  KeyRound,
  ShoppingCart,
} from "lucide-react";
import { cx } from "../lib/cx";
import styles from "./observability-trace.module.css";

export interface TraceSpan {
  id: string;
  name: string;
  service: string;
  parent?: string;
  start: number;
  duration: number;
  error?: boolean | string;
  slow?: boolean;
}

export interface TraceService {
  id: string;
  label: string;
  icon?: string | React.ReactNode;
  color?: string;
  detail?: string;
}

export interface TraceLabels {
  slow?: string;
  error?: string;
  spans?: string;
  services?: string;
}

export interface ObservabilityTraceProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  spans?: TraceSpan[];
  services?: TraceService[];
  title?: string;
  labels?: TraceLabels;
  speed?: number;
  paused?: boolean;
  accent?: string;
  hideMap?: boolean;
  label?: string;
  caption?: React.ReactNode;
}

type TraceRow = TraceSpan & { depth: number; exclusive: number };

const BUILD_MS = 4600;
const EXIT_START_MS = 7100;
const RESET_MS = 8200;
const CYCLE_MS = 9500;

const DEFAULT_SPANS: TraceSpan[] = [
  { id: "root", name: "GET /checkout", service: "gateway", start: 0, duration: 842 },
  { id: "auth", name: "auth.verify", service: "auth", parent: "root", start: 34, duration: 46 },
  { id: "order", name: "checkout.create", service: "checkout", parent: "root", start: 80, duration: 762 },
  { id: "stock", name: "inventory.reserve", service: "inventory", parent: "order", start: 182, duration: 108 },
  { id: "stock-query", name: "SELECT stock", service: "postgres", parent: "stock", start: 207, duration: 64 },
  { id: "charge", name: "payments.charge", service: "payments", parent: "order", start: 322, duration: 520, slow: true },
  { id: "email", name: "email.send", service: "email", parent: "order", start: 746, duration: 78, error: "503" },
];

function StripeMark() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path
        className={styles.pathIcon}
        d="M13 1.3v3.8c-1.5-.8-3-1.3-4.4-1.3-1 0-1.6.3-1.6.9 0 1.9 6.5 1 6.5 6 0 3.3-2.5 5-6.1 5-1.9 0-3.7-.4-5-1v-4c1.7 1 3.5 1.5 5 1.5 1 0 1.6-.2 1.6-1C9 9.3 2.5 10.1 2.5 5.2 2.5 2.1 4.8.3 8.2.3c1.8 0 3.4.3 4.8 1Z"
      />
    </svg>
  );
}

const DEFAULT_SERVICES: TraceService[] = [
  { id: "gateway", label: "Gateway", icon: <Globe2 />, detail: "Public request entry" },
  { id: "auth", label: "Auth", icon: <KeyRound />, detail: "Session verification" },
  { id: "checkout", label: "Checkout", icon: <ShoppingCart />, detail: "Order orchestration" },
  { id: "inventory", label: "Inventory", icon: <Box />, detail: "Stock reservation" },
  { id: "postgres", label: "Postgres", icon: <Database />, detail: "Primary datastore" },
  { id: "payments", label: "Payments", icon: <StripeMark />, color: "var(--tone-violet)", detail: "Card authorization" },
  { id: "email", label: "Email", icon: <Mail />, detail: "Receipt delivery" },
];

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

function mergeIntervals(intervals: Array<[number, number]>) {
  if (intervals.length === 0) return 0;
  const ordered = [...intervals].sort((left, right) => left[0] - right[0]);
  let [start, end] = ordered[0] as [number, number];
  let total = 0;
  for (let index = 1; index < ordered.length; index += 1) {
    const [nextStart, nextEnd] = ordered[index] as [number, number];
    if (nextStart <= end) {
      end = Math.max(end, nextEnd);
    } else {
      total += end - start;
      start = nextStart;
      end = nextEnd;
    }
  }
  return total + end - start;
}

function makeRows(spans: TraceSpan[]) {
  const valid = spans.map((span) => ({
    ...span,
    start: Number.isFinite(span.start) ? Math.max(0, span.start) : 0,
    duration: Number.isFinite(span.duration) ? Math.max(0, span.duration) : 0,
  }));
  const byId = new Map(valid.map((span) => [span.id, span]));
  const children = new Map<string | null, TraceSpan[]>();
  for (const span of valid) {
    const parent = span.parent && byId.has(span.parent) ? span.parent : null;
    const group = children.get(parent) ?? [];
    group.push(span);
    children.set(parent, group);
  }
  for (const group of children.values()) group.sort((left, right) => left.start - right.start);

  const ordered: Array<TraceSpan & { depth: number }> = [];
  const visited = new Set<string>();
  const visit = (span: TraceSpan, depth: number) => {
    if (visited.has(span.id)) return;
    visited.add(span.id);
    ordered.push({ ...span, depth });
    for (const child of children.get(span.id) ?? []) visit(child, depth + 1);
  };
  for (const root of children.get(null) ?? []) visit(root, 0);
  for (const span of valid) visit(span, 0);

  const rows: TraceRow[] = ordered.map((span) => {
    const childIntervals = (children.get(span.id) ?? [])
      .map((child): [number, number] => {
        const start = clamp(child.start, span.start, span.start + span.duration);
        const end = clamp(child.start + child.duration, span.start, span.start + span.duration);
        return [start, end];
      })
      .filter(([start, end]) => end > start);
    const exclusive = Math.max(0, span.duration - mergeIntervals(childIntervals));
    return { ...span, exclusive };
  });
  return { rows, byId, children };
}

type ServicePoint = { x: number; y: number };

function makeServiceLayout(ids: string[], rows: TraceRow[], stacked: boolean) {
  const width = 244;
  const height = stacked ? 240 : 260;
  const step = stacked ? 52 : 56;
  const middle = stacked ? 86 : 94;
  const services: Record<string, ServicePoint> = {
    gateway: { x: 38, y: middle },
    auth: { x: 94, y: middle - step },
    checkout: { x: 94, y: middle + step },
    inventory: { x: 150, y: middle },
    payments: { x: 150, y: middle + step },
    email: { x: 150, y: middle + 2 * step },
    postgres: { x: 206, y: middle },
  };
  if (ids.length && ids.every((id) => Object.hasOwn(services, id))) {
    return { width, height, positions: new Map(ids.map((id) => [id, services[id]])) };
  }

  const parentById = new Map(rows.map((row) => [row.id, row]));
  const transitions = new Map<string, Set<string>>();
  for (const row of rows) {
    const parent = row.parent ? parentById.get(row.parent) : undefined;
    if (!parent || parent.service === row.service) continue;
    const next = transitions.get(parent.service) ?? new Set<string>();
    next.add(row.service);
    transitions.set(parent.service, next);
  }
  const incoming = new Set<string>();
  for (const targets of transitions.values()) for (const target of targets) incoming.add(target);
  const roots = ids.filter((id) => !incoming.has(id));
  const levels = new Map<string, number>();
  const queue = (roots.length > 0 ? roots : ids.slice(0, 1)).map((id) => {
    levels.set(id, 0);
    return id;
  });
  while (queue.length > 0) {
    const current = queue.shift() as string;
    const depth = levels.get(current) ?? 0;
    for (const next of transitions.get(current) ?? []) {
      if (!levels.has(next)) {
        levels.set(next, depth + 1);
        queue.push(next);
      }
    }
  }
  for (const id of ids) if (!levels.has(id)) levels.set(id, 0);
  const groups = new Map<number, string[]>();
  for (const id of ids) {
    const level = levels.get(id) ?? 0;
    const group = groups.get(level) ?? [];
    group.push(id);
    groups.set(level, group);
  }
  const maxLevel = Math.max(0, ...groups.keys());
  const positions = new Map<string, ServicePoint>();
  const xStart = stacked ? 42 : 24;
  const xEnd = width - (stacked ? 42 : 24);
  const yStart = stacked ? 30 : 42;
  const yEnd = height - (stacked ? 26 : 42);
  for (const [level, group] of groups) {
    group.forEach((id, index) => {
      positions.set(id, {
        x: maxLevel === 0 ? width / 2 : xStart + (level / maxLevel) * (xEnd - xStart),
        y: group.length === 1 ? height / 2 : yStart + (index / (group.length - 1)) * (yEnd - yStart),
      });
    });
  }
  return { width, height, positions };
}

function edgeGeometry(from: ServicePoint, to: ServicePoint) {
  const middleX = (from.x + to.x) / 2;
  const inset = Math.sign(to.x - from.x) * Math.min(17, Math.abs(to.x - from.x) / 3);
  const start = { ...from, x: from.x + inset };
  const end = { ...to, x: to.x - inset };
  return {
    path: `M ${start.x} ${from.y} C ${middleX} ${from.y}, ${middleX} ${to.y}, ${end.x} ${to.y}`,
    from: start,
    to: end,
    controlOne: { x: middleX, y: from.y },
    controlTwo: { x: middleX, y: to.y },
  };
}

function cubicPoint(
  from: ServicePoint,
  controlOne: ServicePoint,
  controlTwo: ServicePoint,
  to: ServicePoint,
  progress: number,
) {
  const t = clamp(progress);
  const inverse = 1 - t;
  return {
    x:
      inverse ** 3 * from.x +
      3 * inverse ** 2 * t * controlOne.x +
      3 * inverse * t ** 2 * controlTwo.x +
      t ** 3 * to.x,
    y:
      inverse ** 3 * from.y +
      3 * inverse ** 2 * t * controlOne.y +
      3 * inverse * t ** 2 * controlTwo.y +
      t ** 3 * to.y,
  };
}

function TraceIcon({ icon, fallback }: { icon?: string | React.ReactNode; fallback: string }) {
  if (typeof icon === "string") {
    if (/^(?:https?:|data:|\/)/.test(icon)) {
      return <img src={icon} alt="" draggable={false} />;
    }
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path className={styles.pathIcon} d={icon} />
      </svg>
    );
  }
  if (React.isValidElement(icon)) return icon;
  return <span aria-hidden="true">{fallback.slice(0, 1)}</span>;
}

function formatDuration(value: number) {
  if (value >= 1000) return `${(value / 1000).toFixed(2)} s`;
  return `${Math.round(value)} ms`;
}

export const ObservabilityTrace = React.forwardRef<HTMLElement, ObservabilityTraceProps>(
  function ObservabilityTrace(
    {
      spans = DEFAULT_SPANS,
      services,
      title,
      labels,
      speed = 1,
      paused = false,
      accent,
      hideMap = false,
      label,
      caption,
      className,
      style,
      ...props
    },
    ref,
  ) {
    const reduced = React.useSyncExternalStore(
      (notify) => {
        const query = window.matchMedia("(prefers-reduced-motion: reduce)");
        query.addEventListener("change", notify);
        return () => query.removeEventListener("change", notify);
      },
      () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      () => false,
    );
    const rootRef = React.useRef<HTMLElement>(null);
    const visibleRef = React.useRef(true);
    const elapsedRef = React.useRef(0);
    const [containerWidth, setContainerWidth] = React.useState(0);
    const [elapsed, setElapsed] = React.useState(0);
    const [hoveredSpan, setHoveredSpan] = React.useState<string | null>(null);
    const [hoveredService, setHoveredService] = React.useState<string | null>(null);
    const [hoveringDiagram, setHoveringDiagram] = React.useState(false);
    const { rows } = React.useMemo(() => makeRows(spans), [spans]);
    const maxTime = React.useMemo(
      () => Math.max(1, ...rows.map((row) => row.start + row.duration)),
      [rows],
    );
    const ticks = React.useMemo(() => {
      const unit = 10 ** Math.floor(Math.log10(maxTime / 4));
      const step = ([1, 2, 2.5, 5, 10].find((multiple) => multiple * unit >= maxTime / 4) ?? 10) * unit;
      return Array.from({ length: Math.ceil(maxTime / step) }, (_, index) => index * step);
    }, [maxTime]);
    const slowId = React.useMemo(() => {
      const explicit = rows.find((row) => row.slow);
      if (explicit) return explicit.id;
      return [...rows].sort((left, right) => right.exclusive - left.exclusive)[0]?.id ?? null;
    }, [rows]);
    const declaredServices = React.useMemo(
      () => services ?? DEFAULT_SERVICES.filter((service) => rows.some((row) => row.service === service.id)),
      [rows, services],
    );
    const serviceIds = React.useMemo(() => {
      const seen = new Set<string>();
      return [...rows.map((row) => ({ id: row.service, label: row.service })), ...declaredServices]
        .filter((service) => {
          if (seen.has(service.id)) return false;
          seen.add(service.id);
          return true;
        })
        .map((service) => service.id);
    }, [declaredServices, rows]);
    const serviceMap = React.useMemo(() => {
      const map = new Map<string, TraceService>();
      for (const id of serviceIds) map.set(id, { id, label: id });
      for (const service of declaredServices) map.set(service.id, service);
      return map;
    }, [declaredServices, serviceIds]);
    const stacked = containerWidth > 0 && containerWidth < 640;
    const layout = React.useMemo(
      () => makeServiceLayout(serviceIds, rows, stacked),
      [rows, serviceIds, stacked],
    );
    const edges = React.useMemo(() => {
      const unique = new Set<string>();
      const result: Array<{
        from: string;
        to: string;
        path: string;
        fromPoint: ServicePoint;
        toPoint: ServicePoint;
        controlOne: ServicePoint;
        controlTwo: ServicePoint;
      }> = [];
      for (const row of rows) {
        if (!row.parent) continue;
        const parent = rows.find((item) => item.id === row.parent);
        if (!parent || parent.service === row.service) continue;
        const key = `${parent.service}->${row.service}`;
        if (unique.has(key)) continue;
        unique.add(key);
        const from = layout.positions.get(parent.service);
        const to = layout.positions.get(row.service);
        if (from && to) {
          const edge = edgeGeometry(from, to);
          result.push({
            from: parent.service,
            to: row.service,
            path: edge.path,
            fromPoint: edge.from,
            toPoint: edge.to,
            controlOne: edge.controlOne,
            controlTwo: edge.controlTwo,
          });
        }
      }
      return result;
    }, [layout, rows]);

    React.useImperativeHandle(ref, () => rootRef.current as HTMLElement, []);

    React.useEffect(() => {
      const node = rootRef.current;
      if (!node) return;
      const measure = () => setContainerWidth(node.getBoundingClientRect().width);
      measure();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(measure);
      observer.observe(node);
      return () => observer.disconnect();
    }, []);

    React.useEffect(() => {
      const node = rootRef.current;
      if (!node || typeof IntersectionObserver === "undefined") return;
      const observer = new IntersectionObserver(
        ([entry]) => {
          visibleRef.current = entry?.isIntersecting ?? true;
        },
        { threshold: 0.08 },
      );
      observer.observe(node);
      return () => observer.disconnect();
    }, []);

    React.useEffect(() => {
      if (reduced) {
        elapsedRef.current = BUILD_MS + 650;
        setElapsed(elapsedRef.current);
        return;
      }
      let frame = 0;
      let previous = performance.now();
      let rendered = previous;
      let effectiveSpeed = speed;
      const tick = (now: number) => {
        const targetSpeed = paused || speed <= 0 ? 0 : speed * (hoveringDiagram ? 0.5 : 1);
        effectiveSpeed += (targetSpeed - effectiveSpeed) * 0.12;
        const delta = Math.min(64, now - previous);
        previous = now;
        if (visibleRef.current && !document.hidden && Math.abs(effectiveSpeed) > 0.001) {
          elapsedRef.current = (elapsedRef.current + delta * effectiveSpeed) % CYCLE_MS;
        }
        if (now - rendered >= 30) {
          rendered = now;
          setElapsed(elapsedRef.current);
        }
        frame = window.requestAnimationFrame(tick);
      };
      frame = window.requestAnimationFrame(tick);
      return () => window.cancelAnimationFrame(frame);
    }, [hoveringDiagram, paused, reduced, speed]);

    const displayElapsed = reduced ? BUILD_MS + 650 : elapsed;
    const timelineTime = (displayElapsed / BUILD_MS) * maxTime;
    const finished = displayElapsed >= BUILD_MS;
    const exiting = displayElapsed >= EXIT_START_MS;
    const resetting = displayElapsed >= RESET_MS;
    const active = !exiting && !resetting;
    const shownElapsed = finished ? maxTime : Math.min(maxTime, timelineTime);
    const serviceLabel = (id: string) => serviceMap.get(id)?.label ?? id;
    const failedSpans = rows.filter((row) => Boolean(row.error));
    const slowSpan = rows.find((row) => row.id === slowId);
    const titleText = title ?? rows.find((row) => !row.parent)?.name ?? rows[0]?.name ?? "Request trace";
    const spanWord = labels?.spans ?? "spans";
    const serviceWord = labels?.services ?? "services";
    const slowWord = labels?.slow ?? "Slow";
    const errorWord = labels?.error ?? "Error";
    const failedLabel = failedSpans
      .map((span) => `${span.name} ${typeof span.error === "string" ? span.error : errorWord}`)
      .join(", ");
    const accessibleLabel =
      label ??
      [
        `${titleText}, crossing ${serviceIds.map(serviceLabel).join(", ")}`,
        slowSpan ? `${slowWord} span ${slowSpan.name}, ${formatDuration(slowSpan.exclusive)}` : "",
        failedLabel ? `${errorWord}: ${failedLabel}` : "",
      ]
        .filter(Boolean)
        .join(". ");
    const slowService = slowSpan?.service;
    const hoveredRow = hoveredSpan ?? (hoveredService ? rows.find((row) => row.service === hoveredService)?.id : null);
    const hoveredServiceId =
      hoveredService ?? (hoveredSpan ? rows.find((row) => row.id === hoveredSpan)?.service : null);

    return (
      <figure
        ref={rootRef}
        className={cx(styles.root, className)}
        data-paused={paused || reduced || undefined}
        data-active={active || undefined}
        style={{ ...style, "--trace-accent": accent ?? "var(--accent)" } as React.CSSProperties}
        onPointerEnter={() => setHoveringDiagram(true)}
        onPointerLeave={() => {
          setHoveringDiagram(false);
          setHoveredSpan(null);
          setHoveredService(null);
        }}
        {...props}
      >
        <div className={styles.frame}>
          <header className={styles.header}>
            <div className={styles.heading}>
              <span className={styles.requestMark} aria-hidden="true">
                <ChartSpline />
              </span>
              <span className={styles.title}>{titleText}</span>
              <span className={styles.count}>
                {rows.length} {spanWord}, {serviceIds.length} {serviceWord}
              </span>
            </div>
            <span className={styles.total} aria-hidden="true">
              {formatDuration(shownElapsed)}
            </span>
          </header>

          <div
            className={styles.diagram}
            role="img"
            aria-label={accessibleLabel}
            data-hide-map={hideMap || undefined}
            data-stacked={stacked || undefined}
          >
            <section className={styles.waterfall} aria-hidden="true">
              <div className={styles.ruler}>
                {ticks.map((time) => (
                  <span key={time} style={{ left: `${(time / maxTime) * 100}%` }}>
                    {time === 0 ? "0" : stacked ? time : formatDuration(time)}
                  </span>
                ))}
              </div>
              <div className={styles.waterfallGrid}>
                {ticks.map((time) => (
                  <span key={time} className={styles.gridLine} style={{ left: `${(time / maxTime) * 100}%` }} />
                ))}
                <div
                  className={styles.playhead}
                  style={{
                    left: `${clamp(displayElapsed / BUILD_MS) * 100}%`,
                    opacity: finished || exiting ? 0 : 1,
                  }}
                >
                  <span />
                </div>
              </div>

              <div className={styles.rows}>
                {rows.length === 0 ? (
                  <p className={styles.empty}>No spans in this trace.</p>
                ) : (
                  rows.map((row, index) => {
                    const begin = row.start;
                    const end = row.start + row.duration;
                    const rowIn = timelineTime >= begin || finished;
                    const rowOut = exiting && index < Math.max(1, Math.floor(((displayElapsed - EXIT_START_MS) / (RESET_MS - EXIT_START_MS)) * rows.length));
                    const rowProgress = clamp((timelineTime - begin) / Math.max(1, row.duration));
                    const running = rowIn && !finished && timelineTime <= end;
                    const state = !rowIn ? "waiting" : running ? "running" : "done";
                    const isSlow = finished && row.id === slowId;
                    const related =
                      hoveredRow === row.id ||
                      (hoveredServiceId === row.service && hoveredRow !== null);
                    const dimmed = hoveredRow !== null && !related;
                    return (
                      <div
                        key={row.id}
                        className={styles.row}
                        data-state={state}
                        data-error={Boolean(row.error) || undefined}
                        data-slow={isSlow || undefined}
                        data-related={related || undefined}
                        data-dimmed={dimmed || undefined}
                        data-row-out={rowOut || undefined}
                        onPointerEnter={() => setHoveredSpan(row.id)}
                        onPointerLeave={() => setHoveredSpan((current) => (current === row.id ? null : current))}
                      >
                        <span className={styles.rowName} data-nested={row.depth > 0 || undefined} style={{ paddingLeft: `${row.depth * 14}px` }}>
                          <span className={styles.branch} aria-hidden="true">
                            <ChevronRight size={12} />
                          </span>
                          <span className={styles.nameText} title={row.name}>{row.name}</span>
                        </span>
                        <span className={styles.track} style={{ "--span-offset": `${(begin / maxTime) * 100}%` } as React.CSSProperties}>
                          <span
                            className={styles.bar}
                            style={{
                              left: "var(--span-offset)",
                              width: `${(row.duration * rowProgress / maxTime) * 100}%`,
                            }}
                          >
                            {state === "done" && (
                              <span className={styles.rowMeta}>
                                {row.error ? (
                                  <span className={styles.errorBadge}>
                                    {typeof row.error === "string" ? row.error : errorWord}
                                  </span>
                                ) : isSlow ? (
                                  <span className={styles.slowBadge}>{slowWord} {formatDuration(row.duration)}</span>
                                ) : (
                                  <span className={styles.duration}>{formatDuration(row.duration)}</span>
                                )}
                              </span>
                            )}
                          </span>
                        </span>
                        {related ? (
                          <span className={styles.rowTag}>
                            {serviceLabel(row.service)} · {formatDuration(row.duration)}
                          </span>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            {hideMap ? null : (
              <section className={styles.map} aria-hidden="true">
                <div
                  className={styles.mapStage}
                  style={{ height: layout.height }}
                >
                  <svg
                    className={styles.connections}
                    viewBox={`0 0 ${layout.width} ${layout.height}`}
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    {edges.map((edge) => {
                      const edgeToRow = rows.find((row) => row.service === edge.to);
                      const arrival = edgeToRow ? BUILD_MS * (edgeToRow.start / maxTime) : BUILD_MS;
                      const departure = Math.max(0, arrival - 480);
                      const edgeVisible = displayElapsed >= arrival && !exiting;
                      const packetProgress = displayElapsed >= departure && displayElapsed < arrival
                        ? (displayElapsed - departure) / Math.max(1, arrival - departure)
                        : null;
                      const packet = packetProgress === null
                        ? null
                        : cubicPoint(
                            edge.fromPoint,
                            edge.controlOne,
                            edge.controlTwo,
                            edge.toPoint,
                            packetProgress,
                          );
                      const edgeActive =
                        packetProgress !== null ||
                        (edgeToRow && timelineTime >= edgeToRow.start && timelineTime < edgeToRow.start + edgeToRow.duration) ||
                        (finished && edge.to === slowService) ||
                        (hoveredServiceId !== null &&
                          (hoveredServiceId === edge.from || hoveredServiceId === edge.to));
                      return (
                        <g key={`${edge.from}-${edge.to}`} data-active={edgeActive || undefined}>
                          <path className={styles.edgeHalo} d={edge.path} />
                          <path
                            className={styles.edge}
                            d={edge.path}
                            strokeDasharray={edgeVisible ? undefined : "3 3"}
                          />
                          {packet && !paused && !reduced && speed > 0 ? (
                            <circle className={styles.packet} cx={packet.x} cy={packet.y} r="2.3" />
                          ) : null}
                        </g>
                      );
                    })}
                  </svg>
                  {serviceIds.map((id) => {
                    const service = serviceMap.get(id) as TraceService;
                    const point = layout.positions.get(id) ?? { x: layout.width / 2, y: layout.height / 2 };
                    const matchingRows = rows.filter((row) => row.service === id);
                    const firstStart = Math.min(...matchingRows.map((row) => BUILD_MS * (row.start / maxTime)), BUILD_MS);
                    const hasError = matchingRows.some((row) => row.error);
                    const isSlowService = finished && slowService === id;
                    const running = matchingRows.some((row) => timelineTime >= row.start && timelineTime < row.start + row.duration);
                    const active =
                      finished ||
                      displayElapsed >= firstStart ||
                      hoveredServiceId === id ||
                      rows.some((row) => row.id === hoveredRow && row.service === id);
                    const dimmed = hoveredServiceId !== null && hoveredServiceId !== id;
                    return (
                      <span
                        key={id}
                        className={styles.service}
                        data-active={active || undefined}
                        data-dimmed={dimmed || undefined}
                        data-error={hasError || undefined}
                        data-slow={isSlowService || undefined}
                        data-running={running || undefined}
                        style={{
                          left: `${(point.x / layout.width) * 100}%`,
                          top: `${(point.y / layout.height) * 100}%`,
                          "--service-color": service.color ?? "var(--text-secondary)",
                        } as React.CSSProperties}
                        onPointerEnter={() => setHoveredService(id)}
                        onPointerLeave={() => setHoveredService((current) => (current === id ? null : current))}
                      >
                        <span className={styles.serviceIcon}>
                          <TraceIcon icon={service.icon} fallback={service.label} />
                          {hasError && finished ? <span className={styles.serviceError} /> : null}
                        </span>
                        <span className={styles.serviceLabel}>{service.label}</span>
                        {hoveredServiceId === id ? (
                          <span className={styles.serviceTag}>{service.detail ?? `${matchingRows.length} spans`}</span>
                        ) : null}
                      </span>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        </div>
        {caption ? <figcaption className={styles.caption}>{caption}</figcaption> : null}
      </figure>
    );
  },
);
