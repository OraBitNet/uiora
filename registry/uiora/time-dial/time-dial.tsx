"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./time-dial.module.css";

export interface TimeDialCity {
  id: string;
  name: string;
  code: string;
  offset: number;
}

export interface TimeDialProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  /** Two to five offices. Offset is minutes from UTC. */
  cities: TimeDialCity[];
  /** Controlled time as UTC minutes from midnight on the reference day. */
  value?: number;
  /** Initial uncontrolled time. */
  defaultValue?: number;
  /** Fires with the snapped destination when the dial is released or stepped. */
  onValueChange?: (value: number) => void;
  /** Controlled id of the city the dial reads in. */
  homeId?: string;
  /** Initial uncontrolled home city. */
  defaultHomeId?: string;
  /** Fires when a city is chosen from the list. */
  onHomeChange?: (id: string) => void;
  /** Earliest selectable UTC minute. */
  min?: number;
  /** Latest selectable UTC minute. */
  max?: number;
  /** Weekday of the reference day in UTC, where Sunday is 0. */
  weekday?: number;
  /** Readout clock. */
  hourCycle?: 12 | 24;
  /** Local working hours in minutes from midnight. */
  workingHours?: [number, number];
  /** Accessible name for the dial. */
  label?: string;
}

const DAY = 1440;
const STEP = 15;
const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const CITY_RADII = [88, 77, 66, 55];

