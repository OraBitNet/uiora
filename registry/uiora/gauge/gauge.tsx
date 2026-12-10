"use client";

import { useRef, type CSSProperties } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import {
  arcPath,
  chartSpring,
  RollingNumber,
  useElementWidth,
  VisuallyHidden,
} from "../chart-primitives/chart-primitives";
import styles from "./gauge.module.css";

type GaugeTone = "accent" | "success" | "warning" | "danger";

interface GaugeThreshold {
  /** Lower bound of the zone on the same scale as `value`. */
  from: number;
  tone: GaugeTone;
  /** Zone name shown when the value lands inside it. */
  label: string;
}

export interface GaugeProps {
  /** Current reading, on the `min`–`max` scale. */
  value: number;
  /** Lower end of the scale. */
  min?: number;
  /** Upper end of the scale. */
  max?: number;
  /** Accessible name and centre caption. */
  label: string;
  /** Secondary line under the dial, such as a threshold or target. */
  detail?: string;
  /** Colour used when no threshold is hit. */
  tone?: GaugeTone;
  /** Zones drawn on the track and matched against the value. */
  thresholds?: readonly GaugeThreshold[];
  className?: string;
}

/** 270° dial opening at the bottom, measured clockwise from twelve o'clock. */
const START = -Math.PI * 0.75;
const SWEEP = Math.PI * 1.5;

const TONE_COLOR: Record<GaugeTone, string> = {
  accent: "var(--accent)",
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--danger)",
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function arcLine(cx: number, cy: number, radius: number, start: number, end: number): string {
  const x1 = cx + radius * Math.sin(start);
  const y1 = cy - radius * Math.cos(start);
  const x2 = cx + radius * Math.sin(end);
  const y2 = cy - radius * Math.cos(end);
  const large = end - start > Math.PI ? 1 : 0;
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${radius.toFixed(2)} ${radius.toFixed(
    2,
  )} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

export function Gauge({
  value,
  min = 0,
  max = 100,
  label,
  detail,
  tone = "accent",
  thresholds,
  className,
}: GaugeProps) {
  const reduce = !!useReducedMotion();
  const ringRef = useRef<HTMLDivElement>(null);
  const inView = useInView(ringRef, { amount: 0.5, once: true });

  const size = Math.max(64, useElementWidth(ringRef, 176));
  const center = size / 2;
  const thickness = Math.max(8, Math.min(14, size * 0.07));
  const outer = Math.max(6, center - 6);
  const inner = Math.max(0, outer - thickness);
  const arcRadius = inner + thickness / 2;

  const span = max - min;
  const safe = Number.isFinite(value) ? value : min;
  const reading = span > 0 ? clamp(safe, min, max) : min;
  const ratio = span > 0 ? (reading - min) / span : 0;
  const percent = ratio * 100;
  const percentText = `${Math.round(percent)}%`;

  const sorted = [...(thresholds ?? [])]
    .filter((entry) => Number.isFinite(entry.from))
    .sort((a, b) => a.from - b.from);

  const zones: { from: number; to: number; tone: GaugeTone }[] = [];
  if (span > 0 && sorted.length > 0) {
    const first = sorted.length ? clamp(sorted[0].from, min, max) : max;
    if (first > min) zones.push({ from: min, to: first, tone });
    sorted.forEach((entry, index) => {
      const from = clamp(entry.from, min, max);
      const next = index + 1 < sorted.length ? clamp(sorted[index + 1].from, min, max) : max;
      if (next > from) zones.push({ from, to: next, tone: entry.tone });
    });
  }

  const matched = sorted.filter((entry) => entry.from <= reading).at(-1);
  const activeTone = matched?.tone ?? tone;
  const zoneLabel = matched?.label;

  const angleFor = (item: number) =>
    span > 0 ? START + clamp((item - min) / span, 0, 1) * SWEEP : START;
  const arcLength = 2 * Math.PI * arcRadius * 0.75;
  const valuePath = arcLine(center, center, arcRadius, START, START + SWEEP);

  return (
    <figure
      className={[styles.gauge, className].filter(Boolean).join(" ")}
      aria-label={label}
    >
      <div
        className={styles.ring}
        ref={ringRef}
        role="meter"
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={reading}
        aria-valuetext={`${percentText}${zoneLabel ? `，${zoneLabel}` : ""}`}
      >
        <svg
          className={styles.svg}
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          aria-hidden="true"
        >
          <path
            className={styles.track}
            d={arcPath(center, center, outer, inner, START, START + SWEEP)}
          />
          {zones.map((zone, index) => (
            <path
              key={`${index}-${zone.from}-${zone.to}`}
              className={styles.band}
              d={arcPath(center, center, outer, inner, angleFor(zone.from), angleFor(zone.to))}
              style={{ "--band": TONE_COLOR[zone.tone] } as CSSProperties}
            />
          ))}
          <motion.path
            className={styles.value}
            d={valuePath}
            strokeWidth={Math.max(3, thickness * 0.34)}
            strokeDasharray={`${arcLength.toFixed(2)} ${arcLength.toFixed(2)}`}
            initial={{ strokeDashoffset: arcLength }}
            animate={{
              strokeDashoffset: inView || reduce ? arcLength * (1 - ratio) : arcLength,
              opacity: ratio > 0 ? 1 : 0,
            }}
            transition={reduce ? { duration: 0 } : chartSpring.glide}
            style={{ stroke: TONE_COLOR[activeTone] }}
          />
        </svg>
        <div className={styles.center} aria-hidden="true">
          <span className={styles.percent}>
            <RollingNumber value={percent} format={{ maximumFractionDigits: 0 }} />
          </span>
          <span className={styles.centerLabel}>{label}</span>
        </div>
      </div>
      <VisuallyHidden>
        <p>
          {label}：{percentText}
          {zoneLabel ? `，${zoneLabel}` : ""}
          {detail ? `，${detail}` : ""}
        </p>
      </VisuallyHidden>
      {(detail || zoneLabel) && (
        <figcaption className={styles.meta}>
          {detail && <span className={styles.detail}>{detail}</span>}
          {zoneLabel && (
            <span className={styles.zone} data-tone={activeTone}>
              {zoneLabel}
            </span>
          )}
        </figcaption>
      )}
    </figure>
  );
}