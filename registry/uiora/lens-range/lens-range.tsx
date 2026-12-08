"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./lens-range.module.css";

export interface LensPreset { value: number; label: string; }

export interface LensRangeProps {
  /** Visible label above the scale. It names the group and, unless thumbLabels is set, the two thumbs. */
  label?: string;
  value?: [number, number];
  /** Starting range when uncontrolled. Defaults to the middle half. */
  defaultValue?: [number, number];
  onValueChange?: (value: [number, number]) => void;
  /** Runs once a drag is released, a key changes the value or a preset is pressed. */
  onValueCommit?: (value: [number, number]) => void;
  min?: number;
  max?: number;
  /** Values snap to this step, counted from min. A preset may sit between steps and is then taken exactly. */
  step?: number;
  /** PageUp, PageDown, and Shift with an arrow move a thumb this far. Defaults to a tenth of the span. */
  largeStep?: number;
  /** The closest the two values may sit, in steps. */
  minStepsBetweenThumbs?: number;
  /** Values with a soft detent, shown as stops on the track and labels under it. */
  presets?: readonly LensPreset[];
  /** How far a preset reaches, in px. Inside it the thumb lingers near the preset and lets go at the edge. 0 turns the detents off. */
  magnet?: number;
  /** Formats the bubbles, the preset names and the spoken values. */
  format?: (value: number) => string;
  /** Accessible names of the two thumbs. */
  thumbLabels?: [string, string];
  /** Any CSS color for the held preset dot and the ticks inside the range. */
  accent?: string;
  /** Submits the range with a form as two hidden inputs of this name, minimum first. */
  name?: string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

type Drag = { pointer: number; index: number };

const { spring } = motionTokens;
const physical = ({ visualDuration, bounce }: { visualDuration: number; bounce: number }) => { const root = (2 * Math.PI) / (visualDuration * 1.2); return { type: "spring" as const, stiffness: root * root, damping: 2 * (1 - bounce) * root, restDelta: .002, restSpeed: .02 }; };
const thumbSpring = physical(spring.snappy);
/** Pixels a thumb may travel past a limit, the inset the scale keeps from the root, and the gap between ticks. */
const STRETCH = 8, INSET = 14, TICK_GAP = 7;
/** The lens reaches about this far in px, and the swell is tighter than the spread. */
const REACH = 74, SWELL = 30;
const rubber = (distance: number, limit = STRETCH) => Math.sign(distance) * (1 - 1 / (Math.abs(distance) * .55 / limit + 1)) * limit;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const decimalsOf = (value: number) => (String(value).split(".")[1] ?? "").length;

/** One tick of the scale. Its distance from each thumb sets how far it slides, how much it swells and whether it is in range,
 *  so a drag only writes motion values and never re-renders the scale. */
function Tick({ place, width, positions, power }: { place: number; width: number; positions: [MotionValue<number>, MotionValue<number>]; power: MotionValue<number> }) {
  const geometry = useRef({ place, width });
  geometry.current = { place, width };
  const lens = (latest: number[]) => {
    const strength = latest[2] ?? 0;
    const { place: at, width: box } = geometry.current;
    let shift = 0, swell = 0;
    for (const percent of [latest[0] ?? 0, latest[1] ?? 0]) {
      const distance = at - (percent / 100) * box;
      shift += 16 * strength * (distance / REACH) * Math.exp(-((distance / REACH) ** 2));
      swell = Math.max(swell, Math.exp(-((distance / SWELL) ** 2)));
    }
    return { x: at + shift, swell: 1 + swell * 1.15 * strength };
  };
  const x = useTransform([...positions, power], (latest: number[]) => lens(latest).x);
  const scaleY = useTransform([...positions, power], (latest: number[]) => lens(latest).swell);
  const on = useTransform([...positions], (latest: number[]) => {
    const { place: at, width: box } = geometry.current;
    return at >= ((latest[0] ?? 0) / 100) * box && at <= ((latest[1] ?? 0) / 100) * box ? 1 : 0;
  });
  return <motion.span className={styles.tick} style={{ x, scaleY }} aria-hidden="true"><motion.span className={styles.tickOn} style={{ opacity: on }} /></motion.span>;
}

/** A capsule is two round caps with a body stretched between them, so two values can walk into each other and end up
 *  as one capsule: nothing appears or disappears, the bodies simply give way to a bridge. */
const CAP = 28, BODY = 100, PAD = 24;

interface Bubbles {
  /** Left edge of each cap, the body between them, and the centre of each capsule. */
  aCapLeft: number; aBodyX: number; aBodyScale: number; aCentre: number; aCapRight: number;
  bCapLeft: number; bBodyX: number; bBodyScale: number; bCentre: number; bCapRight: number;
  /** The body shared by a fused pair, the middle of the pair, and where the two pointers sit once fused. */
  bridgeScale: number; middle: number;
}

/**
 * Places the two capsules from the two thumb percents. Everything is a pure function of the values and the measured
 * text widths, so a drag only writes motion values and never re-renders the bubbles.
 */
function bubbles(aPct: number, bPct: number, box: number, textA: number, textB: number, textMerged: number): Bubbles {
  const inner = Math.max(0, box - INSET * 2);
  const centreA = INSET + (clamp(aPct, 0, 100) / 100) * inner;
  const centreB = INSET + (clamp(bPct, 0, 100) / 100) * inner;
  const widthA = Math.max(CAP, textA + PAD), widthB = Math.max(CAP, textB + PAD), widthMerged = Math.max(CAP, textMerged + PAD);
  // How far the capsules overlap: 0 while they stand apart, 1 once they sit on top of each other.
  const reach = (widthA + widthB) / 2 || 1;
  const overlap = clamp((reach - Math.abs(centreB - centreA)) / reach, 0, 1);
  const middle = (centreA + centreB) / 2;
  // Each capsule slides to an end of the fused pill and loses its body on the way there.
  const start = centreA + (middle - widthMerged / 2 + CAP / 2 - centreA) * overlap;
  const end = centreB + (middle + widthMerged / 2 - CAP / 2 - centreB) * overlap;
  const spanA = widthA + (CAP - widthA) * overlap, spanB = widthB + (CAP - widthB) * overlap;
  return {
    aCapLeft: start - spanA / 2, aBodyX: start - spanA / 2 + CAP / 2, aBodyScale: Math.max(0, spanA - CAP) / BODY, aCentre: start, aCapRight: start + spanA / 2 - CAP,
    bCapLeft: end - spanB / 2, bBodyX: end - spanB / 2 + CAP / 2, bBodyScale: Math.max(0, spanB - CAP) / BODY, bCentre: end, bCapRight: end + spanB / 2 - CAP,
    bridgeScale: Math.max(0, end - start) / BODY, middle,
  };
}

/** One number out of the capsule layout, so each part of a bubble is a motion value of its own. */
function useShape(places: MotionValue<number>[], pick: (layout: Bubbles) => number) {
  return useTransform(places, (latest: number[]) => pick(bubbles(latest[0] ?? 0, latest[1] ?? 0, latest[2] ?? 0, latest[3] ?? 0, latest[4] ?? 0, latest[5] ?? 0)));
}

/**
 * A two thumb range on a fine scale. Ticks near a thumb spread apart and swell like a dock, the track fills between the
 * thumbs, presets act as soft detents, and the value bubbles fuse into one pill when the thumbs meet.
 */
export function LensRange({ label = "Range", value, defaultValue, onValueChange, onValueCommit, min = 0, max = 100, step: stepProp = 1, largeStep, minStepsBetweenThumbs = 0, presets = [], magnet = 16, format, thumbLabels, accent, name, disabled, className, style }: LensRangeProps) {
  const reduced = useReducedMotion();
  const labelId = useId();
  const step = stepProp > 0 ? stepProp : 1;
  const span = max - min || 1;
  const decimals = Math.max(decimalsOf(step), decimalsOf(min));
  const formatValue = format ?? ((input: number) => input.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  const gap = minStepsBetweenThumbs * step;
  const [internal, setInternal] = useState<[number, number]>(defaultValue ?? [min + span / 4, max - span / 4]);
  const values: [number, number] = value ?? internal;
  const lowest = values[0], highest = values[1];
  const pct = (input: number) => ((input - min) / span) * 100;
  const valueAt = (percent: number) => min + (percent / 100) * span;
  const snap = (input: number) => Number((min + Math.round((input - min) / step) * step).toFixed(decimals));
  const lowOf = (index: number) => index === 1 ? lowest + gap : min;
  const highOf = (index: number) => index === 0 ? highest - gap : max;

  const scaleRef = useRef<HTMLDivElement>(null);
  const lowTextRef = useRef<HTMLSpanElement>(null);
  const highTextRef = useRef<HTMLSpanElement>(null);
  const mixTextRef = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState(0);
  const [textWidths, setTextWidths] = useState({ low: 0, high: 0, mix: 0 });
  const [hovered, setHovered] = useState<number | null>(null);
  const [keyFocus, setKeyFocus] = useState<number | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [held, setHeld] = useState<number | null>(null);
  // Catching a preset answers once: its label pulses and a touch device gives a short tap.
  const [caught, setCaught] = useState<{ value: number; seq: number } | null>(null);
  const caughtSeq = useRef(0);
  const heldRef = useRef<number | null>(null);
  function holdPreset(preset: number | null) {
    if (preset === heldRef.current) return;
    if (preset !== null) {
      caughtSeq.current += 1;
      setCaught({ value: preset, seq: caughtSeq.current });
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(8);
    }
    heldRef.current = preset;
    setHeld(preset);
  }
  // A press focuses the thumb so keys continue there, but a pointer focus draws no ring.
  const [pointerFocus, setPointerFocus] = useState(false);
  const drag = useRef<Drag | null>(null);
  const latest = useRef(values);
  latest.current = values;

  const t0 = useMotionValue(pct(lowest)), t1 = useMotionValue(pct(highest));
  const positions = useMemo<[MotionValue<number>, MotionValue<number>]>(() => [t0, t1], [t0, t1]);
  const power = useMotionValue(.42);
  const active = dragging !== null || keyFocus !== null || hovered !== null;
  const innerWidth = Math.max(0, width - INSET * 2);
  // Two capsules fuse as soon as they would touch, so the merged readout never overlaps a separate one.
  const fused = innerWidth > 0 && ((pct(highest) - pct(lowest)) / 100) * innerWidth < (Math.max(CAP, textWidths.low + PAD) + Math.max(CAP, textWidths.high + PAD)) / 2;
  const lowText = formatValue(lowest), highText = formatValue(highest);
  // The knobs ride the same motion values as the scale, so a spring or a rubber band needs no re-render.
  const box = useRef(innerWidth);
  box.current = innerWidth;
  const knobX = [useTransform(() => `${(clamp(t0.get(), 0, 100) / 100) * box.current}px`), useTransform(() => `${(clamp(t1.get(), 0, 100) / 100) * box.current}px`)];
  // The bubbles are motion values too, so a drag slides them along without a render. A fused pair fades its own
  // readouts out and the merged one in, while the two capsules themselves keep moving.
  const boxWidth = useMotionValue(0);
  const textA = useMotionValue(0), textB = useMotionValue(0), textMerged = useMotionValue(0);
  const merge = useMotionValue(0);
  useLayoutEffect(() => { boxWidth.set(width); }, [width, boxWidth]);
  useLayoutEffect(() => { textA.set(textWidths.low); textB.set(textWidths.high); textMerged.set(textWidths.mix); }, [textWidths, textA, textB, textMerged]);
  const place = [t0, t1, boxWidth, textA, textB, textMerged];
  const aCapLeft = useShape(place, layout => layout.aCapLeft), aBodyX = useShape(place, layout => layout.aBodyX), aBodyScale = useShape(place, layout => layout.aBodyScale);
  const aCapRight = useShape(place, layout => layout.aCapRight), aCentre = useShape(place, layout => layout.aCentre);
  const bCapLeft = useShape(place, layout => layout.bCapLeft), bBodyX = useShape(place, layout => layout.bBodyX), bBodyScale = useShape(place, layout => layout.bBodyScale);
  const bCapRight = useShape(place, layout => layout.bCapRight), bCentre = useShape(place, layout => layout.bCentre);
  const bridgeScale = useShape(place, layout => layout.bridgeScale), middle = useShape(place, layout => layout.middle);
  // The pointers stay on their capsule, then settle either side of the merged readout once the pair fuses.
  const pointerA = useTransform([aCentre, middle, merge], (latest: number[]) => (latest[0] ?? 0) + ((latest[1] ?? 0) - PAD / 2 - (latest[0] ?? 0)) * (latest[2] ?? 0));
  const pointerB = useTransform([bCentre, middle, merge], (latest: number[]) => (latest[0] ?? 0) + ((latest[1] ?? 0) + PAD / 2 - (latest[0] ?? 0)) * (latest[2] ?? 0));
  const single = useTransform(merge, (latest: number) => 1 - latest);
  const mergedScale = useTransform(merge, (latest: number) => .94 + latest * .06);
  // The first paint takes the state as it is; a later change of state springs across, so the readouts trade places.
  const settled = useRef(false);
  useLayoutEffect(() => {
    if (!settled.current) { settled.current = true; merge.jump(fused ? 1 : 0); return; }
    animate(merge, fused ? 1 : 0, reduced ? { duration: 0 } : spring.snappy);
  }, [fused, merge, reduced]);
  const fillX = useTransform(t0, (latest: number) => `${clamp(latest, 0, 100).toFixed(3)}%`);
  const fillScale = useTransform([t0, t1], (latest: number[]) => clamp((latest[1] ?? 0) - (latest[0] ?? 0), 0, 100) / 100);

  useLayoutEffect(() => {
    const node = scaleRef.current;
    if (!node) return;
    const measure = () => setWidth(node.getBoundingClientRect().width);
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(node);
    return () => observer?.disconnect();
  }, []);

  // Bubble text widths are read only when the text changes and no drag is running, so a drag never forces layout.
  useLayoutEffect(() => {
    if (dragging !== null) return;
    const read = (node: HTMLSpanElement | null) => node ? node.getBoundingClientRect().width : 0;
    const low = read(lowTextRef.current), high = read(highTextRef.current), mix = read(mixTextRef.current);
    setTextWidths(current => current.low === low && current.high === high && current.mix === mix ? current : { low, high, mix });
  }, [lowText, highText, dragging]);

  useLayoutEffect(() => { animate(power, active ? 1 : .42, reduced ? { duration: 0 } : spring.smooth); }, [active, power, reduced]);

  // Values that arrive outside a drag glide their thumb to the new place. A change of domain (min, max or step)
  // re-maps every value at once, so the thumb jumps with the labels instead of springing away from them.
  const domain = `${min}:${max}:${step}`;
  const domainRef = useRef(domain);
  useLayoutEffect(() => {
    const remapped = domainRef.current !== domain;
    domainRef.current = domain;
    if (drag.current) return;
    [t0, t1].forEach((position, index) => {
      const target = pct(values[index]!);
      if (remapped) { position.jump(target); return; }
      if (Math.abs(position.get() - target) < .01) return;
      if (reduced) position.jump(target);
      else animate(position, target, thumbSpring);
    });
  });

  const ticks = Math.max(24, Math.min(160, Math.round(innerWidth / TICK_GAP)));
  const tickList = useMemo(() => Array.from({ length: ticks }, (_, index) => (innerWidth ? (index / (ticks - 1)) * innerWidth : 0)), [ticks, innerWidth]);
  // The ticks read the thumb motion values themselves, so a drag never has to rebuild the scale.
  const tickNodes = useMemo(
    () => tickList.map((place, index) => <Tick key={index} place={place} width={innerWidth} positions={positions} power={power} />),
    [tickList, innerWidth, positions, power],
  );
  const reachValue = width > 0 ? (magnet / innerWidth) * span : 0;

  /** A preset pulls a thumb in: inside its reach the value is the preset, while the thumb lingers near it on a power curve. */
  function detent(raw: number) {
    if (reachValue <= 0) return { value: raw, display: raw, preset: null as number | null };
    let best: LensPreset | null = null, distance = Number.POSITIVE_INFINITY;
    for (const preset of presets) {
      const next = Math.abs(raw - preset.value);
      if (next <= reachValue && next < distance) { best = preset; distance = next; }
    }
    if (!best) return { value: raw, display: raw, preset: null };
    const sign = Math.sign(raw - best.value);
    return { value: best.value, display: best.value + sign * (distance / reachValue) ** 2 * reachValue, preset: best.value };
  }

  function commit(index: number, next: number, display = next, preset: number | null = null, glide = false) {
    const wanted = clamp(snap(next), lowOf(index), highOf(index));
    const displayPct = pct(clamp(display, lowOf(index), highOf(index)));
    const thumb = positions[index]!;
    if (glide && !reduced) animate(thumb, displayPct, thumbSpring);
    else thumb.set(displayPct);
    holdPreset(preset);
    if (latest.current[index] === wanted) return;
    const updated: [number, number] = index === 0 ? [wanted, latest.current[1]] : [latest.current[0], wanted];
    latest.current = updated;
    if (value === undefined) setInternal(updated);
    onValueChange?.(updated);
  }

  function nearest(at: number) {
    const low = Math.abs(at - pct(latest.current[0])), high = Math.abs(at - pct(latest.current[1]));
    if (low === high) return at < pct(latest.current[0]) ? 0 : 1;
    return low < high ? 0 : 1;
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0 || !event.isPrimary) return;
    const rect = scaleRef.current?.getBoundingClientRect();
    if (!rect) return;
    const at = ((event.clientX - rect.left - INSET) / (rect.width - INSET * 2 || 1)) * 100;
    const index = nearest(at);
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointer: event.pointerId, index };
    setDragging(index);
    const mapped = detent(valueAt(at));
    commit(index, mapped.value, mapped.display, mapped.preset, true);
    // A pressed thumb takes focus, so keys continue where the pointer left off.
    setPointerFocus(true);
    event.currentTarget.querySelector<HTMLElement>(`[data-index="${index}"]`)?.focus({ preventScroll: true });
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    const rect = scaleRef.current?.getBoundingClientRect();
    if (!rect) return;
    const usable = rect.width - INSET * 2 || 1;
    const at = ((event.clientX - rect.left - INSET) / usable) * 100;
    const index = state.index;
    const mapped = detent(valueAt(at));
    const low = pct(lowOf(index)), high = pct(highOf(index));
    const edge = clamp(pct(mapped.display), low, high);
    const over = pct(mapped.display) - edge;
    const travel = reduced ? 0 : rubber((over / 100) * usable) / usable * 100;
    // The press glides the thumb to the finger with a spring; a move must end that spring first, or it keeps
    // writing its own target every frame and the thumb trails behind the pointer until the spring settles.
    positions[index]!.jump(edge + travel);
    commit(index, mapped.value, mapped.display, mapped.preset);
  }

