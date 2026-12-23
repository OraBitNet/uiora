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
import { useInView, useReducedMotion } from "motion/react";
import {
  ChartTooltip,
  formatNumber,
  linearScale,
  linePath,
  niceTicks,
  RollingNumber,
  useElementWidth,
  VisuallyHidden,
} from "../chart-primitives/chart-primitives";
import { cx } from "../lib/cx";
import styles from "./realtime-stream.module.css";

export interface RealtimeStreamPoint {
  /** Timestamp in milliseconds. */
  t: number;
  value: number;
  /** Marks a reading worth calling out, such as a latency spike. */
  anomaly?: boolean;
}

export interface RealtimeStreamProps {
  /** Readings in chronological order. New readings scroll the window forward. */
  points: RealtimeStreamPoint[];
  /** What is measured. Names the chart, controls, and hidden table. */
  label: string;
  unit?: string;
  /** Visible time span in milliseconds. */
  windowMs?: number;
  /** Expected milliseconds between readings. Used to pace the scroll and time ticks. */
  interval?: number;
  /** Height of the plot in pixels. */
  height?: number;
  formatValue?: (value: number) => string;
  formatTime?: (timestamp: number) => string;
  /** Controlled pause. */
  paused?: boolean;
  defaultPaused?: boolean;
  onPausedChange?: (paused: boolean) => void;
  /** Freezes the view while a pointer rests on the plot. */
  pauseOnHover?: boolean;
  /** Fixed bottom of the value axis. */
  min?: number;
  /** Fixed top of the value axis. */
  max?: number;
  emptyLabel?: string;
  ref?: Ref<HTMLElement>;
  className?: string;
}

const DEFAULT_TIME = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function firstAt(points: RealtimeStreamPoint[], stamp: number) {
  let start = 0;
  let end = points.length;
  while (start < end) {
    const mid = Math.floor((start + end) / 2);
    if (points[mid].t < stamp) start = mid + 1;
    else end = mid;
  }
  return start;
}

function bounds(points: RealtimeStreamPoint[], min?: number, max?: number): [number, number] {
  let low = Infinity;
  let high = -Infinity;
  for (const point of points) {
    low = Math.min(low, point.value);
    high = Math.max(high, point.value);
  }
  if (!points.length) return [0, 1];
  const span = high - low || Math.abs(high) || 1;
  const bottom = min ?? Math.min(low - span * 0.15, (max ?? high) - 1);
  return [bottom, Math.max(bottom + 1, max ?? high + span * 0.24)];
}

