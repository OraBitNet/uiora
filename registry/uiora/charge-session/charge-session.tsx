"use client";

import * as React from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { Check, Pause, Play, RotateCcw, Zap } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import styles from "./charge-session.module.css";

export type ChargeSessionState = "charging" | "paused" | "complete";

export interface ChargeSessionProps {
  title?: string;
  location?: string;
  /** Usable battery capacity in kWh. */
  capacity?: number;
  /** Peak charging power in kW. */
  maxPower?: number;
  /** State of charge when the session starts. */
  startCharge?: number;
  defaultLimit?: number;
  minLimit?: number;
  /** State of charge where power starts to taper toward full. */
  taperAt?: number;
  /** Price per kWh. */
  rate?: number;
  currency?: string;
  locale?: string;
  speed?: number;
  paused?: boolean;
  accent?: string;
  onStateChange?: (state: ChargeSessionState) => void;
  onLimitChange?: (limit: number) => void;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

interface Point {
  x: number;
  y: number;
}

const TIME_SCALE = 40;
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const powerFactor = (stateOfCharge: number, taperAt: number) => {
  const ramp = clamp(stateOfCharge / 12, 0, 1);
  if (stateOfCharge <= taperAt) return ramp;
  const remaining = (100 - stateOfCharge) / Math.max(1, 100 - taperAt);
  return (0.1 + 0.9 * clamp(remaining, 0, 1)) * ramp;
};

const powerAt = (stateOfCharge: number, maxPower: number, taperAt: number) =>
  maxPower * powerFactor(stateOfCharge, taperAt);

const minutesToLimit = (
  stateOfCharge: number,
  limit: number,
  capacity: number,
  maxPower: number,
  taperAt: number,
) => {
  if (stateOfCharge >= limit - 0.01) return 0;
  let minutes = 0;
  let cursor = stateOfCharge;
  while (cursor < limit - 0.001) {
    const step = Math.min(0.5, limit - cursor);
    const energy = (capacity * step) / 100;
    const power = Math.max(1, powerAt(cursor + step / 2, maxPower, taperAt));
    minutes += (energy / power) * 60;
    cursor += step;
  }
  return Math.max(1, Math.round(minutes));
};

const formatDuration = (minutes: number, state: ChargeSessionState) => {
  if (state === "complete" || minutes <= 0) return "Done";
  if (state === "paused") return "Paused";
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return `${hours} hr ${rest} min`;
  }
  return `${minutes} min`;
};

const cableStart: Point = { x: 4, y: 22 };
const cableFirst: Point = { x: 64, y: 22 };
const cableSecond: Point = { x: 92, y: 80 };
const cableEnd: Point = { x: 236, y: 58 };

function cubicPoint(start: Point, first: Point, second: Point, end: Point, t: number): Point {
  const inverse = 1 - t;
  return {
    x: inverse ** 3 * start.x + 3 * inverse ** 2 * t * first.x + 3 * inverse * t ** 2 * second.x + t ** 3 * end.x,
    y: inverse ** 3 * start.y + 3 * inverse ** 2 * t * first.y + 3 * inverse * t ** 2 * second.y + t ** 3 * end.y,
  };
}

const cablePoints: Point[] = [];
const cableCumulative: number[] = [];
let cableTotal = 0;
for (let step = 0; step <= 60; step += 1) {
  const point = cubicPoint(cableStart, cableFirst, cableSecond, cableEnd, step / 60);
  if (step > 0) {
    const previous = cablePoints[step - 1];
    if (previous) cableTotal += Math.hypot(point.x - previous.x, point.y - previous.y);
  }
  cablePoints.push(point);
  cableCumulative.push(cableTotal);
}

