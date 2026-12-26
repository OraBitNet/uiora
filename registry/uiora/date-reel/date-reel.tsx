"use client";

import * as React from "react";
import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  Ref,
} from "react";
import { Check, LoaderCircle } from "lucide-react";
import { useReducedMotion } from "motion/react";
import styles from "./date-reel.module.css";

export type DateReelMode = "datetime" | "date" | "time";
export type DateReelMinuteStep = 1 | 5 | 10 | 15 | 30;

export interface DateReelPreset {
  label: string;
  value: Date | ((today: Date) => Date);
}

export interface DateReelLabels {
  date: string;
  day: string;
  month: string;
  year: string;
  hour: string;
  minute: string;
  period: string;
  at: string;
  presets: string;
  confirm: string;
  confirming: string;
  confirmed: string;
  retry: string;
  cancel: string;
  today: string;
  tomorrow: string;
  yesterday: string;
  inDays: (days: number) => string;
  daysAgo: (days: number) => string;
}

type ReelKey = "date" | "month" | "day" | "year" | "hour" | "minute" | "period";

interface Parts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

interface ReelOption {
  value: number;
  label: string;
  off?: boolean;
  today?: boolean;
  a11y?: string;
}

/**
 * A wheel picker that turns a date and time the way a phone alarm does. Each column is a drum laid on a real
 * cylinder: entries rise on a sine curve, compress with the cosine of their angle, and fade toward the rim.
 * Flicking keeps the measured release speed, glides, and lands on an entry; quick picks spin every reel at once.
 * Use it for scheduling a send, a reminder, or a birthday where a wheel is faster than a calendar grid.
 */
export interface DateReelProps {
  /** Which reels to show. `datetime` pairs the calendar reels with the clock reels. */
  mode?: DateReelMode;
  /** Controlled value. External changes make every reel turn to the new moment. */
  value?: Date;
  /** Starting value when uncontrolled. A fixed date keeps server and client markup in agreement. */
  defaultValue?: Date;
  /** Fires once when the reels rest on a new moment, never while they move. */
  onChange?: (value: Date) => void;
  /** The day that receives the Today marker and anchors relative words. Defaults to the first value's day. */
  today?: Date;
  minDate?: Date;
  maxDate?: Date;
  minuteStep?: DateReelMinuteStep;
  hourCycle?: 12 | 24;
  locale?: string;
  /** Quick picks under the reels. `false` hides the row. */
  presets?: DateReelPreset[] | false;
  title?: string;
  /** Adds a primary button. Return a promise to show pending, success, and failure in place. */
  onConfirm?: (value: Date) => void | Promise<unknown>;
  labels?: Partial<DateReelLabels>;
  /** Spins the reels into place the first time they scroll into view. */
  intro?: boolean;
  /** Multiplies the speed of glides, snaps, and the intro. */
  speed?: number;
  /** Stops automatic motion; a drag still lands on the nearest entry immediately. */
  paused?: boolean;
  /** Any CSS colour for the active reel and chosen quick pick. Defaults to the theme accent. */
  accent?: string;
  /** Accessible name of the picker group. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

const DEFAULT_VALUE = new Date(2026, 8, 24, 9, 30);
const ROW_FACTOR = 3.2;
const ROW_ANGLE = 1 / ROW_FACTOR;
const VISIBLE = 11;
const HALF_VISIBLE = 5;

const DEFAULT_LABELS: DateReelLabels = {
  date: "Date",
  day: "Day",
  month: "Month",
  year: "Year",
  hour: "Hour",
  minute: "Minute",
  period: "AM or PM",
  at: " at ",
  presets: "Quick picks",
  confirm: "Confirm",
  confirming: "Confirming",
  confirmed: "Confirmed",
  retry: "Try again",
  cancel: "Cancel",
  today: "Today",
  tomorrow: "Tomorrow",
  yesterday: "Yesterday",
  inDays: (days) => `In ${days} days`,
  daysAgo: (days) => `${days} days ago`,
};

const pad = (value: number) => String(value).padStart(2, "0");
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
const daysBefore = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() - days);
const sameParts = (a: Parts, b: Parts) => a.year === b.year && a.month === b.month && a.day === b.day && a.hour === b.hour && a.minute === b.minute;
const sameMinute = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate() && a.getHours() === b.getHours() && a.getMinutes() === b.getMinutes();

function partsOf(date: Date): Parts {
  return {
    year: date.getFullYear(),
    month: date.getMonth(),
    day: date.getDate(),
    hour: date.getHours(),
    minute: date.getMinutes(),
  };
}

/** iOS-like resistance: each pixel past an edge gives less, and never more than the pull length. */
function rubber(distance: number, size: number) {
  return Math.sign(distance) * (1 - 1 / (Math.abs(distance) * 0.55 / size + 1)) * size;
}

const subscribe = () => () => {};

function useHydratedReducedMotion() {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  return !!useReducedMotion() && hydrated;
}

function defaultPresets(today: Date): DateReelPreset[] {
  const base = startOfDay(today);
  const monday = new Date(base);
  const day = monday.getDay();
  monday.setDate(monday.getDate() + ((8 - day) % 7 || 7));
  return [
    { label: "This evening", value: new Date(base.getFullYear(), base.getMonth(), base.getDate(), 18, 0) },
    { label: "Tomorrow", value: new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1, 9, 0) },
    { label: "Monday", value: new Date(monday.getFullYear(), monday.getMonth(), monday.getDate(), 9, 0) },
  ];
}