function paint(
  context: CanvasRenderingContext2D,
  points: RealtimeStreamPoint[],
  now: number,
  duration: number,
  width: number,
  height: number,
  domain: [number, number],
  active: RealtimeStreamPoint | undefined,
  colors: CSSStyleDeclaration,
  formatValue: (value: number) => string,
  reduced: boolean,
) {
  const color = (name: string) => colors.getPropertyValue(name).trim();
  const right = Math.max(1, width - 44);
  const bottom = height - 22;
  const start = now - duration;
  const projectTime = linearScale([start, now], [0, right]);
  const projectValue = linearScale(domain, [bottom, 14]);
  const series = colors.color;
  const muted = color("--text-muted");
  const surface = color("--surface");
  const danger = color("--danger");
  context.clearRect(0, 0, width, height);
  context.font = `${colors.fontSize} ${colors.fontFamily}`;
  context.textBaseline = "middle";
  context.textAlign = "left";
  context.lineWidth = 1;
  for (const tick of niceTicks(domain[0], domain[1], 3)) {
    const top = projectValue(tick);
    context.strokeStyle = color("--border");
    context.beginPath();
    context.moveTo(0, top);
    context.lineTo(right, top);
    context.stroke();
    context.fillStyle = muted;
    context.fillText(formatValue(tick), right + 8, top, 36);
  }
  const timeStep = niceTicks(0, duration, Math.max(2, Math.floor(right / 67)))[1] ?? duration;
  for (let offset = 0; offset <= duration; offset += timeStep) {
    const left = projectTime(now - offset);
    if (offset > 0 && right - left < 36) continue;
    context.textAlign = !offset ? "right" : left < 20 ? "left" : "center";
    const seconds = offset / 1000;
    const text = seconds >= 60 && seconds % 60 === 0 ? `${seconds / 60}m` : `${seconds}s`;
    context.fillStyle = muted;
    context.fillText(offset ? `−${text}` : "now", left, height - 10);
  }
  const firstIndex = Math.max(0, firstAt(points, start) - 1);
  const endIndex = firstAt(points, now);
  const path = points.slice(firstIndex, endIndex).map((point): [number, number] => [
    projectTime(point.t), projectValue(point.value),
  ]);
  const next = points[endIndex];
  const previous = points[endIndex - 1];
  if (next) {
    const mix = previous ? (now - previous.t) / Math.max(1, next.t - previous.t) : 1;
    const value = previous ? previous.value + (next.value - previous.value) * mix : next.value;
    path.push([projectTime(Math.max(now, points[0].t)), projectValue(value)]);
  }
  if (!path.length) return;
  context.save();
  context.beginPath();
  context.rect(0, 0, right, bottom);
  context.clip();
  const line = new Path2D(linePath(path, "smooth"));
  const area = new Path2D(line);
  const head = path[path.length - 1];
  area.lineTo(head[0], bottom);
  area.lineTo(path[0][0], bottom);
  area.closePath();
  context.fillStyle = series;
  context.globalAlpha = 0.08;
  context.fill(area);
  context.globalAlpha = 1;
  context.strokeStyle = series;
  context.lineWidth = 1.8;
  context.stroke(line);
  const dot = (left: number, top: number, fill: string, radius: number) => {
    context.beginPath();
    context.arc(left, top, radius, 0, Math.PI * 2);
    context.fillStyle = fill;
    context.fill();
    context.lineWidth = 1.5;
    context.strokeStyle = surface;
    context.stroke();
  };
  dot(head[0], head[1], series, 4.6);
  for (const point of points.slice(firstIndex, endIndex + 1)) {
    if (!point.anomaly || point.t > now) continue;
    const age = (now - point.t) / 500;
    const left = projectTime(point.t);
    const top = projectValue(point.value);
    dot(left, top, danger, 4.5 + (reduced || age >= 1 ? 0 : Math.sin(age * Math.PI) * 2));
    context.textAlign = "center";
    context.fillStyle = danger;
    context.fillText("Spike", Math.max(18, Math.min(right - 18, left)), Math.max(8, top - 16));
  }
  if (active) {
    const left = projectTime(active.t);
    context.strokeStyle = muted;
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(left, 14);
    context.lineTo(left, bottom);
    context.stroke();
    dot(left, projectValue(active.value), active.anomaly ? danger : series, 4.8);
  }
  context.restore();
}