function pointOnCable(t: number): Point {
  const target = clamp(t, 0, 1) * cableTotal;
  let low = 0;
  let high = cableCumulative.length - 1;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if ((cableCumulative[middle] ?? 0) < target) low = middle + 1;
    else high = middle;
  }
  const index = Math.max(1, low);
  const before = cableCumulative[index - 1] ?? 0;
  const after = cableCumulative[index] ?? before + 1;
  const ratio = clamp((target - before) / Math.max(0.0001, after - before), 0, 1);
  const a = cablePoints[index - 1] ?? cablePoints[0] ?? { x: 0, y: 0 };
  const b = cablePoints[index] ?? a;
  return { x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio };
}

function StatusIcon({ state }: { state: ChargeSessionState }) {
  if (state === "paused") return <Pause size={13} strokeWidth={2} aria-hidden="true" />;
  if (state === "complete") return <Check size={13} strokeWidth={2} aria-hidden="true" />;
  return <Zap size={13} strokeWidth={2} aria-hidden="true" />;
}

export const ChargeSession = React.forwardRef<HTMLElement, ChargeSessionProps>(function ChargeSession({
  title = "Charging session",
  location,
  capacity = 75,
  maxPower = 150,
  startCharge = 18,
  defaultLimit = 80,
  minLimit = 50,
  taperAt = 80,
  rate = 0.42,
  currency = "USD",
  locale = "en-US",
  speed = 1,
  paused = false,
  accent,
  onStateChange,
  onLimitChange,
  label,
  className,
  style,
}, ref) {
  const rootRef = useRef<HTMLElement>(null);
  React.useImperativeHandle(ref, () => rootRef.current as HTMLElement, []);
  const sliderRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const reduced = !!useReducedMotion();
  const hintId = useId();

  const safeCapacity = Math.max(1, capacity);
  const safePower = Math.max(1, maxPower);
  const safeStart = clamp(startCharge, 0, 100);
  const safeMin = clamp(minLimit, 0, 100);
  const safeTaper = clamp(taperAt, 0, 100);
  const initialLimit = clamp(defaultLimit, safeMin, 100);
  const [limit, setLimit] = useState(initialLimit);
  const limitRef = useRef(initialLimit);
  const initialCharge = Math.min(safeStart, initialLimit);
  const chargeRef = useRef(initialCharge);
  const [sessionState, setSessionState] = useState<ChargeSessionState>(
    initialCharge >= initialLimit ? "complete" : "charging",
  );
  const [dragging, setDragging] = useState(false);
  const [bubble, setBubble] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const pointerId = useRef<number | null>(null);

  const percentRef = useRef<HTMLSpanElement>(null);
  const powerRef = useRef<HTMLSpanElement>(null);
  const energyRef = useRef<HTMLSpanElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);
  const costRef = useRef<HTMLSpanElement>(null);
  const curveRef = useRef<SVGCircleElement>(null);
  const curveBandRef = useRef<SVGRectElement>(null);
  const curvePercentRef = useRef<HTMLSpanElement>(null);
  const chargeFillRef = useRef<HTMLSpanElement>(null);
  const packetRefs = useRef<Array<SVGGElement | null>>([]);
  const trailRefs = useRef<Array<SVGLineElement | null>>([]);
  const textCache = useRef<Record<string, string>>({});
  const packetCache = useRef<string[]>([]);
  const frameRef = useRef(0);
  const clockRef = useRef(0);
  const motionSpeedRef = useRef(paused ? 0 : speed);

  const costFormatter = useMemo(
    () => new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
    [currency, locale],
  );

  const curvePath = useMemo(() => {
    const points = Array.from({ length: 21 }, (_, index) => {
      const state = index * 5;
      const y = 38 - powerFactor(state, safeTaper) * 32;
      return `${index === 0 ? "M" : "L"} ${state} ${y.toFixed(1)}`;
    });
    return points.join(" ");
  }, [safeTaper]);

  const writeText = (key: string, element: HTMLElement | null, text: string) => {
    if (!element || textCache.current[key] === text) return;
    textCache.current[key] = text;
    element.textContent = text;
  };

  const paint = React.useCallback(
    (charge: number, power: number, state: ChargeSessionState) => {
      const percent = Math.round(charge);
      writeText("percent", percentRef.current, `${percent}%`);
      writeText("curvePercent", curvePercentRef.current, String(percent));
      writeText("power", powerRef.current, power < 10 && power > 0 ? power.toFixed(1) : String(Math.round(power)));
      const energy = safeCapacity * Math.max(0, charge - safeStart) / 100;
      writeText("energy", energyRef.current, energy.toFixed(1));
      const minutes = minutesToLimit(charge, limitRef.current, safeCapacity, safePower, safeTaper);
      writeText("time", timeRef.current, formatDuration(minutes, state));
      writeText("cost", costRef.current, costFormatter.format(energy * rate));
      sliderRef.current?.setAttribute(
        "aria-valuetext",
        `Charge limit ${Math.round(limitRef.current)}%, ${minutes <= 0 ? "complete" : `about ${minutes} minutes to go`}`,
      );

      if (chargeFillRef.current) {
        const width = `${clamp(charge, 0, 100).toFixed(2)}%`;
        if (chargeFillRef.current.style.width !== width) chargeFillRef.current.style.width = width;
      }

      const curveX = clamp(charge, 0, 100);
      const curveY = 38 - powerFactor(curveX, safeTaper) * (power / Math.max(1, safePower)) * 32;
      curveBandRef.current?.setAttribute("x", String(clamp(curveX - 8, 0, 84)));
      if (curveRef.current) {
        const signature = `${curveX.toFixed(1)}:${curveY.toFixed(1)}`;
        if (textCache.current.curve !== signature) {
          textCache.current.curve = signature;
          curveRef.current.setAttribute("cx", curveX.toFixed(2));
          curveRef.current.setAttribute("cy", curveY.toFixed(2));
        }
      }
    },
    [costFormatter, rate, safeCapacity, safePower, safeStart, safeTaper],
  );

  // A new session ends or resumes when the limit crosses the current charge.
  const applyLimit = (next: number, commit: boolean) => {
    const value = Math.round(clamp(next, safeMin, 100));
    limitRef.current = value;
    setLimit(value);
    if (chargeRef.current >= value) {
      chargeRef.current = value;
      setSessionState("complete");
      paint(value, 0, "complete");
    } else if (sessionState === "complete") {
      setSessionState("charging");
    }
    if (commit) {
      onLimitChange?.(value);
      setAnnouncement(`Charge limit set to ${value} percent.`);
    }
  };

  const limitFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return limitRef.current;
    return safeMin + ((clientX - rect.left) / Math.max(1, rect.width)) * (100 - safeMin);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pointerId.current = event.pointerId;
    setDragging(true);
    setBubble(true);
    applyLimit(limitFromClientX(event.clientX), false);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerId.current !== event.pointerId) return;
    applyLimit(limitFromClientX(event.clientX), false);
  };
  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerId.current !== event.pointerId) return;
    pointerId.current = null;
    setDragging(false);
    setBubble(false);
    onLimitChange?.(limitRef.current);
    setAnnouncement(`Charge limit set to ${Math.round(limitRef.current)} percent.`);
  };

  const onSliderKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const large = (event.shiftKey ? 10 : 1) * (event.key === "PageUp" || event.key === "PageDown" ? 10 : 1);
    let next = limitRef.current;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next += event.shiftKey ? 10 : 1;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next -= event.shiftKey ? 10 : 1;
    else if (event.key === "PageUp") next += large;
    else if (event.key === "PageDown") next -= large;
    else if (event.key === "Home") next = safeMin;
    else if (event.key === "End") next = 100;
    else return;
    event.preventDefault();
    setBubble(true);
    applyLimit(next, true);
  };

  useEffect(() => {
    paint(chargeRef.current, sessionState === "charging" && !paused ? powerAt(chargeRef.current, safePower, safeTaper) : 0, sessionState);
  }, [paint, paused, sessionState, safePower, safeTaper]);

  useEffect(() => {
    if (reduced) return;
    let last = performance.now();
    const step = (now: number) => {
      const delta = Math.min(64, now - last);
      last = now;
      const wantsPower = !paused && sessionState === "charging" && speed > 0;
      const target = wantsPower ? speed : 0;
      motionSpeedRef.current += (target - motionSpeedRef.current) * (1 - Math.exp(-delta / 180));
      if (Math.abs(target - motionSpeedRef.current) < 0.001) motionSpeedRef.current = target;
      clockRef.current += delta * motionSpeedRef.current;
      const clock = clockRef.current;

      const power = wantsPower ? powerAt(chargeRef.current, safePower, safeTaper) : Math.max(0, powerAt(chargeRef.current, safePower, safeTaper) * motionSpeedRef.current / Math.max(0.001, speed || 1));
      if (wantsPower && power > 0) {
        const simulatedSeconds = (delta / 1000) * TIME_SCALE * motionSpeedRef.current;
        const energy = (power * simulatedSeconds) / 3600;
        chargeRef.current = Math.min(limitRef.current, chargeRef.current + (energy / safeCapacity) * 100);
        if (chargeRef.current >= limitRef.current - 0.01) {
          chargeRef.current = limitRef.current;
          paint(chargeRef.current, 0, "complete");
          setSessionState("complete");
          return;
        }
      }
      paint(chargeRef.current, power, sessionState);

      packetRefs.current.forEach((group, index) => {
        if (!group) return;
        const progress = ((clock / 2300 + index / 9) % 1 + 1) % 1;
        const point = pointOnCable(progress);
        const fade = wantsPower ? Math.min(1, progress / 0.08, (1 - progress) / 0.1) : 0;
        const transform = `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})`;
        if (packetCache.current[index] !== transform) {
          packetCache.current[index] = transform;
          group.setAttribute("transform", transform);
        }
        group.setAttribute("opacity", String(fade * 0.95));
        const trail = trailRefs.current[index];
        if (trail) {
          const tail = pointOnCable(Math.max(0, progress - 0.04));
          trail.setAttribute("x1", String(tail.x));
          trail.setAttribute("y1", String(tail.y));
          trail.setAttribute("x2", String(point.x));
          trail.setAttribute("y2", String(point.y));
          trail.setAttribute("opacity", String(fade * 0.3));
        }
      });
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
  }, [paint, paused, reduced, safeCapacity, safePower, safeTaper, sessionState, speed]);

  const previousState = useRef(sessionState);
  useEffect(() => {
    if (previousState.current === sessionState) return;
    previousState.current = sessionState;
    onStateChange?.(sessionState);
    if (sessionState === "paused") setAnnouncement(`Charging paused at ${Math.round(chargeRef.current)} percent.`);
    else if (sessionState === "complete") setAnnouncement(`Charged to the ${Math.round(limitRef.current)} percent limit.`);
    else setAnnouncement("Charging resumed.");
  }, [onStateChange, sessionState]);

  const toggleSession = () => {
    if (sessionState === "complete") {
      chargeRef.current = Math.min(safeStart, limitRef.current);
      setSessionState("charging");
      setAnnouncement(`New session started at ${Math.round(chargeRef.current)} percent.`);
      paint(chargeRef.current, powerAt(chargeRef.current, safePower, safeTaper), "charging");
    } else if (sessionState === "paused") {
      setSessionState("charging");
    } else {
      setSessionState("paused");
    }
  };

  const displayState: ChargeSessionState = paused && sessionState !== "complete" ? "paused" : sessionState;
  const statusText =
    displayState === "complete" ? "Charged to limit" : displayState === "paused" ? "Stopped" : "Charging";
  const actionLabel =
    sessionState === "complete" ? "Start new session" : sessionState === "paused" ? "Resume charging" : "Stop charging";
  const minutes = minutesToLimit(chargeRef.current, limit, safeCapacity, safePower, safeTaper);
  const valueText = `Charge limit ${Math.round(limit)}%, ${minutes <= 0 ? "complete" : `about ${minutes} minutes to go`}`;

  return (
    <section
      ref={rootRef}
      className={cx(styles.card, className)}
      style={{ ...style, "--charge-accent": accent ?? "var(--accent)" } as CSSProperties}
      role="group"
      aria-label={label ?? title}
      data-state={displayState}
    >
      <header className={styles.header}>
        <div className={styles.heading}>
          <h3 className={styles.title}>{title}</h3>
          {location ? <p className={styles.location}>{location}</p> : null}
        </div>
        <div className={styles.summary}>
          <span className={styles.bigPercent}>
            <span ref={percentRef}>{Math.round(initialCharge)}%</span>
          </span>
          <span className={styles.status} data-state={displayState}>
            <StatusIcon state={displayState} />
            <span role="status" aria-live="polite">{statusText}</span>
          </span>
        </div>
      </header>

      <div className={styles.stage}>
        <div className={styles.charger} data-live={displayState === "charging" || undefined}>
          <span className={styles.connector} aria-hidden="true">
            <Zap size={18} strokeWidth={1.75} />
          </span>
          <span className={styles.chargerPower}>{Math.round(safePower)} kW</span>
          <span className={styles.led} aria-hidden="true" />
          <span className={styles.vents} aria-hidden="true">
            <span /><span /><span /><span />
          </span>
        </div>

        <svg className={styles.cable} viewBox="0 0 240 96" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path className={styles.cableShell} d="M 4 22 C 64 22, 92 80, 236 58" />
          <path className={styles.cableCore} d="M 4 22 C 64 22, 92 80, 236 58" />
          {!reduced && Array.from({ length: 9 }, (_, index) => (
            <g key={index}>
              <line
                ref={(node) => {
                  trailRefs.current[index] = node;
                }}
                className={styles.packetTrail}
              />
              <g
                ref={(node) => {
                  packetRefs.current[index] = node;
                }}
                className={styles.packet}
                opacity={0}
              >
                <rect x={-2.4} y={-2.4} width={4.8} height={4.8} rx={1.2} />
              </g>
            </g>
          ))}
          {reduced && [0.24, 0.48, 0.72].map((progress) => {
            const point = pointOnCable(progress);
            return <rect key={progress} className={styles.packetStill} x={point.x - 2.4} y={point.y - 2.4} width={4.8} height={4.8} rx={1.2} />;
          })}
          <circle className={styles.cableNub} cx={236} cy={58} r={4} />
        </svg>

        <div className={styles.pack}>
          <div className={styles.packHead}>
            <span className={styles.packLabel}>Battery pack</span>
            <span className={styles.packCapacity}>{safeCapacity} kWh</span>
          </div>
          <div className={styles.cellsWrap}>
            <div ref={trackRef} className={styles.cells}>
              <span className={styles.cellTrack}>
                <span
                  ref={chargeFillRef}
                  className={styles.cellFill}
                  style={{ width: `${clamp(initialCharge, 0, 100)}%` }}
                />
                {[20, 40, 60, 80].map((position) => (
                  <span
                    key={position}
                    className={styles.cellDot}
                    style={{ left: `${position}%` }}
                    aria-hidden="true"
                  />
                ))}
              </span>
              <div className={styles.handleTrack}>
                <div
                  ref={(node) => {
                    sliderRef.current = node;
                  }}
                  className={styles.handle}
                  role="slider"
                  tabIndex={0}
                  aria-label="Charge limit"
                  aria-valuemin={safeMin}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(limit)}
                  aria-valuetext={valueText}
                  aria-describedby={hintId}
                  data-dragging={dragging || undefined}
                  style={{ "--x": `${limit}%` } as CSSProperties}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                  onKeyDown={onSliderKeyDown}
                  onFocus={() => setBubble(true)}
                  onBlur={() => setBubble(false)}
                  onPointerEnter={() => setBubble(true)}
                  onPointerLeave={() => {
                    if (!dragging) setBubble(false);
                  }}
                >
                  <span className={styles.limitPill} data-show={bubble || dragging || undefined}>
                    {Math.round(limit)}%
                  </span>
                  <span className={styles.handleLine} aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
          <div className={styles.packFoot}>
            <span className={styles.rangeLabel}>{Math.round(safeStart)}% start</span>
            <span className={styles.rangeLabel}>{Math.round(limit)}% limit</span>
          </div>
        </div>
      </div>

      <p id={hintId} className={styles.srOnly}>
        Drag the marker, or use arrow keys. Shift moves by 10 percent.
      </p>

      <div className={styles.lower}>
        <div className={styles.curveWrap} aria-hidden="true">
          <span className={styles.curveLabel}>Charge curve</span>
          <div className={styles.curvePlot}>
            <div className={styles.curveMeta}>
              <span>{Math.round(powerAt(initialCharge, safePower, safeTaper))} kW</span>
              <span>{Math.round(powerAt(initialCharge, safePower, safeTaper))} kW at <span ref={curvePercentRef}>{Math.round(initialCharge)}</span>%</span>
            </div>
            <svg className={styles.curve} viewBox="0 0 100 42" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <rect ref={curveBandRef} className={styles.curveBand} x={Math.max(0, initialCharge - 8)} y="0" width="16" height="42" />
              <line className={styles.curveLimit} x1={limit} x2={limit} y1="0" y2="42" />
              <path className={styles.curveTrack} d="M 0 38 L 100 38" />
              <path className={styles.curveLine} d={curvePath} />
              <circle ref={curveRef} className={styles.curvePoint} cx={initialCharge} cy={38 - powerFactor(initialCharge, safeTaper) * 32} r={2.2} />
            </svg>
            <div className={styles.curveAxis}>
              <span>0%</span>
              <span>50%</span>
              <span>100%</span>
            </div>
          </div>
        </div>
        <dl className={styles.stats}>
          <div className={styles.stat}>
            <dt>Power</dt>
            <dd><span ref={powerRef}>{sessionState === "charging" && !paused ? Math.round(powerAt(initialCharge, safePower, safeTaper)) : 0}</span> <span className={styles.unit}>kW</span></dd>
          </div>
          <div className={styles.stat}>
            <dt>Energy added</dt>
            <dd><span ref={energyRef}>{(safeCapacity * Math.max(0, initialCharge - safeStart) / 100).toFixed(1)}</span> <span className={styles.unit}>kWh</span></dd>
          </div>
          <div className={styles.stat}>
            <dt>Time to {Math.round(limit)}%</dt>
            <dd><span ref={timeRef}>{formatDuration(minutesToLimit(initialCharge, initialLimit, safeCapacity, safePower, safeTaper), sessionState)}</span></dd>
          </div>
          <div className={styles.stat}>
            <dt>Cost</dt>
            <dd><span ref={costRef}>{costFormatter.format((safeCapacity * Math.max(0, initialCharge - safeStart) / 100) * rate)}</span></dd>
          </div>
        </dl>
      </div>

      <footer className={styles.footer}>
        <span className={styles.sessionNote}>Drag to set the limit.</span>
        <button type="button" className={styles.action} onClick={toggleSession}>
          {sessionState === "complete" ? <RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" /> : sessionState === "paused" ? <Play size={15} strokeWidth={1.75} aria-hidden="true" /> : <Pause size={15} strokeWidth={1.75} aria-hidden="true" />}
          <span>{actionLabel}</span>
        </button>
      </footer>

      <p className={styles.srOnly} role="status" aria-live="polite">
        {announcement}
      </p>
    </section>
  );
});
