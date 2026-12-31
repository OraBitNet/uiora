"use client";

import * as React from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import type { AnimationPlaybackControls } from "motion/react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./ticket-tear.module.css";

export interface TicketTearProps {
  children: React.ReactNode;
  stub: React.ReactNode;
  torn?: boolean;
  defaultTorn?: boolean;
  onTornChange?: (torn: boolean) => void;
  stubWidth?: number;
  label?: string;
  className?: string;
  style?: React.CSSProperties;
}

type Phase = "attached" | "falling" | "torn";

interface PointerSample {
  x: number;
  y: number;
  time: number;
}

interface DragState {
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  startProgress: number;
  samples: PointerSample[];
}

const PAD = 5;
const DEFAULT_SIZE = { width: 400, height: 192 };
const EDGE_STEP = 1.25;
const TEAR_DISTANCE = 0.7;
const FLING_VELOCITY = 500;
const FLING_PROGRESS = 0.12;
const MAX_ROTATION = 18;
const EMPTY_CLIP = "polygon(0px 0px, 0px 0px, 0px 0px)";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function noise(a: number, b: number) {
  const value = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function edgeWander(y: number) {
  const index = Math.round(y / EDGE_STEP);
  const phase = ((index % 8) + 8) % 8;

  if (phase === 4) return 0;

  const coarse = (noise(Math.floor(index / 2), 1) - 0.5) * 4.4;
  const fine = (noise(index, 2) - 0.5) * 1.6;
  return Math.abs(phase - 4) === 1 ? fine * 0.6 : coarse + fine;
}

function fiber(y: number) {
  const value = noise(Math.round(y / EDGE_STEP), 3);
  return 0.5 + 1.3 * value + 1.4 * Number(value > 0.86);
}

function jaggedEdge(length: number, x: number, seed = 0) {
  const points: string[] = [];

  for (let y = 0; y < length; y += EDGE_STEP) {
    const taper = Math.min(1, (length - y) / 14);
    const fiberOffset = seed === 0 ? 0 : seed * fiber(y);
    const offset = (edgeWander(y) + fiberOffset) * taper;

    points.push(`${(x + offset).toFixed(2)}px ${y.toFixed(2)}px`);
  }

  points.push(`${x}px ${length.toFixed(2)}px`);
  return points;
}

function bodyClipPath(width: number, height: number, tear: number) {
  const edge = jaggedEdge(tear, width).join(", ");
  return `polygon(0px 0px, ${edge}, ${width + PAD}px ${tear.toFixed(2)}px, ${width + PAD}px ${height.toFixed(2)}px, 0px ${height.toFixed(2)}px)`;
}

function bodyRimClipPath(width: number, height: number, tear: number) {
  if (tear < 0.5) return EMPTY_CLIP;
  const edge = jaggedEdge(tear, width, 1).join(", ");
  return `polygon(0px 0px, ${edge}, ${width}px ${tear.toFixed(2)}px, ${width}px ${height.toFixed(2)}px, 0px ${height.toFixed(2)}px)`;
}

function flapClipPath(stubWidth: number, tear: number) {
  if (tear < 0.5) return EMPTY_CLIP;
  const right = stubWidth + PAD;
  const edge = jaggedEdge(tear, PAD, -1).join(", ");
  return `polygon(${edge}, ${right}px ${tear.toFixed(2)}px, ${right}px 0px)`;
}

function flapRimClipPath(stubWidth: number, tear: number) {
  if (tear < 0.5) return EMPTY_CLIP;
  const right = stubWidth + PAD;
  const edge = jaggedEdge(tear, PAD, 1).join(", ");
  return ["polygon(", edge, ", ", right, "px ", tear.toFixed(2), "px, ", right, "px 0px)"].join("");
}

function stubClipPath(stubWidth: number, height: number, tear: number) {
  const right = stubWidth + PAD;
  const top = Math.max(0, tear - 1);
  return `polygon(0px ${top.toFixed(2)}px, ${right}px ${top.toFixed(2)}px, ${right}px ${height.toFixed(2)}px, 0px ${height.toFixed(2)}px)`;
}

function fallingClipPath(stubWidth: number, height: number, rim = false) {
  const right = stubWidth + PAD;
  const edge = jaggedEdge(height, PAD, rim ? 1 : -1).join(", ");
  return `polygon(${edge}, ${right}px ${height.toFixed(2)}px, ${right}px 0px)`;
}

export const TicketTear = React.forwardRef<HTMLDivElement, TicketTearProps>(
  function TicketTear(
    {
      children,
      stub,
      torn: tornProp,
      defaultTorn = false,
      onTornChange,
      stubWidth = 104,
      label = "Tear off stub",
      className,
      style,
    },
    forwardedRef,
  ) {
    const rootRef = React.useRef<HTMLDivElement>(null);
    const dragRef = React.useRef<DragState | null>(null);
    const controlsRef = React.useRef<AnimationPlaybackControls[]>([]);
    const lastVibrationStepRef = React.useRef(0);
    const statusId = React.useId();
    const initiallyTorn = tornProp ?? defaultTorn;
    const [internalTorn, setInternalTorn] = React.useState(defaultTorn);
    const [phase, setPhase] = React.useState<Phase>(
      initiallyTorn ? "torn" : "attached",
    );
    const [dragging, setDragging] = React.useState(false);
    const phaseRef = React.useRef(phase);
    const previousTornRef = React.useRef(initiallyTorn);
    const onTornChangeRef = React.useRef(onTornChange);
    const reduced = useReducedMotion() ?? false;
    const torn = tornProp ?? internalTorn;

    const progress = useMotionValue(initiallyTorn ? 1 : 0);
    const pullRotation = useMotionValue(0);
    const rotation = useSpring(pullRotation, motionTokens.spring.snappy);
    const ticketHeight = useMotionValue(DEFAULT_SIZE.height);
    const bodyWidth = useMotionValue(
      Math.max(DEFAULT_SIZE.width - stubWidth, 1),
    );
    const fallX = useMotionValue(0);
    const fallY = useMotionValue(0);
    const fallRotation = useMotionValue(0);
    const fallOpacity = useMotionValue(1);
    const enterOpacity = useMotionValue(1);
    const enterX = useMotionValue(0);

    React.useEffect(() => {
      onTornChangeRef.current = onTornChange;
    });

    React.useImperativeHandle(
      forwardedRef,
      () => rootRef.current as HTMLDivElement,
    );

    React.useLayoutEffect(() => {
      const node = rootRef.current;
      if (!node) return;

      const measure = () => {
        if (!node.offsetWidth || !node.offsetHeight) return;
        ticketHeight.set(node.offsetHeight);
        bodyWidth.set(Math.max(node.offsetWidth - stubWidth, 1));
      };

      measure();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(measure);
      observer.observe(node);
      return () => observer.disconnect();
    }, [bodyWidth, stubWidth, ticketHeight]);

    const stopAnimations = React.useCallback(() => {
      controlsRef.current.forEach((control) => {
        control.stop();
      });
      controlsRef.current = [];
    }, []);

    const updateTearHaptic = React.useCallback((distance: number) => {
      const step = Math.floor(distance / 10);
      if (step <= lastVibrationStepRef.current) return;

      lastVibrationStepRef.current = step;
      if (
        dragRef.current &&
        typeof navigator !== "undefined" &&
        "vibrate" in navigator
      ) {
        navigator.vibrate?.(2);
      }
    }, []);

    const finishFall = React.useCallback(
      (horizontalVelocity = 0) => {
        if (phaseRef.current !== "attached") return;

        dragRef.current = null;
        setDragging(false);
        progress.set(1);
        pullRotation.set(reduced ? 0 : Math.max(pullRotation.get(), 3));
        const startRotation = reduced ? 0 : rotation.get();
        const drift = clamp(horizontalVelocity * 0.12, -200, 200);
        const direction = horizontalVelocity < -200 ? -1 : 1;

        fallX.jump(0);
        fallY.jump(0);
        fallRotation.jump(startRotation);
        fallOpacity.jump(1);
        phaseRef.current = "falling";
        setPhase("falling");

        if (tornProp === undefined) setInternalTorn(true);
        onTornChangeRef.current?.(true);

        if (reduced) {
          controlsRef.current = [
            animate(fallOpacity, 0, {
              duration: motionTokens.duration.fast,
              ease: "linear",
              onComplete: () => {
                phaseRef.current = "torn";
                setPhase("torn");
              },
            }),
          ];
          return;
        }

        controlsRef.current = [
          animate(fallY, ticketHeight.get() * 0.6, {
            duration: motionTokens.duration.considered,
            ease: "easeIn",
          }),
          animate(fallX, 12 + drift * 0.25, {
            duration: motionTokens.duration.considered,
            ease: "easeOut",
          }),
          animate(fallRotation, startRotation + direction * 16, {
            ...motionTokens.spring.smooth,
          }),
          animate(fallOpacity, 0, {
            duration: motionTokens.duration.standard,
            ease: [...motionTokens.ease.inOut],
            onComplete: () => {
              phaseRef.current = "torn";
              setPhase("torn");
            },
          }),
        ];
      },
      [
        fallOpacity,
        fallRotation,
        fallX,
        fallY,
        progress,
        pullRotation,
        reduced,
        rotation,
        ticketHeight,
        tornProp,
      ],
    );

    const tearThrough = React.useCallback(
      (horizontalVelocity = 0, fast = false) => {
        if (phaseRef.current !== "attached") return;

        stopAnimations();
        dragRef.current = null;
        setDragging(false);
        const remaining = 1 - progress.get();

        if (reduced || remaining <= 0.001) {
          finishFall(horizontalVelocity);
          return;
        }

        pullRotation.set(Math.max(pullRotation.get(), fast ? 13 : 11));
        const duration = fast
          ? Math.max(0.07, remaining * 0.14)
          : Math.max(0.12, remaining * motionTokens.duration.standard);

        controlsRef.current = [
          animate(progress, 1, {
            duration,
            ease: fast ? [0.25, 0.5, 0.6, 1] : [0.6, 0, 0.85, 0.45],
            onUpdate: (value) => updateTearHaptic(value * ticketHeight.get()),
            onComplete: () => finishFall(horizontalVelocity),
          }),
        ];
      },
      [
        finishFall,
        progress,
        pullRotation,
        reduced,
        stopAnimations,
        ticketHeight,
        updateTearHaptic,
      ],
    );

    const reset = React.useCallback(() => {
      stopAnimations();
      dragRef.current = null;
      setDragging(false);
      progress.jump(0);
      pullRotation.jump(0);
      rotation.jump(0);
      lastVibrationStepRef.current = 0;
      fallX.jump(0);
      fallY.jump(0);
      fallRotation.jump(0);
      fallOpacity.jump(1);
      phaseRef.current = "attached";
      setPhase("attached");

      if (reduced) {
        enterOpacity.jump(1);
        enterX.jump(0);
        return;
      }

      enterOpacity.jump(0);
      enterX.jump(18);
      controlsRef.current = [
        animate(enterOpacity, 1, {
          duration: motionTokens.duration.standard,
          ease: [...motionTokens.ease.standard],
        }),
        animate(enterX, 0, motionTokens.spring.morph),
      ];
    }, [
      enterOpacity,
      enterX,
      fallOpacity,
      fallRotation,
      fallX,
      fallY,
      progress,
      pullRotation,
      reduced,
      rotation,
      stopAnimations,
    ]);

    React.useEffect(() => {
      return () => stopAnimations();
    }, [stopAnimations]);

    React.useEffect(() => {
      if (torn === previousTornRef.current) return;
      previousTornRef.current = torn;

      if (torn) {
        if (phaseRef.current === "attached") tearThrough();
        return;
      }

      if (phaseRef.current !== "attached") reset();
    }, [reset, tearThrough, torn]);

    function pointerDown(event: React.PointerEvent<HTMLButtonElement>) {
      if (phaseRef.current !== "attached" || dragRef.current) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;

      stopAnimations();
      enterOpacity.jump(1);
      enterX.jump(0);
      event.currentTarget.setPointerCapture(event.pointerId);

      dragRef.current = {
        pointerId: event.pointerId,
        pointerType: event.pointerType,
        startX: event.clientX,
        startY: event.clientY,
        startProgress: progress.get(),
        samples: [
          {
            x: event.clientX,
            y: event.clientY,
            time: performance.now(),
          },
        ],
      };
      lastVibrationStepRef.current = Math.floor(
        (progress.get() * ticketHeight.get()) / 10,
      );
      setDragging(true);
    }

    function pointerMove(event: React.PointerEvent<HTMLButtonElement>) {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      const deltaX = event.clientX - drag.startX;
      const deltaY = event.clientY - drag.startY;
      const travel = Math.max(0, 0.85 * deltaY + 0.55 * deltaX);
      const height = Math.max(ticketHeight.get(), 1);
      const next = clamp(
        Math.max(
          progress.get(),
          drag.startProgress + travel / (TEAR_DISTANCE * height),
        ),
        0,
        1,
      );

      drag.samples.push({
        x: event.clientX,
        y: event.clientY,
        time: performance.now(),
      });
      if (drag.samples.length > 6) drag.samples.shift();

      progress.set(next);
      updateTearHaptic(next * height);

      if (!reduced) {
        pullRotation.set(
          next > 0
            ? clamp(
                3 +
                  8 * next +
                  0.06 * Math.max(0, deltaX) +
                  0.016 * Math.max(0, deltaY),
                0,
                MAX_ROTATION,
              )
            : 0,
        );
      }

      if (next < 1) return;

      dragRef.current = null;
      setDragging(false);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      finishFall(4 * Math.max(0, deltaX) + 300);
    }

    function pointerEnd(event: React.PointerEvent<HTMLButtonElement>) {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      dragRef.current = null;
      setDragging(false);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      const first = drag.samples[0];
      const last = drag.samples[drag.samples.length - 1];
      const elapsed = Math.max(1, last.time - first.time) / 1000;
      const velocityX = (last.x - first.x) / elapsed;
      const velocityY = (last.y - first.y) / elapsed;
      const fling = 0.85 * velocityY + 0.55 * velocityX;
      const distance = Math.hypot(
        last.x - drag.startX,
        last.y - drag.startY,
      );

      if (fling > FLING_VELOCITY && progress.get() >= FLING_PROGRESS) {
        tearThrough(velocityX, true);
        return;
      }

      const restingRotation =
        distance < 4 && drag.pointerType !== "mouse"
          ? pullRotation.get()
          : reduced
            ? 0
            : 3 * progress.get();
      pullRotation.set(restingRotation);
    }

    function pointerLost(event: React.PointerEvent<HTMLButtonElement>) {
      if (!dragRef.current) return;
      pointerEnd(event);
    }

    const bodyClip = useTransform(() =>
      bodyClipPath(
        bodyWidth.get(),
        ticketHeight.get(),
        progress.get() * ticketHeight.get(),
      ),
    );
    const bodyRimClip = useTransform(() =>
      bodyRimClipPath(
        bodyWidth.get(),
        ticketHeight.get(),
        progress.get() * ticketHeight.get(),
      ),
    );
    const flapClip = useTransform(() =>
      flapClipPath(
        stubWidth,
        progress.get() * ticketHeight.get(),
      ),
    );
    const flapRimClip = useTransform(() =>
      flapRimClipPath(stubWidth, progress.get() * ticketHeight.get()),
    );
    const attachedStubClip = useTransform(() =>
      stubClipPath(
        stubWidth,
        ticketHeight.get(),
        progress.get() * ticketHeight.get(),
      ),
    );
    const flapOrigin = useTransform(
      () =>
        `${PAD}px ${(progress.get() * ticketHeight.get()).toFixed(2)}px`,
    );
    const fallingOrigin = useTransform(
      () => `${PAD}px ${ticketHeight.get()}px`,
    );
    const fallingClip = useTransform(() =>
      fallingClipPath(stubWidth, ticketHeight.get()),
    );
    const fallingRimClip = useTransform(() =>
      fallingClipPath(stubWidth, ticketHeight.get(), true),
    );
    const status = phase === "attached" ? "" : "Stub torn off";

    return (
      <div
        ref={rootRef}
        className={cx(styles.root, className)}
        style={
          {
            ...style,
            "--ticket-stub-width": `${stubWidth}px`,
            "--ticket-stub-pad": `${PAD}px`,
            "--ticket-stub-guide": `${stubWidth + PAD}px`,
            "--ticket-notch": "9px",
            "--ticket-hole": "10px",
          } as React.CSSProperties
        }
        data-phase={phase}
        data-dragging={dragging || undefined}
      >
        <div className={styles.bodyWrap}>
          {!reduced ? (
            <motion.div
              className={cx(styles.bodyLayer, styles.rim)}
              aria-hidden="true"
              style={{ clipPath: bodyRimClip }}
            />
          ) : null}
          <motion.div
            className={styles.bodyLayer}
            style={{ clipPath: bodyClip }}
          >
            <div className={styles.bodyContent}>{children}</div>
          </motion.div>
        </div>

        {phase === "attached" ? (
          <motion.button
            type="button"
            className={styles.stubWrap}
            aria-label={label}
            aria-describedby={statusId}
            style={{ opacity: enterOpacity, x: enterX }}
            onPointerDown={pointerDown}
            onPointerMove={pointerMove}
            onPointerUp={pointerEnd}
            onPointerCancel={pointerEnd}
            onLostPointerCapture={pointerLost}
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              if (!event.repeat) tearThrough();
            }}
          >
            <motion.div
              className={styles.stubFrame}
            >
              <motion.div
                className={styles.stubLayer}
                style={reduced ? undefined : { clipPath: attachedStubClip }}
              >
                <div className={styles.stubFill} aria-hidden="true" />
              </motion.div>
            </motion.div>

            {!reduced ? (
              <>
                <motion.div
                  className={cx(styles.stubFrame, styles.rimFrame)}
                  aria-hidden="true"
                  style={{
                    rotate: rotation,
                    transformOrigin: flapOrigin,
                  }}
                >
                  <motion.div
                    className={cx(styles.stubLayer, styles.rim)}
                    style={{ clipPath: flapRimClip }}
                  />
                </motion.div>
                <motion.div
                  className={cx(styles.stubFrame, styles.flap)}
                  aria-hidden="true"
                  style={{
                    rotate: rotation,
                    transformOrigin: flapOrigin,
                  }}
                >
                  <motion.div
                    className={styles.stubLayer}
                    style={{ clipPath: flapClip }}
                  >
                    <div className={styles.stubFill} aria-hidden="true" />
                  </motion.div>
                </motion.div>
              </>
            ) : null}

            <motion.div
              className={styles.stubTextFrame}
              style={
                reduced
                  ? undefined
                  : {
                      rotate: rotation,
                      transformOrigin: flapOrigin,
                    }
              }
            >
              <div className={styles.stubContent}>{stub}</div>
            </motion.div>
          </motion.button>
        ) : null}

        <span
          id={statusId}
          className={styles.srOnly}
          role="status"
          aria-live="polite"
        >
          {status}
        </span>

        {phase === "falling" ? (
          <motion.div
            className={styles.fallingStub}
            aria-hidden="true"
            style={{
              x: fallX,
              y: fallY,
              rotate: fallRotation,
              opacity: fallOpacity,
              transformOrigin: fallingOrigin,
            }}
          >
            {!reduced ? (
              <motion.div className={styles.stubFrame}>
                <motion.div
                  className={cx(styles.stubLayer, styles.rim)}
                  style={{ clipPath: fallingRimClip }}
                />
              </motion.div>
            ) : null}
            <motion.div className={styles.stubFrame}>
              <motion.div
                className={styles.stubLayer}
                style={{ clipPath: fallingClip }}
              >
                <div className={styles.stubFill} aria-hidden="true" />
                <div className={styles.stubContent}>{stub}</div>
              </motion.div>
            </motion.div>
          </motion.div>
        ) : null}
      </div>
    );
  },
);

TicketTear.displayName = "TicketTear";
