"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import type { AnimationPlaybackControls, Variants } from "motion/react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
} from "lucide-react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./booking-pill.module.css";

export type BookingStep = "start" | "party" | "date" | "time" | "confirm" | "done";

export interface Booking {
  date: string;
  time: string;
  partySize: number;
}

export interface BookingPillProps {
  /** Venue name printed on the ticket. */
  venue: string;
  /** Second ticket line, such as the address. */
  venueDetail?: string;
  /** First day on the strip, as an ISO date. */
  startDate: string;
  /** Days shown on the strip. */
  days?: number;
  /** Seating times as "HH:MM", in order. */
  times?: string[];
  /** Whether a time is free. Everything is free by default. */
  isAvailable?: (date: string, time: string, partySize: number) => boolean;
  /** Preselected when free, otherwise the nearest free time. */
  preferredTime?: string;
  minPartySize?: number;
  maxPartySize?: number;
  defaultPartySize?: number;
  /** Day selected when the date step opens. Defaults to the first available date. */
  defaultSelectedIndex?: number;
  onConfirm?: (booking: Booking) => void;
  onStepChange?: (step: BookingStep) => void;
  hourCycle?: 12 | 24;
  /** Locale used for month, weekday, and date labels. */
  locale?: string;
  label?: string;
  className?: string;
}

const CELL = 46;
const DEFAULT_TIMES = Array.from({ length: 12 }, (_, index) => {
  const minutes = 17 * 60 + index * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});
const STEP_ANNOUNCEMENTS: Record<BookingStep, string> = {
  start: "Book a table.",
  party: "Choose your party size.",
  date: "Choose a date.",
  time: "Choose a time.",
  confirm: "Review your booking.",
  done: "Booked.",
};

const enterEase = [...motionTokens.ease.enter] as [number, number, number, number];
const exitEase = [...motionTokens.ease.exit] as [number, number, number, number];

function parseIso(value: string): Date {
  const [year, month, day] = value.split("-").map((part) => Number(part));
  const parsed = new Date(year, (month ?? 1) - 1, day ?? 1);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function toIso(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function dayLabel(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { weekday: "short" }).format(date);
}

function longDate(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function shortDate(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" }).format(date);
}

function monthLabel(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(date);
}

function dateHeading(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

function timeLabel(value: string, cycle: 12 | 24): string {
  const [hoursText, minutes] = value.split(":");
  const hours = Number(hoursText);
  if (cycle === 24 || Number.isNaN(hours)) return value;
  const suffix = hours >= 12 ? "PM" : "AM";
  const display = hours % 12 === 0 ? 12 : hours % 12;
  return `${display}:${minutes} ${suffix}`;
}

function timeValue(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function nearestTime(times: string[], preferred: string): string | null {
  if (!times.length) return null;
  if (times.includes(preferred)) return preferred;
  const target = timeValue(preferred);
  return [...times].sort((a, b) => Math.abs(timeValue(a) - target) - Math.abs(timeValue(b) - target))[0] ?? null;
}

/** Direction-aware slide: forward arrives from the right, back arrives from the left. */
const faceVariants: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction * 24,
    filter: `blur(${motionTokens.blur.subtle}px)`,
  }),
  center: {
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
    transition: {
      x: motionTokens.spring.morph,
      opacity: { duration: motionTokens.duration.fast, delay: motionTokens.stagger.item, ease: enterEase },
      filter: { duration: motionTokens.duration.fast, delay: motionTokens.stagger.item },
    },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction * -14,
    filter: `blur(${motionTokens.blur.subtle}px)`,
    pointerEvents: "none" as const,
    transition: { duration: motionTokens.duration.exit, ease: exitEase },
  }),
};

const reducedFace: Variants = {
  enter: { opacity: 0, x: 0, filter: "blur(0px)" },
  center: { opacity: 1, x: 0, filter: "blur(0px)", transition: { duration: motionTokens.duration.instant } },
  exit: { opacity: 0, x: 0, transition: { duration: motionTokens.duration.instant } },
};