interface ReelProps {
  reelKey: ReelKey;
  label: string;
  options: ReelOption[];
  targetIndex: number;
  cyclic: boolean;
  valueText: string;
  active: boolean;
  reduced: boolean;
  paused: boolean;
  speed: number;
  startIntro: boolean;
  introDelay: number;
  suspended: boolean;
  onSettle: (key: ReelKey, value: number) => number;
  onFocusReel: (key: ReelKey) => void;
  onMoveFocus: (key: ReelKey, direction: -1 | 1) => void;
  register: (key: ReelKey, node: HTMLDivElement | null) => void;
}

/**
 * One drum. React renders eleven recycled rows a single time; the animation loop only rewrites their text,
 * transforms, and opacity, so a century of years costs the same as five minutes.
 */
function Reel({
  reelKey,
  label,
  options,
  targetIndex,
  cyclic,
  valueText,
  active,
  reduced,
  paused,
  speed,
  startIntro,
  introDelay,
  suspended,
  onSettle,
  onFocusReel,
  onMoveFocus,
  register,
}: ReelProps) {
  const reelRef = useRef<HTMLDivElement>(null);
  const sizerRef = useRef<HTMLDivElement>(null);
  const drumRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const position = useRef(targetIndex);
  const velocity = useRef(0);
  const target = useRef(targetIndex);
  const raf = useRef<number | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const lastFrame = useRef(0);
  const drag = useRef<{ pointer: number; startY: number; startPosition: number; samples: { t: number; y: number }[] } | null>(null);
  const wheelTimer = useRef<number | undefined>(undefined);
  const typeahead = useRef({ value: "", timer: 0 });
  const optionsRef = useRef(options);
  const targetIndexRef = useRef(targetIndex);
  const reducedRef = useRef(reduced);
  const pausedRef = useRef(paused);
  const suspendedRef = useRef(suspended);
  const speedRef = useRef(speed);
  const cyclicRef = useRef(cyclic);
  const settleRef = useRef(onSettle);
  const introDone = useRef(false);
  const firstTarget = useRef(true);
  const rowHeightCache = useRef(42);
  const [shownIndex, setShownIndex] = useState(targetIndex);

  optionsRef.current = options;
  targetIndexRef.current = targetIndex;
  reducedRef.current = reduced;
  pausedRef.current = paused;
  suspendedRef.current = suspended;
  speedRef.current = speed;
  cyclicRef.current = cyclic;
  settleRef.current = onSettle;

  const rowHeight = useCallback(() => {
    return rowHeightCache.current || 42;
  }, []);

  const optionAt = useCallback((index: number): ReelOption | undefined => {
    const list = optionsRef.current;
    if (!list.length) return undefined;
    if (cyclicRef.current) return list[((index % list.length) + list.length) % list.length];
    return list[index];
  }, []);

  const writeFrame = useCallback(() => {
    const drum = drumRef.current;
    const lens = windowRef.current;
    if (!drum || !lens) return;
    const row = rowHeight();
    const radius = row * ROW_FACTOR;
    const base = Math.round(position.current);
    const flat = reducedRef.current || pausedRef.current;
    for (let slot = 0; slot < VISIBLE; slot += 1) {
      const offset = slot - HALF_VISIBLE;
      const itemIndex = base + offset;
      const option = optionAt(itemIndex);
      const drumNode = drum.children[slot] as HTMLElement | undefined;
      const lensNode = lens.children[slot] as HTMLElement | undefined;
      if (!drumNode || !lensNode) continue;
      if (!option) {
        drumNode.style.visibility = "hidden";
        lensNode.style.visibility = "hidden";
        continue;
      }
      drumNode.style.visibility = "visible";
      lensNode.style.visibility = "visible";
      const delta = itemIndex - position.current;
      let transform: string;
      let opacity: number;
      if (flat) {
        transform = `translate3d(0, ${(delta * row).toFixed(2)}px, 0)`;
        opacity = Math.max(0, 1 - Math.abs(delta) * 0.19);
      } else {
        const angle = delta * ROW_ANGLE;
        const y = Math.sin(angle) * radius;
        const z = (Math.cos(angle) - 1) * radius;
        transform = `translate3d(0, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateX(${(-angle).toFixed(4)}rad)`;
        opacity = Math.max(0.03, Math.cos(angle));
      }
      if (drumNode.style.transform !== transform) drumNode.style.transform = transform;
      if (lensNode.style.transform !== transform) lensNode.style.transform = transform;
      drumNode.style.opacity = String(opacity);
      lensNode.style.opacity = String(opacity);
      if (drumNode.textContent !== option.label) drumNode.textContent = option.label;
      if (lensNode.textContent !== option.label) lensNode.textContent = option.label;
      const off = option.off ? "" : undefined;
      const today = option.today ? "" : undefined;
      const current = itemIndex === base ? "" : undefined;
      if (drumNode.dataset.off !== off) { if (off) drumNode.dataset.off = ""; else delete drumNode.dataset.off; }
      if (lensNode.dataset.off !== off) { if (off) lensNode.dataset.off = ""; else delete lensNode.dataset.off; }
      if (drumNode.dataset.today !== today) { if (today) drumNode.dataset.today = ""; else delete drumNode.dataset.today; }
      if (lensNode.dataset.today !== today) { if (today) lensNode.dataset.today = ""; else delete lensNode.dataset.today; }
      if (lensNode.dataset.current !== current) { if (current) lensNode.dataset.current = ""; else delete lensNode.dataset.current; }
    }
  }, [optionAt, rowHeight]);

  const stop = useCallback(() => {
    if (raf.current !== null) {
      cancelAnimationFrame(raf.current);
      raf.current = null;
    }
    if (timer.current !== undefined) {
      window.clearTimeout(timer.current);
      timer.current = undefined;
    }
  }, []);

  const settle = useCallback((destination: number) => {
    // Rebase a completed turn without animating back through the entire list.
    const length = optionsRef.current.length;
    const index = cyclicRef.current && length ? ((destination % length) + length) % length : destination;
    if (index !== destination) {
      position.current = index;
      target.current = index;
    }
    const option = optionAt(index);
    if (!option) return;
    const accepted = settleRef.current(reelKey, option.value);
    const acceptedIndex = optionsRef.current.findIndex((entry) => entry.value === accepted);
    setShownIndex(index);
    if (acceptedIndex >= 0 && acceptedIndex !== index) {
      target.current = acceptedIndex;
      if (reducedRef.current || pausedRef.current) {
        position.current = acceptedIndex;
        writeFrame();
        setShownIndex(acceptedIndex);
      } else {
        velocity.current = 0;
        run();
      }
    }
    // `run` is a hoisted function declaration below; calling it here keeps the settle path allocation free.
  }, [optionAt, reelKey, writeFrame]);

  function run() {
    if (raf.current !== null) return;
    lastFrame.current = performance.now();
    const frame = (now: number) => {
      raf.current = null;
      if (suspendedRef.current) return;
      const dt = clamp((now - lastFrame.current) / 1000, 0.001, 0.032);
      lastFrame.current = now;
      const stiffness = 120 * speedRef.current * speedRef.current;
      const damping = 2 * Math.sqrt(stiffness) * 1.04;
      velocity.current += (-stiffness * (position.current - target.current) - damping * velocity.current) * dt;
      position.current += velocity.current * dt;
      writeFrame();
      if (Math.abs(velocity.current) < 0.02 && Math.abs(position.current - target.current) < 0.0015) {
        position.current = target.current;
        velocity.current = 0;
        writeFrame();
        settle(target.current);
        return;
      }
      raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
  }

  const animateTo = useCallback((next: number, delay = 0) => {
    stop();
    let destination = next;
    if (cyclicRef.current && optionsRef.current.length) {
      const length = optionsRef.current.length;
      // Pick the nearest whole turn of the requested option, never a fractional row.
      destination = next + Math.round((position.current - next) / length) * length;
    }
    target.current = destination;
    if (reducedRef.current || pausedRef.current) {
      position.current = destination;
      velocity.current = 0;
      writeFrame();
      settle(destination);
      return;
    }
    const start = () => run();
    if (delay > 0) timer.current = window.setTimeout(start, delay);
    else start();
  }, [settle, stop, writeFrame]);

  useLayoutEffect(() => {
    writeFrame();
  }, [options, writeFrame]);

  useLayoutEffect(() => {
    const sizer = sizerRef.current;
    if (!sizer) return;
    const measure = () => {
      const height = sizer.getBoundingClientRect().height || sizer.offsetHeight;
      if (height > 0) {
        rowHeightCache.current = height;
        writeFrame();
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(sizer);
    return () => observer.disconnect();
  }, [writeFrame]);

  // A parent can retarget a reel at any time; the spring keeps its current velocity instead of restarting.
  useEffect(() => {
    if (firstTarget.current) {
      firstTarget.current = false;
      position.current = targetIndex;
      writeFrame();
      return;
    }
    animateTo(targetIndex);
  }, [targetIndex, animateTo, writeFrame]);

  useEffect(() => {
    if (!startIntro || introDone.current) return;
    introDone.current = true;
    if (reducedRef.current || pausedRef.current) {
      position.current = targetIndexRef.current;
      writeFrame();
      return;
    }
    position.current = targetIndexRef.current - (5 + HALF_VISIBLE);
    writeFrame();
    animateTo(targetIndexRef.current, introDelay);
  }, [startIntro, introDelay, animateTo, writeFrame]);

  // Resuming after the tab or viewport hid the picker continues the same spring where it stopped.
  useEffect(() => {
    if (!suspended && raf.current === null && Math.abs(position.current - target.current) > 0.002) {
      if (!reducedRef.current && !pausedRef.current) run();
    }
  }, [suspended]);

  useEffect(() => {
    const node = reelRef.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      stop();
      const raw = position.current + event.deltaY / rowHeight() * 0.68;
      position.current = cyclicRef.current ? raw : raw < 0 ? rubber(raw, rowHeight() * 1.6) : raw > optionsRef.current.length - 1 ? optionsRef.current.length - 1 + rubber(raw - (optionsRef.current.length - 1), rowHeight() * 1.6) : raw;
      writeFrame();
      window.clearTimeout(wheelTimer.current);
      wheelTimer.current = window.setTimeout(() => {
        const max = optionsRef.current.length - 1;
        const next = Math.round(position.current);
        animateTo(cyclicRef.current ? next : clamp(next, 0, max));
      }, 190);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      node.removeEventListener("wheel", onWheel);
      window.clearTimeout(wheelTimer.current);
    };
  }, [animateTo, rowHeight, stop, writeFrame]);

  useEffect(() => () => {
    stop();
    window.clearTimeout(typeahead.current.timer);
  }, [stop]);

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    reelRef.current?.focus({ preventScroll: true });
    stop();
    drag.current = {
      pointer: event.pointerId,
      startY: event.clientY,
      startPosition: position.current,
      samples: [{ t: event.timeStamp, y: event.clientY }],
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    reelRef.current?.setAttribute("data-dragging", "");
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    const row = rowHeight();
    const raw = state.startPosition - (event.clientY - state.startY) / row;
    const max = optionsRef.current.length - 1;
    position.current = cyclicRef.current ? raw : raw < 0 ? rubber(raw, row * 1.6) : raw > max ? max + rubber(raw - max, row * 1.6) : raw;
    state.samples.push({ t: event.timeStamp, y: event.clientY });
    if (state.samples.length > 10) state.samples.shift();
    writeFrame();
  }

  function releasePointer(event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    drag.current = null;
    reelRef.current?.removeAttribute("data-dragging");
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture?.(event.pointerId);
    const samples = state.samples;
    const first = samples[0];
    const last = samples[samples.length - 1];
    const seconds = first && last ? (last.t - first.t) / 1000 : 0;
    let measured = first && last && seconds > 0.008 && event.timeStamp - last.t < 70 ? -(last.y - first.y) / seconds / rowHeight() : 0;
    if (cancelled) measured = 0;
    const max = optionsRef.current.length - 1;
    let next = Math.round(position.current + measured * 0.08);
    if (Math.abs(measured) > 2.6) {
      const direction = measured > 0 ? 1 : -1;
      if ((next - Math.round(state.startPosition)) * direction < 1) next = Math.round(state.startPosition) + direction;
    }
    next = cyclicRef.current ? next : clamp(next, 0, max);
    animateTo(next);
  }

  function moveTo(index: number) {
    const max = optionsRef.current.length - 1;
    animateTo(clamp(index, 0, max));
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    let handled = true;
    switch (event.key) {
      case "ArrowUp":
        moveTo(Math.round(position.current) - 1);
        break;
      case "ArrowDown":
        moveTo(Math.round(position.current) + 1);
        break;
      case "PageUp":
        moveTo(Math.round(position.current) - 5);
        break;
      case "PageDown":
        moveTo(Math.round(position.current) + 5);
        break;
      case "Home":
        moveTo(0);
        break;
      case "End":
        moveTo(optionsRef.current.length - 1);
        break;
      case "ArrowLeft":
        onMoveFocus(reelKey, -1);
        break;
      case "ArrowRight":
        onMoveFocus(reelKey, 1);
        break;
      default:
        handled = false;
    }
    if (handled) {
      event.preventDefault();
      return;
    }
    // Typing is a fast path on a long reel: "4" reaches 4 o'clock, "ma" reaches March, "p" reaches PM.
    if (event.key.length === 1 && /[a-z0-9]/i.test(event.key)) {
      typeahead.current.value = `${typeahead.current.value}${event.key}`.toLowerCase();
      window.clearTimeout(typeahead.current.timer);
      typeahead.current.timer = window.setTimeout(() => { typeahead.current.value = ""; }, 700);
      const match = optionsRef.current.findIndex((option) => option.label.toLowerCase().startsWith(typeahead.current.value));
      if (match >= 0) {
        event.preventDefault();
        moveTo(match);
      }
    }
  }

  const initialAt = (slot: number) => {
    const raw = targetIndex + slot - HALF_VISIBLE;
    return optionAt(raw)?.label ?? "";
  };

  return (
    <div
      ref={(node) => {
        reelRef.current = node;
        register(reelKey, node);
      }}
      className={styles.reel}
      role="spinbutton"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.max(0, options.length - 1)}
      aria-valuenow={shownIndex}
      aria-valuetext={valueText}
      tabIndex={0}
      data-active={active || undefined}
      onFocus={() => onFocusReel(reelKey)}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(event) => releasePointer(event, false)}
      onPointerCancel={(event) => releasePointer(event, true)}
      onLostPointerCapture={(event) => releasePointer(event, true)}
    >
      <span ref={sizerRef} className={styles.sizer} aria-hidden="true">
        {options.map((option) => <span key={`${option.value}-${option.label}`}>{option.label}</span>)}
      </span>
      <span ref={drumRef} className={styles.drum} aria-hidden="true">
        {Array.from({ length: VISIBLE }, (_, slot) => <span className={styles.item} key={slot}>{initialAt(slot)}</span>)}
      </span>
      <span ref={windowRef} className={styles.window} aria-hidden="true">
        {Array.from({ length: VISIBLE }, (_, slot) => <span className={styles.lensItem} key={slot}>{initialAt(slot)}</span>)}
      </span>
    </div>
  );
}

