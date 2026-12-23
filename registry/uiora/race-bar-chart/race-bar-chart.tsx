"use client";

import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type Ref,
} from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion } from "motion/react";
import {
  chartSpring,
  formatCompact,
  formatShare,
  niceTicks,
  seriesColor,
  useElementWidth,
  VisuallyHidden,
} from "../chart-primitives/chart-primitives";
import { cx } from "../lib/cx";
import styles from "./race-bar-chart.module.css";

export interface RaceBarItem {
  id: string;
  label: string;
  group?: string;
}

export interface RaceBarFrame {
  period: string;
  values: Record<string, number>;
}

export interface RaceBarGroup {
  id: string;
  label: string;
}

export interface RaceBarChartProps {
  items: RaceBarItem[];
  frames: RaceBarFrame[];
  /** What is ranked. Names the chart, summary, and data table. */
  label: string;
  groups?: RaceBarGroup[];
  formatValue?: (value: number) => string;
  formatTick?: (value: number) => string;
  /** Bars shown at once. */
  bars?: number;
  /** Controlled frame index. */
  frame?: number;
  defaultFrame?: number;
  onFrameChange?: (index: number) => void;
  /** Controlled playback. */
  playing?: boolean;
  defaultPlaying?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  /** Starts playing the first time the chart scrolls into view. */
  autoPlay?: boolean;
  frameDuration?: number;
  loop?: boolean;
  /** Item id whose label and value are emphasized. */
  highlight?: string;
  ref?: Ref<HTMLElement>;
  className?: string;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function RaceBarChart({
  items,
  frames,
  label,
  groups,
  formatValue,
  formatTick,
  bars = 8,
  frame,
  defaultFrame = 0,
  onFrameChange,
  playing,
  defaultPlaying = false,
  onPlayingChange,
  autoPlay = true,
  frameDuration = 1400,
  loop = false,
  highlight,
  ref,
  className,
}: RaceBarChartProps) {
  const figure = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => figure.current as HTMLElement);
  const reduced = !!useReducedMotion();
  const inView = useInView(figure, { amount: 0.25 });
  const width = useElementWidth(figure, 640);
  const [ownFrame, setOwnFrame] = useState(defaultFrame);
  const [ownPlaying, setOwnPlaying] = useState(defaultPlaying);
  const [started, setStarted] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const last = Math.max(0, frames.length - 1);
  const current = clamp(Math.round(frame ?? ownFrame), 0, last);
  const running = playing ?? ownPlaying;
  const empty = !items.length || !frames.length;
  const count = Math.min(items.length, clamp(Math.floor(bars), 1, 20));
  const clock = useMotionValue(current);
  const [time, setTime] = useState(current);
  const format = formatValue ?? formatCompact;
  const tick = formatTick ?? format;
  const setFrame = (index: number) => {
    const next = clamp(index, 0, last);
    if (frame === undefined) setOwnFrame(next);
    onFrameChange?.(next);
  };
  const setPlaying = (next: boolean) => {
    setStarted(true);
    if (playing === undefined) setOwnPlaying(next);
    onPlayingChange?.(next);
  };
  const toggle = () => {
    if (!running && current >= last) setFrame(0);
    setPlaying(!running);
  };

  useEffect(() => {
    if (autoPlay && !started && !reduced && !empty && last && inView && playing === undefined) {
      setPlaying(true);
    }
  }, [autoPlay, started, reduced, empty, last, inView, playing]);

  useEffect(() => clock.on("change", setTime), [clock]);

  useEffect(() => {
    if (empty) return;
    const duration = Math.max(240, frameDuration);
    if (!running || !inView || !last) {
      if (reduced) clock.jump(current);
      else if (Math.floor(clock.get()) !== current) {
        const animation = animate(clock, current, chartSpring.glide);
        return () => animation.stop();
      }
      return;
    }
    const advance = () => {
      if (current < last) setFrame(current + 1);
      else if (loop) setFrame(0);
      else setPlaying(false);
    };
    if (reduced || current === last) {
      clock.jump(current);
      const timer = window.setTimeout(advance, current === last && !loop ? 0 : duration);
      return () => clearTimeout(timer);
    }
    if (Math.floor(clock.get()) !== current) clock.jump(current);
    const animation = animate(clock, current + 1, {
      duration: ((current + 1 - clock.get()) * duration) / 1000,
      ease: "linear",
      onComplete: advance,
    });
    return () => animation.stop();
  }, [clock, current, empty, frameDuration, inView, last, loop, reduced, running]);

