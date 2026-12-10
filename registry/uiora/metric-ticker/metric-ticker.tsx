"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
  type TargetAndTransition,
} from "motion/react";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./metric-ticker.module.css";

export interface TickerMetric {
  /** Stable id used to match the same metric across updates. */
  id: string;
  /** Metric name; two or three words works best. */
  label: string;
  /** Current reading. */
  value: number;
  /** Number format, such as currency, percent, or milliseconds. */
  format?: Intl.NumberFormatOptions;
  /** How to read the change: a percent relative to the previous value, or an absolute difference in the value's own format. */
  delta?: "percent" | "absolute";
  /** Which direction is good news. Set metrics like latency and error rate to down. */
  positive?: "up" | "down";
  /** Recent values, oldest first, used for the sparkline in the expanded panel. */
  history?: readonly number[];
  /** Context at the top of the panel; by default shows how many updates were kept. */
  caption?: string;
}

export interface MetricTickerProps {
  metrics: readonly TickerMetric[];
  /** Behavior when space runs out: a slow marquee, or a snap-scrolling horizontal list. */
  overflow?: "marquee" | "scroll";
  /** Marquee speed, in pixels per second. */
  speed?: number;
  /** How long the change stays emphasized, in milliseconds. */
  flashDuration?: number;
  /** Number of sparkline points kept internally when no history is passed. */
  historyLength?: number;
  /** Number formatting locale; fixed by default so the server and client match. */
  locale?: string;
  /** Accessible region name for the whole ticker. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

interface Delta {
  amount: number;
  direction: 1 | -1;
  format: Intl.NumberFormatOptions;
  suffix: string;
}

type Part =
  | { key: string; digit: number }
  | { key: string; text: string };

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function formatValue(
  value: number,
  locale: string,
  format?: Intl.NumberFormatOptions,
) {
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
    ...format,
    numberingSystem: "latn",
  }).format(value);
}

function deltaFor(metric: TickerMetric, previous: number): Delta | null {
  const difference = metric.value - previous;
  if (!Number.isFinite(difference) || difference === 0) return null;
  const direction: 1 | -1 = difference > 0 ? 1 : -1;
  const percentMetric = metric.format?.style === "percent";
  if (metric.delta === "absolute") {
    // Percent metrics are written as percentage points, keeping the metric's own decimals so 0.02 is not flattened to 0.
    return percentMetric
      ? {
          amount: Math.abs(difference * 100),
          direction,
          format: {
            maximumFractionDigits: metric.format?.maximumFractionDigits ?? 1,
          },
          suffix: " pts",
        }
      : {
          amount: Math.abs(difference),
          direction,
          format: metric.format ?? {},
          suffix: "",
        };
  }
  return {
    amount:
      previous === 0 ? 0 : Math.abs(difference / Math.abs(previous)),
    direction,
    format: { style: "percent", maximumFractionDigits: 1 },
    suffix: "",
  };
}

/** Splits the formatted number into position-indexed digit columns, so the ones digit stays the same ones digit going 999 → 1,000. */
function partsFor(
  value: number,
  format: Intl.NumberFormatOptions | undefined,
  locale: string,
): Part[] {
  const parts = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
    ...format,
    numberingSystem: "latn",
  }).formatToParts(value);
  let place = parts.reduce(
    (count, part) => count + (part.type === "integer" ? part.value.length : 0),
    0,
  );
  let fraction = 0;
  return parts.flatMap((part, index): Part[] => {
    if (part.type === "integer") {
      return [...part.value].map((char) => ({
        key: `i${--place}`,
        digit: Number(char),
      }));
    }
    if (part.type === "fraction") {
      return [...part.value].map((char) => ({
        key: `f${fraction++}`,
        digit: Number(char),
      }));
    }
    return [
      {
        key:
          part.type === "group"
            ? `g${place}`
            : part.type === "decimal"
              ? "d"
              : `${part.type}${index}`,
        text: part.value,
      },
    ];
  });
}

