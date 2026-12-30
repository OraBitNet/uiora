"use client";

import * as React from "react";
import { cx } from "../lib/cx";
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

interface TicketSize {
  width: number;
  height: number;
}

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

interface FallState {
  x: number;
  startRotation: number;
  endRotation: number;
}

const PAD = 5;
const DEFAULT_SIZE: TicketSize = { width: 400, height: 192 };
const TEAR_DISTANCE = 0.7;
const FLING_VELOCITY = 500;
const FLING_PROGRESS = 0.12;
const FALL_DURATION = 320;
const RESET_DURATION = 320;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function fraction(value: number) {
  return value - Math.floor(value);
}

function jaggedEdge(length: number, x: number, seed: number) {
  const points: string[] = [];
  let index = 0;

  for (let y = 0; y < length; y += 1.25) {
    const taper = Math.min(1, (length - y) / 14);
    const coarse =
      (fraction(Math.sin((index / 2 + seed) * 12.9898) * 43758.5453) - 0.5) * 4.4;
    const fine =
      (fraction(Math.sin((index + seed * 7) * 78.233) * 12345.6789) - 0.5) * 1.6;
    const rhythm = index % 8 === 4 ? 0 : Math.abs((index % 8) - 4) === 1 ? 0.6 : 1;
    const offset = (coarse + fine) * rhythm * taper;

    points.push(`${(x + offset).toFixed(2)}px ${y.toFixed(2)}px`);
    index += 1;
  }

  points.push(`${x}px ${length.toFixed(2)}px`);
  return points;
}

function bodyClipPath(width: number, height: number, tear: number) {
  const edge = jaggedEdge(tear, width, 3).join(", ");
  return `polygon(0px 0px, ${edge}, ${width + PAD}px ${tear.toFixed(2)}px, ${width + PAD}px ${height.toFixed(2)}px, 0px ${height.toFixed(2)}px)`;
}

function bodyRimClipPath(width: number, height: number, tear: number) {
  const edge = jaggedEdge(tear, width + 0.75, 7).join(", ");
  return `polygon(0px 0px, ${edge}, ${width + PAD}px ${tear.toFixed(2)}px, ${width + PAD}px ${height.toFixed(2)}px, 0px ${height.toFixed(2)}px)`;
}

function stubClipPath(stubWidth: number, height: number, tear: number) {
  const right = stubWidth + PAD;
  return `polygon(0px ${tear.toFixed(2)}px, ${right}px ${tear.toFixed(2)}px, ${right}px ${height.toFixed(2)}px, 0px ${height.toFixed(2)}px)`;
}

function flapClipPath(stubWidth: number, tear: number, rim = false) {
  const right = stubWidth + PAD;
  const edge = jaggedEdge(tear, PAD + (rim ? 0.75 : 0), rim ? 11 : 13).join(", ");
  return `polygon(${edge}, ${right}px ${tear.toFixed(2)}px, ${right}px 0px)`;
}

