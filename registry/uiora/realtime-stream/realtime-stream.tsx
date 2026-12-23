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
import { useReducedMotion } from "motion/react";
import {
  formatNumber,
  linearScale,
  niceTicks,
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

interface DrawState {
  points: RealtimeStreamPoint[];
  now: number;
  windowMs: number;
  width: number;
  height: number;
  domain: [number, number];
  ticks: number[];
  activeIndex: number | null;
  formatValue: (value: number) => string;
  formatTime: (timestamp: number) => string;
  paused: boolean;
}

const DEFAULT_TIME = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

function cssToken(
  computed: CSSStyleDeclaration,
  name: string,
  fallback: string,
): string {
  return computed.getPropertyValue(name).trim() || fallback;
}

function drawStream(
  canvas: HTMLCanvasElement,
  state: DrawState,
  reduced: boolean,
) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const ratio = Math.min(3, window.devicePixelRatio || 1);
  const width = Math.max(1, state.width);
  const height = Math.max(1, state.height);
  if (
    canvas.width !== Math.round(width * ratio) ||
    canvas.height !== Math.round(height * ratio)
  ) {
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
  }
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);

  const computed = getComputedStyle(canvas);
  const foreground = cssToken(computed, "--foreground", "currentColor");
  const muted = cssToken(computed, "--text-muted", "currentColor");
  const border = cssToken(computed, "--border", "currentColor");
  const subtle = cssToken(computed, "--border-subtle", border);
  const series = cssToken(computed, "--series-1", "currentColor");
  const danger = cssToken(computed, "--danger", "currentColor");
  const surface = cssToken(computed, "--surface", "transparent");
  const font =
    computed.fontFamily ||
    "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif";

  const padLeft = 6;
  const padRight = 48;
  const padTop = 12;
  const padBottom = 22;
  const plotWidth = Math.max(1, width - padLeft - padRight);
  const plotHeight = Math.max(1, height - padTop - padBottom);
  const start = state.now - state.windowMs;
  const x = linearScale([start, state.now], [padLeft, padLeft + plotWidth]);
  const y = linearScale(state.domain, [padTop + plotHeight, padTop]);

  context.font = `500 10px ${font}`;
  context.textBaseline = "middle";
  for (const tick of state.ticks) {
    const tickY = y(tick);
    if (!Number.isFinite(tickY)) continue;
    context.beginPath();
    context.strokeStyle = subtle;
    context.globalAlpha = 0.7;
    context.lineWidth = 1;
    context.moveTo(padLeft, tickY);
    context.lineTo(padLeft + plotWidth, tickY);
    context.stroke();
    context.globalAlpha = 1;
    context.fillStyle = muted;
    context.textAlign = "left";
    context.fillText(
      state.formatValue(tick),
      padLeft + plotWidth + 8,
      Math.min(height - padBottom + 4, Math.max(padTop, tickY)),
    );
  }

  const visible = state.points.filter(
    (point) =>
      Number.isFinite(point.value) &&
      point.t >= start - state.windowMs * 0.1 &&
      point.t <= state.now + state.windowMs * 0.02,
  );
  const projected = visible.map((point) => ({
    ...point,
    x: x(point.t),
    y: y(point.value),
  }));

  if (projected.length > 0) {
    const area = new Path2D();
    const line = new Path2D();
    projected.forEach((point, index) => {
      if (index === 0) {
        line.moveTo(point.x, point.y);
        area.moveTo(point.x, point.y);
      } else {
        line.lineTo(point.x, point.y);
        area.lineTo(point.x, point.y);
      }
    });
    const last = projected[projected.length - 1];
    const first = projected[0];
    if (last && first) {
      area.lineTo(last.x, padTop + plotHeight);
      area.lineTo(first.x, padTop + plotHeight);
      area.closePath();
      context.globalAlpha = 0.1;
      context.fillStyle = series;
      context.fill(area);
      context.globalAlpha = 1;

      context.beginPath();
      context.strokeStyle = series;
      context.lineWidth = 2;
      context.lineJoin = "round";
      context.lineCap = "round";
      const limit = projected.length;
      const path = line;
      context.stroke(path);
      if (limit > 0) {
        const tail = projected[limit - 1];
        if (tail) {
          context.beginPath();
          context.globalAlpha = 0.16;
          context.fillStyle = series;
          context.arc(tail.x, tail.y, 8, 0, Math.PI * 2);
          context.fill();
          context.globalAlpha = 1;
          context.beginPath();
          context.fillStyle = series;
          context.arc(tail.x, tail.y, 3, 0, Math.PI * 2);
          context.fill();
          context.beginPath();
          context.strokeStyle = surface;
          context.lineWidth = 1.5;
          context.arc(tail.x, tail.y, 3, 0, Math.PI * 2);
          context.stroke();
        }
      }
    }
  }

  for (const point of projected) {
    if (!point.anomaly) continue;
    context.beginPath();
    context.fillStyle = danger;
    context.arc(point.x, point.y, 3.6, 0, Math.PI * 2);
    context.fill();
    if (!reduced) {
      context.beginPath();
      context.strokeStyle = danger;
      context.globalAlpha = 0.35;
      context.lineWidth = 1.4;
      context.arc(point.x, point.y, 7, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
    }
  }

  if (state.activeIndex !== null) {
    const point = projected.find(
      (candidate) => candidate.t === state.points[state.activeIndex ?? -1]?.t,
    ) ?? projected[projected.length - 1];
    if (point) {
      context.beginPath();
      context.strokeStyle = border;
      context.lineWidth = 1;
      context.setLineDash([3, 4]);
      context.moveTo(point.x, padTop);
      context.lineTo(point.x, padTop + plotHeight);
      context.stroke();
      context.setLineDash([]);
      context.beginPath();
      context.fillStyle = point.anomaly ? danger : series;
      context.arc(point.x, point.y, 4.4, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.strokeStyle = surface;
      context.lineWidth = 1.8;
      context.arc(point.x, point.y, 4.4, 0, Math.PI * 2);
      context.stroke();
    }
  }

  context.font = `500 10px ${font}`;
  context.fillStyle = muted;
  context.textBaseline = "alphabetic";
  context.textAlign = "left";
  context.fillText(state.formatTime(start), padLeft, height - 5);
  context.textAlign = "right";
  context.fillText(
    state.paused ? "Paused" : "Now",
    padLeft + plotWidth,
    height - 5,
  );
  context.fillStyle = foreground;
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
  const displayNow = useRef<number | null>(null);
  const frame = useRef(0);
  const draw = useRef<() => void>(() => {});
  useImperativeHandle(ref, () => figure.current as HTMLElement);
  const reduced = !!useReducedMotion();
  const [ownPaused, setOwnPaused] = useState(defaultPaused);
  const isPaused = paused ?? ownPaused;
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [keyIndex, setKeyIndex] = useState<number | null>(null);
  const [hovering, setHovering] = useState(false);
  const [width, setWidth] = useState(640);
  const [announcement, setAnnouncement] = useState("");

  const sorted = useMemo(
    () =>
      [...points]
        .filter(
          (point) =>
            Number.isFinite(point.t) && Number.isFinite(point.value),
        )
        .sort((a, b) => a.t - b.t),
    [points],
  );
  const latest = sorted[sorted.length - 1] ?? null;
  const frozen = isPaused || (pauseOnHover && hovering);
  const formatValueFn = (value: number) =>
    formatValue
      ? formatValue(value)
      : formatNumber(value, "en-US", { maximumFractionDigits: 2 });
  const formatTimeFn = (timestamp: number) =>
    formatTime
      ? formatTime(timestamp)
      : DEFAULT_TIME.format(new Date(timestamp));

  const start =
    displayNow.current !== null
      ? displayNow.current - windowMs
      : (latest?.t ?? 0) - windowMs;
  const end = displayNow.current ?? latest?.t ?? 0;
  const windowPoints = sorted.filter(
    (point) => point.t >= start && point.t <= end,
  );
  const values = windowPoints.map((point) => point.value);
  if (latest && (latest.t < start || latest.t > end)) {
    values.push(latest.value);
  }
  const dataMin = values.length ? Math.min(...values) : 0;
  const dataMax = values.length ? Math.max(...values) : 1;
  const span = dataMax - dataMin;
  const domain: [number, number] =
    min !== undefined && max !== undefined
      ? [min, max]
      : min !== undefined
        ? [min, Math.max(min + 1, dataMax + span * 0.12 || 1)]
        : max !== undefined
          ? [Math.min(max - 1, dataMin - span * 0.12), max]
          : [
              dataMin - (span * 0.12 || 0.5),
              dataMax + (span * 0.12 || 0.5),
            ];
  const ticks = niceTicks(domain[0], domain[1], 3);
  const activeIndex = keyIndex ?? hoverIndex;
  const activePoint =
    activeIndex !== null ? sorted[activeIndex] ?? null : latest;
  const visibleAnomaly = [...windowPoints]
    .reverse()
    .find((point) => point.anomaly);
  const current = activePoint ?? latest;
  const empty = sorted.length === 0;

  const setPaused = (next: boolean) => {
    if (paused === undefined) setOwnPaused(next);
    onPausedChange?.(next);
  };

  useEffect(() => {
    const node = wrap.current;
    if (!node) return;
    const measure = () => {
      const next = node.getBoundingClientRect().width;
      if (next > 0) setWidth(next);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const target = latest?.t;
    if (target === undefined) {
      displayNow.current = null;
      return;
    }
    if (displayNow.current === null || frozen || reduced) {
      if (displayNow.current === null) displayNow.current = target;
      return;
    }
    const from = displayNow.current;
    if (target <= from) {
      displayNow.current = target;
      return;
    }
    const duration = Math.min(760, Math.max(220, interval * 0.7));
    const began = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - began) / duration);
      const eased = 1 - (1 - progress) ** 3;
      displayNow.current = from + (target - from) * eased;
      draw.current();
      if (progress < 1) {
        frame.current = window.requestAnimationFrame(tick);
      } else {
        displayNow.current = target;
        draw.current();
      }
    };
    frame.current = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame.current);
  }, [frozen, interval, latest?.t, reduced]);

  useEffect(() => {
    if (!latest) {
      setAnnouncement(`${label}. ${emptyLabel}.`);
      return;
    }
    setAnnouncement(
      `${label}: ${formatValueFn(latest.value)}${
        unit ? ` ${unit}` : ""
      } at ${formatTimeFn(latest.t)}${latest.anomaly ? ", spike" : ""}.`,
    );
  }, [emptyLabel, label, latest, unit]);

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    draw.current = () => {
      drawStream(
        node,
        {
          points: sorted,
          now: displayNow.current ?? latest?.t ?? Date.now(),
          windowMs,
          width,
          height,
          domain,
          ticks,
          activeIndex,
          formatValue: formatValueFn,
          formatTime: formatTimeFn,
          paused: isPaused,
        },
        reduced,
      );
    };
    draw.current();
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => draw.current());
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-accent"],
    });
    return () => observer.disconnect();
  }, [
    activeIndex,
    domain[0],
    domain[1],
    height,
    isPaused,
    latest?.t,
    reduced,
    sorted,
    ticks,
    width,
    windowMs,
  ]);

  const pick = (event: PointerEvent<HTMLDivElement>) => {
    if (!windowPoints.length) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(
      1,
      Math.max(0, (event.clientX - bounds.left) / Math.max(1, bounds.width)),
    );
    const target = start + ratio * (end - start || windowMs);
    let nearest = 0;
    let distance = Number.POSITIVE_INFINITY;
    windowPoints.forEach((point, index) => {
      const next = Math.abs(point.t - target);
      if (next < distance) {
        distance = next;
        nearest = index;
      }
    });
    const point = windowPoints[nearest];
    const index = point ? sorted.findIndex((item) => item.t === point.t) : 0;
    setHoverIndex(index >= 0 ? index : null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (empty) return;
    if (event.key === " " || event.key === "Spacebar") {
      event.preventDefault();
      setPaused(!isPaused);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setKeyIndex(null);
      return;
    }
    const pool = windowPoints.length ? windowPoints : sorted;
    const currentIndex = Math.max(
      0,
      pool.findIndex((point) => point.t === activePoint?.t),
    );
    if (event.key === "Home") {
      event.preventDefault();
      const point = pool[0];
      if (point) setKeyIndex(sorted.findIndex((item) => item.t === point.t));
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      const point = pool[pool.length - 1];
      if (point) setKeyIndex(sorted.findIndex((item) => item.t === point.t));
      return;
    }
    const direction =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;
    if (!direction) return;
    event.preventDefault();
    const next =
      pool[
        Math.min(pool.length - 1, Math.max(0, currentIndex + direction))
      ];
    if (next) setKeyIndex(sorted.findIndex((item) => item.t === next.t));
  };

  return (
    <figure
      ref={figure}
      className={cx(styles.figure, className)}
      aria-label={label}
    >
      <div className={styles.head}>
        <div className={styles.readout}>
          <span className={styles.kicker}>
            {activeIndex === null ? label : formatTimeFn(activePoint?.t ?? 0)}
          </span>
          <strong>
            {current ? formatValueFn(current.value) : "—"}
            {unit && current ? <small>{unit}</small> : null}
          </strong>
          {visibleAnomaly && (
            <span className={styles.anomaly}>
              <span className={styles.anomalyDot} aria-hidden="true" />
              Spike · {formatValueFn(visibleAnomaly.value)}
              {unit ? ` ${unit}` : ""} at {formatTimeFn(visibleAnomaly.t)}
            </span>
          )}
        </div>
        <button
          type="button"
          className={styles.toggle}
          aria-pressed={isPaused}
          aria-label={isPaused ? "Resume live stream" : "Pause live stream"}
          onClick={() => setPaused(!isPaused)}
        >
          {isPaused ? (
            <span className={styles.playIcon} aria-hidden="true" />
          ) : (
            <span className={styles.pauseIcon} aria-hidden="true" />
          )}
          <span>{isPaused ? "Resume" : "Pause"}</span>
        </button>
      </div>

      <div
        ref={wrap}
        className={styles.plot}
        data-paused={isPaused || undefined}
        data-empty={empty || undefined}
        role="application"
        tabIndex={empty ? -1 : 0}
        aria-label={
          empty
            ? `${label}. ${emptyLabel}.`
            : `${label}, live window. ${current ? formatValueFn(current.value) : ""}`
        }
        onPointerMove={pick}
        onPointerEnter={() => setHovering(true)}
        onPointerLeave={() => {
          setHovering(false);
          setHoverIndex(null);
        }}
        onFocus={() => {
          if (keyIndex === null && latest) {
            setKeyIndex(sorted.length - 1);
          }
        }}
        onBlur={() => setKeyIndex(null)}
        onKeyDown={onKeyDown}
      >
        <canvas
          ref={canvas}
          className={styles.canvas}
          style={{ height }}
        />
        {empty && <p className={styles.empty}>{emptyLabel}</p>}
      </div>

      <p className={styles.srOnly} aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
      <p className={styles.srOnly}>{label} live readings</p>
      <div className={styles.srOnly}>
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">Value</th>
              <th scope="col">Anomaly</th>
            </tr>
          </thead>
          <tbody>
            {sorted.slice(-60).map((point) => (
              <tr key={`${point.t}-${point.value}`}>
                <th scope="row">{formatTimeFn(point.t)}</th>
                <td>
                  {formatValueFn(point.value)} {unit}
                </td>
                <td>{point.anomaly ? "Spike" : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
