"use client";

import * as React from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  ChevronDown,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./now-playing.module.css";

export interface NowPlayingTrack {
  id: string;
  title: string;
  artist: string;
  /** Track length in seconds. */
  duration: number;
  artwork: string;
  artworkAlt?: string;
}

export interface NowPlayingProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "children" | "title"> {
  /** The queue. */
  tracks: NowPlayingTrack[];
  /** Controlled position in the queue. */
  index?: number;
  /** Initial position when uncontrolled. */
  defaultIndex?: number;
  /** Called when the track changes by skip or when a track ends. */
  onIndexChange?: (index: number) => void;
  /** Controlled playback state. */
  playing?: boolean;
  /** Initial playback state when uncontrolled. */
  defaultPlaying?: boolean;
  /** Called on play and pause. */
  onPlayingChange?: (playing: boolean) => void;
  /** Position in seconds from real audio. */
  currentTime?: number;
  /** Called when a drag ends, a keyboard seek lands, or Previous restarts. */
  onSeek?: (seconds: number) => void;
  /** Starts as the full player. */
  defaultExpanded?: boolean;
  /** Accessible name of the player. */
  label?: string;
}

export interface NowPlayingLevelsProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> {
  playing: boolean;
}

const MINI_HEIGHT = 64;
const EXPANDED_HEIGHT = 402;
const ART_INSET = 12;
const MINI_ARTWORK = 44;
const WAVEFORM_BARS = Array.from({ length: 54 }, (_, index) => {
  const primary = Math.abs(Math.sin(index * 0.61 + 0.8));
  const secondary = Math.abs(Math.cos(index * 1.37 + 0.25));
  return 0.2 + Math.min(0.8, primary * 0.66 + secondary * 0.34);
});

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function formatTime(value: number) {
  const seconds = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function nowPlayingGeometry(rawProgress: number, width: number) {
  const progress = clamp(rawProgress, 0, 1);
  const safeWidth = Math.max(220, width);
  const artWidth = Math.max(160, safeWidth - ART_INSET * 2);
  const playSize = 44 + 8 * progress;
  const playCenterX = safeWidth - 86 + (safeWidth / 2 - (safeWidth - 86)) * progress;
  const playCenterY = 32 + (360 - 32) * progress;
  const nextCenterX = safeWidth - 32 + (safeWidth / 2 + 76 - (safeWidth - 32)) * progress;
  const nextCenterY = playCenterY;
  const artScale = MINI_ARTWORK / artWidth + (1 - MINI_ARTWORK / artWidth) * progress;
  const visualRadius = 10 + 2 * progress;

  return {
    height: MINI_HEIGHT + (EXPANDED_HEIGHT - MINI_HEIGHT) * progress,
    artWidth,
    artVisibleHeight: artWidth * 0.62,
    artScale,
    artRadius: visualRadius / artScale,
    artY: 2 * progress,
    play: {
      x: playCenterX - playSize / 2,
      y: playCenterY - playSize / 2,
      size: playSize,
    },
    next: {
      x: nextCenterX - 22,
      y: nextCenterY - 22,
    },
  };
}

function artworkVariants(reduced: boolean) {
  if (reduced) {
    return {
      enter: { opacity: 0 },
      center: { opacity: 1 },
      exit: { opacity: 0 },
    };
  }
  return {
    enter: (direction: number) => ({
      opacity: 0,
      x: direction * 40,
      filter: `blur(${motionTokens.blur.soft}px)`,
    }),
    center: { opacity: 1, x: 0, filter: "blur(0px)" },
    exit: (direction: number) => ({
      opacity: 0,
      x: direction * -30,
      filter: `blur(${motionTokens.blur.subtle}px)`,
    }),
  };
}

export const NowPlayingLevels = React.forwardRef<HTMLSpanElement, NowPlayingLevelsProps>(
  function NowPlayingLevels({ playing, className, ...props }, ref) {
    return (
      <span
        ref={ref}
        className={cx(styles.levels, className)}
        data-playing={playing || undefined}
        aria-hidden="true"
        {...props}
      >
        <span />
        <span />
        <span />
      </span>
    );
  },
);

export const NowPlaying = React.forwardRef<HTMLElement, NowPlayingProps>(function NowPlaying(
  {
    tracks,
    index: controlledIndex,
    defaultIndex = 0,
    onIndexChange,
    playing: controlledPlaying,
    defaultPlaying = false,
    onPlayingChange,
    currentTime,
    onSeek,
    defaultExpanded = false,
    label = "Now playing",
    className,
    style,
    ...props
  },
  ref,
) {
  const reduced = useReducedMotion() ?? false;
  const rootRef = React.useRef<HTMLElement>(null);
  const playerRef = React.useRef<HTMLDivElement>(null);
  const waveformRef = React.useRef<HTMLDivElement>(null);
  const expandButtonRef = React.useRef<HTMLButtonElement>(null);
  const collapseButtonRef = React.useRef<HTMLButtonElement>(null);
  const draggingRef = React.useRef(false);
  const pointerIdRef = React.useRef<number | null>(null);
  const dragState = React.useRef({
    startY: 0,
    startProgress: 1,
    lastY: 0,
    lastAt: 0,
    velocity: 0,
    moved: false,
  });
  const timeRef = React.useRef(0);
  const [internalIndex, setInternalIndex] = React.useState(defaultIndex);
  const [internalPlaying, setInternalPlaying] = React.useState(defaultPlaying);
  const [time, setTime] = React.useState(0);
  const [direction, setDirection] = React.useState(1);
  const [expanded, setExpanded] = React.useState(defaultExpanded);
  const [dragging, setDragging] = React.useState(false);
  const [artWidth, setArtWidth] = React.useState(312);
  const previousExpanded = React.useRef(defaultExpanded);
  const progress = useMotionValue(defaultExpanded ? 1 : 0);
  const widthValue = useMotionValue(336);
  const shellHeight = useTransform(() => nowPlayingGeometry(progress.get(), widthValue.get()).height);
  const artworkScale = useTransform(() => {
    const value = nowPlayingGeometry(progress.get(), widthValue.get());
    return value.artScale;
  });
  const artworkX = useTransform(progress, [0, 1], [0, ART_INSET - 10]);
  const artworkY = useTransform(() => nowPlayingGeometry(progress.get(), widthValue.get()).artY);
  const artworkClip = useTransform(
    () => {
      const value = clamp(progress.get(), 0, 1);
      const geometry = nowPlayingGeometry(value, widthValue.get());
      return `inset(0px 0px ${(value * 38).toFixed(2)}% 0px round ${geometry.artRadius.toFixed(2)}px)`;
    },
  );
  const playX = useTransform(() => nowPlayingGeometry(progress.get(), widthValue.get()).play.x);
  const playY = useTransform(() => nowPlayingGeometry(progress.get(), widthValue.get()).play.y);
  const playSize = useTransform(
    progress,
    [0, 1],
    [nowPlayingGeometry(0, 336).play.size, nowPlayingGeometry(1, 336).play.size],
  );
  const nextX = useTransform(() => nowPlayingGeometry(progress.get(), widthValue.get()).next.x);
  const nextY = useTransform(() => nowPlayingGeometry(progress.get(), widthValue.get()).next.y);
  const miniTextOpacity = useTransform(progress, [0.01, 0.08], [1, 0]);
  const miniLevelsOpacity = useTransform(progress, [0.04, 0.32], [1, 0]);
  const infoOpacity = useTransform(progress, [0.55, 0.92], [0, 1]);
  const expandedControlOpacity = useTransform(progress, [0.68, 0.96], [0, 1]);
  const collapseOpacity = useTransform(progress, [0.94, 1], [0, 1]);
  const collapseVisibility = useTransform(progress, (value) => value > 0.94 ? "visible" : "hidden");
  const uid = React.useId();
  const panelId = `${uid}-player`;
  const count = tracks.length;
  const rawIndex = controlledIndex ?? internalIndex;
  const safeIndex = count > 0 ? ((rawIndex % count) + count) % count : 0;
  const track = tracks[safeIndex];
  const duration = track?.duration ?? 0;
  const playing = controlledPlaying ?? internalPlaying;
  const artworkMotion = artworkVariants(reduced);

  React.useImperativeHandle(ref, () => rootRef.current as HTMLElement, []);

  React.useLayoutEffect(() => {
    const node = playerRef.current;
    if (!node) return;
    const measure = () => {
      const width = node.clientWidth;
      if (width <= 0) return;
      const nextArtWidth = Math.max(160, width - ART_INSET * 2);
      widthValue.set(width);
      setArtWidth(nextArtWidth);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [widthValue]);

  React.useEffect(() => {
    const controls = animate(
      progress,
      expanded ? 1 : 0,
      reduced ? { duration: 0 } : motionTokens.spring.gentle,
    );
    return () => controls.stop();
  }, [expanded, progress, reduced]);

  React.useEffect(() => {
    if (expanded === previousExpanded.current) return;
    previousExpanded.current = expanded;
    const focusControl = () => {
      if (document.activeElement !== document.body && !playerRef.current?.contains(document.activeElement)) return;
      if (expanded) collapseButtonRef.current?.focus({ preventScroll: true });
      else expandButtonRef.current?.focus({ preventScroll: true });
    };
    if (reduced) focusControl();
    else {
      const cancel = progress.on("animationComplete", () => {
        cancel();
        focusControl();
      });
      return cancel;
    }
  }, [expanded, progress, reduced]);

  React.useEffect(() => {
    timeRef.current = 0;
    setTime(0);
  }, [safeIndex]);

  React.useEffect(() => {
    if (currentTime === undefined || draggingRef.current) return;
    const next = clamp(currentTime, 0, duration);
    timeRef.current = next;
    setTime(next);
  }, [currentTime, duration]);

  React.useEffect(() => {
    if (!playing || !track || duration <= 0) return;
    let frame = 0;
    let lastFrame = performance.now();
    let lastPublished = lastFrame;
    const tick = (now: number) => {
      const delta = Math.min(0.1, Math.max(0, (now - lastFrame) / 1000));
      lastFrame = now;
      if (!draggingRef.current) timeRef.current = Math.min(duration, timeRef.current + delta);
      if (timeRef.current >= duration) {
        timeRef.current = 0;
        setTime(0);
        if (count > 1) {
          const nextIndex = (safeIndex + 1) % count;
          setDirection(1);
          if (controlledIndex === undefined) setInternalIndex(nextIndex);
          onIndexChange?.(nextIndex);
          return;
        }
        onIndexChange?.(safeIndex);
      }
      if (now - lastPublished >= 80) {
        lastPublished = now;
        setTime(timeRef.current);
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [controlledIndex, count, duration, onIndexChange, playing, safeIndex, track]);

  const setPlaying = (next: boolean) => {
    if (controlledPlaying === undefined) setInternalPlaying(next);
    onPlayingChange?.(next);
  };

  const changeTrack = (nextIndex: number, nextDirection: number) => {
    if (count === 0) return;
    const next = ((nextIndex % count) + count) % count;
    if (next === safeIndex) return;
    timeRef.current = 0;
    setTime(0);
    setDirection(nextDirection);
    if (controlledIndex === undefined) setInternalIndex(next);
    onIndexChange?.(next);
  };

  const restartOrPrevious = () => {
    if (!track) return;
    if (timeRef.current > 3) {
      timeRef.current = 0;
      setTime(0);
      onSeek?.(0);
      return;
    }
    changeTrack(safeIndex - 1, -1);
  };

  const seek = (seconds: number, commit: boolean) => {
    const next = clamp(seconds, 0, duration);
    timeRef.current = next;
    setTime(next);
    if (commit) onSeek?.(next);
  };

  const seekFromPointer = (clientX: number) => {
    const node = waveformRef.current;
    if (!node || duration <= 0) return;
    const rect = node.getBoundingClientRect();
    const fraction = rect.width > 0 ? clamp((clientX - rect.left) / rect.width, 0, 1) : 0;
    seek(fraction * duration, false);
  };

  const onWavePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!track || duration <= 0 || event.button !== 0) return;
    draggingRef.current = true;
    pointerIdRef.current = event.pointerId;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    seekFromPointer(event.clientX);
  };

  const onWavePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || pointerIdRef.current !== event.pointerId) return;
    seekFromPointer(event.clientX);
  };

  const finishWavePointer = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || pointerIdRef.current !== event.pointerId) return;
    draggingRef.current = false;
    pointerIdRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    onSeek?.(timeRef.current);
  };

  const onWaveKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!track || duration <= 0) return;
    let next: number | null = null;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = timeRef.current - 5;
    else if (event.key === "ArrowRight" || event.key === "ArrowUp") next = timeRef.current + 5;
    else if (event.key === "PageDown") next = timeRef.current - 30;
    else if (event.key === "PageUp") next = timeRef.current + 30;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = duration;
    if (next === null) return;
    event.preventDefault();
    seek(next, true);
  };

  const onArtworkPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!expanded || event.button !== 0) return;
    progress.stop();
    const now = performance.now();
    draggingRef.current = true;
    pointerIdRef.current = event.pointerId;
    dragState.current = {
      startY: event.clientY,
      startProgress: progress.get(),
      lastY: event.clientY,
      lastAt: now,
      velocity: 0,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onArtworkPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || pointerIdRef.current !== event.pointerId) return;
    const now = performance.now();
    const deltaY = event.clientY - dragState.current.startY;
    const elapsed = Math.max(1, now - dragState.current.lastAt);
    dragState.current.velocity = (event.clientY - dragState.current.lastY) / elapsed;
    dragState.current.lastY = event.clientY;
    dragState.current.lastAt = now;
    dragState.current.moved ||= Math.abs(deltaY) > 3;
    progress.set(clamp(dragState.current.startProgress - deltaY / (EXPANDED_HEIGHT - MINI_HEIGHT), 0, 1));
    event.preventDefault();
  };

  const finishArtworkPointer = (
    event: React.PointerEvent<HTMLDivElement>,
    cancelled = false,
  ) => {
    if (!draggingRef.current || pointerIdRef.current !== event.pointerId) return;
    draggingRef.current = false;
    pointerIdRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const shouldCollapse =
      !cancelled && dragState.current.moved && (progress.get() < 0.67 || dragState.current.velocity > 0.65);
    if (shouldCollapse) {
      setExpanded(false);
    } else if (reduced) {
      progress.jump(1);
    } else {
      animate(progress, 1, motionTokens.spring.gentle);
    }
  };

  const fraction = duration > 0 ? clamp(time / duration, 0, 1) : 0;

  return (
    <section
      ref={rootRef}
      className={cx(styles.frame, className)}
      aria-label={label}
      style={style}
      {...props}
    >
      <motion.div
        ref={playerRef}
        id={panelId}
        className={styles.player}
        style={
          {
            height: track ? shellHeight : MINI_HEIGHT,
            "--art-width": `${artWidth}px`,
            "--art-visible": `${artWidth * 0.62}px`,
          } as React.CSSProperties
        }
        data-expanded={expanded || undefined}
        data-playing={playing || undefined}
        data-dragging={dragging || undefined}
        data-reduced={reduced || undefined}
        onKeyDown={(event) => {
          if (event.key === "Escape" && expanded) {
            event.preventDefault();
            setExpanded(false);
          }
        }}
      >
        {track ? (
          <>
            <motion.div
              className={styles.artwork}
              style={{ x: artworkX, y: artworkY, scale: artworkScale, clipPath: artworkClip }}
              onPointerDown={onArtworkPointerDown}
              onPointerMove={onArtworkPointerMove}
              onPointerUp={(event) => finishArtworkPointer(event)}
              onPointerCancel={(event) => finishArtworkPointer(event, true)}
            >
              <AnimatePresence
                initial={false}
                custom={direction}
                mode="popLayout"
              >
                <motion.img
                  key={track.id}
                  src={track.artwork}
                  alt={track.artworkAlt ?? ""}
                  custom={direction}
                  variants={artworkMotion}
                  initial={reduced ? false : "enter"}
                  animate={reduced ? { opacity: 1 } : "center"}
                  exit={reduced ? { opacity: 0 } : "exit"}
                  transition={reduced ? { duration: 0 } : motionTokens.spring.gentle}
                  draggable={false}
                />
              </AnimatePresence>
            </motion.div>

            <motion.button
              ref={collapseButtonRef}
              type="button"
              className={styles.collapseButton}
              style={{ opacity: collapseOpacity, visibility: collapseVisibility }}
              aria-label="Collapse player"
              aria-expanded={expanded}
              aria-controls={panelId}
              inert={!expanded}
              aria-hidden={!expanded || undefined}
              whileTap={reduced ? undefined : { scale: motionTokens.press.scale }}
              onClick={() => setExpanded(false)}
            >
              <ChevronDown size={18} aria-hidden="true" />
            </motion.button>

            <button
              ref={expandButtonRef}
              type="button"
              className={styles.expandButton}
              aria-label="Expand player"
              aria-expanded={expanded}
              aria-controls={panelId}
              inert={expanded}
              aria-hidden={expanded || undefined}
              onClick={() => setExpanded(true)}
            />

            <motion.div
              className={styles.miniCopy}
              style={{ opacity: miniTextOpacity }}
              aria-hidden={expanded || undefined}
              inert={expanded}
            >
              <strong>{track.title}</strong>
              <span>{track.artist}</span>
            </motion.div>

            <motion.span
              className={styles.miniLevels}
              style={{ opacity: miniLevelsOpacity }}
              aria-hidden="true"
              inert={expanded}
            >
              <NowPlayingLevels playing={playing} />
            </motion.span>

            <motion.div
              className={styles.expandedInfo}
              style={{ opacity: infoOpacity }}
              aria-hidden={!expanded || undefined}
              inert={!expanded}
            >
              <div className={styles.trackCopy}>
                <AnimatePresence
                  initial={false}
                  custom={direction}
                  mode="popLayout"
                >
                  <motion.div
                    key={track.id}
                    custom={direction}
                    initial={reduced ? false : { opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : {
                            duration: motionTokens.duration.standard,
                            ease: [...motionTokens.ease.enter],
                          }
                    }
                  >
                    <h3>{track.title}</h3>
                    <p>{track.artist}</p>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className={styles.scrubber}>
                <div
                  ref={waveformRef}
                  className={styles.waveform}
                  role="slider"
                  tabIndex={0}
                  aria-label="Playback position"
                  aria-valuemin={0}
                  aria-valuemax={Math.round(duration)}
                  aria-valuenow={Math.round(time)}
                  aria-valuetext={`${formatTime(time)} of ${formatTime(duration)}`}
                  onPointerDown={onWavePointerDown}
                  onPointerMove={onWavePointerMove}
                  onPointerUp={finishWavePointer}
                  onPointerCancel={finishWavePointer}
                  onKeyDown={onWaveKeyDown}
                >
                  {WAVEFORM_BARS.map((level, barIndex) => (
                    <span
                      key={barIndex}
                      className={styles.waveBar}
                      data-played={
                        (barIndex + 0.5) / WAVEFORM_BARS.length <= fraction || undefined
                      }
                      style={{ "--bar-height": `${Math.round(level * 100)}%` } as React.CSSProperties}
                    />
                  ))}
                </div>
                <div className={styles.times} aria-hidden="true">
                  <span>{formatTime(time)}</span>
                  <span>-{formatTime(Math.max(0, duration - time))}</span>
                </div>
              </div>
            </motion.div>

            <motion.button
              type="button"
              className={cx(styles.control, styles.previousControl)}
              style={{ opacity: expandedControlOpacity }}
              aria-label="Previous track"
              inert={!expanded}
              aria-hidden={!expanded || undefined}
              whileTap={reduced ? undefined : { scale: motionTokens.press.scale }}
              onClick={restartOrPrevious}
            >
              <SkipBack size={18} aria-hidden="true" strokeWidth={1.6} />
            </motion.button>

            <motion.button
              type="button"
              className={cx(styles.control, styles.playControl)}
              style={{ x: playX, y: playY, width: playSize, height: playSize }}
              aria-label={playing ? "Pause" : "Play"}
              whileTap={reduced ? undefined : { scale: motionTokens.press.scale }}
              onClick={() => setPlaying(!playing)}
            >
              {playing ? (
                <Pause size={18} aria-hidden="true" strokeWidth={1.6} />
              ) : (
                <Play size={18} aria-hidden="true" strokeWidth={1.6} />
              )}
            </motion.button>

            <motion.button
              type="button"
              className={cx(styles.control, styles.nextControl)}
              style={{ x: nextX, y: nextY }}
              aria-label="Next track"
              whileTap={reduced ? undefined : { scale: motionTokens.press.scale }}
              onClick={() => changeTrack(safeIndex + 1, 1)}
            >
              <SkipForward size={18} aria-hidden="true" strokeWidth={1.6} />
            </motion.button>
          </>
        ) : (
          <div className={styles.empty}>No tracks queued.</div>
        )}

        <span className={styles.srOnly} role="status" aria-live="polite">
          {track
            ? `${track.title} by ${track.artist}. ${playing ? "Playing" : "Paused"}.`
            : "No tracks queued."}
        </span>
      </motion.div>
    </section>
  );
});
