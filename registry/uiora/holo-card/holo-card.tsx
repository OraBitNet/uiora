"use client";

import * as React from "react";
import { motion, useReducedMotion, useSpring } from "motion/react";
import { motionTokens } from "../lib/motion-tokens";
import { cx } from "../lib/cx";
import styles from "./holo-card.module.css";

export interface HoloCardProps {
  /** The face. Fill the whole card; it is clipped to the rounded shape. */
  front: React.ReactNode;
  /** The back. Leave it out for a tilt-only card that is not a button. */
  back?: React.ReactNode;
  /** Controlled flipped state. */
  flipped?: boolean;
  /** Initial flipped state when uncontrolled. */
  defaultFlipped?: boolean;
  /** Called when the card is flipped. */
  onFlippedChange?: (flipped: boolean) => void;
  /** Largest lean in degrees. */
  maxTilt?: number;
  /** Strength of foil, glitter, and glare from 0 to 1. */
  intensity?: number;
  /** Follows device tilt on touch screens. On iOS permission is asked on the first tap. */
  gyroscope?: boolean;
  /** Accessible name. Defaults to the text on the card. */
  label?: string;
  className?: string;
  style?: React.CSSProperties;
  onPointerMove?: React.PointerEventHandler<HTMLDivElement>;
  onPointerLeave?: React.PointerEventHandler<HTMLDivElement>;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
  onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
}

type PermissionEvent = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