export function RealtimeStream({
  points,
  label,
  unit = "",
  windowMs = 30000,
  interval = 1000,
  height = 200,
  formatValue,
  formatTime,
  paused,
  defaultPaused = false,
  onPausedChange,
  pauseOnHover = true,
  min,
  max,
  emptyLabel = "Waiting for readings",
  ref,
  className,
}: RealtimeStreamProps) {
  const figure = useRef<HTMLElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const width = useElementWidth(wrap, 640);
  const inView = useInView(figure);
  const reduced = !!useReducedMotion();
  const [ownPaused, setOwnPaused] = useState(defaultPaused);
  const pausedByUser = paused ?? ownPaused;
  const [pointerTime, setPointerTime] = useState<number | null>(null);
  const [keyboardTime, setKeyboardTime] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [snapshot, setSnapshot] = useState<RealtimeStreamPoint[] | null>(null);
  const clock = useRef<number | null>(null);
  const limits = useRef<[number, number] | null>(null);
  const lastAnomaly = useRef<number | null>(null);
  useImperativeHandle(ref, () => figure.current as HTMLElement);
  const span = Math.max(1, windowMs);
  const frozen = pausedByUser || keyboardTime !== null || (pauseOnHover && pointerTime !== null);
  const valid = useMemo(() => points.filter((point) =>
    Number.isFinite(point.t) && Number.isFinite(point.value),
  ).sort((left, right) => left.t - right.t), [points]);
  const readings = frozen && snapshot ? snapshot : valid;
  const latest = readings.at(-1);
  const end = latest?.t ?? 0;
  const visible = useMemo(() => readings.slice(firstAt(readings, end - span)), [readings, end, span]);
  const domain = useMemo(() => bounds(visible, min, max), [visible, min, max]);
  const cursor = keyboardTime ?? pointerTime;
  const activeIndex = cursor === null ? -1 : Math.min(visible.length - 1, firstAt(visible, cursor));
  const active = visible[activeIndex];
  const pending = frozen && latest ? valid.length - firstAt(valid, latest.t + 1) : 0;
  const format = formatValue ?? formatNumber;
  const time = formatTime ?? DEFAULT_TIME.format;
  const plotWidth = Math.max(1, width - 44);
  const tipLeft = active ? plotWidth * (1 - (end - active.t) / span) : 0;
  const tipTop = active ? linearScale(domain, [height - 22, 14])(active.value) : 0;

  useEffect(() => {
    if (!frozen) setSnapshot(null);
    else if (valid.length) setSnapshot((current) => current ?? valid);
  }, [frozen, valid]);

  useEffect(() => {
    const spike = valid.findLast((point) => point.anomaly);
    if (!spike || spike.t === lastAnomaly.current) return;
    lastAnomaly.current = spike.t;
    setAnnouncement(`Spike: ${format(spike.value)} ${unit} at ${time(spike.t)}`);
  }, [valid, format, time, unit]);

  useEffect(() => {
    const element = canvas.current;
    if (!element || !inView || !latest) return;
    const context = element.getContext("2d");
    if (!context) return;
    const density = Math.min(3, window.devicePixelRatio);
    const pixelWidth = Math.round(width * density);
    const pixelHeight = Math.round(height * density);
    if (element.width !== pixelWidth) element.width = pixelWidth;
    if (element.height !== pixelHeight) element.height = pixelHeight;
    context.setTransform(density, 0, 0, density, 0, 0);
    const colors = getComputedStyle(element);
    const from = Math.max(end - span, Math.min(end, clock.current ?? end));
    const startDomain = limits.current ?? domain;
    const instant = frozen || reduced || !interval;
    const started = performance.now();
    let animation = 0;
    const draw = () => {
      const elapsed = performance.now() - started;
      const progress = instant ? 1 : Math.min(1, elapsed / Math.max(1, interval));
      clock.current = from + (end - from) * progress;
      limits.current = [
        startDomain[0] + (domain[0] - startDomain[0]) * progress,
        startDomain[1] + (domain[1] - startDomain[1]) * progress,
      ];
      paint(context, readings, clock.current, span, width, height, limits.current, active, colors, format, reduced);
      if (progress < 1) animation = requestAnimationFrame(draw);
    };
    draw();
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(animation);
      draw();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-accent"] });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(animation);
    };
  }, [active, domain, end, format, frozen, height, inView, interval, latest, readings, reduced, span, width]);

  function setPaused(next: boolean) {
    if (paused === undefined) setOwnPaused(next);
    onPausedChange?.(next);
    if (!next) {
      setPointerTime(null);
      setKeyboardTime(null);
    }
  }

  function pick(event: PointerEvent<HTMLDivElement>) {
    if (!visible.length) return;
    const offset = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const stamp = end - span + span * offset / plotWidth;
    const after = firstAt(visible, stamp);
    const left = visible[after - 1];
    const right = visible[after];
    const nearest = !right || (left && stamp - left.t < right.t - stamp) ? left : right;
    setKeyboardTime(null);
    setPointerTime(nearest.t);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!visible.length) return;
    const last = visible.length - 1;
    const index = activeIndex < 0 ? last : activeIndex;
    const keys: Record<string, number> = {
      ArrowLeft: index - 1, ArrowRight: index + 1, PageUp: index - 10,
      PageDown: index + 10, Home: 0, End: last,
    };
    if (event.key === "Escape") setPaused(false);
    else if (event.key === " " || event.key === "Enter") setPaused(!pausedByUser);
    else if (keys[event.key] !== undefined) {
      setKeyboardTime(visible[Math.min(last, Math.max(0, keys[event.key]))].t);
    } else return;
    event.preventDefault();
  }

  return (
    <figure ref={figure} className={cx(styles.figure, className)} aria-label={label}>
      <div className={styles.head}>
        <strong className={styles.readout}>
          {formatValue ? formatValue(latest?.value ?? 0) : (
            <RollingNumber value={latest?.value ?? 0} format={{ maximumFractionDigits: 2 }} />
          )}
          {unit && <small>{unit}</small>}
        </strong>
        <button
          type="button"
          className={styles.toggle}
          aria-pressed={pausedByUser}
          aria-label={pausedByUser ? "Resume live stream" : "Pause live stream"}
          onClick={() => setPaused(!pausedByUser)}
        >
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" aria-hidden="true">
            {pausedByUser ? <path d="M3 4Q3 1 6 2.5L12 6Q15 8 12 10L6 13.5Q3 15 3 12Z" /> : (
              <><rect x="2" y="2" width="4" height="12" rx="1.5" /><rect x="10" y="2" width="4" height="12" rx="1.5" /></>
            )}
          </svg>
          <span>{frozen ? `Paused${pending ? `, ${pending} new` : ""}` : "Live"}</span>
        </button>
      </div>
      <div
        ref={wrap}
        className={styles.plot}
        role="application"
        tabIndex={latest ? 0 : -1}
        aria-label={`${label}, live window. Left and right inspect readings. Space pauses and Escape resumes.`}
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={() => setPointerTime(null)}
        onFocus={() => { if (latest && pointerTime === null) setKeyboardTime(latest.t); }}
        onBlur={() => setKeyboardTime(null)}
        onKeyDown={onKeyDown}
      >
        <div aria-hidden="true">
          <canvas ref={canvas} className={styles.canvas} style={{ height }} hidden={!latest} />
        </div>
        {!latest && <p className={styles.empty} style={{ height }}>{emptyLabel}</p>}
        {active && (
          <ChartTooltip
            x={Math.max(48, Math.min(width - 48, tipLeft + (tipLeft + 100 < width ? 52 : -52)))}
            y={Math.min(height - 12, Math.max(12, tipTop))}
            placement={tipTop < 65 ? "bottom" : "top"}
            visible
            className={styles.tip}
          >
            <strong>{format(active.value)} {unit}</strong>
            <span>{time(active.t)}</span>
          </ChartTooltip>
        )}
      </div>
      <VisuallyHidden>
        <p aria-live="polite" aria-atomic="true">
          {active && keyboardTime !== null ? `${time(active.t)}, ${format(active.value)} ${unit}${active.anomaly ? ", spike" : ""}` : announcement}
        </p>
        <table>
          <caption>{label}, latest 20 readings</caption>
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">Value</th>
              <th scope="col">Note</th>
            </tr>
          </thead>
          <tbody>
            {valid.slice(-20).map((point) => (
              <tr key={point.t}>
                <th scope="row">{time(point.t)}</th>
                <td>{format(point.value)} {unit}</td>
                <td>{point.anomaly ? "Spike" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </VisuallyHidden>
    </figure>
  );
}
