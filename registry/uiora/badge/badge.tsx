import type * as React from "react";
import { cx } from "../lib/cx";
import styles from "./badge.module.css";

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /**
   * `accent` marks emphasis such as "New". The other tones describe status
   * only: something succeeded, needs attention, or failed.
   */
  tone?: BadgeTone;
  /** Shows a dot before the label. Inherits the tone colour. */
  dot?: boolean;
}

export function Badge({
  className,
  tone = "neutral",
  dot = false,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cx(styles.badge, styles[tone], className)}
      data-tone={tone}
      {...props}
    >
      {dot ? <span aria-hidden="true" className={styles.dot} /> : null}
      {children}
    </span>
  );
}