export const HoloCard = React.forwardRef<HTMLDivElement, HoloCardProps>(
  function HoloCard(
    {
      front,
      back,
      flipped: controlledFlipped,
      defaultFlipped = false,
      onFlippedChange,
      maxTilt = 14,
      intensity = 1,
      gyroscope = true,
      label,
      className,
      style,
      onPointerMove,
      onPointerLeave,
      onClick,
      onKeyDown,
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const rootRef = React.useRef<HTMLDivElement>(null);
    const [ownFlipped, setOwnFlipped] = React.useState(defaultFlipped);
    const flipped = controlledFlipped ?? ownFlipped;
    const flip = useSpring(flipped ? 180 : 0, reduced ? { duration: 0 } : { stiffness: 220, damping: 24 });
    const tiltX = useSpring(0, { stiffness: 260, damping: 24 });
    const tiltY = useSpring(0, { stiffness: 260, damping: 24 });
    const activePointer = React.useRef<number | null>(null);
    const gyroAttached = React.useRef(false);
    const isInteractive = Boolean(back);

    React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);

    React.useEffect(() => {
      flip.set(flipped ? 180 : 0);
    }, [flip, flipped]);

    const setFlipped = (next: boolean) => {
      if (controlledFlipped === undefined) setOwnFlipped(next);
      onFlippedChange?.(next);
    };

    const moveLight = (x: number, y: number) => {
      const node = rootRef.current;
      if (!node) return;
      node.style.setProperty("--holo-x", `${x * 50 + 50}%`);
      node.style.setProperty("--holo-y", `${y * 50 + 50}%`);
      node.style.setProperty("--holo-shift", `${x * 12}px ${y * 12}px`);
      node.style.setProperty("--glitter-x", `${x * -8}px`);
      node.style.setProperty("--glitter-y", `${y * -8}px`);
    };

    const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerMove?.(event);
      if (reduced && !gyroscope) return;
      const node = rootRef.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
      const y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
      moveLight(x, y);
      if (!reduced) {
        tiltY.set(x * maxTilt);
        tiltX.set(-y * maxTilt);
      }
    };

    const handlePointerLeave = (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerLeave?.(event);
      activePointer.current = null;
      moveLight(0, 0);
      tiltX.set(0);
      tiltY.set(0);
    };

    const attachGyro = React.useCallback(() => {
      if (gyroAttached.current) return;
      gyroAttached.current = true;
      const handler = (event: DeviceOrientationEvent) => {
        if (reduced || !rootRef.current) return;
        const beta = Math.max(-45, Math.min(45, event.beta ?? 0));
        const gamma = Math.max(-45, Math.min(45, event.gamma ?? 0));
        tiltX.set(-(beta / 45) * maxTilt);
        tiltY.set((gamma / 45) * maxTilt);
        moveLight(gamma / 45, beta / 45);
      };
      window.addEventListener("deviceorientation", handler);
      return () => window.removeEventListener("deviceorientation", handler);
    }, [maxTilt, reduced, tiltX, tiltY]);

    React.useEffect(() => {
      if (!gyroscope || typeof window === "undefined") return;
      if (!window.matchMedia("(pointer: coarse)").matches) return;
      const permissionEvent = (
        typeof DeviceOrientationEvent === "undefined" ? null : DeviceOrientationEvent
      ) as PermissionEvent | null;
      let cleanup: (() => void) | undefined;
      if (permissionEvent && typeof permissionEvent.requestPermission === "function") {
        const ask = async () => {
          try {
            const result = await permissionEvent.requestPermission?.();
            if (result === "granted") cleanup = attachGyro();
          } catch {
            // Permission can be denied by the browser; the pointer fallback still works.
          }
        };
        const onFirstTap = () => {
          window.removeEventListener("pointerdown", onFirstTap);
          void ask();
        };
        window.addEventListener("pointerdown", onFirstTap, { once: true });
        return () => {
          window.removeEventListener("pointerdown", onFirstTap);
          cleanup?.();
        };
      }
      cleanup = attachGyro();
      return () => cleanup?.();
    }, [attachGyro, gyroscope]);

    const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
      onClick?.(event);
      if (!isInteractive || event.defaultPrevented) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const towardBack = !flipped;
      setFlipped(towardBack);
      moveLight(((event.clientX - rect.left) / rect.width) * 2 - 1, ((event.clientY - rect.top) / rect.height) * 2 - 1);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (!isInteractive || event.defaultPrevented) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setFlipped(!flipped);
      }
    };

    const interactiveProps = isInteractive
      ? {
          role: "button",
          tabIndex: 0,
          "aria-roledescription": "flip card",
          "aria-pressed": flipped,
          ...(label ? { "aria-label": label } : {}),
          onClick: handleClick,
          onKeyDown: handleKeyDown,
        }
      : {};

    return (
      <motion.div
        ref={rootRef}
        className={cx(styles.root, className)}
        data-flipped={flipped || undefined}
        data-reduced={reduced || undefined}
        data-interactive={isInteractive || undefined}
        style={{
          ...style,
          "--holo-intensity": Math.max(0, Math.min(1, intensity)),
          "--holo-max-tilt": `${maxTilt}deg`,
          rotateX: tiltX,
          rotateY: tiltY,
          transformPerspective: 1000,
        } as React.CSSProperties}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        {...interactiveProps}
      >
        <span className={styles.shadow} aria-hidden="true" />
        <motion.div
          className={styles.flipper}
          style={{ rotateY: reduced ? 0 : flip, transformStyle: "preserve-3d" }}
          transition={reduced ? { duration: 0 } : motionTokens.spring.gentle}
        >
          <div className={styles.face} data-side="front" aria-hidden={flipped ? true : undefined}>
            <div className={styles.content}>{front}</div>
            <span className={styles.foil} aria-hidden="true" />
            <span className={styles.glitter} aria-hidden="true" />
            <span className={styles.glare} aria-hidden="true" />
          </div>
          {back ? (
            <div className={styles.face} data-side="back" aria-hidden={flipped ? undefined : true}>
              <div className={styles.content}>{back}</div>
              <span className={styles.foil} aria-hidden="true" />
              <span className={styles.glitter} aria-hidden="true" />
              <span className={styles.glare} aria-hidden="true" />
            </div>
          ) : null}
        </motion.div>
      </motion.div>
    );
  },
);

export default HoloCard;
