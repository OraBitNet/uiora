"use client";

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./window-range.module.css";

export interface WindowRangeTick { value: number; label: string; }

export interface WindowRangeProps {
  /** The series behind the window, one number per point, spread evenly from min to max. */
  data: readonly number[];
  /** Controlled window as [start, end] in domain units. A new value from outside glides the frame there. */
  value?: [number, number];
  /** Starting window when uncontrolled. Defaults to the last quarter of the domain. */
  defaultValue?: [number, number];
  onValueChange?: (value: [number, number]) => void;
  /** Runs once the window has settled after a drag, a flick or a key. */
  onValueCommit?: (value: [number, number]) => void;
  /** Start of the domain, for example day 0. */
  min?: number;
  /** End of the domain. Defaults to the last data index. */
  max?: number;
  /** Both ends snap to this step, counted from min. */
  step?: number;
  /** PageUp, PageDown, and Shift with an arrow move this far. Defaults to a tenth of the domain. */
  largeStep?: number;
  /** The narrowest window as end minus start, in domain units. */
  minSpan?: number;
  /** The widest window as end minus start, in domain units. */
  maxSpan?: number;
  /** Formats the start and end readouts and the spoken values. */
  format?: (value: number) => string;
  /** Formats the middle readout from end minus start. Pass null to hide it. */
  formatSpan?: ((span: number) => string) | null;
  /** Labels under the chart, such as the first day of each month. */
  ticks?: readonly WindowRangeTick[];
  /** Names the group and prefixes the names of the start, window and end sliders. */
  label?: string;
  /** Pulses a dot on the latest point to show that the series is still arriving. */
  live?: boolean;
  /** Any CSS color for the frame. The line keeps the first chart series color. */
  accent?: string;
  /** Height of the chart in px, from 64 to 240. */
  height?: number;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

type Part = "start" | "end" | "pan";
type Drag = { pointer: number; part: Part; grab: number; samples: { t: number; p: number }[] };

const { spring } = motionTokens;
/** A handoff from a gesture runs the same spring written as stiffness and damping, so the release speed survives. */
const physical = ({ visualDuration, bounce }: { visualDuration: number; bounce: number }) => { const root = (2 * Math.PI) / (visualDuration * 1.2); return { type: "spring" as const, stiffness: root * root, damping: 2 * (1 - bounce) * root, restDelta: .002, restSpeed: .02 }; };
const glideSpring = physical(spring.smooth);
const thumbSpring = physical(spring.snappy);
/** Pixels the frame may travel past a limit, how wide an edge is, and the px the release projection may carry. */
const STRETCH = 10, HANDLE = 12, BUMP_PX = 150;
const rubber = (distance: number, limit = STRETCH) => Math.sign(distance) * (1 - 1 / (Math.abs(distance) * .55 / limit + 1)) * limit;
const project = (velocity: number) => velocity * .099;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const decimalsOf = (value: number) => (String(value).split(".")[1] ?? "").length;

/** A readout rolls one slot per digit run: a month name stays a single block while its day turns in place. */
function Roll({ text, className }: { text: string; className?: string }) {
  const reduced = useReducedMotion();
  const units = text.match(/\d|\D+/g) ?? [];
  return <span className={[styles.roll, className].filter(Boolean).join(" ")}>
    {units.map((unit, index) => <span key={index} className={styles.slot}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span key={unit} className={styles.char} initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }} transition={reduced ? { duration: 0 } : spring.snappy}>{unit}</motion.span>
      </AnimatePresence>
    </span>)}
  </span>;
}

/**
 * A time window over an area chart. Drag an edge to resize the window, drag inside it to pan, or press outside to glide it
 * there; a release keeps the measured speed and coasts onto the step grid. The readouts roll to their new dates, the chart
 * outside the window fades back, and the start, window and end sliders stay reachable from the keyboard.
 */
