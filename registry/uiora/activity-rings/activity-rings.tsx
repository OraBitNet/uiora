"use client";

import * as React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from "react";
import { useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import styles from "./activity-rings.module.css";

export interface ActivityRingMetric {
  /** Stable key used in every day's `values` record. */
  id: string;
  label: string;
  unit: string;
  goal: number;
  /** Any CSS color. When omitted the ring follows the chart series palette. */
  color?: string;
}

export interface ActivityRingDay {
  id: string;
  /** Full spoken date, such as "Monday, March 18". */
  label: string;
  /** Short label shown in the week picker. */
  short: string;
  values: Record<string, number>;
}

export interface ActivityRingsProps {
  metrics: ActivityRingMetric[];
  days: ActivityRingDay[];
  /** Controlled selected day id. */
  day?: string;
  /** Initial day when uncontrolled. Defaults to the last day. */
  defaultDay?: string;
  onDayChange?: (day: string) => void;
  /** Controlled isolated metric id. */
  focused?: string | null;
  /** Initial isolated metric when uncontrolled. */
  defaultFocused?: string | null;
  onFocusedChange?: (metric: string | null) => void;
  /** Fires once per day and metric when its value reaches or passes the goal. */
  onRingClose?: (metric: string, day: string) => void;
  /** Accessible name of the region. */
  label?: string;
  className?: string;
}

const RING_START = 98;
const RING_STEP = 19.6;
const TICKS = 88;
const TAU = Math.PI * 2;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const formatAmount = (value: number) => {
  const rounded = Math.round(value * 10) / 10;
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: Number.isInteger(rounded) ? 0 : 1,
  }).format(rounded);
};

const goalPercent = (value: number, goal: number) =>
  goal > 0 ? Math.round((value / goal) * 100) : 0;

const ringRadius = (index: number) => Math.max(20, RING_START - index * RING_STEP);
const circumference = (radius: number) => TAU * radius;

/** Tick positions are pure geometry; computing them once per metrics list keeps the render tree stable. */
function tickGeometry(radius: number) {
  return Array.from({ length: TICKS }, (_, index) => {
    const angle = (index / TICKS) * TAU - Math.PI / 2;
    const inner = radius - 5.2;
    const outer = radius + 5.2;
    return {
      index,
      x1: 110 + Math.cos(angle) * inner,
      y1: 110 + Math.sin(angle) * inner,
      x2: 110 + Math.cos(angle) * outer,
      y2: 110 + Math.sin(angle) * outer,
    };
  });
}