function RoundButton({
  label,
  onClick,
  children,
  subtle = false,
  disabled,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  subtle?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={styles.round}
      data-subtle={subtle || undefined}
      aria-label={label}
      aria-disabled={disabled || undefined}
      onClick={() => {
        if (!disabled) onClick();
      }}
    >
      {children}
    </button>
  );
}

function RollingNumber({ value, direction }: { value: number; direction: number }) {
  return (
    <span className={styles.roll}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={value}
          className={styles.rollDigit}
          initial={{ y: direction > 0 ? 11 : -11, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: direction > 0 ? -11 : 11, opacity: 0 }}
          transition={{ duration: motionTokens.duration.fast, ease: enterEase }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export const BookingPill = forwardRef<HTMLDivElement, BookingPillProps>(
  function BookingPill(
    {
      venue,
      venueDetail,
      startDate,
      days = 14,
      times = DEFAULT_TIMES,
      isAvailable,
      preferredTime = "19:30",
      minPartySize = 1,
      maxPartySize = 8,
      defaultPartySize = 2,
      defaultSelectedIndex = 0,
      onConfirm,
      onStepChange,
      hourCycle = 12,
      locale = "en-US",
      label = "Book a table",
      className,
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const uid = useId();
    const rootRef = useRef<HTMLDivElement>(null);
    useImperativeHandle(ref, () => rootRef.current as HTMLDivElement);

    const baseDate = parseIso(startDate);
    const dayCount = Math.max(1, Math.floor(days));
    const safeMin = Math.max(1, Math.floor(minPartySize));
    const safeMax = Math.max(safeMin, Math.floor(maxPartySize));
    const initialParty = clamp(Math.floor(defaultPartySize), safeMin, safeMax);
    const initialSelectedIndex = clamp(Math.floor(defaultSelectedIndex), 0, dayCount - 1);

    const [step, setStep] = useState<BookingStep>("start");
    const [direction, setDirection] = useState(1);
    const [party, setParty] = useState(initialParty);
    const [partyDirection, setPartyDirection] = useState(1);
    const [selectedIndex, setSelectedIndex] = useState(initialSelectedIndex);
    const [selectedTime, setSelectedTime] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [announcement, setAnnouncement] = useState("");
    const [frameReady, setFrameReady] = useState(false);
    const pendingFocus = useRef(false);

    const dateList = Array.from({ length: dayCount }, (_, index) => addDays(baseDate, index));
    const selectedDate = dateList[selectedIndex] ?? baseDate;
    const selectedIso = toIso(selectedDate);

    const available = (date: string, time: string, count: number) =>
      isAvailable ? isAvailable(date, time, count) : true;
    const freeTimes = times.filter((time) => available(selectedIso, time, party));
    const dayHasOpening = (date: Date) =>
      times.some((time) => available(toIso(date), time, party));

    const setStepWithDirection = useCallback(
      (next: BookingStep, nextDirection: 1 | -1) => {
        pendingFocus.current = true;
        setDirection(nextDirection);
        setStep(next);
        setError("");
        setAnnouncement(STEP_ANNOUNCEMENTS[next]);
        onStepChange?.(next);
      },
      [onStepChange],
    );

    const pickTimeForStep = useCallback(() => {
      const free = times.filter((time) => available(selectedIso, time, party));
      setSelectedTime(nearestTime(free, preferredTime));
    }, [party, preferredTime, selectedIso, times]);

    const goForward = (next: BookingStep) => {
      if (next === "time") pickTimeForStep();
      setStepWithDirection(next, 1);
    };

    const goBack = () => {
      if (step === "party") setStepWithDirection("start", -1);
      else if (step === "date") setStepWithDirection("party", -1);
      else if (step === "time") {
        stripX.jump(-selectedIndex * CELL);
        setStepWithDirection("date", -1);
      }
      else if (step === "confirm") setStepWithDirection("time", -1);
      else if (step === "done") reset();
    };

    const reset = () => {
      setParty(initialParty);
      setSelectedIndex(initialSelectedIndex);
      setSelectedTime(null);
      stripX.jump(-initialSelectedIndex * CELL);
      setError("");
      setStepWithDirection("start", -1);
      setAnnouncement("Booking reset.");
    };

    useEffect(() => {
      if (!pendingFocus.current) return;
      pendingFocus.current = false;
      const frame = requestAnimationFrame(() => {
        const root = rootRef.current;
        if (!root) return;
        const selector =
          step === "party"
            ? 'button[aria-label="Fewer guests"]'
            : step === "date"
              ? '[role="slider"]'
              : step === "time"
                ? '[role="radio"][tabindex="0"]'
                : step === "confirm"
                  ? 'button[aria-label="Back"]'
                  : step === "done"
                    ? 'button[aria-label^="Booked"]'
                    : 'button[aria-label*="Book a table"]';
        root.querySelector<HTMLElement>(selector)?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }, [step]);

    /* Shape ----------------------------------------------------------------- */
    const frameWidth = useMotionValue<number | "auto">("auto");
    const frameHeight = useMotionValue<number | "auto">("auto");
    const shapeRadius = useMotionValue(26);
    const faceRef = useRef<HTMLDivElement>(null);
    const resize = useRef<AnimationPlaybackControls[]>([]);
    const measuredStep = useRef({ width: 0, height: 0, step: "" });

    const measure = useCallback(() => {
      const node = faceRef.current;
      if (!node) return;
      // The first face is absolutely positioned inside a collapsed frame; scrollWidth still knows the content width.
      const width = Math.ceil(Math.max(node.offsetWidth, node.scrollWidth));
      const height = Math.ceil(node.offsetHeight);
      if (!width || !height) return;
      if (
        measuredStep.current.width === width &&
        measuredStep.current.height === height &&
        measuredStep.current.step === step
      ) {
        return;
      }
      measuredStep.current = { width, height, step };
      resize.current.forEach((control) => {
        control.stop();
      });
      resize.current = [];
      const radius = step === "start" ? 26 : 30;
      if (reduced || !frameReady) {
        frameWidth.jump(width);
        frameHeight.jump(height);
        shapeRadius.jump(radius);
      } else {
        resize.current = [
          animate(frameWidth, width, motionTokens.spring.morph),
          animate(frameHeight, height, motionTokens.spring.morph),
          animate(shapeRadius, radius, { duration: motionTokens.duration.standard, ease: enterEase }),
        ];
      }
      setFrameReady(true);
    }, [frameHeight, frameReady, frameWidth, reduced, shapeRadius, step]);

    useLayoutEffect(() => {
      measure();
      const node = faceRef.current;
      if (!node || typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(measure);
      observer.observe(node);
      return () => observer.disconnect();
    }, [measure]);

    useEffect(
      () => () => {
        resize.current.forEach((control) => {
          control.stop();
        });
      },
      [],
    );

    /* Date strip ------------------------------------------------------------ */
    const stripX = useMotionValue(-initialSelectedIndex * CELL);
    const drag = useRef<{
      pointerId: number;
      startX: number;
      origin: number;
      lastX: number;
      lastTime: number;
      velocity: number;
      moved: number;
    } | null>(null);
    const stripGlide = useRef<AnimationPlaybackControls | null>(null);

    const glideTo = useCallback(
      (index: number, instant = false) => {
        const targetIndex = clamp(index, 0, dayCount - 1);
        setSelectedIndex(targetIndex);
        const target = -targetIndex * CELL;
        stripGlide.current?.stop();
        if (reduced || instant) {
          stripX.jump(target);
        } else {
          stripGlide.current = animate(stripX, target, motionTokens.spring.morph);
        }
      },
      [dayCount, reduced, stripX],
    );

    const datePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 || dayCount <= 1) return;
      try {
        event.currentTarget.setPointerCapture?.(event.pointerId);
      } catch {
        // Synthetic pointer events cannot capture; the strip still follows the moves it receives.
      }
      stripGlide.current?.stop();
      drag.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        origin: stripX.get(),
        lastX: event.clientX,
        lastTime: performance.now(),
        velocity: 0,
        moved: 0,
      };
    };

    const datePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
      const active = drag.current;
      if (!active) return;
      const dx = event.clientX - active.startX;
      active.moved = Math.max(active.moved, Math.abs(dx));
      const min = -(dayCount - 1) * CELL;
      let next = active.origin + dx;
      if (next > 0) next *= 0.36;
      else if (next < min) next = min + (next - min) * 0.36;
      stripX.set(next);
      const now = performance.now();
      const elapsed = Math.max(8, now - active.lastTime);
      active.velocity = ((event.clientX - active.lastX) / elapsed) * 1000;
      active.lastX = event.clientX;
      active.lastTime = now;
    };

    const datePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
      const active = drag.current;
      if (!active) return;
      drag.current = null;
      try {
        event.currentTarget.releasePointerCapture?.(event.pointerId);
      } catch {
        // The pointer may already be gone.
      }
      const hit = (event.target as HTMLElement).closest<HTMLElement>("[data-index]");
      const projected = stripX.get() + active.velocity * 0.22;
      const nextIndex =
        active.moved < 4 && hit
          ? clamp(Number(hit.dataset.index), 0, dayCount - 1)
          : clamp(Math.round(-projected / CELL), 0, dayCount - 1);
      glideTo(nextIndex, reduced || active.moved < 4);
    };

    const dateKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
      let next: number | null = null;
      if (event.key === "ArrowLeft") next = selectedIndex - 1;
      else if (event.key === "ArrowRight") next = selectedIndex + 1;
      else if (event.key === "PageUp") next = selectedIndex - 7;
      else if (event.key === "PageDown") next = selectedIndex + 7;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = dayCount - 1;
      else if (event.key === "Enter") {
        event.preventDefault();
        goForward("time");
        return;
      }
      if (next === null) return;
      event.preventDefault();
      glideTo(next);
    };

    /* Time grid ------------------------------------------------------------- */
    const moveTimeFocus = (event: ReactKeyboardEvent<HTMLDivElement>, delta: number | "first" | "last") => {
      if (!freeTimes.length) return;
      event.preventDefault();
      const current = selectedTime && freeTimes.includes(selectedTime)
        ? freeTimes.indexOf(selectedTime)
        : 0;
      const nextIndex =
        delta === "first"
          ? 0
          : delta === "last"
            ? freeTimes.length - 1
            : (current + delta + freeTimes.length) % freeTimes.length;
      const next = freeTimes[nextIndex];
      setSelectedTime(next);
      rootRef.current?.querySelector<HTMLElement>(`[data-time="${next}"]`)?.focus();
    };

    const timeKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowDown" || event.key === "ArrowRight") moveTimeFocus(event, 1);
      else if (event.key === "ArrowUp" || event.key === "ArrowLeft") moveTimeFocus(event, -1);
      else if (event.key === "Home") moveTimeFocus(event, "first");
      else if (event.key === "End") moveTimeFocus(event, "last");
      else if (event.key === "Enter" && selectedTime) {
        event.preventDefault();
        goForward("confirm");
      }
    };

    /* Confirm -------------------------------------------------------------- */
    const confirmBooking = async () => {
      if (!selectedTime || submitting) return;
      setSubmitting(true);
      setError("");
      try {
        const result = onConfirm?.({
          date: selectedIso,
          time: selectedTime,
          partySize: party,
        }) as unknown;
        if (result && typeof (result as Promise<unknown>).then === "function") {
          await result;
        }
        setStepWithDirection("done", 1);
        setAnnouncement(`Booked. ${shortDate(selectedDate, locale)}, ${timeLabel(selectedTime, hourCycle)}, ${party} ${party === 1 ? "guest" : "guests"}.`);
      } catch {
        setError("That table could not be booked. Try again or choose another time.");
      } finally {
        setSubmitting(false);
      }
    };

    useEffect(() => {
      if (step !== "done") return;
      const timer = setTimeout(() => {
        setParty(initialParty);
        setSelectedIndex(0);
        setSelectedTime(null);
        setStepWithDirection("start", -1);
        setAnnouncement("Booking reset.");
      }, 3200);
      return () => clearTimeout(timer);
    }, [initialParty, setStepWithDirection, step]);

    const rootKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.key !== "Escape" || step === "start") return;
      event.preventDefault();
      goBack();
    };

    const faceKey = step;
    const face = (() => {
      switch (step) {
        case "party":
          return (
            <div className={styles.partyFace}>
              <RoundButton label="Back to start" onClick={goBack} subtle>
                <ChevronLeft />
              </RoundButton>
              <div className={styles.stepper}>
                <RoundButton
                  label="Fewer guests"
                  onClick={() => {
                    setPartyDirection(-1);
                    setParty((value) => clamp(value - 1, safeMin, safeMax));
                  }}
                  disabled={party <= safeMin}
                >
                  <Minus />
                </RoundButton>
                <span className={styles.count} aria-live="polite">
                  <RollingNumber value={party} direction={partyDirection} />
                  <span className={styles.countWord}>{party === 1 ? "guest" : "guests"}</span>
                </span>
                <RoundButton
                  label="More guests"
                  onClick={() => {
                    setPartyDirection(1);
                    setParty((value) => clamp(value + 1, safeMin, safeMax));
                  }}
                  disabled={party >= safeMax}
                >
                  <Plus />
                </RoundButton>
              </div>
              <button
                type="button"
                className={styles.nextRound}
                aria-label="Next, choose a date"
                onClick={() => goForward("date")}
              >
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
          );
        case "date":
          return (
            <div className={styles.dateFace}>
              <div className={styles.bar}>
                <RoundButton label="Back" onClick={goBack} subtle>
                  <ChevronLeft />
                </RoundButton>
                <div className={styles.barTitle}>
                  <span>{dateHeading(selectedDate, locale)}</span>
                </div>
                <RoundButton label="Next" onClick={() => goForward("time")}>
                  <ChevronRight />
                </RoundButton>
              </div>
              <div
                className={styles.track}
                role="slider"
                tabIndex={0}
                aria-label={`Choose a date in ${monthLabel(selectedDate, locale)}`}
                aria-valuemin={0}
                aria-valuemax={dayCount - 1}
                aria-valuenow={selectedIndex}
                aria-valuetext={longDate(selectedDate, locale)}
                onKeyDown={dateKeyDown}
                onPointerDown={datePointerDown}
                onPointerMove={datePointerMove}
                onPointerUp={datePointerUp}
                onPointerCancel={datePointerUp}
              >
                <motion.div className={styles.strip} style={{ x: stripX }}>
                  {dateList.map((date, index) => (
                    <span
                      key={toIso(date)}
                      className={styles.cell}
                      data-index={index}
                      data-selected={index === selectedIndex || undefined}
                      data-closed={!dayHasOpening(date) || undefined}
                    >
                      <span className={styles.cellTop}>{dayLabel(date, locale)}</span>
                      <span className={styles.cellDay}>{date.getDate()}</span>
                    </span>
                  ))}
                </motion.div>
              </div>
            </div>
          );
        case "time":
          return (
            <div className={styles.timeFace}>
              <div className={styles.bar}>
                <RoundButton label="Back" onClick={goBack} subtle>
                  <ChevronLeft />
                </RoundButton>
                <div className={styles.barTitle}>
                  <span>{dateHeading(selectedDate, locale)}</span>
                  <span className={styles.barSub}>
                    {party} {party === 1 ? "guest" : "guests"} · {freeTimes.length} free
                  </span>
                </div>
                <span className={styles.barSpacer} />
              </div>
              {freeTimes.length ? (
                <div
                  className={styles.slots}
                  role="radiogroup"
                  aria-label="Available times"
                  onKeyDown={timeKeyDown}
                >
                  {times.map((time) => {
                    const free = freeTimes.includes(time);
                    return free ? (
                      <button
                        key={time}
                        type="button"
                        role="radio"
                        data-time={time}
                        className={styles.slot}
                        aria-checked={selectedTime === time}
                        tabIndex={selectedTime === time ? 0 : -1}
                        onClick={() => setSelectedTime(time)}
                      >
                        {timeLabel(time, hourCycle)}
                      </button>
                    ) : (
                      <span
                        key={time}
                        role="radio"
                        aria-checked={false}
                        aria-disabled="true"
                        className={styles.slot}
                      >
                        {timeLabel(time, hourCycle)}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <div className={styles.empty}>
                  <p className={styles.emptyTitle}>No tables for this date</p>
                  <p className={styles.emptyHint}>Try another day or a smaller party.</p>
                </div>
              )}
              <button
                type="button"
                className={styles.primary}
                aria-disabled={!selectedTime || undefined}
                onClick={() => {
                  if (selectedTime) goForward("confirm");
                }}
              >
                Review booking
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
          );
        case "confirm":
          return (
            <div className={styles.ticket}>
              <div className={styles.ticketMain}>
                <div className={styles.venue}>
                  <span className={styles.venueName}>{venue}</span>
                  {venueDetail ? <span className={styles.venueDetail}>{venueDetail}</span> : null}
                </div>
                <dl className={styles.facts}>
                  <div className={styles.fact}>
                    <dt>Date</dt>
                    <dd>{shortDate(selectedDate, locale)}</dd>
                  </div>
                  <div className={styles.fact}>
                    <dt>Time</dt>
                    <dd>{selectedTime ? timeLabel(selectedTime, hourCycle) : "—"}</dd>
                  </div>
                  <div className={styles.fact}>
                    <dt>Party</dt>
                    <dd>{party}</dd>
                  </div>
                </dl>
                {error ? (
                  <p className={styles.error} role="alert">
                    {error}
                  </p>
                ) : null}
              </div>
              <div className={styles.stub}>
                <span className={styles.perforation} aria-hidden="true" />
                <RoundButton label="Back" onClick={goBack} subtle>
                  <ChevronLeft />
                </RoundButton>
                <button
                  type="button"
                  className={styles.primary}
                  aria-busy={submitting || undefined}
                  aria-disabled={submitting || undefined}
                  onClick={() => {
                    if (!submitting) void confirmBooking();
                  }}
                >
                  {submitting ? "Booking…" : "Confirm booking"}
                </button>
              </div>
            </div>
          );
        case "done":
          return (
            <button
              type="button"
              className={styles.booked}
              aria-label={`Booked at ${venue}. Start a new booking`}
              onClick={reset}
            >
              <span className={styles.mark} aria-hidden="true">
                <Check />
              </span>
              <span className={styles.bookedText}>
                <span className={styles.bookedTitle}>Booked</span>
                <span className={styles.bookedDetail}>
                  {selectedTime ? timeLabel(selectedTime, hourCycle) : ""} · {party} guests ·{" "}
                  {shortDate(selectedDate, locale)}
                </span>
              </span>
            </button>
          );
        default:
          return (
            <button
              type="button"
              className={styles.start}
              aria-label={`${label} at ${venue}`}
              onClick={() => goForward("party")}
            >
              <CalendarDays aria-hidden="true" />
              <span className={styles.startLabel}>{label}</span>
            </button>
          );
      }
    })();

    return (
      <div ref={rootRef} className={cx(styles.root, className)} onKeyDown={rootKeyDown}>
        <div className={styles.frame} data-step={step}>
          <motion.div
            className={styles.shape}
            style={{ width: frameReady ? frameWidth : "auto", height: frameReady ? frameHeight : "auto", borderRadius: shapeRadius }}
            role="group"
            aria-label={`${label} at ${venue}`}
            aria-describedby={`${uid}-status`}
          >
            <AnimatePresence initial={false} custom={direction} mode="popLayout">
              <motion.div
                key={faceKey}
                ref={faceRef}
                className={styles.face}
                data-face={faceKey}
                custom={direction}
                variants={reduced ? reducedFace : faceVariants}
                initial="enter"
                animate="center"
                exit="exit"
              >
                {face}
              </motion.div>
            </AnimatePresence>
          </motion.div>
          <span id={`${uid}-status`} className={styles.srOnly} role="status" aria-live="polite">
            {announcement}
          </span>
        </div>
      </div>
    );
  },
);

BookingPill.displayName = "BookingPill";