  const table = useMemo(() => (
    <table>
      <caption>{label}</caption>
      <thead>
        <tr>
          <th scope="col">Item</th>
          {frames.map((entry) => <th key={entry.period} scope="col">{entry.period}</th>)}
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id}>
            <th scope="row">{item.label}</th>
            {frames.map((entry) => <td key={entry.period}>{format(entry.values[item.id] ?? 0)}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  ), [format, frames, items, label]);

  if (empty) {
    return (
      <figure ref={figure} className={cx(styles.figure, className)} aria-label={label}>
        <p className={styles.empty}>No ranking data</p>
      </figure>
    );
  }

  const elapsed = clamp(time, 0, last);
  const index = Math.floor(elapsed);
  const period = frames[Math.round(elapsed)].period;
  const progress = last ? elapsed / last : 0;
  const ranked = items.map((item) => {
    const from = frames[index].values[item.id] ?? 0;
    const to = frames[index + 1]?.values[item.id] ?? from;
    const value = Math.max(0, from + (to - from) * (elapsed - index));
    return { ...item, value };
  }).sort((left, right) => right.value - left.value);
  const peak = Math.max(1, ranked[0].value);
  const total = ranked.reduce((sum, item) => sum + item.value, 0);
  const compact = width < 400;
  const labelWidth = compact ? 0 : Math.min(140, Math.round(width * 0.23));
  const valueWidth = Math.min(100, Math.max(60, format(peak).length * 8 + 12));
  const plotWidth = Math.max(1, width - labelWidth - valueWidth);
  const ticks = niceTicks(0, peak, Math.max(2, Math.round(plotWidth / 88))).filter((value) => value > 0);
  const rank = ranked.findIndex((item) => item.id === activeId);
  const active = rank >= 0 && rank < count ? ranked[rank] : undefined;
  const previousIndex = Math.max(0, Math.round(elapsed) - 1);
  const previous = active ? frames[previousIndex].values[active.id] ?? 0 : 0;
  const delta = active && previous ? (active.value - previous) / previous : 0;
  const go = (next: number) => {
    setPlaying(false);
    setFrame(next);
    if (next === current) clock.jump(current);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const periodKeys: Record<string, number> = {
      ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: last,
    };
    if (event.key === " " || event.key === "Enter") toggle();
    else if (event.key === "Escape") setActiveId(null);
    else if (periodKeys[event.key] !== undefined) go(periodKeys[event.key]);
    else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setActiveId(ranked[clamp(rank + direction, 0, count - 1)].id);
    } else return;
    event.preventDefault();
  };
  const tipWidth = Math.min(width, 192);
  const tipCenter = labelWidth + (active?.value ?? 0) / peak * plotWidth * 0.75;
  return (
    <figure ref={figure} className={cx(styles.figure, className)} aria-label={label}>
      <div className={styles.periodRow}>
        <motion.strong
          key={period}
          initial={reduced ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={chartSpring.snappy}
        >{period}</motion.strong>
        <span>Total {format(total)}</span>
      </div>
      <div
        className={styles.plot}
        data-compact={compact || undefined}
        style={{ height: 24 + count * 36, "--label-width": `${labelWidth}px`, "--value-width": `${valueWidth}px` } as CSSProperties}
        role="application"
        tabIndex={0}
        aria-label={`${label}. Space plays or pauses, left and right step periods, up and down read ranks.`}
        onKeyDown={onKeyDown}
        onBlur={() => setActiveId(null)}
        onPointerLeave={() => setActiveId(null)}
      >
        <div className={styles.grid} aria-hidden="true">
          {ticks.map((value) => <span key={value} style={{ left: `${value / peak * 100}%` }}><span>{tick(value)}</span></span>)}
        </div>
        {ranked.map((item, position) => {
          const groupIndex = groups?.findIndex((group) => group.id === item.group) ?? 0;
          const visible = position < count;
          const barWidth = item.value / peak * plotWidth;
          return (
            <motion.div
              key={item.id}
              className={styles.row}
              data-highlight={highlight === item.id || undefined}
              data-active={active?.id === item.id || undefined}
              data-dim={Boolean(active && active.id !== item.id) || undefined}
              aria-hidden="true"
              style={{ "--race-color": seriesColor(Math.max(0, groupIndex)), pointerEvents: visible ? "auto" : "none" } as CSSProperties}
              initial={false}
              animate={{ y: Math.min(position, count) * 36, opacity: visible ? 1 : 0 }}
              transition={reduced ? { duration: 0 } : chartSpring.glide}
              onPointerEnter={() => setActiveId(item.id)}
              onPointerDown={() => setActiveId(item.id)}
            >
              <span className={styles.bar} style={{ width: barWidth }} />
              <span className={styles.rowLabel} style={compact ? { minWidth: barWidth, maxWidth: plotWidth } : undefined}>
                {item.label}
              </span>
              <span className={styles.value} style={compact ? undefined : { left: labelWidth + barWidth + 8 }}>{format(item.value)}</span>
            </motion.div>
          );
        })}
        {active && (
          <div
            className={styles.tip}
            style={{
              width: tipWidth,
              left: clamp(tipCenter - tipWidth / 2, 0, width - tipWidth),
              top: clamp(rank < 3 ? 60 + rank * 36 : rank * 36 - 76, 0, Math.max(0, count * 36 - 80)),
            }}
            aria-hidden="true"
          >
            <span>{active.label}</span>
            <strong>{format(active.value)}</strong>
            <span>Rank {rank + 1} of {items.length}, {formatShare(total ? active.value / total : 0)} of total</span>
            {previous > 0 && Math.round(elapsed) > 0 && <span>{delta > 0 ? "+" : ""}{formatShare(delta)} vs {frames[previousIndex].period}</span>}
          </div>
        )}
      </div>
      {groups && groups.length > 0 && (
        <div className={styles.legend} role="group" aria-label="Groups">
          {groups.map((group, position) => (
            <span key={group.id} className={styles.legendItem}>
              <span className={styles.legendSwatch} style={{ "--race-color": seriesColor(position) } as CSSProperties} aria-hidden="true" />
              {group.label}
            </span>
          ))}
        </div>
      )}
      <div className={styles.timeline}>
        <button
          type="button"
          className={styles.play}
          aria-label={running ? "Pause ranking playback" : "Play ranking"}
          aria-pressed={running}
          disabled={!last}
          onClick={toggle}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
            {running ? <><rect x="2" y="2" width="4" height="12" rx="1.5" /><rect x="10" y="2" width="4" height="12" rx="1.5" /></> : <path d="M3 4Q3 1 6 2.5L12 6Q15 8 12 10L6 13.5Q3 15 3 12Z" />}
          </svg>
        </button>
        <div className={styles.sliderWrap}>
          <div className={styles.rail} aria-hidden="true">
            <span style={{ width: `${progress * 100}%` }} />
            {frames.slice(1, -1).map((entry, position) => (
              <i key={entry.period} style={{ left: `${(position + 1) / last * 100}%` }} data-past={position < elapsed - 1 || undefined} />
            ))}
            <b style={{ left: `${progress * 100}%` }} />
          </div>
          <input
            className={styles.slider}
            type="range"
            min={0}
            max={last}
            step={1}
            value={current}
            aria-label={`${label} period`}
            aria-valuetext={frames[current].period}
            onPointerDown={() => setPlaying(false)}
            onChange={(event) => go(Number(event.currentTarget.value))}
          />
          <span className={styles.rangeLabels} aria-hidden="true">
            <span>{frames[0].period}</span>
            <span>{frames[last].period}</span>
          </span>
        </div>
      </div>
      <VisuallyHidden>
        {table}
        <p aria-live="polite" aria-atomic="true">
          {active ? `${active.label}, rank ${rank + 1}, ${format(frames[current].values[active.id] ?? 0)}` : !running ? `${frames[current].period}, ${ranked[0].label} leads` : "Playing"}
        </p>
      </VisuallyHidden>
    </figure>
  );
}