export const ActivityRings = React.forwardRef<HTMLElement, ActivityRingsProps>(function ActivityRings({
  metrics,
  days,
  day,
  defaultDay,
  onDayChange,
  focused,
  defaultFocused = null,
  onFocusedChange,
  onRingClose,
  label = "Activity",
  className,
}, ref) {
  const rootRef = useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => rootRef.current as HTMLElement, []);
  const reduced = !!useReducedMotion();

  const [ownDay, setOwnDay] = useState<string | undefined>(
    defaultDay ?? days[days.length - 1]?.id,
  );
  const [ownFocused, setOwnFocused] = useState<string | null>(defaultFocused);
  const selectedId = day ?? ownDay ?? days[days.length - 1]?.id;
  const selectedIndex = Math.max(
    0,
    days.findIndex((entry) => entry.id === selectedId),
  );
  const selectedDay = days[selectedIndex];
  const focusedId = focused === undefined ? ownFocused : focused;
  const activeIndex = Math.max(
    0,
    metrics.findIndex((metric) => metric.id === focusedId),
  );
  const [hovered, setHovered] = useState<string | null>(null);
  const previewId = hovered ?? focusedId;
  const displayedMetric = previewId ? metrics[activeIndex] : undefined;

  const lapRefs = useRef<Array<SVGCircleElement | null>>([]);
  const tickRefs = useRef<Array<SVGGElement | null>>([]);
  const radioRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const centerValueRef = useRef<HTMLSpanElement>(null);
  const centerPercentRef = useRef<HTMLSpanElement>(null);
  const displayRef = useRef<number[]>([]);
  const litRef = useRef<number[]>([]);
  const frameRef = useRef(0);

  const summary = useMemo(() => {
    if (!selectedDay || metrics.length === 0) return `${label}. No goals to show.`;
    const parts = metrics.map((metric) => {
      const value = selectedDay.values[metric.id] ?? 0;
      return `${metric.label}, ${formatAmount(value)} of ${formatAmount(metric.goal)} ${metric.unit}, ${goalPercent(value, metric.goal)} percent`;
    });
    return `${label}, ${selectedDay.label}. ${parts.join(". ")}.`;
  }, [label, metrics, selectedDay]);

  /** Writes the current sweep to SVG without involving React, so a redirect never restarts the tree. */
  const paint = useCallback(
    (values: number[]) => {
      metrics.forEach((metric, index) => {
        const value = Math.max(0, values[index] ?? 0);
        const progress = metric.goal > 0 ? value / metric.goal : 0;
        const radius = ringRadius(index);
        const lap = lapRefs.current[index];
        if (lap) {
          const second = clamp(progress - 1, 0, 1);
          lap.setAttribute("stroke-dashoffset", String(circumference(radius - 9) * (1 - second)));
          lap.style.opacity = second > 0 ? "0.28" : "0";
        }
        const group = tickRefs.current[index];
        if (group) {
          const lit = Math.round(clamp(progress, 0, 1) * TICKS);
          if (litRef.current[index] !== lit) {
            litRef.current[index] = lit;
            const ticks = group.children;
            for (let tick = 0; tick < ticks.length; tick += 1) {
              const line = ticks[tick] as SVGLineElement;
              line.style.opacity = tick < lit ? "0.88" : "0.1";
              line.style.stroke = tick < lit ? "var(--ring-color)" : "var(--text-muted)";
            }
          }
        }
      });

      const metric = previewId ? metrics[activeIndex] : undefined;
      if (metric && centerValueRef.current) {
        centerValueRef.current.textContent = formatAmount(values[activeIndex] ?? 0);
      }
      if (centerPercentRef.current) {
        const overall = metrics.length
          ? Math.round(metrics.reduce((sum, entry, index) => {
              const progress = entry.goal > 0 ? (values[index] ?? 0) / entry.goal : 0;
              return sum + Math.min(1, progress) * 100;
            }, 0) / metrics.length)
          : 0;
        centerPercentRef.current.textContent = `${overall}%`;
      }
    },
    [activeIndex, metrics, previewId],
  );

  // A critically damped follow keeps every ring on the same clock. Re-running this effect retargets from the values already on
  // screen, which is what makes a quick second pick redirect the sweep instead of jumping back to zero.
  useEffect(() => {
    const targets = metrics.map((metric) => Math.max(0, selectedDay?.values[metric.id] ?? 0));
    if (displayRef.current.length !== metrics.length) {
      displayRef.current = metrics.map(() => 0);
      litRef.current = metrics.map(() => -1);
    }
    cancelAnimationFrame(frameRef.current);
    if (reduced) {
      displayRef.current = targets;
      paint(targets);
      return;
    }
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      let moving = false;
      displayRef.current = targets.map((target, index) => {
        const current = displayRef.current[index] ?? 0;
        const next = current + (target - current) * (1 - Math.exp(-dt / 120));
        if (Math.abs(target - next) > 0.002) moving = true;
        return Math.abs(target - next) > 0.002 ? next : target;
      });
      paint(displayRef.current);
      if (moving) frameRef.current = requestAnimationFrame(step);
    };
    frameRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameRef.current);
  }, [metrics, paint, reduced, selectedDay]);

  // Crossing into a goal is a data event, so it is detected when the selected day changes rather than from the paint loop.
  const previousDay = useRef<string | null>(null);
  const previousValues = useRef<Record<string, number> | null>(null);
  const fired = useRef(new Set<string>());
  const closeHandler = useRef(onRingClose);
  closeHandler.current = onRingClose;
  useEffect(() => {
    if (!selectedDay) return;
    const values = selectedDay.values ?? {};
    if (previousDay.current !== null && previousValues.current) {
      metrics.forEach((metric) => {
        const before = previousValues.current?.[metric.id] ?? 0;
        const after = values[metric.id] ?? 0;
        const key = `${selectedDay.id}:${metric.id}`;
        if (before < metric.goal && after >= metric.goal && !fired.current.has(key)) {
          fired.current.add(key);
          closeHandler.current?.(metric.id, selectedDay.id);
        }
      });
    }
    previousDay.current = selectedDay.id;
    previousValues.current = values;
  }, [metrics, selectedDay]);

  const pickDay = (id: string) => {
    if (day === undefined) setOwnDay(id);
    onDayChange?.(id);
  };

  const moveDay = (index: number, focus = true) => {
    const next = days[clamp(index, 0, days.length - 1)];
    if (!next) return;
    pickDay(next.id);
    if (focus) {
      requestAnimationFrame(() => radioRefs.current[days.indexOf(next)]?.focus());
    }
  };

  const onWeekKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (days.length === 0) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      moveDay(selectedIndex - 1);
    } else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      moveDay(selectedIndex + 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      moveDay(0);
    } else if (event.key === "End") {
      event.preventDefault();
      moveDay(days.length - 1);
    }
  };

  const toggleFocus = (metric: string) => {
    const next = focusedId === metric ? null : metric;
    if (focused === undefined) setOwnFocused(next);
    onFocusedChange?.(next);
  };

  const empty = metrics.length === 0 || days.length === 0;

  return (
    <section
      ref={rootRef}
      className={cx(styles.root, className)}
      aria-label={label}
      data-empty={empty || undefined}
    >
      {empty ? (
        <p className={styles.empty}>
          {metrics.length === 0 ? "No goals set" : "No days to show"}
        </p>
      ) : (
        <>
        <div className={styles.main}>
          <div
            className={styles.dial}
            role="img"
            aria-label={summary}
          >
            <svg
              className={styles.svg}
              viewBox="0 0 220 220"
              aria-hidden="true"
              focusable="false"
            >
              {metrics.map((metric, index) => {
                const radius = ringRadius(index);
                const ticks = tickGeometry(radius);
                const ringStyle = metric.color
                  ? ({ "--ring-color": metric.color } as CSSProperties)
                  : undefined;
                return (
                  <g
                    key={metric.id}
                    className={styles.ring}
                    data-ring-index={index}
                    data-dimmed={
                      previewId !== null && previewId !== metric.id
                        ? ""
                        : undefined
                    }
                    style={ringStyle}
                  >
                    <circle
                      className={styles.track}
                      cx={110}
                      cy={110}
                      r={radius}
                    />
                    <g ref={(node) => {
                      tickRefs.current[index] = node;
                    }}>
                      {ticks.map((tick) => (
                        <line
                          key={tick.index}
                          className={styles.tick}
                          x1={tick.x1}
                          y1={tick.y1}
                          x2={tick.x2}
                          y2={tick.y2}
                        />
                      ))}
                    </g>
                    <circle
                      ref={(node) => {
                        lapRefs.current[index] = node;
                      }}
                      className={styles.lap}
                      cx={110}
                      cy={110}
                      r={radius - 9}
                      transform="rotate(-90 110 110)"
                      strokeDasharray={circumference(radius - 9)}
                      strokeDashoffset={circumference(radius - 9)}
                    />
                  </g>
                );
              })}
            </svg>
            <div className={styles.center} aria-hidden="true">
              {displayedMetric ? (
                <>
                <span className={styles.centerValue}>
                  <span ref={centerValueRef}>0</span>
                  <span className={styles.centerUnit}>{displayedMetric.unit}</span>
                </span>
                <span className={styles.centerLabel}>{displayedMetric.label.toLowerCase()}</span>
                </>
              ) : (
                <>
                  <span className={styles.centerValue} ref={centerPercentRef}>0%</span>
                  <span className={styles.centerLabel}>of goals</span>
                </>
              )}
            </div>
          </div>

          <div className={styles.side}>
            <ul className={styles.legend} aria-label={`${label} goals`}>
              {metrics.map((metric, index) => {
                const value = selectedDay?.values[metric.id] ?? 0;
                const percent = goalPercent(value, metric.goal);
                const isolated = focusedId === metric.id;
                const dimmed = previewId !== null && previewId !== metric.id;
                return (
                  <li key={metric.id}>
                    <button
                      type="button"
                      className={styles.legendItem}
                      aria-pressed={isolated}
                      aria-label={`${metric.label}, ${formatAmount(value)} of ${formatAmount(metric.goal)} ${metric.unit}, ${percent} percent`}
                      data-index={index}
                      data-dimmed={dimmed ? "" : undefined}
                      style={
                        metric.color
                          ? ({ "--ring-color": metric.color } as CSSProperties)
                          : undefined
                      }
                      onClick={() => toggleFocus(metric.id)}
                      onPointerEnter={() => setHovered(metric.id)}
                      onPointerLeave={() =>
                        setHovered((current) =>
                          current === metric.id ? null : current,
                        )
                      }
                      onFocus={() => setHovered(metric.id)}
                      onBlur={() =>
                        setHovered((current) =>
                          current === metric.id ? null : current,
                        )
                      }
                    >
                      <span className={styles.legendSwatch} aria-hidden="true" />
                      <span className={styles.legendText}>
                        <span className={styles.legendLabel}>{metric.label}</span>
                        <span className={styles.legendValue}>
                          {formatAmount(value)}{" "}
                          <span className={styles.legendMuted}>
                            / {formatAmount(metric.goal)} {metric.unit}
                          </span>
                        </span>
                      </span>
                      <span className={styles.legendPercent}>{percent}%</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <div
          className={styles.week}
          role="radiogroup"
          aria-label={`${label} days`}
          onKeyDown={onWeekKeyDown}
        >
          {days.map((entry, index) => {
            const done = metrics.filter((metric) => (entry.values[metric.id] ?? 0) >= metric.goal).length;
            const checked = entry.id === selectedId;
            return (
              <button
                key={entry.id}
                ref={(node) => { radioRefs.current[index] = node; }}
                type="button"
                role="radio"
                aria-checked={checked}
                aria-label={`${entry.label}, ${done} of ${metrics.length} goals complete`}
                tabIndex={checked ? 0 : -1}
                className={styles.day}
                data-selected={checked || undefined}
                onClick={() => pickDay(entry.id)}
              >
                <svg className={styles.mini} viewBox="0 0 30 30" aria-hidden="true">
                  {metrics.slice(0, 3).map((metric, metricIndex) => {
                    const value = entry.values[metric.id] ?? 0;
                    const progress = metric.goal > 0 ? clamp(value / metric.goal, 0, 1) : 0;
                    const radius = 13 - metricIndex * 4.6;
                    const length = TAU * radius;
                    return (
                      <g key={metric.id} style={metric.color ? ({ "--ring-color": metric.color } as CSSProperties) : undefined}>
                        <circle className={styles.miniTrack} cx={15} cy={15} r={radius} />
                        <circle className={styles.miniArc} cx={15} cy={15} r={radius}
                          strokeDasharray={length} strokeDashoffset={length * (1 - progress)}
                          transform="rotate(-90 15 15)" />
                      </g>
                    );
                  })}
                </svg>
                <span className={styles.dayShort}>{entry.short}</span>
              </button>
            );
          })}
        </div>
        </>
      )}

      <p className={styles.srOnly} role="status" aria-live="polite">
        {selectedDay
          ? `${selectedDay.label}. ${metrics
              .filter(
                (metric) =>
                  (selectedDay.values[metric.id] ?? 0) >= metric.goal,
              )
              .map((metric) => metric.label)
              .join(", ")}`
          : ""}
      </p>
    </section>
  );
});