type ConfirmState = "idle" | "pending" | "success" | "error";

export const DateReel = React.forwardRef<HTMLDivElement, DateReelProps>(function DateReel(
  {
    mode = "datetime",
    value,
    defaultValue,
    onChange,
    today: todayProp,
    minDate: minDateProp,
    maxDate: maxDateProp,
    minuteStep = 5,
    hourCycle = 12,
    locale = "en-US",
    presets,
    title,
    onConfirm,
    labels: labelOverrides,
    intro = true,
    speed = 1,
    paused = false,
    accent,
    label = "Date and time",
    className,
    style,
  }: DateReelProps,
  ref: Ref<HTMLDivElement>,
) {
  const reduced = useHydratedReducedMotion();
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);

  const labels: DateReelLabels = { ...DEFAULT_LABELS, ...labelOverrides };
  const firstValue = value ?? defaultValue ?? DEFAULT_VALUE;
  const today = startOfDay(todayProp ?? firstValue);
  const minDefault = mode === "date"
    ? new Date(today.getFullYear() - 100, today.getMonth(), today.getDate())
    : daysBefore(today, 30);
  const maxDefault = mode === "date"
    ? new Date(today.getFullYear() + 10, today.getMonth(), today.getDate())
    : new Date(today.getFullYear() + 1, today.getMonth(), today.getDate());
  const rawMin = minDateProp ?? minDefault;
  const rawMax = maxDateProp ?? maxDefault;
  const minDate = startOfDay(new Date(Math.min(rawMin.getTime(), rawMax.getTime())));
  const maxDate = startOfDay(new Date(Math.max(rawMin.getTime(), rawMax.getTime())));

  const normalize = useCallback((input: Parts): Parts => {
    let year = clamp(input.year, minDate.getFullYear(), maxDate.getFullYear());
    let month = clamp(input.month, 0, 11);
    if (year === minDate.getFullYear()) month = Math.max(month, minDate.getMonth());
    if (year === maxDate.getFullYear()) month = Math.min(month, maxDate.getMonth());
    let day = clamp(input.day, 1, daysInMonth(year, month));
    let hour = mode === "date" ? 0 : clamp(input.hour, 0, 23);
    let minute = mode === "date" ? 0 : clamp(Math.round(input.minute / minuteStep) * minuteStep, 0, 59);
    if (minute === 60) minute = 59;
    const stamp = new Date(year, month, day);
    if (stamp < minDate) {
      year = minDate.getFullYear();
      month = minDate.getMonth();
      day = minDate.getDate();
    } else if (stamp > maxDate) {
      year = maxDate.getFullYear();
      month = maxDate.getMonth();
      day = maxDate.getDate();
    }
    day = Math.min(day, daysInMonth(year, month));
    if (mode !== "time" && mode !== "date") {
      const minSame = year === minDate.getFullYear() && month === minDate.getMonth() && day === minDate.getDate();
      const maxSame = year === maxDate.getFullYear() && month === maxDate.getMonth() && day === maxDate.getDate();
      if (minSame && hour * 60 + minute < rawMin.getHours() * 60 + rawMin.getMinutes()) {
        hour = rawMin.getHours();
        minute = Math.ceil(rawMin.getMinutes() / minuteStep) * minuteStep;
        if (minute >= 60) { hour = Math.min(23, hour + 1); minute = 0; }
      }
      if (maxSame && hour * 60 + minute > rawMax.getHours() * 60 + rawMax.getMinutes()) {
        hour = rawMax.getHours();
        minute = Math.floor(rawMax.getMinutes() / minuteStep) * minuteStep;
      }
    }
    return { year, month, day, hour, minute };
  }, [maxDate, minDate, minuteStep, mode, rawMax, rawMin]);

  const [parts, setParts] = useState<Parts>(() => normalize(partsOf(firstValue)));
  const partsRef = useRef(parts);
  partsRef.current = parts;
  const interacted = useRef(false);
  const lastEmitted = useRef<number | null>(null);
  const reportTimer = useRef<number | undefined>(undefined);
  const spinTimers = useRef<number[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const [focusedReel, setFocusedReel] = useState<ReelKey | null>(null);
  const [dragging, setDragging] = useState(false);
  const [introStarted, setIntroStarted] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmState>("idle");
  const [inView, setInView] = useState(true);
  const [visible, setVisible] = useState(true);
  const reelRefs = useRef(new Map<ReelKey, HTMLDivElement>());
  const [confirmMessage, setConfirmMessage] = useState("");

  const partsToDate = useCallback((next: Parts) => new Date(next.year, next.month, next.day, next.hour, next.minute), []);

  const weekDay = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const monthShort = new Intl.DateTimeFormat(locale, { month: "short" });
  const monthLong = new Intl.DateTimeFormat(locale, { month: "long" });
  const fullDate = new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const timeFormatter = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", hour12: hourCycle === 12 });
  const periodFormatter = new Intl.DateTimeFormat(locale, { hour: "numeric", hour12: true });

  const date = partsToDate(parts);
  const displayTime = timeFormatter.format(date);

  const scheduleReport = useCallback((next: Parts) => {
    if (!interacted.current) return;
    window.clearTimeout(reportTimer.current);
    reportTimer.current = window.setTimeout(() => {
      const moment = partsToDate(next);
      if (lastEmitted.current === moment.getTime()) return;
      lastEmitted.current = moment.getTime();
      onChange?.(moment);
      const dayDelta = Math.round((startOfDay(moment).getTime() - today.getTime()) / 86400000);
      const relative = mode === "time" ? displayTime : dayDelta === 0 ? labels.today : dayDelta === 1 ? labels.tomorrow : dayDelta === -1 ? labels.yesterday : dayDelta > 1 ? labels.inDays(dayDelta) : labels.daysAgo(-dayDelta);
      const spoken = mode === "date" ? `${relative}. ${fullDate.format(moment)}` : mode === "time" ? timeFormatter.format(moment) : `${relative}${labels.at}${timeFormatter.format(moment)}. ${fullDate.format(moment)}`;
      setAnnouncement(spoken);
    }, 170);
  }, [displayTime, fullDate, labels, mode, onChange, partsToDate, timeFormatter, today]);

  const commit = useCallback((input: Parts): Parts => {
    const next = normalize(input);
    if (!sameParts(next, partsRef.current)) {
      partsRef.current = next;
      setParts(next);
      scheduleReport(next);
    }
    return next;
  }, [normalize, scheduleReport]);

  const setPart = useCallback((key: ReelKey, domainValue: number): number => {
    const current = partsRef.current;
    const next = { ...current };
    switch (key) {
      case "year":
        next.year = domainValue;
        break;
      case "month":
        next.month = domainValue;
        break;
      case "day":
        next.day = domainValue;
        break;
      case "date": {
        const stamp = new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate() + domainValue);
        next.year = stamp.getFullYear();
        next.month = stamp.getMonth();
        next.day = stamp.getDate();
        break;
      }
      case "minute":
        next.minute = domainValue;
        break;
      case "hour":
        if (hourCycle === 12) next.hour = (domainValue % 12) + (current.hour >= 12 ? 12 : 0);
        else next.hour = domainValue;
        break;
      case "period":
        next.hour = (current.hour % 12) + (domainValue === 1 ? 12 : 0);
        break;
    }
    const accepted = commit(next);
    interacted.current = true;
    switch (key) {
      case "year": return accepted.year;
      case "month": return accepted.month;
      case "day": return accepted.day;
      case "date": return Math.round((startOfDay(new Date(accepted.year, accepted.month, accepted.day)).getTime() - startOfDay(minDate).getTime()) / 86400000);
      case "minute": return accepted.minute;
      case "hour": return hourCycle === 12 ? (accepted.hour % 12 === 0 ? 12 : accepted.hour % 12) : accepted.hour;
      case "period": return accepted.hour < 12 ? 0 : 1;
    }
  }, [commit, hourCycle]);

  // Controlled values turn every reel to the new moment without emitting a change back.
  const valueStamp = value?.getTime();
  useEffect(() => {
    if (!valueStamp) return;
    const next = normalize(partsOf(new Date(valueStamp)));
    if (!sameParts(next, partsRef.current)) {
      partsRef.current = next;
      setParts(next);
    }
  }, [valueStamp, normalize]);

  // Intro begins the first time the picker is meaningfully on screen.
  useEffect(() => {
    if (!intro || reduced || paused || introStarted) return;
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setIntroStarted(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setIntroStarted(true);
        observer.disconnect();
      }
    }, { threshold: 0.25 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [intro, introStarted, paused, reduced]);

  // The animation loop sleeps with the tab and while the picker is off screen.
  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0];
      if (entry) setInView(entry.isIntersecting);
    }, { rootMargin: "80px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const update = () => setVisible(document.visibilityState !== "hidden");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  const suspended = !inView || !visible;

  useEffect(() => () => {
    window.clearTimeout(reportTimer.current);
    spinTimers.current.forEach((timer) => { window.clearTimeout(timer); });
  }, []);

  const optionSets = (() => {
    const years: ReelOption[] = [];
    for (let year = minDate.getFullYear(); year <= maxDate.getFullYear(); year += 1) years.push({ value: year, label: String(year) });
    const months: ReelOption[] = Array.from({ length: 12 }, (_, month) => ({
      value: month,
      label: monthLong.format(new Date(2020, month, 1)),
      off: (parts.year === minDate.getFullYear() && month < minDate.getMonth()) || (parts.year === maxDate.getFullYear() && month > maxDate.getMonth()),
    }));
    const days: ReelOption[] = Array.from({ length: 31 }, (_, index) => {
      const day = index + 1;
      const dim = daysInMonth(parts.year, parts.month);
      const stamp = new Date(parts.year, parts.month, day);
      return {
        value: day,
        label: stamp.getTime() === today.getTime() ? labels.today : String(day),
        off: day > dim || stamp < minDate || stamp > maxDate,
        today: stamp.getTime() === today.getTime(),
        a11y: `${weekDay.format(stamp)}, ${monthShort.format(stamp)} ${day}`,
      };
    });
    const dates: ReelOption[] = [];
    const firstDay = startOfDay(minDate);
    const lastDay = startOfDay(maxDate);
    for (let stamp = new Date(firstDay); stamp.getTime() <= lastDay.getTime(); stamp = new Date(stamp.getFullYear(), stamp.getMonth(), stamp.getDate() + 1)) {
      const delta = Math.round((stamp.getTime() - firstDay.getTime()) / 86400000);
      const relative = Math.round((stamp.getTime() - today.getTime()) / 86400000);
      const isSelected =
        stamp.getFullYear() === date.getFullYear() &&
        stamp.getMonth() === date.getMonth() &&
        stamp.getDate() === date.getDate();
      dates.push({
        value: delta,
        label: isSelected
          ? `${weekDay.format(stamp)}, ${monthShort.format(stamp)} ${stamp.getDate()}`
          : relative === 0 ? labels.today : relative === 1 ? labels.tomorrow : `${weekDay.format(stamp)}, ${monthShort.format(stamp)} ${stamp.getDate()}`,
        today: relative === 0,
        a11y: `${weekDay.format(stamp)}, ${monthLong.format(stamp)} ${stamp.getDate()}`,
      });
    }
    const hours: ReelOption[] = hourCycle === 12
      ? Array.from({ length: 12 }, (_, index) => ({ value: index + 1, label: String(index + 1) }))
      : Array.from({ length: 24 }, (_, index) => ({ value: index, label: pad(index) }));
    const minutes: ReelOption[] = Array.from({ length: Math.ceil(60 / minuteStep) }, (_, index) => {
      const minute = index * minuteStep;
      return { value: minute, label: pad(minute) };
    });
    const periods: ReelOption[] = Array.from({ length: 2 }, (_, index) => ({
      value: index,
      label: periodFormatter.format(new Date(2020, 0, 1, index === 0 ? 9 : 21)).replace(/\d+/g, "").trim(),
    }));
    return { dates, years, months, days, hours, minutes, periods };
  })();

  const hourIndex = hourCycle === 12 ? (parts.hour % 12 === 0 ? 11 : (parts.hour % 12) - 1) : parts.hour;
  const minuteIndex = Math.round(parts.minute / minuteStep);
  const yearIndex = parts.year - minDate.getFullYear();
  const dateIndex = Math.round((startOfDay(new Date(parts.year, parts.month, parts.day)).getTime() - startOfDay(minDate).getTime()) / 86400000);
  const periodIndex = parts.hour < 12 ? 0 : 1;

  const dayText = `${weekDay.format(date)}, ${monthShort.format(date)} ${date.getDate()}`;
  const hourText = timeFormatter.formatToParts(date).find((part) => part.type === "hour")?.value ?? String(parts.hour);
  const minuteText = pad(parts.minute);
  const periodText = timeFormatter.formatToParts(date).find((part) => part.type === "dayPeriod")?.value ?? (periodIndex === 0 ? "AM" : "PM");

  const visibleReels: { key: ReelKey; label: string; options: ReelOption[]; index: number; cyclic: boolean; valueText: string; introDelay: number }[] = [];
  if (mode === "date") {
    visibleReels.push({ key: "month", label: labels.month, options: optionSets.months, index: parts.month, cyclic: true, valueText: monthLong.format(date), introDelay: 0 });
    visibleReels.push({ key: "day", label: labels.day, options: optionSets.days, index: parts.day - 1, cyclic: false, valueText: dayText, introDelay: 55 });
    visibleReels.push({ key: "year", label: labels.year, options: optionSets.years, index: yearIndex, cyclic: false, valueText: String(parts.year), introDelay: 110 });
  }
  if (mode === "datetime") {
    visibleReels.push({ key: "date", label: labels.date, options: optionSets.dates, index: dateIndex, cyclic: false, valueText: fullDate.format(date), introDelay: 0 });
  }
  if (mode !== "date") {
    visibleReels.push({ key: "hour", label: labels.hour, options: optionSets.hours, index: hourIndex, cyclic: true, valueText: hourText, introDelay: mode === "time" ? 0 : 55 });
    visibleReels.push({ key: "minute", label: labels.minute, options: optionSets.minutes, index: minuteIndex, cyclic: true, valueText: minuteText, introDelay: mode === "time" ? 55 : 110 });
    if (hourCycle === 12) visibleReels.push({ key: "period", label: labels.period, options: optionSets.periods, index: periodIndex, cyclic: false, valueText: periodText, introDelay: mode === "time" ? 110 : 165 });
  }

  const presetList = presets === false ? [] : (presets ?? defaultPresets(today)).map((preset) => {
    const raw = typeof preset.value === "function" ? preset.value(today) : preset.value;
    const stamp = clamp(raw.getTime(), new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate(), mode === "date" ? 0 : 0).getTime(), new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate(), 23, 59).getTime());
    return { label: preset.label, date: new Date(stamp) };
  });

  const applyMoment = useCallback((moment: Date, stagger: boolean) => {
    const next = normalize(partsOf(moment));
    interacted.current = true;
    spinTimers.current.forEach((timer) => { window.clearTimeout(timer); });
    spinTimers.current = [];
    if (!stagger || reduced || paused) {
      committedFromPreset(next);
      return;
    }
    const order: ReelKey[] = visibleReels.map((reel) => reel.key);
    order.forEach((key, index) => {
      const timer = window.setTimeout(() => {
        const current = partsRef.current;
        const step = { ...current };
        if (key === "year") step.year = next.year;
        else if (key === "month") step.month = next.month;
        else if (key === "day") step.day = next.day;
        else if (key === "date") { step.year = next.year; step.month = next.month; step.day = next.day; }
        else if (key === "hour") step.hour = next.hour;
        else if (key === "minute") step.minute = next.minute;
        else if (key === "period") step.hour = (current.hour % 12) + (next.hour >= 12 ? 12 : 0);
        const accepted = commit(step);
        if (key === "hour" && hourCycle === 12) {
          const wantedPeriod = next.hour >= 12 ? 1 : 0;
          const acceptedPeriod = accepted.hour < 12 ? 0 : 1;
          if (acceptedPeriod !== wantedPeriod) setPart("period", wantedPeriod);
        }
      }, index * 58);
      spinTimers.current.push(timer);
    });
    // The summary follows the target right away, while the reels visibly catch up in sequence.
    const finalTimer = window.setTimeout(() => committedFromPreset(next), order.length * 58 + 40);
    spinTimers.current.push(finalTimer);
  }, [commit, hourCycle, normalize, paused, reduced, setPart, visibleReels]);

  function committedFromPreset(next: Parts) {
    const accepted = normalize(next);
    partsRef.current = accepted;
    setParts(accepted);
    scheduleReport(accepted);
  }

  const navigateReels = useCallback((key: ReelKey, direction: -1 | 1) => {
    const order = visibleReels.map((reel) => reel.key);
    const at = order.indexOf(key);
    const next = order[clamp(at + direction, 0, order.length - 1)];
    if (next) reelRefs.current.get(next)?.focus({ preventScroll: true });
  }, [visibleReels]);

  const dayDelta = Math.round((startOfDay(date).getTime() - today.getTime()) / 86400000);
  const relative = mode === "time" ? displayTime : dayDelta === 0 ? labels.today : dayDelta === 1 ? labels.tomorrow : dayDelta === -1 ? labels.yesterday : dayDelta > 1 ? labels.inDays(dayDelta) : labels.daysAgo(-dayDelta);
  const headline = mode === "date" ? relative : mode === "time" ? displayTime : `${relative}${labels.at}${displayTime}`;
  const detail = fullDate.format(date);

  const handleConfirm = async () => {
    if (confirmState === "pending" || !onConfirm) return;
    setConfirmMessage("");
    setConfirmState("pending");
    try {
      await onConfirm(partsToDate(partsRef.current));
      setConfirmState("success");
      setConfirmMessage(labels.confirmed);
    } catch {
      setConfirmState("error");
      setConfirmMessage(`${labels.retry}.`);
    }
  };

  return (
    <div
      ref={rootRef}
      className={[styles.root, className].filter(Boolean).join(" ")}
      role="group"
      aria-label={label}
      data-mode={mode}
      data-dragging={dragging || undefined}
      data-reduced={reduced || undefined}
      data-intro={intro && !reduced && !paused && !introStarted ? "" : undefined}
      style={{ ...style, "--dr-accent": accent } as CSSProperties}
    >
      <div className={styles.body}>
        <header className={styles.header}>
          {title && <h3 className={styles.title}>{title}</h3>}
          <p className={styles.summary} aria-hidden="true">
            <span className={styles.headline}>{headline}</span>
            <span className={styles.detail}>{detail}</span>
          </p>
        </header>
        <div className={styles.stage}>
          <span className={styles.lens} aria-hidden="true" />
          <div className={styles.reels}>
            {visibleReels.map((reel) => (
              <Reel
                key={reel.key}
                reelKey={reel.key}
                label={reel.label}
                options={reel.options}
                targetIndex={reel.index}
                cyclic={reel.cyclic}
                valueText={reel.valueText}
                active={focusedReel === reel.key}
                reduced={reduced}
                paused={paused}
                speed={speed > 0 ? speed : 1}
                startIntro={introStarted}
                introDelay={reel.introDelay}
                suspended={suspended}
                onSettle={setPart}
                onFocusReel={setFocusedReel}
                onMoveFocus={navigateReels}
                register={(key, node) => {
                  if (node) reelRefs.current.set(key, node);
                  else reelRefs.current.delete(key);
                }}
              />
            ))}
          </div>
          <span
            className={styles.dragCapture}
            onPointerDown={() => setDragging(true)}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
            aria-hidden="true"
          />
        </div>
        {(presetList.length > 0 || onConfirm) && (
          <footer className={styles.footer}>
            {presetList.length > 0 && (
              <div className={styles.presets} role="group" aria-label={labels.presets}>
                {presetList.map((preset) => {
                  const pressed = sameMinute(preset.date, date);
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      className={styles.preset}
                      aria-pressed={pressed}
                      onClick={() => applyMoment(preset.date, true)}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            )}
            {onConfirm && (
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.confirm}
                  data-state={confirmState}
                  aria-busy={confirmState === "pending" || undefined}
                  onClick={() => void handleConfirm()}
                >
                  {confirmState === "pending" ? <LoaderCircle className={styles.spinner} size={16} strokeWidth={1.75} aria-hidden="true" /> : confirmState === "success" ? <Check size={16} strokeWidth={2} aria-hidden="true" /> : null}
                  <span>{confirmState === "pending" ? labels.confirming : confirmState === "success" ? labels.confirmed : confirmState === "error" ? labels.retry : labels.confirm}</span>
                </button>
              </div>
            )}
          </footer>
        )}
      </div>
      <span className={styles.srOnly} role="status" aria-live="polite">{confirmMessage || announcement}</span>
      <span className={styles.srOnly} id={`${uid}-hint`}>Use the arrow keys to turn a reel, Page Up and Page Down for larger steps, and Home or End for the first or last entry.</span>
    </div>
  );
});

export default DateReel;