/** One glyph on a digit wheel. Its offset from the wheel's current position decides where it rests and how visible it is. */
function Glyph({
  position,
  digit,
}: {
  position: MotionValue<number>;
  digit: number;
}) {
  const offset = useTransform(
    position,
    (current) => (((digit - current) % 10) + 15) % 10 - 5,
  );
  const y = useTransform(offset, (current) => `${current}em`);
  const opacity = useTransform(offset, (current) =>
    Math.max(0, 1 - Math.abs(current)),
  );
  const visibility = useTransform(offset, (current) =>
    Math.abs(current) >= 1 ? "hidden" : "visible",
  );
  const filter = useTransform(offset, (current) =>
    Math.abs(current) < 0.02 || Math.abs(current) >= 1
      ? "none"
      : `blur(${(Math.abs(current) * motionTokens.blur.subtle).toFixed(2)}px)`,
  );
  return (
    <motion.span
      className={styles.glyph}
      style={{ y, opacity, filter, visibility }}
    >
      {digit}
    </motion.span>
  );
}

const presence = {
  initial: { width: 0, opacity: 0 },
  animate: { width: "auto", opacity: 1 },
  exit: { width: 0, opacity: 0 },
};

/** Digit column. It always turns toward the direction the whole number changed, wrapping 9 to 0 like an odometer. */
function Column({
  digit,
  direction,
  reduce,
}: {
  digit: number;
  direction: number;
  reduce: boolean;
}) {
  const position = useMotionValue(digit);
  const wheel = useRef({ digit, target: digit });
  useEffect(() => {
    const state = wheel.current;
    if (state.digit === digit) return;
    state.target +=
      direction < 0
        ? -((state.digit - digit + 10) % 10)
        : (digit - state.digit + 10) % 10;
    state.digit = digit;
    if (reduce) position.jump(state.target);
    else animate(position, state.target, motionTokens.spring.smooth);
  }, [digit, direction, position, reduce]);
  return (
    <motion.span
      className={styles.column}
      {...presence}
      transition={reduce ? { duration: 0 } : motionTokens.spring.morph}
    >
      <span className={styles.wheel}>
        <span className={styles.sizer}>0</span>
        {DIGITS.map((item) => (
          <Glyph key={item} position={position} digit={item} />
        ))}
      </span>
    </motion.span>
  );
}

/** Scrollable reading. Digits roll in place as values change and the width springs open when the digit count grows. */
function RollingValue({
  value,
  format,
  locale,
  reduce,
}: {
  value: number;
  format?: Intl.NumberFormatOptions;
  locale: string;
  reduce: boolean;
}) {
  const [previous, setPrevious] = useState(value);
  const [direction, setDirection] = useState(1);
  if (value !== previous) {
    setPrevious(value);
    setDirection(value >= previous ? 1 : -1);
  }
  const parts = partsFor(value, format, locale);
  return (
    <span className={styles.number} aria-hidden="true">
      <AnimatePresence initial={false}>
        {parts.map((part) =>
          "digit" in part ? (
            <Column
              key={part.key}
              digit={part.digit}
              direction={direction}
              reduce={reduce}
            />
          ) : (
            <motion.span
              key={part.key}
              className={styles.symbol}
              {...presence}
              transition={
                reduce ? { duration: 0 } : motionTokens.spring.morph
              }
            >
              {part.text}
            </motion.span>
          ),
        )}
      </AnimatePresence>
    </span>
  );
}

const sparkIn: TargetAndTransition = {
  opacity: 0,
  y: 4,
};

function sparkPaths(values: readonly number[]) {
  const points =
    values.length >= 2 ? values : [values[0] ?? 0, values[0] ?? 0];
  const min = Math.min(...points);
  const max = Math.max(...points);
  const spread = max - min || 1;
  const coords = points.map((value, index) => {
    const x = 3 + (index * 214) / (points.length - 1);
    const y = 50 - ((value - min) / spread) * 44;
    return [x, y] as const;
  });
  const line = coords
    .map(
      ([x, y], index) =>
        `${index ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`,
    )
    .join(" ");
  return {
    line,
    area: `${line} L${coords[coords.length - 1][0].toFixed(2)} 56 L${coords[0][0].toFixed(2)} 56 Z`,
    last: coords[coords.length - 1],
  };
}