function mod(value: number, base: number) {
  return ((value % base) + base) % base;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function snap(value: number) {
  return Math.round(value / STEP) * STEP;
}

function localTime(value: number, city: TimeDialCity | undefined) {
  return value + (city?.offset ?? 0);
}

function isWorking(minutes: number, [start, end]: [number, number]) {
  const local = mod(minutes, DAY);
  return start <= end
    ? local >= start && local <= end
    : local >= start || local <= end;
}

function dayDifference(minutes: number, reference: number) {
  return Math.floor(minutes / DAY) - Math.floor(reference / DAY);
}

function formatDayOffset(delta: number) {
  if (delta === 0) return "";
  return `${delta > 0 ? "+" : "−"}${Math.abs(delta)} day${Math.abs(delta) === 1 ? "" : "s"}`;
}

function formatUtcOffset(offset: number) {
  const sign = offset < 0 ? "−" : "+";
  const absolute = Math.abs(offset);
  const hours = Math.floor(absolute / 60);
  const minutes = absolute % 60;
  return `UTC${sign}${hours}${minutes ? `:${String(minutes).padStart(2, "0")}` : ""}`;
}

function formatDifference(offset: number) {
  if (offset === 0) return "same time";
  const absolute = Math.abs(offset);
  const hours = Math.floor(absolute / 60);
  const minutes = absolute % 60;
  const amount =
    hours && minutes
      ? `${hours} h ${minutes} m`
      : hours
        ? `${hours} h`
        : `${minutes} m`;
  return `${amount} ${offset > 0 ? "ahead" : "behind"}`;
}

function clockParts(minutes: number, cycle: 12 | 24) {
  const normalized = mod(Math.round(minutes), DAY);
  const hour24 = Math.floor(normalized / 60);
  const minute = normalized % 60;
  return {
    hour:
      cycle === 24
        ? String(hour24).padStart(2, "0")
        : String(hour24 % 12 || 12),
    minute: String(minute).padStart(2, "0"),
    meridiem: cycle === 12 ? (hour24 >= 12 ? "PM" : "AM") : "",
  };
}

function formatClock(minutes: number, cycle: 12 | 24) {
  const parts = clockParts(minutes, cycle);
  return `${parts.hour}:${parts.minute}${parts.meridiem ? ` ${parts.meridiem}` : ""}`;
}

function weekdayFor(minutes: number, weekday: number) {
  return WEEKDAYS[mod(weekday + Math.floor(minutes / DAY), 7)];
}

function markerAngle(minutes: number) {
  return ((mod(minutes, DAY) - 720) / DAY) * 360;
}

function polarPoint(radius: number, minutes: number) {
  const angle = (markerAngle(minutes) * Math.PI) / 180;
  return {
    x: 150 + Math.sin(angle) * radius,
    y: 150 - Math.cos(angle) * radius,
  };
}

function annularSegment(start: number, end: number) {
  const outerStart = polarPoint(130, start);
  const outerEnd = polarPoint(130, end);
  const innerStart = polarPoint(60, start);
  const innerEnd = polarPoint(60, end);
  const largeArc = end - start > DAY / 2 ? 1 : 0;
  return [
    `M${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A130 130 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A60 60 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function workingSegments([start, end]: [number, number]) {
  const from = mod(start, DAY);
  const to = mod(end, DAY);
  if (from === to) return [annularSegment(0, DAY - 0.001)];
  if (from < to) return [annularSegment(from, to)];
  return [annularSegment(from, DAY), annularSegment(0, to)];
}

function useDialAnimation(value: number, dragging: boolean, reduced: boolean) {
  const [visualValue, setVisualValue] = React.useState(value);
  const visualRef = React.useRef(value);
  const animationRef = React.useRef<ReturnType<typeof animate> | null>(null);

  const updateVisual = React.useCallback((next: number) => {
    visualRef.current = next;
    setVisualValue(next);
  }, []);

  const animateTo = React.useCallback(
    (target: number) => {
      animationRef.current?.stop();
      const current = visualRef.current;
      if (reduced || Math.abs(target - current) < 0.01) {
        updateVisual(target);
        return;
      }
      animationRef.current = animate(current, target, {
        ...motionTokens.spring.gentle,
        onUpdate: updateVisual,
        onComplete: () => updateVisual(target),
      });
    },
    [reduced, updateVisual],
  );

  React.useEffect(() => {
    if (dragging) return;
    animateTo(value);
  }, [animateTo, dragging, value]);

  React.useEffect(
    () => () => {
      animationRef.current?.stop();
    },
    [],
  );

  return { visualValue, visualRef, updateVisual };
}

function SwapText({
  value,
  className,
  reduced,
}: {
  value: string;
  className?: string;
  reduced: boolean;
}) {
  return (
    <span className={cx(styles.swap, className)}>
      <AnimatePresence initial={false}>
        <motion.span
          key={value}
          className={styles.swapItem}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: "0.28em", filter: "blur(2px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: "-0.22em", filter: "blur(2px)" }}
          transition={{
            duration: reduced ? 0 : motionTokens.duration.fast,
            ease: [...motionTokens.ease.enter],
          }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function DayNightGlyph({
  daytime,
  reduced,
}: {
  daytime: boolean;
  reduced: boolean;
}) {
  return (
    <span className={styles.iconSwap}>
      <AnimatePresence initial={false}>
        <motion.span
          key={daytime ? "sun" : "moon"}
          className={styles.iconItem}
          initial={
            reduced
              ? { opacity: 0 }
              : { opacity: 0, rotate: daytime ? -35 : 35, scale: 0.82 }
          }
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={
            reduced
              ? { opacity: 0 }
              : { opacity: 0, rotate: daytime ? 35 : -35, scale: 0.82 }
          }
          transition={{
            duration: reduced ? 0 : motionTokens.duration.fast,
            ease: [...motionTokens.ease.enter],
          }}
        >
          {daytime ? (
            <Sun aria-hidden="true" size={16} strokeWidth={1.6} />
          ) : (
            <Moon aria-hidden="true" size={16} strokeWidth={1.6} />
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Digit({
  value,
  direction,
  reduced,
}: {
  value: string;
  direction: 1 | -1;
  reduced: boolean;
}) {
  return (
    <span className={styles.digit}>
      <AnimatePresence initial={false}>
        <motion.span
          key={value}
          className={styles.digitFace}
          initial={
            reduced
              ? { opacity: 0 }
              : {
                  opacity: 0,
                  y: `${direction * 0.62}em`,
                  filter: "blur(2px)",
                }
          }
          animate={{ opacity: 1, y: "0em", filter: "blur(0px)" }}
          exit={
            reduced
              ? { opacity: 0 }
              : {
                  opacity: 0,
                  y: `${direction * -0.48}em`,
                  filter: "blur(2px)",
                }
          }
          transition={{
            duration: reduced ? 0 : motionTokens.duration.standard,
            ease: [...motionTokens.ease.enter],
          }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Clock({
  value,
  cycle,
  reduced,
  compact = false,
  className,
}: {
  value: number;
  cycle: 12 | 24;
  reduced: boolean;
  compact?: boolean;
  className?: string;
}) {
  const previousRef = React.useRef(value);
  const direction: 1 | -1 = value >= previousRef.current ? 1 : -1;
  previousRef.current = value;
  const parts = clockParts(value, cycle);
  const meridiem = parts.meridiem;

  return (
    <span
      className={cx(styles.clock, className)}
      data-compact={compact || undefined}
      data-cycle={cycle}
    >
      <span className={styles.digitGroup}>
        {parts.hour.split("").map((digit, index) => (
          <Digit
            key={`hour-${index}`}
            value={digit}
            direction={direction}
            reduced={reduced}
          />
        ))}
      </span>
      <span className={styles.colon}>:</span>
      <span className={styles.digitGroup}>
        {parts.minute.split("").map((digit, index) => (
          <Digit
            key={`minute-${index}`}
            value={digit}
            direction={direction}
            reduced={reduced}
          />
        ))}
      </span>
      {meridiem ? (
        <span className={styles.meridiem}>
          <AnimatePresence initial={false}>
            <motion.span
              key={meridiem}
              className={styles.swapItem}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: "0.35em" }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: "-0.25em" }}
              transition={{
                duration: reduced ? 0 : motionTokens.duration.fast,
                ease: [...motionTokens.ease.enter],
              }}
            >
              {meridiem}
            </motion.span>
          </AnimatePresence>
        </span>
      ) : null}
    </span>
  );
}

export const TimeDial = React.forwardRef<HTMLDivElement, TimeDialProps>(
  function TimeDial(
    {
      cities,
      value: valueProp,
      defaultValue = 0,
      onValueChange,
      homeId: homeIdProp,
      defaultHomeId,
      onHomeChange,
      min = Number.NEGATIVE_INFINITY,
      max = Number.POSITIVE_INFINITY,
      weekday = 1,
      hourCycle = 12,
      workingHours = [540, 1080],
      label = "Time",
      className,
      ...props
    },
    forwardedRef,
  ) {
    const rootRef = React.useRef<HTMLDivElement>(null);
    const stageRef = React.useRef<HTMLDivElement>(null);
    const dragRef = React.useRef<{
      pointerId: number;
      angle: number;
      velocity: number;
      time: number;
    } | null>(null);
    const [internalValue, setInternalValue] = React.useState(defaultValue);
    const [internalHomeId, setInternalHomeId] = React.useState(
      defaultHomeId ?? cities[0]?.id ?? "",
    );
    const [dragging, setDragging] = React.useState(false);
    const [announcement, setAnnouncement] = React.useState("");
    const hintId = React.useId();
    const highlightId = React.useId();
    const reduced = useReducedMotion() ?? false;
    const value = valueProp ?? internalValue;
    const valueRef = React.useRef(value);
    valueRef.current = value;
    const { visualValue, visualRef, updateVisual } = useDialAnimation(
      value,
      dragging,
      reduced,
    );
    const homeId = homeIdProp ?? internalHomeId;
    const home = cities.find((city) => city.id === homeId) ?? cities[0];
    const otherCities = cities.filter((city) => city.id !== home?.id);
    const homeMinutes = localTime(visualValue, home);
    const readoutDay = weekdayFor(homeMinutes, weekday);
    const readoutClock = formatClock(homeMinutes, hourCycle);

    React.useImperativeHandle(
      forwardedRef,
      () => rootRef.current as HTMLDivElement,
      [],
    );

    const summaryFor = React.useCallback(
      (nextValue: number, nextHome: TimeDialCity | undefined) =>
        cities
          .filter((city) => city.id !== nextHome?.id)
          .map((city) => {
            const local = localTime(nextValue, city);
            const delta = dayDifference(local, localTime(nextValue, nextHome));
            return `${city.name} ${formatClock(local, hourCycle)}${delta ? `, ${formatDayOffset(delta)}` : ""}`;
          })
          .join(". "),
      [cities, hourCycle],
    );

    const commit = React.useCallback(
      (candidate: number) => {
        const clamped = clamp(candidate, min, max);
        const next = snap(clamped);
        valueRef.current = next;
        if (valueProp === undefined) setInternalValue(next);
        onValueChange?.(next);
        setAnnouncement(summaryFor(next, home));
        return next;
      },
      [home, max, min, onValueChange, summaryFor, valueProp],
    );

    function pointAngle(clientX: number, clientY: number) {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return 0;
      const x = clientX - (rect.left + rect.width / 2);
      const y = clientY - (rect.top + rect.height / 2);
      return mod((Math.atan2(x, -y) * 180) / Math.PI, 360);
    }

    function resisted(next: number) {
      if (next < min) return min - Math.sqrt(min - next) * 1.6;
      if (next > max) return max + Math.sqrt(next - max) * 1.6;
      return next;
    }

    function valueFromAngle(angle: number, base: number) {
      const targetLocal = mod((angle / 360) * DAY + 720, DAY);
      const currentLocal = base + (home?.offset ?? 0);
      const dayStart = Math.floor(currentLocal / DAY) * DAY;
      let target = dayStart + targetLocal;
      const delta = target - currentLocal;
      if (delta > DAY / 2) target -= DAY;
      else if (delta < -DAY / 2) target += DAY;
      return target - (home?.offset ?? 0);
    }

    const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;
      const angle = pointAngle(event.clientX, event.clientY);
      dragRef.current = {
        pointerId: event.pointerId,
        angle,
        velocity: 0,
        time: performance.now(),
      };
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.focus({ preventScroll: true });
      setDragging(true);
      updateVisual(resisted(valueFromAngle(angle, visualRef.current)));
    };

    const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || event.pointerId !== drag.pointerId) return;
      const angle = pointAngle(event.clientX, event.clientY);
      let deltaAngle = angle - drag.angle;
      if (deltaAngle > 180) deltaAngle -= 360;
      else if (deltaAngle < -180) deltaAngle += 360;
      const now = performance.now();
      const elapsed = Math.max(8, now - drag.time);
      const deltaMinutes = (deltaAngle / 360) * DAY;
      drag.velocity = deltaMinutes / elapsed;
      drag.angle = angle;
      drag.time = now;
      updateVisual(resisted(visualRef.current + deltaMinutes));
    };

    const onPointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || event.pointerId !== drag.pointerId) return;
      const coast = reduced ? 0 : drag.velocity * 150;
      const target = snap(clamp(visualRef.current + coast, min, max));
      dragRef.current = null;
      setDragging(false);
      commit(target);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    };

    const chooseHome = (city: TimeDialCity) => {
      if (homeIdProp === undefined) setInternalHomeId(city.id);
      onHomeChange?.(city.id);
      setAnnouncement(
        `${city.name} is now the home city, ${formatClock(visualValue + city.offset, hourCycle)}`,
      );
    };

    const step = (amount: number) => {
      commit(valueRef.current + amount);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "ArrowRight" || event.key === "ArrowUp") {
        event.preventDefault();
        step(STEP);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
        event.preventDefault();
        step(-STEP);
      } else if (event.key === "PageUp") {
        event.preventDefault();
        step(60);
      } else if (event.key === "PageDown") {
        event.preventDefault();
        step(-60);
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        const currentLocal = valueRef.current + (home?.offset ?? 0);
        const dayStart = Math.floor(currentLocal / DAY) * DAY;
        const localTarget = dayStart + (event.key === "Home" ? 0 : DAY - STEP);
        commit(localTarget - (home?.offset ?? 0));
      }
    };

    const visibleTracks = otherCities.map((city, index) => ({
      id: city.id,
      radius: CITY_RADII[index] ?? Math.max(48, CITY_RADII.at(-1)! - (index - 3) * 11),
    }));

    return (
      <div
        {...props}
        ref={rootRef}
        className={cx(styles.root, className)}
        data-dragging={dragging || undefined}
      >
        <div className={styles.layout}>
          <div
            ref={stageRef}
            className={styles.stage}
            role="slider"
            tabIndex={0}
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={DAY - STEP}
            aria-valuenow={mod(Math.round(homeMinutes), DAY)}
            aria-valuetext={`${readoutClock}, ${readoutDay}, ${home?.name ?? "home city"}`}
            aria-describedby={hintId}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onLostPointerCapture={onPointerEnd}
            onKeyDown={handleKeyDown}
          >
            <svg className={styles.face} viewBox="0 0 300 300" aria-hidden="true" focusable="false">
              <circle className={styles.plate} cx="150" cy="150" r="146" />
              {workingSegments(workingHours).map((path, index) => (
                <path key={index} className={styles.work} d={path} />
              ))}
              <circle className={styles.rim} cx="150" cy="150" r="146" />
              <circle className={styles.homeTrack} cx="150" cy="150" r="106" />
              {visibleTracks.map((track) => (
                <circle
                  key={track.id}
                  className={styles.track}
                  cx="150"
                  cy="150"
                  r={track.radius}
                />
              ))}
              <circle className={styles.core} cx="150" cy="150" r="56" />
              {Array.from({ length: 24 }, (_, index) => {
                const major = index % 6 === 0;
                return (
                  <line
                    key={index}
                    className={major ? styles.majorTick : styles.hourTick}
                    x1="150"
                    y1="9"
                    x2="150"
                    y2={major ? 16 : 13}
                    transform={`rotate(${index * 15} 150 150)`}
                  />
                );
              })}
              <text className={styles.numeral} x="150" y="277" textAnchor="middle" dominantBaseline="central">
                12 AM
              </text>
              <text className={styles.numeral} x="20" y="150" textAnchor="start" dominantBaseline="central">
                6 AM
              </text>
              <text className={styles.numeral} x="150" y="23" textAnchor="middle" dominantBaseline="central">
                Noon
              </text>
              <text className={styles.numeral} x="280" y="150" textAnchor="end" dominantBaseline="central">
                6 PM
              </text>
            </svg>

            <div className={styles.orbits} aria-hidden="true">
              {cities.map((city) => {
                const isHome = city.id === home?.id;
                const local = localTime(visualValue, city);
                const angle = markerAngle(local);
                const radius = isHome
                  ? 106
                  : (visibleTracks.find((track) => track.id === city.id)?.radius ?? 77);
                const daytime = isWorking(local, [360, 1080]);
                const working = isWorking(local, workingHours);
                return (
                  <div
                    key={city.id}
                    className={styles.arm}
                    style={{ transform: `rotate(${angle}deg)` }}
                  >
                    {isHome ? <span className={styles.hand} /> : null}
                    <div
                      className={styles.anchor}
                      style={{
                        transform: `translate(-50%, -50%) translateY(-${radius / 3}cqi) rotate(${-angle}deg)`,
                      }}
                    >
                      <span
                        className={styles.bead}
                        data-home={isHome || undefined}
                        data-working={working || undefined}
                        data-day={daytime || undefined}
                      >
                        {isHome ? (
                          <DayNightGlyph daytime={daytime} reduced={reduced} />
                        ) : null}
                      </span>
                      {!isHome ? (
                        <span className={styles.cityCode}>{city.code}</span>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className={styles.readout} aria-hidden="true">
              <SwapText
                value={home?.name ?? "Time"}
                className={styles.readoutCity}
                reduced={reduced}
              />
              <Clock
                value={homeMinutes}
                cycle={hourCycle}
                reduced={reduced}
                className={styles.readoutTime}
              />
              <SwapText
                value={readoutDay}
                className={styles.readoutNote}
                reduced={reduced}
              />
            </div>
          </div>

          <ul
            className={styles.list}
            aria-label="Cities. Choose one to read the dial in its time."
          >
            {cities.map((city) => {
              const local = localTime(visualValue, city);
              const selected = city.id === home?.id;
              const daytime = isWorking(local, [360, 1080]);
              const working = isWorking(local, workingHours);
              const delta = dayDifference(local, homeMinutes);
              const difference = city.offset - (home?.offset ?? 0);
              const meta = selected
                ? `Home · ${formatUtcOffset(city.offset)}`
                : `${formatUtcOffset(city.offset)} · ${formatDifference(difference)}`;
              const dayLabel = formatDayOffset(delta);
              return (
                <li key={city.id} className={styles.item}>
                  <button
                    type="button"
                    className={styles.row}
                    aria-pressed={selected}
                    aria-label={`${city.name}, ${formatClock(local, hourCycle)}, ${
                      working ? "working hours" : "outside working hours"
                    }${dayLabel ? `, ${dayLabel}` : ""}, ${
                      selected ? "home city" : formatDifference(difference)
                    }`}
                    onClick={() => chooseHome(city)}
                  >
                    {selected ? (
                      <motion.span
                        className={styles.rowHighlight}
                        layoutId={highlightId}
                        transition={
                          reduced ? { duration: 0 } : motionTokens.spring.smooth
                        }
                      />
                    ) : null}
                    <span
                      className={styles.rowIcon}
                      data-day={daytime || undefined}
                      data-working={working || undefined}
                    >
                      <DayNightGlyph daytime={daytime} reduced={reduced} />
                    </span>
                    <span className={styles.rowText}>
                      <span className={styles.rowCity}>{city.name}</span>
                      <SwapText
                        value={meta}
                        className={styles.rowMeta}
                        reduced={reduced}
                      />
                    </span>
                    <span className={styles.chipSlot}>
                      {dayLabel ? (
                        <span className={styles.chip}>{dayLabel}</span>
                      ) : null}
                    </span>
                    <Clock
                      value={local}
                      cycle={hourCycle}
                      reduced={reduced}
                      compact
                      className={styles.rowTime}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <p id={hintId} className={styles.srOnly}>
          Drag around the dial or use the arrow keys to move in 15 minute steps.
          Page Up and Page Down move by an hour.
        </p>
        <span className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </span>
      </div>
    );
  },
);

TimeDial.displayName = "TimeDial";