  function settle() {
    const state = drag.current;
    drag.current = null;
    setDragging(null);
    if (!state) return;
    const index = state.index;
    const current = latest.current;
    const target = detent(current[index]!);
    const next: [number, number] = index === 0 ? [target.value, current[1]] : [current[0], target.value];
    if (target.value !== current[index]) {
      latest.current = next;
      if (value === undefined) setInternal(next);
      onValueChange?.(next);
    }
    const thumb = positions[index]!;
    if (reduced) thumb.jump(pct(target.display));
    else animate(thumb, pct(target.display), thumbSpring);
    holdPreset(target.preset);
    onValueCommit?.(next);
  }

  function onKeyDown(index: number, event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return;
    const current = latest.current;
    const now = current[index]!;
    const large = largeStep ?? Math.max(step, snap(min + span / 10) - min);
    const moves: Record<string, number> = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: large, PageDown: -large };
    let wanted: number;
    if (event.key === "Home") wanted = lowOf(index);
    else if (event.key === "End") wanted = highOf(index);
    else if (event.key in moves) wanted = now + (event.shiftKey && /^Arrow/.test(event.key) ? Math.sign(moves[event.key]!) * large : moves[event.key]!);
    else return;
    event.preventDefault();
    setKeyFocus(index);
    // Keys step exactly: the magnet belongs to a dragged thumb, so a single press always escapes it.
    const wantedValue = snap(clamp(wanted, lowOf(index), highOf(index)));
    if (wantedValue === now) return;
    positions[index]!.jump(pct(wantedValue));
    const updated: [number, number] = index === 0 ? [wantedValue, current[1]] : [current[0], wantedValue];
    latest.current = updated;
    if (value === undefined) setInternal(updated);
    onValueChange?.(updated);
    holdPreset(presets.find(preset => preset.value === wantedValue)?.value ?? null);
    onValueCommit?.(updated);
  }

  function choosePreset(preset: LensPreset) {
    if (disabled) return;
    const index = Math.abs(pct(preset.value) - pct(latest.current[0])) <= Math.abs(pct(preset.value) - pct(latest.current[1])) ? 0 : 1;
    const wanted = clamp(preset.value, lowOf(index), highOf(index));
    const updated: [number, number] = index === 0 ? [wanted, latest.current[1]] : [latest.current[0], wanted];
    latest.current = updated;
    if (value === undefined) setInternal(updated);
    // A preset takes the thumb at once, even if a release spring is still coasting.
    positions[index]!.jump(pct(wanted));
    holdPreset(preset.value);
    setKeyFocus(index);
    onValueChange?.(updated);
    onValueCommit?.(updated);
  }

  // Labels are nudged apart when they would overlap, while their dots stay on the exact preset values.
  const labelLayout = useMemo(() => {
    if (!innerWidth) return [];
    const items = presets.map(preset => ({ preset, x: (pct(preset.value) / 100) * innerWidth, w: Math.max(30, preset.label.length * 7 + 8) }));
    items.sort((a, b) => a.x - b.x);
    for (let index = 1; index < items.length; index += 1) {
      const previous = items[index - 1]!, item = items[index]!;
      const minimum = (previous.w + item.w) / 2;
      if (item.x - previous.x < minimum) item.x = previous.x + minimum;
    }
    const last = items[items.length - 1];
    const overflow = last ? last.x + last.w / 2 - innerWidth : 0;
    return items.map(item => ({ ...item, x: clamp(item.x - Math.max(0, overflow), item.w / 2, Math.max(item.w / 2, innerWidth - item.w / 2)) }));
  }, [presets, innerWidth, min, span]);

  const names = thumbLabels ?? [`${label}, minimum`, `${label}, maximum`];
  // Both readouts read the same value once the thumbs meet, so the merged one drops the repeat.
  const mergedText = lowText === highText ? lowText : `${lowText} – ${highText}`;

  return <div className={[styles.root, className].filter(Boolean).join(" ")} style={{ ...style, ...(accent ? { "--lr-accent": accent } : null) } as CSSProperties} role="group" aria-label={label} data-dragging={dragging !== null || undefined} data-pointer={pointerFocus || undefined} data-disabled={disabled || undefined} onKeyDownCapture={() => setPointerFocus(false)}>
    <span id={labelId} className={styles.label}>{label}</span>
    <div className={styles.bubbles} aria-hidden="true">
      <motion.span className={styles.cap} style={{ x: aCapLeft }} />
      <motion.span className={styles.body} style={{ x: aBodyX, scaleX: aBodyScale }} />
      <motion.span className={styles.cap} style={{ x: aCapRight }} />
      <motion.span className={styles.cap} style={{ x: bCapLeft }} />
      <motion.span className={styles.body} style={{ x: bBodyX, scaleX: bBodyScale }} />
      <motion.span className={styles.cap} style={{ x: bCapRight }} />
      <motion.span className={styles.bridge} style={{ x: aCentre, scaleX: bridgeScale, scaleY: merge, opacity: merge }} />
      <motion.span className={styles.pointer} style={{ x: pointerA, opacity: single }} />
      <motion.span className={styles.pointer} style={{ x: pointerB, opacity: single }} />
      <motion.span className={styles.text} style={{ x: aCentre, opacity: single }}>{lowText}</motion.span>
      <motion.span className={styles.text} style={{ x: bCentre, opacity: single }}>{highText}</motion.span>
      <motion.span className={styles.text} style={{ x: middle, opacity: merge, scale: mergedScale }}>{mergedText}</motion.span>
      <span ref={lowTextRef} className={styles.measure}>{lowText}</span>
      <span ref={highTextRef} className={styles.measure}>{highText}</span>
      <span ref={mixTextRef} className={styles.measure}>{mergedText}</span>
    </div>
    <div ref={scaleRef} className={styles.scale} role="group" aria-label={label} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={settle} onPointerCancel={settle} onLostPointerCapture={settle} onMouseDown={event => event.preventDefault()}>
      <div className={styles.ticks} aria-hidden="true">
        {tickNodes}
      </div>
      <span className={styles.track} aria-hidden="true">
        <motion.span className={styles.fill} style={{ x: fillX, scaleX: fillScale }} />
        {presets.map(preset => <span key={`stop-${preset.value}`} className={styles.stop} style={{ left: `${pct(preset.value)}%` }} />)}
      </span>
      <div className={styles.knobs}>
        {[0, 1].map(index => <motion.div key={index} role="slider" data-index={index} className={styles.knob} tabIndex={disabled ? -1 : 0} aria-label={names[index]} aria-valuemin={index === 0 ? min : lowest + gap} aria-valuemax={index === 0 ? highest - gap : max} aria-valuenow={index === 0 ? lowest : highest} aria-valuetext={index === 0 ? lowText : highText} aria-orientation="horizontal" aria-disabled={disabled || undefined} style={{ x: knobX[index] }} data-active={(dragging === index || keyFocus === index || hovered === index) || undefined}
          onKeyDown={event => onKeyDown(index, event)} onFocus={() => setKeyFocus(index)} onBlur={() => setKeyFocus(current => current === index ? null : current)} onPointerEnter={() => setHovered(index)} onPointerLeave={() => setHovered(current => current === index ? null : current)}>
          <span className={styles.knobFace} />
        </motion.div>)}
      </div>
    </div>
    {presets.length > 0 ? <div className={styles.presets}>
      {presets.map(preset => <span key={`dot-${preset.value}`} className={styles.presetDot} style={{ left: `${pct(preset.value)}%` }} data-held={held === preset.value || undefined} aria-hidden="true" />)}
      {labelLayout.map(item => <button key={`label-${item.preset.value}`} type="button" className={styles.preset} style={{ left: item.x }} data-held={held === item.preset.value || undefined} disabled={disabled} onClick={() => choosePreset(item.preset)} aria-label={`${item.preset.label}, ${formatValue(item.preset.value)}`}>
        <span key={caught?.value === item.preset.value ? caught.seq : 0} className={styles.presetText} data-pulse={caught?.value === item.preset.value || undefined}>{item.preset.label}</span>
      </button>)}
    </div> : null}
    {name ? <><input type="hidden" name={name} value={lowest} disabled={disabled} /><input type="hidden" name={name} value={highest} disabled={disabled} /></> : null}
  </div>;
}