export function MetricTicker({
  metrics,
  overflow = "marquee",
  speed = 32,
  flashDuration = 1600,
  historyLength = 24,
  locale = "en-US",
  label = "Live metrics",
  className,
  style,
}: MetricTickerProps) {
  const reduce = !!useReducedMotion();
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const firstGroup = useRef<HTMLUListElement>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const panelRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<"fit" | "marquee" | "scroll">("fit");
  const [dims, setDims] = useState({ width: 0, natural: 0 });
  const [activeId, setActiveId] = useState(metrics[0]?.id);
  const [openId, setOpenId] = useState<string | null>(null);
  const [pinned, setPinned] = useState(false);
  const [deltas, setDeltas] = useState<Record<string, Delta>>({});
  const [flashing, setFlashing] = useState<Record<string, boolean>>({});
  const [pulses, setPulses] = useState<Record<string, number>>({});
  const [histories, setHistories] = useState<Record<string, number[]>>({});

  const previous = useRef<Record<string, number>>(
    Object.fromEntries(metrics.map((metric) => [metric.id, metric.value])),
  );
  const storedHistory = useRef<Record<string, number[]>>(
    Object.fromEntries(
      metrics.map((metric) => [
        metric.id,
        metric.history
          ? [...metric.history].slice(-historyLength)
          : [metric.value],
      ]),
    ),
  );
  const pulseCount = useRef<Record<string, number>>({});
  const timers = useRef<Record<string, number>>({});

  const offset = useRef(0);
  const speedNow = useRef(0);
  const seek = useRef<number | null>(null);
  const contentWidth = useRef(0);
  const dragging = useRef(false);
  const dragStart = useRef<{
    id: number;
    startX: number;
    lastX: number;
    lastTime: number;
    velocity: number;
    moved: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  const paused = useRef(false);
  const visible = useRef(true);
  const closeTimer = useRef<number | null>(null);
  const modeRef = useRef(mode);
  const openRef = useRef(openId);
  const pinnedRef = useRef(pinned);
  const panelLeft = useMotionValue(0);

  modeRef.current = mode;
  openRef.current = openId;
  pinnedRef.current = pinned;

  const active = metrics.some((metric) => metric.id === activeId)
    ? activeId
    : metrics[0]?.id;

  /* Change: register the new delta, history, and flash; metrics with the same id match across updates. */
  useEffect(() => {
    let touched = false;
    const nextDeltas: Record<string, Delta> = {};
    const nextPulses: Record<string, number> = {};
    const nextFlash: Record<string, boolean> = {};
    for (const metric of metrics) {
      const before = previous.current[metric.id];
      const history =
        storedHistory.current[metric.id] ??
        (metric.history ? [...metric.history] : [metric.value]);
      if (before === undefined) {
        previous.current[metric.id] = metric.value;
        storedHistory.current[metric.id] = metric.history
          ? [...metric.history].slice(-historyLength)
          : history;
        continue;
      }
      if (before === metric.value) continue;
      previous.current[metric.id] = metric.value;
      const delta = deltaFor(metric, before);
      if (delta) nextDeltas[metric.id] = delta;
      storedHistory.current[metric.id] = [...history, metric.value].slice(
        -historyLength,
      );
      nextPulses[metric.id] = (pulseCount.current[metric.id] ?? 0) + 1;
      pulseCount.current[metric.id] = nextPulses[metric.id];
      nextFlash[metric.id] = true;
      touched = true;
    }
    if (!touched) return;
    setDeltas((current) => ({ ...current, ...nextDeltas }));
    setPulses((current) => ({ ...current, ...nextPulses }));
    setHistories({ ...storedHistory.current });
    setFlashing((current) => ({ ...current, ...nextFlash }));
    for (const id of Object.keys(nextFlash)) {
      window.clearTimeout(timers.current[id]);
      timers.current[id] = window.setTimeout(() => {
        setFlashing((current) => {
          if (!current[id]) return current;
          const { [id]: _, ...rest } = current;
          return rest;
        });
      }, flashDuration);
    }
  }, [metrics, flashDuration, historyLength]);

  useEffect(
    () => () => {
      for (const timer of Object.values(timers.current)) {
        window.clearTimeout(timer);
      }
      if (closeTimer.current !== null) {
        window.clearTimeout(closeTimer.current);
      }
    },
    [],
  );

  /* Switch modes only when space runs out, measured with a ResizeObserver rather than breakpoints. */
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const group = firstGroup.current;
    if (!viewport || !group) return;
    const measure = () => {
      const previousStyle = group.getAttribute("style") ?? "";
      group.style.flex = "none";
      group.style.width = "max-content";
      const natural = group.scrollWidth;
      group.setAttribute("style", previousStyle);
      const width = viewport.clientWidth;
      contentWidth.current = natural;
      const nextMode =
        natural <= width ? "fit" : reduce ? "scroll" : overflow;
      setDims((current) =>
        current.width === width && current.natural === natural
          ? current
          : { width, natural },
      );
      setMode((current) => (current === nextMode ? current : nextMode));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(group);
    return () => observer.disconnect();
  }, [metrics, overflow, reduce]);

  useEffect(() => {
    if (mode !== "marquee") {
      offset.current = 0;
      speedNow.current = 0;
      seek.current = null;
      if (trackRef.current) trackRef.current.style.transform = "";
    }
  }, [mode]);

  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible.current = !!entry?.isIntersecting;
      },
      { rootMargin: "80px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  /* The panel sticks to its metric; inside the marquee it follows every frame and slides smoothly on keyboard changes. */
  const place = useCallback((glide: boolean) => {
    const root = rootRef.current;
    const id = openRef.current;
    if (!root || !id) return;
    const button = buttonRefs.current[id];
    if (!button) return;
    const rootRect = root.getBoundingClientRect();
    const rect = button.getBoundingClientRect();
    const width = Math.min(248, rootRect.width);
    const center = rect.left - rootRect.left + rect.width / 2;
    const left = Math.max(
      0,
      Math.min(center - width / 2, rootRect.width - width),
    );
    const origin = Math.max(
      0,
      Math.min(((center - left) / width) * 100, 100),
    );
    if (glide && !reduce && modeRef.current !== "marquee") {
      animate(panelLeft, left, motionTokens.spring.morph);
    } else {
      panelLeft.jump(left);
    }
    if (panelRef.current) {
      panelRef.current.style.transformOrigin = `${origin}% 0%`;
    }
  }, [panelLeft, reduce]);

  const copies =
    mode === "marquee" && dims.natural > 0
      ? Math.max(1, Math.ceil(dims.width / dims.natural) + 1)
      : 1;

  /* Marquee: one rAF loop writes a single transform. Speed eases toward the target, and keyboard focus slides to the target position. */
  useEffect(() => {
    if (mode !== "marquee") return;
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    let last = performance.now();
    const wrap = () => {
      const width = contentWidth.current || 1;
      offset.current = (((offset.current % width) + width) % width + width) % width;
      if (offset.current > 0) offset.current -= width;
    };
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const resting = paused.current || document.hidden || !visible.current;
      if (seek.current !== null) {
        const difference = seek.current - offset.current;
        if (Math.abs(difference) < 0.5) {
          offset.current = seek.current;
          seek.current = null;
          wrap();
        } else {
          offset.current += difference * (1 - Math.exp(-dt * 12));
        }
        speedNow.current = 0;
      } else {
        const target = resting ? 0 : speed;
        speedNow.current +=
          (target - speedNow.current) *
          (1 - Math.exp(-dt * (target ? 2.2 : 6)));
        if (!dragging.current && Math.abs(speedNow.current) > 0.01) {
          offset.current -= speedNow.current * dt;
        }
        if (!dragging.current) wrap();
      }
      track.style.transform = `translate3d(${offset.current}px, 0, 0)`;
      if (openRef.current) place(false);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      track.style.transform = `translate3d(${offset.current}px, 0, 0)`;
    };
  }, [mode, speed, place]);

  useLayoutEffect(() => {
    if (openId) place(false);
  }, [openId, mode, dims.width, place]);

  const applyOffset = () => {
    const width = contentWidth.current || 1;
    offset.current = (((offset.current % width) + width) % width + width) % width;
    if (offset.current > 0) offset.current -= width;
    if (trackRef.current) {
      trackRef.current.style.transform = `translate3d(${offset.current}px, 0, 0)`;
    }
  };

  /* Pointer: past 5px counts as a drag; on release the damped fling velocity goes back to the loop, then eases to the steady drift. */
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (mode !== "marquee" || event.button !== 0) return;
    dragStart.current = {
      id: event.pointerId,
      startX: event.clientX,
      lastX: event.clientX,
      lastTime: performance.now(),
      velocity: 0,
      moved: false,
    };
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStart.current;
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.moved) {
      if (Math.abs(event.clientX - drag.startX) < 5) return;
      drag.moved = true;
      dragging.current = true;
      seek.current = null;
      speedNow.current = 0;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const now = performance.now();
    const dx = event.clientX - drag.lastX;
    const dt = Math.max((now - drag.lastTime) / 1000, 0.001);
    // Velocity lives on the "offset decreases per second" side, so a fling to the right is negative and continues right after release.
    drag.velocity = Math.max(
      -1600,
      Math.min(1600, 0.6 * drag.velocity + 0.4 * (-dx / dt)),
    );
    drag.lastX = event.clientX;
    drag.lastTime = now;
    offset.current += dx;
    applyOffset();
  };
  const endDrag = () => {
    const drag = dragStart.current;
    dragStart.current = null;
    if (!drag?.moved) return;
    dragging.current = false;
    speedNow.current = Math.max(-1600, Math.min(1600, drag.velocity));
    suppressClick.current = true;
    window.setTimeout(() => {
      suppressClick.current = false;
    }, 0);
  };

  const bringIntoView = (id: string) => {
    if (mode !== "marquee") return;
    const viewport = viewportRef.current;
    const button = buttonRefs.current[id];
    if (!viewport || !button) return;
    const width = contentWidth.current;
    if (!width) return;
    const view = viewport.getBoundingClientRect();
    const rect = button.getBoundingClientRect();
    // Slide the target item to the center of the viewport, then take the shortest path among equivalent positions.
    const shift = view.width / 2 - (rect.left - view.left + rect.width / 2);
    const delta =
      ((shift + width / 2) % width + width) % width - width / 2;
    seek.current = offset.current + delta;
  };

  const cancelClose = useCallback(() => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      if (dragging.current || pinnedRef.current) return;
      if (rootRef.current?.contains(document.activeElement)) return;
      setOpenId(null);
    }, 160);
  }, [cancelClose]);

  const closePanel = () => {
    cancelClose();
    setPinned(false);
    setOpenId(null);
  };

  useEffect(() => {
    if (!openId) return;
    const onDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) closePanel();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [openId]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && openId) {
      event.preventDefault();
      closePanel();
      return;
    }
    const target = event.target as HTMLElement;
    const button = target.closest("button[data-metric]");
    if (!button) return;
    const index = metrics.findIndex(
      (metric) => metric.id === button.getAttribute("data-metric"),
    );
    if (index < 0) return;
    let next = index;
    if (event.key === "ArrowLeft")
      next = (index - 1 + metrics.length) % metrics.length;
    else if (event.key === "ArrowRight")
      next = (index + 1) % metrics.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = metrics.length - 1;
    else return;
    event.preventDefault();
    const id = metrics[next]?.id;
    if (!id) return;
    setActiveId(id);
    bringIntoView(id);
    buttonRefs.current[id]?.focus();
  };

  const group = (copy: number) => (
    <ul
      key={copy}
      className={styles.group}
      ref={copy === 0 ? firstGroup : undefined}
      aria-hidden={copy > 0 ? true : undefined}
    >
      {metrics.map((metric) => {
        const delta = deltas[metric.id];
        const flash = !!flashing[metric.id];
        const seq = pulses[metric.id] ?? 0;
        const tone = delta
          ? delta.direction === 1
            ? metric.positive === "down"
              ? "bad"
              : "good"
            : metric.positive === "down"
              ? "good"
              : "bad"
          : "flat";
        const isOpen = openId === metric.id;
        const aria = delta
          ? `${metric.label}, ${formatValue(metric.value, locale, metric.format)}, ${delta.direction > 0 ? "up" : "down"} ${formatValue(delta.amount, locale, delta.format)}${delta.suffix}`
          : `${metric.label}, ${formatValue(metric.value, locale, metric.format)}`;
        return (
          <li
            key={metric.id}
            className={styles.item}
            data-open={isOpen ? "" : undefined}
          >
            <button
              type="button"
              data-metric={metric.id}
              className={styles.button}
              ref={(node) => {
                if (copy === 0) buttonRefs.current[metric.id] = node;
              }}
              tabIndex={copy === 0 && active === metric.id ? 0 : -1}
              aria-label={aria}
              aria-expanded={isOpen}
              aria-controls={panelId}
              onFocus={() => {
                setActiveId(metric.id);
                cancelClose();
                setOpenId(metric.id);
              }}
              onPointerEnter={(event) => {
                if (event.pointerType !== "mouse") return;
                cancelClose();
                if (pinnedRef.current) return;
                setOpenId(metric.id);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse" && !pinnedRef.current) {
                  scheduleClose();
                }
              }}
              onClick={() => {
                if (suppressClick.current) return;
                if (pinned && isOpen) closePanel();
                else {
                  setPinned(true);
                  setOpenId(metric.id);
                }
              }}
            >
              <span className={styles.label}>{metric.label}</span>
              <span className={styles.reading}>
                <span className={styles.value}>
                  <RollingValue
                    value={metric.value}
                    format={metric.format}
                    locale={locale}
                    reduce={reduce}
                  />
                </span>
                <span
                  className={styles.delta}
                  data-tone={tone}
                  data-flash={flash ? "" : undefined}
                  data-empty={delta ? undefined : "true"}
                >
                  {flash && !reduce && (
                    <motion.span
                      key={seq}
                      className={styles.pulse}
                      aria-hidden="true"
                      initial={{ opacity: 0.6, scale: 1 }}
                      animate={{ opacity: 0, scale: 1.08 }}
                      transition={{
                        duration: motionTokens.duration.considered / 1000,
                        ease: [...motionTokens.ease.standard],
                      }}
                    />
                  )}
                  <span className={styles.deltaIcon} aria-hidden="true">
                    <motion.span
                      key={`${tone}-${seq}`}
                      className={styles.deltaGlyph}
                      initial={
                        reduce
                          ? false
                          : {
                              opacity: 0,
                              y: delta?.direction === -1 ? -4 : 4,
                            }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      transition={
                        reduce ? { duration: 0 } : motionTokens.spring.snappy
                      }
                    >
                      {delta?.direction === 1 ? (
                        <ArrowUp width={12} height={12} strokeWidth={2.25} />
                      ) : delta?.direction === -1 ? (
                        <ArrowDown width={12} height={12} strokeWidth={2.25} />
                      ) : (
                        <Minus width={12} height={12} strokeWidth={2.25} />
                      )}
                    </motion.span>
                  </span>
                  <span className={styles.deltaText}>
                    {delta && (
                      <>
                        <RollingValue
                          value={delta.amount}
                          format={delta.format}
                          locale={locale}
                          reduce={reduce}
                        />
                        {delta.suffix && (
                          <span className={styles.symbol}>{delta.suffix}</span>
                        )}
                      </>
                    )}
                  </span>
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );

  const openMetric = openId
    ? metrics.find((metric) => metric.id === openId)
    : undefined;
  const openHistory = openMetric
    ? openMetric.history
      ? [...openMetric.history].slice(-historyLength)
      : (histories[openMetric.id] ?? [openMetric.value])
    : [];
  const openDelta = openMetric
    ? (deltas[openMetric.id] ??
      (openHistory.length >= 2
        ? deltaFor(
            { ...openMetric, value: openHistory[openHistory.length - 1] },
            openHistory[openHistory.length - 2],
          )
        : null))
    : null;
  const spark = sparkPaths(openHistory);
  const sparkTone =
    openHistory.length >= 2
      ? openHistory[openHistory.length - 1] >= openHistory[0]
        ? "up"
        : "down"
      : undefined;
  const low = openHistory.length ? Math.min(...openHistory) : 0;
  const high = openHistory.length ? Math.max(...openHistory) : 0;
  const caption = openMetric
    ? (openMetric.caption ??
      `Last ${openHistory.length} ${openHistory.length === 1 ? "update" : "updates"}`)
    : "";
  const changeWords = openDelta
    ? `${openDelta.direction > 0 ? "Up" : "Down"} ${formatValue(openDelta.amount, locale, openDelta.format)}${openDelta.suffix}`
    : "Steady";

  return (
    <div
      ref={rootRef}
      className={[styles.ticker, className].filter(Boolean).join(" ")}
      style={style}
      role="region"
      aria-label={label}
      onKeyDown={onKeyDown}
      onPointerEnter={cancelClose}
      onPointerLeave={scheduleClose}
      onFocus={(event) => {
        if ((event.target as HTMLElement).matches(":focus-visible")) {
          paused.current = true;
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) {
          paused.current = false;
          scheduleClose();
        }
      }}
    >
      <div
        ref={viewportRef}
        className={styles.viewport}
        data-mode={mode}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div className={styles.fader}>
          <div ref={trackRef} className={styles.track}>
            {Array.from({ length: copies }, (_, copy) => group(copy))}
          </div>
        </div>
      </div>
      <AnimatePresence>
        {openMetric && (
          <motion.div
            key="panel"
            id={panelId}
            ref={panelRef}
            className={styles.panel}
            style={{ left: panelLeft }}
            onPointerEnter={cancelClose}
            onPointerLeave={scheduleClose}
            initial={
              reduce
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.94, ...sparkIn }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              reduce
                ? { opacity: 0, transition: { duration: 0 } }
                : {
                    opacity: 0,
                    scale: 0.96,
                    transition: {
                      duration: motionTokens.duration.fast,
                      ease: [...motionTokens.ease.standard],
                    },
                  }
            }
            transition={
              reduce ? { duration: 0 } : motionTokens.spring.morph
            }
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={openMetric.id}
                className={styles.panelBody}
                initial={reduce ? { opacity: 0 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{
                  opacity: 0,
                  transition: { duration: motionTokens.duration.instant },
                }}
                transition={{
                  duration: reduce ? 0 : motionTokens.duration.fast,
                }}
              >
                <div className={styles.panelHead}>
                  <span className={styles.panelLabel}>{caption}</span>
                  <span className={styles.panelChange}>{changeWords}</span>
                </div>
                <svg
                  className={styles.spark}
                  data-tone={sparkTone}
                  viewBox="0 0 220 56"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <motion.path
                    className={styles.sparkArea}
                    d={spark.area}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{
                      duration: reduce ? 0 : motionTokens.duration.standard,
                      delay: reduce ? 0 : 0.15,
                    }}
                  />
                  <motion.path
                    className={styles.sparkLine}
                    d={spark.line}
                    initial={{ pathLength: reduce ? 1 : 0 }}
                    animate={{ pathLength: 1 }}
                    transition={
                      reduce
                        ? { duration: 0 }
                        : {
                            duration: motionTokens.duration.considered / 1000 + 0.15,
                            ease: [...motionTokens.ease.enter],
                          }
                    }
                  />
                  <motion.circle
                    className={styles.sparkDot}
                    cx={spark.last[0]}
                    cy={spark.last[1]}
                    r={2.5}
                    initial={{ scale: reduce ? 1 : 0, opacity: 1 }}
                    animate={{ scale: 1 }}
                    transition={
                      reduce
                        ? { duration: 0 }
                        : {
                            delay: 0.5,
                            ...motionTokens.spring.snappy,
                          }
                    }
                  />
                </svg>
                <dl className={styles.range}>
                  <div>
                    <dt>Low</dt>
                    <dd>{formatValue(low, locale, openMetric.format)}</dd>
                  </div>
                  <div>
                    <dt>High</dt>
                    <dd>{formatValue(high, locale, openMetric.format)}</dd>
                  </div>
                </dl>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}