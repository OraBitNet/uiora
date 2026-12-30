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
import type { AnimationPlaybackControls, MotionStyle, Transition } from "motion/react";
import { Check, RotateCw, TriangleAlert } from "lucide-react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./stretch-refresh.module.css";

export interface StretchRefreshProps<T> {
  /** Feed title. It also names the scrollable region. */
  title: string;
  /** Supporting line below the title; changing it animates in place. */
  subtitle?: string;
  /** Rows rendered inside the pullable viewport. New keys enter and shift the list elastically. */
  items: readonly T[];
  /** Stable identity for each row; also drives insertion, exit, and layout animation. */
  getKey: (item: T) => string;
  /** Render the row content. The component owns row padding, separators, and motion. */
  renderItem: (item: T) => React.ReactNode;
  /** Async refresh. Resolve with a short result message, or leave it empty for `doneLabel`. */
  onRefresh: () => Promise<string | void>;
  /** Visual pull distance, in pixels, required to arm the refresh. */
  threshold?: number;
  /** Status shown after a successful refresh without a custom message. */
  doneLabel?: string;
  /** Status shown when `onRefresh` rejects. */
  errorLabel?: string;
  /** Accessible label for the header refresh button. */
  refreshLabel?: string;
  /** Additional class names for the outer card. */
  className?: string;
}

type Phase = "idle" | "pulling" | "armed" | "refreshing" | "done";
type PullSource = "pointer" | "wheel" | "touch";
interface RefreshResult {
  ok: boolean;
  label: string;
}
interface GestureState {
  source: PullSource | null;
  pulling: boolean;
  startY: number;
  raw: number;
  pointer: number;
  lastWheel: number;
  wheelTimer: number;
  suppressClick: boolean;
}

const noMotion: Transition = { duration: 0 };
const textEnter = {
  duration: motionTokens.duration.standard,
  ease: [...motionTokens.ease.enter] as [number, number, number, number],
};
const textExit = {
  duration: motionTokens.duration.instant,
  ease: [...motionTokens.ease.standard] as [number, number, number, number],
};

/** A soft rubber-band curve: the content can keep moving, but never runs away. */
function resist(distance: number) {
  return (196 * distance) / (0.7 * distance + 280);
}

function unresist(distance: number) {
  if (distance >= 279) return 11200;
  return (280 * distance) / (0.7 * (280 - distance));
}

