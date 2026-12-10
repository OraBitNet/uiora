"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import {
  formatNumber,
  RollingNumber,
  VisuallyHidden,
} from "../chart-primitives/chart-primitives";
import styles from "./animated-counter.module.css";

export interface AnimatedCounterProps {
  /** Number to display. */
  value: number;
  /** Optional small caption above the digits. */
  label?: string;
  /** Text placed before the digits, such as a currency symbol. */
  prefix?: string;
  /** Text placed after the digits, such as a unit. */
  suffix?: string;
  /** Fixed number of fraction digits. */
  decimals?: number;
  /** Rolls from zero the first time the counter is about 60% visible. */
  animateOnView?: boolean;
  /** Locale used for grouping and decimal marks. */
  locale?: string;
}

export function AnimatedCounter({
  value,
  label,
  prefix = "",
  suffix = "",
  decimals = 0,
  animateOnView = false,
  locale = "en-US",
}: AnimatedCounterProps) {
  const prefersReduced = !!useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // Gate the media query until after hydration so the first render is deterministic.
  const reduce = mounted && prefersReduced;
  const rootRef = useRef<HTMLSpanElement>(null);
  const inView = useInView(rootRef, { amount: 0.6, once: true });

  const safe = Number.isFinite(value) ? value : 0;
  const digits = Number.isFinite(decimals)
    ? Math.max(0, Math.min(8, Math.floor(decimals)))
    : 0;
  const format: Intl.NumberFormatOptions = {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  };

  // RollingNumber drops to the target instantly when reduced motion is on.
  const shown = animateOnView && !inView && !reduce ? 0 : safe;
  const full = `${prefix}${formatNumber(safe, locale, format)}${suffix}`;

  return (
    <span ref={rootRef} className={styles.counter}>
      {label && <span className={styles.label}>{label}</span>}
      <span className={styles.value} aria-hidden="true">
        {prefix && <span className={styles.affix}>{prefix}</span>}
        <RollingNumber value={shown} locale={locale} format={format} />
        {suffix && <span className={styles.affix}>{suffix}</span>}
      </span>
      <VisuallyHidden>{full}</VisuallyHidden>
    </span>
  );
}