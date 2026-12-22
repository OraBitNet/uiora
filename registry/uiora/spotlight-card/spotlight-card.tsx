"use client";

import * as React from "react";
import { cx } from "../lib/cx";
import styles from "./spotlight-card.module.css";

export type SpotlightCardTone = "neutral" | "accent";

export interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Accent tint of the spotlight; neutral keeps the surface monochrome. */
  tone?: SpotlightCardTone;
  /** Turn pointer tracking off for static or reduced-motion contexts. */
  spotlight?: boolean;
}

/**
 * Surface that tracks the pointer with a soft accent light.
 * The light is decorative only: content, focus order, and semantics are unchanged.
 */
export const SpotlightCard = React.forwardRef<HTMLDivElement, SpotlightCardProps>(
  function SpotlightCard(
    {
      children,
      className,
      tone = "accent",
      spotlight = true,
      onPointerMove,
      onPointerLeave,
      ...props
    },
    ref,
  ) {
    const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerMove?.(event);
      if (!spotlight || event.pointerType === "touch") return;
      const rect = event.currentTarget.getBoundingClientRect();
      event.currentTarget.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
      event.currentTarget.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
      event.currentTarget.dataset.active = "";
    };

    const handlePointerLeave = (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerLeave?.(event);
      delete event.currentTarget.dataset.active;
    };

    return (
      <div
        ref={ref}
        className={cx(styles.card, styles[tone], className)}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        {...props}
      >
        {spotlight ? <span className={styles.spot} aria-hidden="true" /> : null}
        <div className={styles.content}>{children}</div>
      </div>
    );
  },
);