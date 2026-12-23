"use client";

import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
} from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import {
  chartSpring,
  formatNumber,
  formatShare,
  RollingNumber,
  seriesColor,
  useElementWidth,
  VisuallyHidden,
} from "../chart-primitives/chart-primitives";
import { cx } from "../lib/cx";
import styles from "./funnel-chart.module.css";

export interface FunnelStage {
  key: string;
  label: string;
  /** Total for the step when no segments are used. */
  value?: number;
  /** One value per segment key. */
  values?: Record<string, number>;
}

export interface FunnelSegment {
  key: string;
  label: string;
}

export type FunnelView = "total" | "split" | string;

export interface FunnelChartProps {
  stages: FunnelStage[];
  segments?: FunnelSegment[];
  /** What is counted. Names the chart, summary, tooltip, and table. */
  label: string;
  unit?: string;
  view?: FunnelView;
  /** Streams dots through the funnel. */
  flow?: boolean;
  orientation?: "auto" | "horizontal" | "vertical";
  /** Thickness of the funnel area in horizontal mode. */
  height?: number;
  formatValue?: (value: number) => string;
  /** Controlled step in focus. */
  activeIndex?: number | null;
  defaultActiveIndex?: number | null;
  onActiveChange?: (index: number | null) => void;
  emptyLabel?: string;
  ref?: Ref<HTMLElement>;
  className?: string;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function amount(value?: number) {
  return value && Number.isFinite(value) ? Math.max(0, value) : 0;
}

function ratio(value: number, start: number) {
  return start ? value / start : 0;
}

function share(value: number) {
  return formatShare(value, "en-US", value < 0.1 ? 1 : 0);
}

function bandPath(upper: number[], lower: number[], step: number) {
  const boundary = (points: number[], reverse: boolean) => {
    const direction = reverse ? -1 : 1;
    const offset = reverse ? step * points.length : 0;
    const edge = (index: number) => offset + index * direction * step;
    return points.map((value, index) => {
      const next = points[index + 1];
      const end = edge(index + 1);
      if (next === undefined) return `L${end} ${value}`;
      return `L${end - direction * step * 0.24} ${value} C${end} ${value} ${end} ${next} ${end + direction * step * 0.24} ${next}`;
    }).join(" ");
  };
  return `M0 ${upper[0]} ${boundary(upper, false)} L${step * lower.length} ${lower.at(-1)} ${boundary([...lower].reverse(), true)} Z`;
}

function FlowDots({ length, breadth, sizes, vertical }: {
  length: number;
  breadth: number;
  sizes: number[];
  vertical: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const visible = useInView(canvas);
  useEffect(() => {
    const element = canvas.current;
    if (!element || !visible) return;
    const context = element.getContext("2d");
    if (!context) return;
    const density = Math.min(devicePixelRatio, 3);
    element.width = Math.round((vertical ? breadth : length) * density);
    element.height = Math.round((vertical ? length : breadth) * density);
    if (vertical) context.setTransform(0, density, density, 0, 0, 0);
    else context.scale(density, density);
    context.fillStyle = "currentColor";
    const step = length / sizes.length;
    let animation = 0;
    const paint = (now: number) => {
      context.clearRect(0, 0, length, breadth);
      for (let index = 0; index < 164; index++) {
        const phase = (index * 0.618 + now / (5100 + (index % 7) * 230)) % 1;
        const position = phase * length;
        const stage = Math.floor(position / step);
        const current = sizes[stage];
        const next = sizes[stage + 1] ?? current;
        const previous = sizes[stage - 1] ?? current;
        const local = position / step - stage;
        const weight = clamp((Math.abs(local - 0.5) - 0.26) / 0.48, 0, 1);
        const size = current + ((local < 0.5 ? previous : next) - current) * weight * weight * (3 - 2 * weight);
        const offset = ((index * 73) % 163) / 163 - 0.5;
        if (Math.abs(offset) * 2 > size) continue;
        context.globalAlpha = Math.min(0.72, phase * 12, (1 - phase) * 12);
        context.beginPath();
        context.arc(position, breadth / 2 + offset * (breadth - 18), 1.55, 0, Math.PI * 2);
        context.fill();
      }
      animation = requestAnimationFrame(paint);
    };
    animation = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(animation);
  }, [breadth, length, sizes, vertical, visible]);
  return <canvas ref={canvas} className={styles.dots} />;
}

export function FunnelChart({
  stages,
  segments,
  label,
  unit = "",
  view = "total",
  flow = true,
  orientation = "auto",
  height = 200,
  formatValue,
  activeIndex,
  defaultActiveIndex = null,
  onActiveChange,
  emptyLabel = "No data",
  ref,
  className,
}: FunnelChartProps) {
  const figure = useRef<HTMLElement>(null);
  const uid = `funnel-${useId().replace(/:/g, "")}`;
  useImperativeHandle(ref, () => figure.current as HTMLElement);
  const reduced = !!useReducedMotion();
  const measured = useElementWidth(figure, 720);
  const vertical =
    orientation === "vertical" ||
    (orientation === "auto" && measured < 420);
  const [ownActive, setOwnActive] = useState<number | null>(
    defaultActiveIndex,
  );
  const currentActive =
    activeIndex === undefined ? ownActive : activeIndex;
  const active =
    currentActive === null
      ? null
      : clamp(currentActive, 0, Math.max(0, stages.length - 1));
  const isolated = segments?.find((segment) => segment.key === view);
  const split = view === "split" && Boolean(segments?.length);
  const values = stages.map((stage) => {
    if (isolated) return amount(stage.values?.[isolated.key]);
    if (!segments?.length) return amount(stage.value);
    return segments.reduce((sum, segment) => sum + amount(stage.values?.[segment.key]), 0);
  });
  const first = values[0];
  const format = (value: number) => formatValue?.(value) ?? formatNumber(value);
  const setActive = (next: number | null) => {
    if (activeIndex === undefined) setOwnActive(next);
    onActiveChange?.(next);
  };

  if (!first) {
    return (
      <figure ref={figure} className={cx(styles.figure, className)} aria-label={label}>
        <p className={styles.empty}>{emptyLabel}</p>
      </figure>
    );
  }

  const width = Math.max(1, measured);
  const length = vertical ? stages.length * 84 : width;
  const breadth = vertical ? Math.min(120, width * 0.45) : Math.max(100, height);
  const step = length / stages.length;
  const peak = Math.max(...values);
  const sizes = values.map((value) => value / peak);
  const scale = (breadth - 16) / peak;
  const bands = segments?.length ? segments : [{ key: "total", label: "Total" }];
  const paths = bands.map((segment, bandIndex) => {
    const top = values.map((value, index) => {
      const start = (breadth - value * scale) / 2;
      if (!split) return start + (bandIndex ? value * scale : 0);
      const previous = bands.slice(0, bandIndex).reduce(
        (sum, entry) => sum + amount(stages[index].values?.[entry.key]), 0,
      );
      return start + previous * scale + 2 * bandIndex - (bands.length - 1);
    });
    const bottom = top.map((value, index) => value + scale * (split
      ? amount(stages[index].values?.[segment.key])
      : bandIndex ? 0 : values[index]));
    return { key: segment.key, path: bandPath(top, bottom, step) };
  });
  const transition = reduced ? { duration: 0 } : chartSpring.morph;
  const kept = (index: number) => ratio(values[index], values[index - 1] ?? first);
  const reading = active === null ? "" : `${stages[active].label}: ${format(values[active])}${unit ? ` ${unit}` : ""}`;
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const from = active ?? -1;
    const keys: Record<string, number> = {
      ArrowRight: from + 1, ArrowDown: from + 1,
      ArrowLeft: from - 1, ArrowUp: from - 1,
      Home: 0, End: stages.length - 1,
    };
    if (event.key !== "Escape" && keys[event.key] === undefined) return;
    event.preventDefault();
    setActive(event.key === "Escape" ? null : clamp(keys[event.key], 0, stages.length - 1));
  };
  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const offset = vertical ? event.clientY - bounds.top : event.clientX - bounds.left;
    const next = clamp(Math.floor(offset / step), 0, stages.length - 1);
    if (next !== active) setActive(next);
  };
  const position = (active ?? 0) * step;
  const tipWidth = Math.min(width, 168);
  const tipStart = position + step + tipWidth < width ? position + step - 6 : position - tipWidth + 6;
  return (
    <figure ref={figure} className={cx(styles.figure, className)} aria-label={label}>
      <div
        className={styles.plot}
        data-vertical={vertical || undefined}
        role="slider"
        tabIndex={0}
        aria-label={`${label}, explore steps`}
        aria-orientation={vertical ? "vertical" : "horizontal"}
        aria-valuemin={1}
        aria-valuemax={stages.length}
        aria-valuenow={(active ?? 0) + 1}
        aria-valuetext={reading || "No step selected"}
        onPointerDown={pick}
        onPointerMove={pick}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKeyDown}
        onFocus={() => {
          if (active === null) setActive(0);
        }}
        onBlur={() => setActive(null)}
        style={vertical ? { gridTemplateColumns: `${breadth}px 1fr`, height: length } : undefined}
      >
        <motion.div
          className={styles.highlight}
          aria-hidden="true"
          initial={false}
          style={vertical ? { height: step, width: "100%" } : { width: step, height: "100%" }}
          animate={{ x: vertical ? 0 : position, y: vertical ? position : 0, opacity: active === null ? 0 : 1 }}
          transition={transition}
        />
        <div className={styles.headings} aria-hidden="true">
          {stages.map((stage, index) => (
            <div key={stage.key} className={styles.summary} data-dim={active !== null && active !== index || undefined}>
              <span title={stage.label}>{stage.label}</span>
              <strong>
                {formatValue ? formatValue(values[index]) : (
                  <RollingNumber value={values[index]} format={{ notation: "compact", maximumFractionDigits: 1 }} />
                )}
              </strong>
              {!vertical && <span>{index ? `${share(values[index] / first)} of start` : "Start"}</span>}
            </div>
          ))}
        </div>
        <div className={styles.band} aria-hidden="true" style={{ height: vertical ? length : breadth }}>
          <svg width="100%" height="100%" className={styles.svg} aria-hidden="true">
            <g transform={vertical ? "matrix(0 1 1 0 0 0)" : undefined}>
              <defs>
                <clipPath id={uid}>
                  <motion.rect initial={false} animate={{ x: position, width: step }} height={breadth} transition={transition} />
                </clipPath>
              </defs>
              {paths.map(({ key, path }, index) => {
                const color = seriesColor(isolated ? bands.indexOf(isolated) : index);
                return (
                  <motion.g
                    key={key}
                    initial={reduced ? false : { scaleY: 0 }}
                    whileInView={{ scaleY: 1 }}
                    viewport={{ once: true }}
                    transition={transition}
                  >
                    <motion.path fill={color} initial={false} animate={{ d: path, opacity: split ? 0.4 : 0.22 }} transition={transition} />
                    <motion.path fill={color} clipPath={`url(#${uid})`} initial={false} animate={{ d: path, opacity: active === null ? 0 : 1 }} transition={transition} />
                  </motion.g>
                );
              })}
            </g>
          </svg>
          {flow && !reduced && <FlowDots length={length} breadth={breadth} sizes={sizes} vertical={vertical} />}
        </div>
        <div className={styles.drops} aria-hidden="true">
          {stages.slice(1).map((stage, index) => (
            <span key={stage.key} style={vertical ? { top: (index + 1) * step } : { left: (index + 1) * step }}>
              ↓ {share(Math.max(0, 1 - kept(index + 1)))}
            </span>
          ))}
        </div>
        {active !== null && (
          <motion.div
            aria-hidden="true"
            className={styles.tip}
            style={{ width: tipWidth }}
            initial={false}
            animate={{
              x: vertical ? width - tipWidth : clamp(tipStart, 0, width - tipWidth),
              y: vertical ? clamp(position + (active < stages.length / 2 ? step : -112), 0, Math.max(0, length - 112)) : 63 + breadth / 2,
            }}
            transition={transition}
          >
            <span>{stages[active].label}</span>
            {split && bands.map((segment) => (
              <span key={segment.key}>{segment.label}<strong>{format(amount(stages[active].values?.[segment.key]))}</strong></span>
            ))}
            <span>{isolated?.label ?? "Total"}<strong>{format(values[active])}</strong></span>
            {active > 0 && <span>{share(kept(active))} kept from {stages[active - 1].label.toLowerCase()}</span>}
          </motion.div>
        )}
      </div>
      <VisuallyHidden>
        <p>{label}. {share(values[values.length - 1] / first)} reach the last step.</p>
        <p aria-live="polite" aria-atomic="true">
          {active !== null && `${reading}, ${share(kept(active))} kept, ${share(values[active] / first)} of start.`}
        </p>
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Step</th>
              {segments?.map((segment) => <th scope="col" key={segment.key}>{segment.label}</th>)}
              <th scope="col">Shown total</th>
              <th scope="col">Kept from previous</th>
              <th scope="col">Of first step</th>
            </tr>
          </thead>
          <tbody>
            {stages.map((stage, index) => (
              <tr key={stage.key}>
                <th scope="row">{stage.label}</th>
                {segments?.map((segment) => (
                  <td key={segment.key}>{format(amount(stage.values?.[segment.key]))} {unit}</td>
                ))}
                <td>{format(values[index])} {unit}</td>
                <td>{share(kept(index))}</td>
                <td>{share(values[index] / first)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </VisuallyHidden>
    </figure>
  );
}