function SwapText({ text, reduced }: { text: string; reduced: boolean }) {
  return (
    <span className={styles.rise}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={text}
          className={styles.riseItem}
          initial={
            reduced
              ? { opacity: 0 }
              : { opacity: 0, y: "0.35em", filter: `blur(${motionTokens.blur.soft}px)` }
          }
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{
            opacity: 0,
            y: "-0.3em",
            filter: `blur(${motionTokens.blur.subtle}px)`,
            transition: reduced ? noMotion : textExit,
          }}
          transition={reduced ? { duration: motionTokens.duration.fast } : textEnter}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function StretchRefreshInner<T>(
  {
    title,
    subtitle,
    items,
    getKey,
    renderItem,
    onRefresh,
    threshold = 72,
    doneLabel = "Up to date",
    errorLabel = "Couldn’t refresh",
    refreshLabel = "Refresh",
    className,
  }: StretchRefreshProps<T>,
  forwardedRef: React.ForwardedRef<HTMLElement>,
) {
  const rootRef = React.useRef<HTMLElement>(null);
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion() ?? false;
  const titleId = React.useId();
  const subtitleId = React.useId();
  const [phase, setPhase] = React.useState<Phase>("idle");
  const [result, setResult] = React.useState<RefreshResult | null>(null);
  const phaseRef = React.useRef<Phase>("idle");
  const alive = React.useRef(true);
  const closeTimer = React.useRef(0);
  const runAnimation = React.useRef<AnimationPlaybackControls | null>(null);
  const gesture = React.useRef<GestureState>({
    source: null,
    pulling: false,
    startY: 0,
    raw: 0,
    pointer: -1,
    lastWheel: Number.NEGATIVE_INFINITY,
    wheelTimer: 0,
    suppressClick: false,
  });

  const pull = useMotionValue(0);
  const tension = useMotionValue(0);
  const run = useMotionValue(0);
  const progress = useTransform(pull, (value) => Math.min(1, value / threshold));
  const trayY = useTransform(pull, (value) => (value - 34) / 2);
  const trayOpacity = useTransform(pull, [4, 28], [0, 1]);
  const peel = useTransform(pull, [0, 40], [0, 1]);
  const runX = useTransform(run, (value) => `${value * 150}%`);

  React.useImperativeHandle(forwardedRef, () => rootRef.current as HTMLElement);

  const setPhaseValue = React.useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const settle = React.useCallback(() => {
    pull.stop();
    tension.stop();
    const transition: Transition = reduced ? noMotion : motionTokens.spring.smooth;
    animate(pull, 0, transition);
    animate(tension, 0, transition);
  }, [pull, reduced, tension]);

  const runRefresh = React.useCallback(async () => {
    const state = gesture.current;
    if (phaseRef.current === "refreshing" || phaseRef.current === "done") return;

    window.clearTimeout(state.wheelTimer);
    window.clearTimeout(closeTimer.current);
    state.source = null;
    state.pulling = false;
    state.pointer = -1;
    state.raw = 0;
    setResult(null);
    setPhaseValue("refreshing");

    animate(pull, 60, reduced ? noMotion : motionTokens.spring.smooth);
    animate(tension, 0, reduced ? noMotion : motionTokens.spring.smooth);
    run.set(0);
    runAnimation.current?.stop();
    if (!reduced) {
      runAnimation.current = animate(run, 1, {
        duration: 0.7,
        ease: [...motionTokens.ease.inOut],
        repeat: Number.POSITIVE_INFINITY,
        repeatType: "mirror",
      });
    }

    if ((viewportRef.current?.scrollTop ?? 0) > 0) {
      viewportRef.current?.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    }

    let next: RefreshResult;
    try {
      const message = await onRefresh();
      next = { ok: true, label: message || doneLabel };
    } catch {
      next = { ok: false, label: errorLabel };
    }
    if (!alive.current) return;

    runAnimation.current?.stop();
    runAnimation.current = null;
    run.set(0);
    setResult(next);
    setPhaseValue("done");

    closeTimer.current = window.setTimeout(
      () => {
        if (!alive.current) return;
        animate(pull, 0, {
          ...(reduced ? noMotion : motionTokens.spring.smooth),
          onComplete: () => {
            if (alive.current && phaseRef.current === "done") {
              setPhaseValue("idle");
            }
          },
        });
      },
      next.ok ? 1200 : 1800,
    );
  }, [
    doneLabel,
    errorLabel,
    onRefresh,
    pull,
    reduced,
    run,
    setPhaseValue,
    tension,
    threshold,
  ]);

  const beginPull = React.useCallback(
    (source: PullSource, clientY: number) => {
      const state = gesture.current;
      if (
        state.source ||
        phaseRef.current !== "idle" ||
        (viewportRef.current?.scrollTop ?? 0) > 0
      ) {
        return false;
      }
      pull.stop();
      tension.stop();
      const raw = unresist(pull.get());
      state.source = source;
      state.pulling = raw > 0;
      state.raw = raw;
      state.startY = clientY - raw;
      return true;
    },
    [pull, tension],
  );

  const updatePull = React.useCallback(
    (raw: number) => {
      const state = gesture.current;
      state.raw = Math.max(0, raw);
      const next = resist(state.raw);
      pull.set(next);
      tension.set(next);
      const nextPhase = next >= threshold ? "armed" : "pulling";
      if (phaseRef.current !== nextPhase) setPhaseValue(nextPhase);
    },
    [pull, setPhaseValue, tension, threshold],
  );

  const endPull = React.useCallback(() => {
    const state = gesture.current;
    if (!state.source) return;
    const wasPulling = state.pulling;
    window.clearTimeout(state.wheelTimer);
    state.source = null;
    state.pulling = false;
    state.pointer = -1;
    state.raw = 0;
    if (!wasPulling) return;
    if (phaseRef.current === "armed") {
      void runRefresh();
      return;
    }
    setPhaseValue("idle");
    settle();
  }, [runRefresh, setPhaseValue, settle]);

  const movePull = React.useCallback(
    (clientY: number, minimum: number) => {
      const state = gesture.current;
      const distance = clientY - state.startY;
      if (!state.pulling) {
        if (distance < 0) {
          state.source = null;
          state.pointer = -1;
          return false;
        }
        if (distance <= minimum) return false;
        state.pulling = true;
      }
      updatePull(distance);
      return true;
    },
    [updatePull],
  );

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch" || event.button !== 0) return;
    if (beginPull("pointer", event.clientY)) {
      gesture.current.pointer = event.pointerId;
    }
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const state = gesture.current;
    if (state.source !== "pointer" || state.pointer !== event.pointerId) return;
    const wasPulling = state.pulling;
    if (!movePull(event.clientY, 4)) return;
    if (!wasPulling) {
      event.currentTarget.setPointerCapture(event.pointerId);
      window.getSelection()?.removeAllRanges();
    }
  }

  function onPointerEnd(event: React.PointerEvent<HTMLDivElement>) {
    const state = gesture.current;
    if (state.source !== "pointer" || state.pointer !== event.pointerId) return;
    if (state.pulling) {
      state.suppressClick = true;
      window.setTimeout(() => {
        state.suppressClick = false;
      }, 0);
    }
    endPull();
  }

  function onPointerCancel(event: React.PointerEvent<HTMLDivElement>) {
    const state = gesture.current;
    if (state.source !== "pointer" || state.pointer !== event.pointerId) return;
    const wasPulling = state.pulling;
    state.source = null;
    state.pulling = false;
    state.pointer = -1;
    state.raw = 0;
    if (wasPulling) {
      setPhaseValue("idle");
      settle();
    }
  }

  const onWheel = React.useEffectEvent((event: WheelEvent) => {
    const state = gesture.current;
    const delta =
      event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1);
    const elapsed = event.timeStamp - state.lastWheel;
    state.lastWheel = event.timeStamp;

    if (state.source !== "wheel") {
      if (
        delta >= 0 ||
        elapsed < 180 ||
        Math.abs(event.deltaX) > Math.abs(delta) ||
        !beginPull("wheel", 0)
      ) {
        return;
      }
      state.pulling = true;
    }

    event.preventDefault();
    updatePull(state.raw - delta);
    window.clearTimeout(state.wheelTimer);
    if (state.raw <= 0) {
      endPull();
      return;
    }
    state.wheelTimer = window.setTimeout(endPull, 160);
  });

  const onTouchStart = React.useEffectEvent((event: TouchEvent) => {
    if (event.touches.length === 1) beginPull("touch", event.touches[0].clientY);
  });

  const onTouchMove = React.useEffectEvent((event: TouchEvent) => {
    if (gesture.current.source !== "touch" || event.touches.length !== 1) return;
    if (movePull(event.touches[0].clientY, 0) && event.cancelable) {
      event.preventDefault();
    }
  });

  const onTouchEnd = React.useEffectEvent(() => {
    if (gesture.current.source === "touch") endPull();
  });

  React.useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      window.clearTimeout(gesture.current.wheelTimer);
      window.clearTimeout(closeTimer.current);
      runAnimation.current?.stop();
      pull.stop();
      tension.stop();
    };
  }, [pull, tension]);

  React.useEffect(() => {
    const node = viewportRef.current;
    if (!node) return;
    const wheel = (event: WheelEvent) => onWheel(event);
    const touchStart = (event: TouchEvent) => onTouchStart(event);
    const touchMove = (event: TouchEvent) => onTouchMove(event);
    const touchEnd = () => onTouchEnd();
    node.addEventListener("wheel", wheel, { passive: false });
    node.addEventListener("touchstart", touchStart, { passive: true });
    node.addEventListener("touchmove", touchMove, { passive: false });
    node.addEventListener("touchend", touchEnd);
    node.addEventListener("touchcancel", touchEnd);
    return () => {
      node.removeEventListener("wheel", wheel);
      node.removeEventListener("touchstart", touchStart);
      node.removeEventListener("touchmove", touchMove);
      node.removeEventListener("touchend", touchEnd);
      node.removeEventListener("touchcancel", touchEnd);
    };
  }, []);

  const iconState =
    phase === "done" ? (result?.ok ? "done" : "error") : ("refresh" as const);
  const status =
    phase === "refreshing"
      ? "Refreshing"
      : phase === "armed"
        ? "Release to refresh"
        : phase === "done" && result
          ? result.label
          : "Pull to refresh";
  const blocked = phase === "refreshing" || phase === "done";
  const iconEnter = reduced
    ? { opacity: 0 }
    : {
        opacity: 0,
        scale: 0.5,
        filter: `blur(${motionTokens.blur.subtle}px)`,
      };
  const iconShown = { opacity: 1, scale: 1, filter: "blur(0px)" };
  const iconExit = reduced
    ? { opacity: 0, transition: noMotion }
    : {
        ...iconEnter,
        transition: { duration: motionTokens.duration.instant },
      };
  const viewportStyle = { y: pull, "--peel": peel } as MotionStyle;
  const listStyle = { "--tension": tension } as MotionStyle;

  return (
    <section
      ref={rootRef}
      className={cx(styles.root, className)}
      data-state={phase}
      data-pulling={phase === "pulling" || phase === "armed" || undefined}
    >
      <header className={styles.header}>
        <div className={styles.heading}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {subtitle ? (
            <p id={subtitleId} className={styles.subtitle}>
              <SwapText text={subtitle} reduced={reduced} />
            </p>
          ) : null}
        </div>
        <button
          type="button"
          className={styles.refresh}
          aria-label={refreshLabel}
          aria-disabled={blocked || undefined}
          aria-busy={phase === "refreshing" || undefined}
          data-busy={phase === "refreshing" || undefined}
          onClick={() => void runRefresh()}
        >
          <span className={styles.refreshGlyph}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={iconState}
                className={styles.refreshIcon}
                data-tone={iconState}
                initial={iconEnter}
                animate={
                  phase === "refreshing" && !reduced
                    ? { ...iconShown, rotate: 360 }
                    : iconShown
                }
                exit={iconExit}
                transition={
                  phase === "refreshing" && !reduced
                    ? {
                        rotate: {
                          duration: 0.85,
                          ease: "linear",
                          repeat: Number.POSITIVE_INFINITY,
                        },
                      }
                    : reduced
                      ? noMotion
                      : motionTokens.spring.snappy
                }
              >
                {iconState === "done" ? (
                  <Check size={16} strokeWidth={1.7} aria-hidden="true" />
                ) : iconState === "error" ? (
                  <TriangleAlert size={16} strokeWidth={1.7} aria-hidden="true" />
                ) : (
                  <RotateCw size={16} strokeWidth={1.6} aria-hidden="true" />
                )}
              </motion.span>
            </AnimatePresence>
          </span>
        </button>
      </header>

      <div className={styles.stage}>
        <div className={styles.tray} aria-hidden="true">
          <motion.div className={styles.anchor} style={{ y: trayY, opacity: trayOpacity }}>
            <div
              className={styles.indicator}
              data-tone={phase === "done" && result && !result.ok ? "warning" : undefined}
            >
              <motion.span
                className={styles.meter}
                initial={false}
                animate={
                  phase === "done"
                    ? { opacity: 0, scaleX: 0.4 }
                    : {
                        opacity: 1,
                        scaleX: phase === "armed" && !reduced ? 1.12 : 1,
                      }
                }
                transition={
                  reduced
                    ? noMotion
                    : phase === "done"
                      ? {
                          duration: motionTokens.duration.exit,
                          ease: [...motionTokens.ease.standard],
                        }
                      : motionTokens.spring.snappy
                }
              >
                <motion.span
                  className={styles.meterFill}
                  style={{ scaleX: progress }}
                  initial={false}
                  animate={{ opacity: blocked ? 0 : 1 }}
                  transition={{ duration: motionTokens.duration.fast }}
                />
                <motion.span
                  className={styles.meterRun}
                  style={{ x: runX }}
                  initial={false}
                  animate={{ opacity: phase === "refreshing" ? 1 : 0 }}
                  transition={{ duration: motionTokens.duration.fast }}
                />
              </motion.span>
              <span className={styles.status}>
                <AnimatePresence initial={false}>
                  {phase === "done" && result ? (
                    <motion.span
                      key={result.ok ? "ok" : "error"}
                      className={styles.mark}
                      initial={iconEnter}
                      animate={iconShown}
                      exit={{
                        opacity: 0,
                        transition: { duration: motionTokens.duration.instant },
                      }}
                      transition={
                        reduced
                          ? noMotion
                          : { ...motionTokens.spring.snappy, delay: 0.06 }
                      }
                    >
                      {result.ok ? (
                        <Check size={14} strokeWidth={2.2} aria-hidden="true" />
                      ) : (
                        <TriangleAlert size={14} strokeWidth={1.8} aria-hidden="true" />
                      )}
                    </motion.span>
                  ) : null}
                </AnimatePresence>
                <SwapText text={status} reduced={reduced} />
              </span>
            </div>
          </motion.div>
        </div>

        <motion.div
          ref={viewportRef}
          className={styles.viewport}
          style={viewportStyle}
          role="region"
          aria-labelledby={titleId}
          aria-describedby={subtitle ? subtitleId : undefined}
          tabIndex={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerCancel}
          onLostPointerCapture={onPointerEnd}
          onClickCapture={(event) => {
            if (gesture.current.suppressClick) {
              event.preventDefault();
              event.stopPropagation();
            }
          }}
        >
          <motion.ul
            className={styles.list}
            style={listStyle}
            aria-busy={phase === "refreshing" || undefined}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {items.map((item, index) => (
                <motion.li
                  key={getKey(item)}
                  layout="position"
                  className={styles.item}
                  initial={
                    reduced
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          y: -16,
                          scale: 0.97,
                          filter: `blur(${motionTokens.blur.soft}px)`,
                        }
                  }
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    filter: "blur(0px)",
                  }}
                  exit={{
                    opacity: 0,
                    scale: 0.97,
                    filter: `blur(${motionTokens.blur.subtle}px)`,
                    transition: {
                      duration: reduced
                        ? motionTokens.duration.instant
                        : motionTokens.duration.exit,
                      ease: [...motionTokens.ease.standard],
                    },
                  }}
                  transition={
                    reduced
                      ? { duration: motionTokens.duration.fast }
                      : {
                          y: motionTokens.spring.morph,
                          scale: motionTokens.spring.morph,
                          opacity: textEnter,
                          filter: textEnter,
                          layout: motionTokens.spring.smooth,
                        }
                  }
                >
                  <div
                    className={styles.row}
                    style={{ "--i": Math.min(index, 6) } as React.CSSProperties}
                  >
                    {renderItem(item)}
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        </motion.div>
      </div>

      <p className={styles.srOnly} role="status" aria-live="polite">
        {phase === "refreshing"
          ? "Refreshing"
          : phase === "armed"
            ? "Release to refresh"
            : phase === "done" && result
              ? result.label
              : ""}
      </p>
    </section>
  );
}

export const StretchRefresh = React.forwardRef(StretchRefreshInner) as <T>(
  props: StretchRefreshProps<T> & React.RefAttributes<HTMLElement>,
) => React.ReactElement | null;