function fallingClipPath(stubWidth: number, height: number, rim = false) {
  const right = stubWidth + PAD;
  const edge = jaggedEdge(height, PAD + (rim ? 0.75 : 0), rim ? 11 : 13).join(", ");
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
    const fallTimerRef = React.useRef<number | null>(null);
    const resetTimerRef = React.useRef<number | null>(null);
    const lastVibrationRef = React.useRef(0);
    const statusId = React.useId();
    const initiallyTorn = tornProp ?? defaultTorn;
    const [internalTorn, setInternalTorn] = React.useState(defaultTorn);
    const [phase, setPhase] = React.useState<Phase>(initiallyTorn ? "torn" : "attached");
    const [progress, setProgress] = React.useState(initiallyTorn ? 1 : 0);
    const [rotation, setRotation] = React.useState(0);
    const [dragging, setDragging] = React.useState(false);
    const [entering, setEntering] = React.useState(false);
    const [size, setSize] = React.useState(DEFAULT_SIZE);
    const [fall, setFall] = React.useState<FallState>({
      x: 0,
      startRotation: 0,
      endRotation: 16,
    });
    const phaseRef = React.useRef(phase);
    const progressRef = React.useRef(progress);
    const rotationRef = React.useRef(rotation);
    const previousTornRef = React.useRef(initiallyTorn);
    const torn = tornProp ?? internalTorn;

    React.useImperativeHandle(forwardedRef, () => rootRef.current as HTMLDivElement);

    React.useEffect(() => {
      phaseRef.current = phase;
    }, [phase]);

    React.useEffect(() => {
      progressRef.current = progress;
    }, [progress]);

    React.useEffect(() => {
      rotationRef.current = rotation;
    }, [rotation]);

    React.useLayoutEffect(() => {
      const node = rootRef.current;
      if (!node) return;

      const measure = () => {
        if (!node.offsetWidth || !node.offsetHeight) return;
        setSize((current) =>
          current.width === node.offsetWidth && current.height === node.offsetHeight
            ? current
            : { width: node.offsetWidth, height: node.offsetHeight },
        );
      };

      measure();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(measure);
      observer.observe(node);
      return () => observer.disconnect();
    }, [stubWidth]);

    React.useEffect(() => {
      return () => {
        if (fallTimerRef.current !== null) window.clearTimeout(fallTimerRef.current);
        if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
      };
    }, []);

    React.useEffect(() => {
      if (torn === previousTornRef.current) return;
      previousTornRef.current = torn;

      if (torn) {
        if (phaseRef.current !== "attached") return;
        phaseRef.current = "torn";
        progressRef.current = 1;
        setPhase("torn");
        setProgress(1);
        return;
      }

      if (fallTimerRef.current !== null) window.clearTimeout(fallTimerRef.current);
      if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
      dragRef.current = null;
      phaseRef.current = "attached";
      progressRef.current = 0;
      rotationRef.current = 0;
      setPhase("attached");
      setProgress(0);
      setRotation(0);
      setDragging(false);
      setFall({ x: 0, startRotation: 0, endRotation: 16 });
      setEntering(true);
      resetTimerRef.current = window.setTimeout(() => {
        setEntering(false);
        resetTimerRef.current = null;
      }, RESET_DURATION);
    }, [torn]);

    const finish = React.useCallback(
      (horizontalVelocity = 0) => {
        if (phaseRef.current !== "attached") return;

        dragRef.current = null;
        setDragging(false);
        const startRotation = rotationRef.current;
        const direction = horizontalVelocity < -200 ? -1 : 1;

        setFall({
          x: clamp(horizontalVelocity * 0.12, -200, 200),
          startRotation,
          endRotation: startRotation + direction * 16,
        });
        progressRef.current = 1;
        phaseRef.current = "falling";
        setProgress(1);
        setPhase("falling");
        if (tornProp === undefined) setInternalTorn(true);
        onTornChange?.(true);

        if (fallTimerRef.current !== null) window.clearTimeout(fallTimerRef.current);
        fallTimerRef.current = window.setTimeout(() => {
          phaseRef.current = "torn";
          setPhase("torn");
          fallTimerRef.current = null;
        }, FALL_DURATION);
      },
      [onTornChange, tornProp],
    );

    function pointerDown(event: React.PointerEvent<HTMLButtonElement>) {
      if (phaseRef.current !== "attached" || dragRef.current) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;

      event.currentTarget.setPointerCapture(event.pointerId);
      dragRef.current = {
        pointerId: event.pointerId,
        pointerType: event.pointerType,
        startX: event.clientX,
        startY: event.clientY,
        startProgress: progressRef.current,
        samples: [{ x: event.clientX, y: event.clientY, time: performance.now() }],
      };
      setEntering(false);
      setDragging(true);
    }

    function pointerMove(event: React.PointerEvent<HTMLButtonElement>) {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      const deltaX = event.clientX - drag.startX;
      const deltaY = event.clientY - drag.startY;
      const distance = 0.85 * deltaY + 0.55 * deltaX;
      const height = Math.max(size.height, 1);
      const next = clamp(
        Math.max(drag.startProgress, drag.startProgress + distance / (TEAR_DISTANCE * height)),
        0,
        1,
      );

      drag.samples.push({ x: event.clientX, y: event.clientY, time: performance.now() });
      if (drag.samples.length > 6) drag.samples.shift();

      if (next > progressRef.current) {
        progressRef.current = next;
        setProgress(next);

        const vibrationStep = Math.floor((next * height) / 10);
        if (vibrationStep > lastVibrationRef.current && "vibrate" in navigator) {
          navigator.vibrate(2);
          lastVibrationRef.current = vibrationStep;
        }
      }

      const nextRotation = clamp(
        3 + next * 8 + Math.max(0, deltaX) * 0.06 + Math.max(0, deltaY) * 0.016,
        0,
        18,
      );
      rotationRef.current = nextRotation;
      setRotation(nextRotation);

      if (next >= 1) finish(Math.max(0, deltaX) * 4 + 300);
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

      if (fling > FLING_VELOCITY && progressRef.current >= FLING_PROGRESS) {
        finish(velocityX);
        return;
      }

      const distance = Math.hypot(last.x - drag.startX, last.y - drag.startY);
      if (distance < 4 && drag.pointerType === "mouse") return;

      const restingRotation = 3 * progressRef.current;
      rotationRef.current = restingRotation;
      setRotation(restingRotation);
    }

    function pointerLost(event: React.PointerEvent<HTMLButtonElement>) {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      pointerEnd(event);
    }

    const height = Math.max(size.height, 1);
    const bodyWidth = Math.max(size.width - stubWidth, 1);
    const tear = Math.min(progress * height, height);
    const measured = size.width > 1 && size.height > 1;
    const showBodyClip = measured && progress > 0;
    const showFlap = measured && progress > 0.001;
    const bodyClip = showBodyClip ? bodyClipPath(bodyWidth, height, tear) : undefined;
    const bodyRimClip = showBodyClip
      ? bodyRimClipPath(bodyWidth, height, tear)
      : undefined;
    const stubClip =
      measured && progress > 0 ? stubClipPath(stubWidth, height, tear) : undefined;
    const flapClip = showFlap ? flapClipPath(stubWidth, tear) : undefined;
    const flapRimClip = showFlap ? flapClipPath(stubWidth, tear, true) : undefined;
    const fallingClip = measured ? fallingClipPath(stubWidth, height) : undefined;
    const fallingRimClip = measured
      ? fallingClipPath(stubWidth, height, true)
      : undefined;
    const status =
      phase === "attached"
        ? dragging
          ? "Tearing ticket stub"
          : ""
        : "Stub torn off";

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
            "--tear-rotation": `${rotation}deg`,
          } as React.CSSProperties
        }
        data-phase={phase}
        data-dragging={dragging || undefined}
        data-entering={entering || undefined}
      >
        <div className={styles.bodyWrap}>
          {bodyRimClip ? (
            <div
              className={cx(styles.bodyLayer, styles.rim)}
              aria-hidden="true"
              style={{ clipPath: bodyRimClip }}
            />
          ) : null}
          <div
            className={styles.bodyLayer}
            style={bodyClip ? { clipPath: bodyClip } : undefined}
          >
            <div className={styles.bodyContent}>{children}</div>
          </div>
        </div>

        {phase === "attached" ? (
          <button
            type="button"
            className={styles.stubWrap}
            aria-label={label}
            aria-describedby={statusId}
            onPointerDown={pointerDown}
            onPointerMove={pointerMove}
            onPointerUp={pointerEnd}
            onPointerCancel={pointerEnd}
            onLostPointerCapture={pointerLost}
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              if (!event.repeat) finish();
            }}
          >
            <div
              className={styles.stubLayer}
              style={stubClip ? { clipPath: stubClip } : undefined}
            >
              <div className={styles.stubContent}>{stub}</div>
            </div>
            {showFlap ? (
              <>
                <div
                  className={cx(styles.stubLayer, styles.rim, styles.flap)}
                  aria-hidden="true"
                  style={{
                    clipPath: flapRimClip,
                    transform: `rotate(${rotation}deg)`,
                    transformOrigin: `${PAD}px ${tear.toFixed(2)}px`,
                  }}
                />
                <div
                  className={cx(styles.stubLayer, styles.flap)}
                  aria-hidden="true"
                  style={{
                    clipPath: flapClip,
                    transform: `rotate(${rotation}deg)`,
                    transformOrigin: `${PAD}px ${tear.toFixed(2)}px`,
                  }}
                >
                  <div className={styles.stubContent}>{stub}</div>
                </div>
              </>
            ) : null}
          </button>
        ) : null}

        {phase === "falling" ? (
          <div
            className={styles.fallingStub}
            aria-hidden="true"
            style={
              {
                "--fall-x": `${fall.x}px`,
                "--fall-y": `${height * 0.6}px`,
                "--fall-start-rotation": `${fall.startRotation}deg`,
                "--fall-end-rotation": `${fall.endRotation}deg`,
              } as React.CSSProperties
            }
          >
            <div
              className={cx(styles.stubLayer, styles.rim)}
              style={fallingRimClip ? { clipPath: fallingRimClip } : undefined}
            />
            <div
              className={styles.stubLayer}
              style={fallingClip ? { clipPath: fallingClip } : undefined}
            >
              <div className={styles.stubContent}>{stub}</div>
            </div>
          </div>
        ) : null}

        <span id={statusId} className={styles.srOnly} role="status" aria-live="polite">
          {status}
        </span>
      </div>
    );
  },
);

TicketTear.displayName = "TicketTear";