export function WindowRange({ data, value, defaultValue, onValueChange, onValueCommit, min = 0, max = data.length - 1, step: stepProp = 1, largeStep, minSpan: minSpanProp, maxSpan: maxSpanProp, format, formatSpan, ticks, label = "Date range", live = false, accent, height = 112, disabled, className, style }: WindowRangeProps) {
  const reduced = useReducedMotion();
  const step = stepProp > 0 ? stepProp : 1;
  const span = max - min || 1;
  const minSpan = Math.max(step, minSpanProp ?? step);
  const maxSpan = Math.min(span, Math.max(minSpan, maxSpanProp ?? span));
  const decimals = Math.max(decimalsOf(step), decimalsOf(min));
  const formatValue = format ?? ((input: number) => input.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  const startFallback = clamp(max - Math.round(span / 4), min, max - minSpan);
  const initial: [number, number] = defaultValue ?? [startFallback, Math.min(max, startFallback + Math.max(minSpan, Math.round(span / 4)))];
  const [internal, setInternal] = useState<[number, number]>(initial);
  const values: [number, number] = value ?? internal;
  const pct = (input: number) => ((clamp(input, min, max) - min) / span) * 100;
  const valueAt = (percent: number) => min + (percent / 100) * span;
  const snap = (input: number) => Number((min + Math.round((input - min) / step) * step).toFixed(decimals));

  const plotRef = useRef<HTMLDivElement>(null);
  const latest = useRef(values);
  const drag = useRef<Drag | null>(null);
  latest.current = values;

  // The chart and every piece of the frame live inside the handed-in edges, so one measurement drives the whole layout.
  const [width, setWidth] = useState(0);
  const box = useRef(0);
  box.current = width;
  const inner = () => Math.max(0, box.current - HANDLE * 2);
  useLayoutEffect(() => {
    const node = plotRef.current;
    if (!node) return;
    const measure = () => setWidth(node.getBoundingClientRect().width);
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(node);
    return () => observer?.disconnect();
  }, []);

  const p0 = useMotionValue(pct(values[0]));
  const p1 = useMotionValue(pct(values[1]));
  // The chart starts one handle in; the hairlines run between the two bars, never past their rounded outer corners.
  const bandX = useTransform(() => HANDLE * 2 + (p0.get() / 100) * inner());
  const bandScale = useTransform(() => Math.max(0, (Math.max(0, (p1.get() - p0.get()) / 100) * inner()) - HANDLE * 2) / 100);
  const startX = useTransform(() => HANDLE + (p0.get() / 100) * inner());
  const endX = useTransform(() => (p1.get() / 100) * inner());
  const clipPath = useTransform(() => `inset(0 ${(100 - p1.get()).toFixed(3)}% 0 ${p0.get().toFixed(3)}%)`);

  const [mode, setMode] = useState<"idle" | Part>("idle");
  // A press focuses the pressed part so keys continue there, but a pointer focus draws no ring.
  const [pointerFocus, setPointerFocus] = useState(false);

  // A press answers on the part under the finger: its grip stretches, and a grip on either side stretches a little
  // when the window itself is grabbed. Both run on their own spring, so a drag and a press never share a frame.
  const pressStart = useMotionValue(0), pressEnd = useMotionValue(0), pressPan = useMotionValue(0);
  useLayoutEffect(() => {
    const options = reduced ? { duration: 0 } : spring.snappy;
    animate(pressStart, mode === "start" ? 1 : 0, options);
    animate(pressEnd, mode === "end" ? 1 : 0, options);
    animate(pressPan, mode === "pan" ? 1 : 0, options);
  }, [mode, reduced, pressStart, pressEnd, pressPan]);
  const gripStart = useTransform([pressStart, pressPan], (latest: number[]) => 1 + .4 * (latest[0] ?? 0) + .12 * (latest[1] ?? 0));
  const gripEnd = useTransform([pressEnd, pressPan], (latest: number[]) => 1 + .4 * (latest[0] ?? 0) + .12 * (latest[1] ?? 0));
  const tintOpacity = useTransform(pressPan, (latest: number) => .06 * latest);

  // Values that arrive outside a drag glide the frame to their place.
  useLayoutEffect(() => {
    if (drag.current) return;
    const targets = [pct(values[0]), pct(values[1])];
    [p0, p1].forEach((position, index) => {
      const target = targets[index]!;
      if (Math.abs(position.get() - target) < .01) return;
      if (reduced) position.jump(target);
      else animate(position, target, glideSpring);
    });
  });

  function commit(next: [number, number]) {
    const current = latest.current;
    if (current[0] === next[0] && current[1] === next[1]) return;
    latest.current = next;
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0 || !event.isPrimary) return;
    const rect = plotRef.current?.getBoundingClientRect();
    if (!rect) return;
    const at = ((event.clientX - rect.left - HANDLE) / (rect.width - HANDLE * 2 || 1)) * 100;
    const pressed = (event.target as HTMLElement).closest<HTMLElement>("[data-part]");
    const part = pressed?.dataset.part as Part | undefined;
    event.currentTarget.setPointerCapture(event.pointerId);
    // A pressed part takes focus, so keys continue where the pointer left off.
    setPointerFocus(true);
    (pressed ?? event.currentTarget.querySelector<HTMLElement>('[data-part="pan"]'))?.focus({ preventScroll: true });
    // A press outside the window centers it on the finger, then dragging continues from there.
    if (!part) {
      const spanValue = latest.current[1] - latest.current[0];
      const wanted = valueAt(clamp(at, 0, 100)) - spanValue / 2;
      const startValue = clamp(snap(clamp(wanted, min, max - spanValue)), min, max - spanValue);
      commit([startValue, Number((startValue + spanValue).toFixed(decimals))]);
      drag.current = { pointer: event.pointerId, part: "pan", grab: at - pct(startValue), samples: [{ t: event.timeStamp, p: pct(startValue) }] };
      setMode("pan");
      return;
    }
    drag.current = { pointer: event.pointerId, part, grab: part === "start" ? at - pct(latest.current[0]) : part === "end" ? at - pct(latest.current[1]) : at - pct(latest.current[0]), samples: [{ t: event.timeStamp, p: at }] };
    setMode(part);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    const rect = plotRef.current?.getBoundingClientRect();
    if (!rect) return;
    const usable = rect.width - HANDLE * 2 || 1;
    const at = ((event.clientX - rect.left - HANDLE) / usable) * 100;
    const [startValue, endValue] = latest.current;
    state.samples.push({ t: event.timeStamp, p: at });
    if (state.samples.length > 6) state.samples.shift();
    const raw = valueAt(at);
    // A move ends any spring still running from the press or the last release, so the frame sits exactly under
    // the pointer instead of being pulled back to the old target.
    if (state.part === "start") {
      const edge = clamp(raw, min, endValue - minSpan);
      const travel = reduced ? 0 : rubber(((raw - edge) / span) * usable) / usable * 100;
      p0.jump(pct(edge) + travel);
      commit([snap(edge), endValue]);
      return;
    }
    if (state.part === "end") {
      const edge = clamp(raw, startValue + minSpan, max);
      const travel = reduced ? 0 : rubber(((raw - edge) / span) * usable) / usable * 100;
      p1.jump(pct(edge) + travel);
      commit([startValue, snap(edge)]);
      return;
    }
    // The window keeps its width and stops against the ends of the domain, with the same resistance.
    const widthValue = clamp(endValue - startValue, minSpan, maxSpan);
    const wanted = valueAt(at - state.grab);
    const edge = clamp(wanted, min, max - widthValue);
    const travel = reduced ? 0 : rubber(((wanted - edge) / span) * usable) / usable * 100;
    const startPct = pct(edge) + travel;
    p0.jump(startPct);
    p1.jump(startPct + (widthValue / span) * 100);
    commit([snap(edge), Number((snap(edge) + widthValue).toFixed(decimals))]);
  }

  function settle() {
    const state = drag.current;
    drag.current = null;
    setMode("idle");
    if (!state) return;
    const [startValue, endValue] = latest.current;
    const widthValue = clamp(endValue - startValue, minSpan, maxSpan);
    const samples = state.samples, first = samples[0], last = samples[samples.length - 1];
    const elapsed = last && first ? (last.t - first.t) / 1000 : 0;
    const velocity = last && first && elapsed > .008 ? (last.p - first.p) / elapsed : 0;
    let next: [number, number] = [startValue, endValue];
    if (state.part === "pan") {
      const carry = clamp(project(velocity), -(widthValue / span) * 100, (widthValue / span) * 100);
      const moved = clamp(snap(valueAt(pct(startValue) + carry)), min, max - widthValue);
      next = [moved, Number((moved + widthValue).toFixed(decimals))];
    }
    [p0, p1].forEach((position, index) => {
      const target = pct(next[index]!);
      if (reduced) position.jump(target);
      else animate(position, target, { ...thumbSpring, velocity });
    });
    commit(next);
    onValueCommit?.(next);
  }

  function onKeyDown(part: Part, event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return;
    const [startValue, endValue] = latest.current;
    const widthValue = endValue - startValue;
    const large = largeStep ?? Math.max(step, snap(min + span / 10) - min);
    const direction = event.key === "ArrowRight" || event.key === "ArrowUp" || event.key === "PageUp" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowDown" || event.key === "PageDown" ? -1 : 0;
    const size = event.key === "PageUp" || event.key === "PageDown" || (event.shiftKey && /^Arrow/.test(event.key)) ? large : step;
    let next: [number, number] | null = null;
    if (part === "start") {
      const wanted = event.key === "Home" ? min : event.key === "End" ? endValue - minSpan : direction ? startValue + direction * size : Number.NaN;
      if (!Number.isNaN(wanted)) next = [snap(clamp(wanted, min, endValue - minSpan)), endValue];
    } else if (part === "end") {
      const wanted = event.key === "Home" ? startValue + minSpan : event.key === "End" ? max : direction ? endValue + direction * size : Number.NaN;
      if (!Number.isNaN(wanted)) next = [startValue, snap(clamp(wanted, startValue + minSpan, max))];
    } else {
      const wanted = event.key === "Home" ? min : event.key === "End" ? max - widthValue : direction ? startValue + direction * size : Number.NaN;
      if (!Number.isNaN(wanted)) {
        const moved = snap(clamp(wanted, min, max - widthValue));
        next = [moved, Number((moved + widthValue).toFixed(decimals))];
      }
    }
    if (!next) return;
    event.preventDefault();
    if (next[0] === startValue && next[1] === endValue) {
      // At a limit the frame strains against the press, so the key still answers.
      const nudge = part === "end" ? p1 : p0;
      const base = nudge.get();
      if (!reduced) animate(nudge, base + Math.sign(direction) * (BUMP_PX / Math.max(1, inner())) * 100, { duration: motionTokens.duration.instant }).then(() => animate(nudge, base, thumbSpring));
      return;
    }
    commit(next);
    onValueCommit?.(next);
  }

  const values0 = values[0], values1 = values[1];
  const chart = useMemo(() => {
    const count = data.length;
    if (count === 0) return { area: "", line: "", last: null as { x: number; y: number } | null };
    let lowest = Number.POSITIVE_INFINITY, highest = Number.NEGATIVE_INFINITY;
    for (const item of data) { if (item < lowest) lowest = item; if (item > highest) highest = item; }
    const range = highest - lowest || 1;
    const points = data.map((item, index) => {
      const x = count === 1 ? 500 : (index / (count - 1)) * 1000;
      const y = 94 - ((item - lowest) / range) * 88;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    });
    const lastPoint = points[points.length - 1]!.split(",");
    return {
      line: `M${points.join("L")}`,
      area: `M0,100L${points.join("L")}L1000,100Z`,
      last: { x: Number(lastPoint[0]) / 1000, y: Number(lastPoint[1]) / 100 },
    };
  }, [data]);
  const chartHeight = clamp(height, 64, 240);
  const dotX = useTransform(() => HANDLE + (chart.last ? chart.last.x * inner() : 0));
  const dotY = useTransform(() => 10 + (chart.last ? chart.last.y : 0) * (chartHeight - 12));
  const spanText = formatSpan === null ? null : formatSpan?.(values1 - values0) ?? null;
  const startText = formatValue(values0), endText = formatValue(values1);
  const tickLeft = (value: number) => `calc(${HANDLE}px + (100% - ${HANDLE * 2}px) * ${(pct(value) / 100).toFixed(5)})`;

  return <div className={[styles.root, className].filter(Boolean).join(" ")} style={{ ...style, "--wr-height": `${chartHeight}px`, ...(accent ? { "--wr-accent": accent } : null) } as CSSProperties} role="group" aria-label={label} data-mode={mode} data-pointer={pointerFocus || undefined} data-disabled={disabled || undefined} onKeyDownCapture={() => setPointerFocus(false)}>
    <div className={styles.readouts} aria-hidden="true">
      <Roll className={styles.start} text={startText} />
      <Roll className={styles.span} text={spanText ?? "–"} />
      <Roll className={styles.end} text={endText} />
    </div>
    <div ref={plotRef} className={styles.plot} role="group" aria-label={label} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={settle} onPointerCancel={settle} onLostPointerCapture={settle} onMouseDown={event => event.preventDefault()}>
      <div className={styles.base}>
        <svg className={styles.chart} data-muted viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path className={styles.area} d={chart.area} />
          <path className={styles.line} d={chart.line} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <motion.div className={styles.clip} style={{ clipPath }} aria-hidden="true">
        <svg className={styles.chart} viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path className={styles.area} d={chart.area} />
          <path className={styles.line} d={chart.line} vectorEffect="non-scaling-stroke" />
        </svg>
      </motion.div>
      {live && chart.last ? <motion.span className={styles.dot} style={{ x: dotX, y: dotY }} aria-hidden="true"><span className={styles.pulse} /></motion.span> : null}
      <motion.div className={styles.band} style={{ x: bandX, scaleX: bandScale }} aria-hidden="true" />
      <motion.div className={styles.edge} data-side="start" data-part="start" role="slider" tabIndex={disabled ? -1 : 0} aria-orientation="horizontal" aria-label={`${label}, start`} aria-valuemin={min} aria-valuemax={values1 - minSpan} aria-valuenow={values0} aria-valuetext={startText} aria-disabled={disabled || undefined} style={{ x: startX }} onKeyDown={event => onKeyDown("start", event)}>
        <motion.span className={styles.grip} style={{ scaleY: gripStart }} />
      </motion.div>
      <motion.div className={styles.body} data-part="pan" role="slider" tabIndex={disabled ? -1 : 0} aria-orientation="horizontal" aria-label={`${label}, window`} aria-valuemin={min} aria-valuemax={max - (values1 - values0)} aria-valuenow={values0} aria-valuetext={`${startText} to ${endText}`} aria-disabled={disabled || undefined} style={{ x: startX, scaleX: bandScale }} onKeyDown={event => onKeyDown("pan", event)}><motion.span className={styles.tint} style={{ opacity: tintOpacity }} /></motion.div>
      <motion.div className={styles.edge} data-side="end" data-part="end" role="slider" tabIndex={disabled ? -1 : 0} aria-orientation="horizontal" aria-label={`${label}, end`} aria-valuemin={values0 + minSpan} aria-valuemax={max} aria-valuenow={values1} aria-valuetext={endText} aria-disabled={disabled || undefined} style={{ x: endX }} onKeyDown={event => onKeyDown("end", event)}>
        <motion.span className={styles.grip} style={{ scaleY: gripEnd }} />
      </motion.div>
    </div>
    {ticks && ticks.length > 0 ? <div className={styles.axis} aria-hidden="true">
      {ticks.map(tick => <span key={`${tick.value}`} className={styles.tick} style={{ left: tickLeft(tick.value) }}>{tick.label}</span>)}
    </div> : null}
  </div>;
}
