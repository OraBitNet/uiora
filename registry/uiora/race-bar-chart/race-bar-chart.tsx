"use client";

import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from "react";
import {
  motion,
  useInView,
  useReducedMotion,
} from "motion/react";
import {
  formatCompact,
  formatNumber,
  seriesColor,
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
  const inView = useInView(figure, { once: true, amount: 0.3 });
  const [ownFrame, setOwnFrame] = useState(defaultFrame);
  const [ownPlaying, setOwnPlaying] = useState(defaultPlaying);
  const [started, setStarted] = useState(false);
  const currentFrame = frames.length
    ? clamp(frame ?? ownFrame, 0, frames.length - 1)
    : 0;
  const currentPlaying = playing ?? ownPlaying;
  const data = frames[currentFrame] ?? { period: "", values: {} };
  const count = Math.max(1, Math.min(20, bars));
  const format = (value: number) =>
    formatValue
      ? formatValue(value)
      : formatNumber(value, "en-US", { maximumFractionDigits: 0 });
  const compact = (value: number) =>
    formatValue ? formatValue(value) : formatCompact(value);
  const ranked = [...items]
    .map((item) => ({
      ...item,
      value: Math.max(0, data.values[item.id] ?? 0),
    }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
  const peak = Math.max(1, ...ranked.map((item) => item.value));
  const total = ranked.reduce((sum, item) => sum + item.value, 0);
  const empty = items.length === 0 || frames.length === 0;

  const setFrame = (next: number) => {
    const value = clamp(next, 0, Math.max(0, frames.length - 1));
    if (frame === undefined) setOwnFrame(value);
    onFrameChange?.(value);
  };
  const setPlaying = (next: boolean) => {
    if (playing === undefined) setOwnPlaying(next);
    onPlayingChange?.(next);
  };

  useEffect(() => {
    if (!autoPlay || reduced || started || !inView || empty) return;
    setStarted(true);
    if (!currentPlaying) setPlaying(true);
  }, [
    autoPlay,
    currentPlaying,
    empty,
    inView,
    reduced,
    started,
  ]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!currentPlaying || reduced || empty) return;
    const timer = window.setTimeout(() => {
      if (currentFrame >= frames.length - 1) {
        if (loop) setFrame(0);
        else setPlaying(false);
      } else {
        setFrame(currentFrame + 1);
      }
    }, Math.max(240, frameDuration));
    return () => window.clearTimeout(timer);
  }, [
    currentFrame,
    currentPlaying,
    empty,
    frameDuration,
    frames.length,
    loop,
    reduced,
  ]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Pause when a controlled parent removes the chart. */
  useEffect(
    () => () => {
      if (playing === undefined) setOwnPlaying(false);
    },
    [playing],
  );

  const summary = empty
    ? `${label}. No ranking data.`
    : `${label}. ${data.period}. ${ranked
        .slice(0, count)
        .map((item) => `${item.label} ${format(item.value)}`)
        .join(". ")}.`;

  return (
    <figure
      ref={figure}
      className={cx(styles.figure, className)}
      aria-label={label}
    >
      {empty ? (
        <p className={styles.empty}>No ranking data</p>
      ) : (
        <>
          <div className={styles.periodRow}>
            <strong>{data.period}</strong>
            <span>
              Total{" "}
              <strong>
                {formatTick ? formatTick(total) : compact(total)}
              </strong>
            </span>
          </div>

          <div
            className={styles.plot}
            style={
              {
                "--race-count": count,
              } as CSSProperties
            }
            role="img"
            aria-label={summary}
          >
            <div className={styles.axis} aria-hidden="true">
              <span>{formatTick ? formatTick(peak) : compact(peak)}</span>
            </div>
            <div className={styles.grid} aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            {ranked.map((item, rank) => {
              const groupIndex = groups?.findIndex(
                (group) => group.id === item.group,
              );
              const visible = rank < count && item.value > 0;
              return (
                <motion.div
                  key={item.id}
                  className={styles.row}
                  data-highlight={
                    highlight === item.id || undefined
                  }
                  data-hidden={!visible || undefined}
                  initial={false}
                  animate={{
                    y: `${(visible ? rank : count + 1) * 44}px`,
                    opacity: visible ? 1 : 0,
                  }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : {
                          type: "spring",
                          stiffness: 230,
                          damping: 28,
                        }
                  }
                >
                  <span className={styles.rowLabel}>
                    {groups && (
                      <span
                        className={styles.groupDot}
                        style={
                          {
                            "--race-color": seriesColor(
                              Math.max(0, groupIndex ?? 0),
                            ),
                          } as CSSProperties
                        }
                        aria-hidden="true"
                      />
                    )}
                    <span>{item.label}</span>
                  </span>
                  <span className={styles.track}>
                    <motion.span
                      className={styles.bar}
                      style={
                        {
                          "--race-color": groups
                            ? seriesColor(Math.max(0, groupIndex ?? 0))
                            : "var(--series-1)",
                        } as CSSProperties
                      }
                      initial={false}
                      animate={{
                        width: `${(item.value / peak) * 100}%`,
                      }}
                      transition={
                        reduced
                          ? { duration: 0 }
                          : {
                              type: "spring",
                              stiffness: 200,
                              damping: 30,
                            }
                      }
                    />
                  </span>
                  <span className={styles.value}>{compact(item.value)}</span>
                </motion.div>
              );
            })}
          </div>

          {groups && groups.length > 0 && (
            <div className={styles.legend} role="group" aria-label="Groups">
              {groups.map((group, index) => (
                <span key={group.id} className={styles.legendItem}>
                  <span
                    className={styles.legendSwatch}
                    style={
                      {
                        "--race-color": seriesColor(index),
                      } as CSSProperties
                    }
                    aria-hidden="true"
                  />
                  {group.label}
                </span>
              ))}
            </div>
          )}

          <div className={styles.timeline}>
            <button
              type="button"
              className={styles.play}
              aria-label={
                currentPlaying ? "Pause ranking playback" : "Play ranking"
              }
              aria-pressed={currentPlaying}
              onClick={() => {
                if (
                  !currentPlaying &&
                  currentFrame >= frames.length - 1 &&
                  !loop
                ) {
                  setFrame(0);
                }
                setPlaying(!currentPlaying);
              }}
            >
              {currentPlaying ? (
                <span className={styles.pauseIcon} aria-hidden="true" />
              ) : (
                <span className={styles.playIcon} aria-hidden="true" />
              )}
            </button>
            <div className={styles.sliderWrap}>
              <input
                className={styles.slider}
                type="range"
                min={0}
                max={Math.max(0, frames.length - 1)}
                step={1}
                value={currentFrame}
                aria-label={`${label} period`}
                aria-valuetext={data.period}
                onChange={(event) => {
                  setPlaying(false);
                  setFrame(Number(event.currentTarget.value));
                }}
              />
              <span className={styles.rangeLabels} aria-hidden="true">
                <span>{frames[0]?.period}</span>
                <span>{frames[frames.length - 1]?.period}</span>
              </span>
            </div>
          </div>
        </>
      )}

      <p className={styles.srOnly}>{summary}</p>
      {!empty && (
        <div className={styles.srOnly}>
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">Period</th>
                <th scope="col">Item</th>
                <th scope="col">Value</th>
              </tr>
            </thead>
            <tbody>
              {frames.flatMap((entry) =>
                items.map((item) => (
                  <tr key={`${entry.period}:${item.id}`}>
                    <th scope="row">{entry.period}</th>
                    <td>{item.label}</td>
                    <td>{format(entry.values[item.id] ?? 0)}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      )}
      <p className={styles.srOnly} aria-live="polite">
        {currentPlaying ? "Playing" : ""}
      </p>
    </figure>
  );
}
