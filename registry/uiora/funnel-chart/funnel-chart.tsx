"use client";

import {
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
} from "react";
import { useReducedMotion } from "motion/react";
import {
  formatCompact,
  formatNumber,
  formatShare,
  linePath,
  useElementWidth,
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

function stageTotal(
  stage: FunnelStage,
  segments?: readonly FunnelSegment[],
) {
  if (segments?.length) {
    return segments.reduce(
      (total, segment) => total + Math.max(0, stage.values?.[segment.key] ?? 0),
      0,
    );
  }
  return Math.max(0, stage.value ?? 0);
}

function funnelPath(
  halfHeights: readonly number[],
  width: number,
  center: number,
): string {
  if (halfHeights.length === 0) return "";
  const count = halfHeights.length;
  const step = width / count;
  const firstHalf = halfHeights[0] ?? 0;
  const lastHalf = halfHeights[count - 1] ?? 0;
  const top: [number, number][] = [
    [0, center - firstHalf],
    ...halfHeights.map(
      (half, index): [number, number] => [
        (index + 0.5) * step,
        center - half,
      ],
    ),
    [width, center - lastHalf],
  ];
  const bottom: [number, number][] = [
    [width, center + lastHalf],
    ...halfHeights
      .map(
        (half, index): [number, number] => [
          (index + 0.5) * step,
          center + half,
        ],
      )
      .reverse(),
    [0, center + firstHalf],
  ];
  const firstBottom = bottom[0];
  const bottomLine = firstBottom
    ? ` L${firstBottom[0].toFixed(2)} ${firstBottom[1].toFixed(2)}`
    : "";
  return `${linePath(top, "smooth")}${bottomLine} ${linePath(
    bottom.slice(1),
    "smooth",
  ).replace(/^M/, "")} Z`;
}

function splitBandPath(
  stages: readonly FunnelStage[],
  segments: readonly FunnelSegment[],
  segmentIndex: number,
  width: number,
  center: number,
  scaleTop: number,
  plotHeight: number,
): string {
  const count = stages.length;
  if (count === 0) return "";
  const step = width / count;
  const factor = plotHeight / Math.max(1, scaleTop);
  const tops: [number, number][] = [];
  const bottoms: [number, number][] = [];

  stages.forEach((stage, index) => {
    const total = stageTotal(stage, segments);
    let before = 0;
    for (let cursor = 0; cursor < segmentIndex; cursor += 1) {
      const key = segments[cursor]?.key ?? "";
      before += Math.max(0, stage.values?.[key] ?? 0);
    }
    const key = segments[segmentIndex]?.key ?? "";
    const value = Math.max(0, stage.values?.[key] ?? 0);
    const stackTop = center - (total * factor) / 2;
    const x = (index + 0.5) * step;
    tops.push([x, stackTop + before * factor]);
    bottoms.push([x, stackTop + (before + value) * factor]);
  });

  if (tops.every((point, index) => point[1] === bottoms[index]?.[1])) {
    return "";
  }

  const firstTop = tops[0];
  const lastTop = tops[tops.length - 1];
  const firstBottom = bottoms[0];
  const lastBottom = bottoms[bottoms.length - 1];
  if (!firstTop || !lastTop || !firstBottom || !lastBottom) return "";

  const top: [number, number][] = [
    [0, firstTop[1]],
    ...tops,
    [width, lastTop[1]],
  ];
  const bottom: [number, number][] = [
    [width, lastBottom[1]],
    ...bottoms.slice().reverse(),
    [0, firstBottom[1]],
  ];
  const firstBottomPoint = bottom[0] as [number, number];
  return `${linePath(top, "smooth")} L${firstBottomPoint[0].toFixed(
    2,
  )} ${firstBottomPoint[1].toFixed(2)} ${linePath(
    bottom.slice(1),
    "smooth",
  ).replace(/^M/, "")} Z`;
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
  const totals = stages.map((stage) => stageTotal(stage, segments));
  const first = totals[0] ?? 0;
  const empty = stages.length === 0 || first <= 0;
  const isolated =
    segments?.find((segment) => segment.key === view) ?? null;
  const split = view === "split" && !!segments?.length;
  const values =
    isolated && segments
      ? stages.map((stage) => Math.max(0, stage.values?.[isolated.key] ?? 0))
      : totals;
  const scaleTop = Math.max(1, values[0] ?? 1);
  const format = (value: number) =>
    formatValue
      ? formatValue(value)
      : formatNumber(value, "en-US", { maximumFractionDigits: 0 });
  const compact = (value: number) =>
    formatValue ? formatValue(value) : formatCompact(value);

  const setActive = (next: number | null) => {
    if (activeIndex === undefined) setOwnActive(next);
    onActiveChange?.(next);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (empty) return;
    const from = active ?? -1;
    const keys: Record<string, number> = {
      ArrowRight: from + 1,
      ArrowDown: from + 1,
      ArrowLeft: from - 1,
      ArrowUp: from - 1,
      Home: 0,
      End: stages.length - 1,
    };
    if (event.key === "Escape") {
      event.preventDefault();
      setActive(null);
      return;
    }
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(clamp(next, 0, stages.length - 1));
  };

  const pickStage = (event: PointerEvent<HTMLDivElement>) => {
    if (empty) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const index = Math.floor((x / Math.max(1, bounds.width)) * stages.length);
    setActive(clamp(index, 0, stages.length - 1));
  };

  const width = Math.max(280, measured);
  const padding = 18;
  const plotWidth = Math.max(1, width - padding * 2);
  const plotHeight = Math.max(100, height);
  const center = plotHeight / 2;
  const halfHeights =
    split || isolated
      ? values.map(() => 0)
      : values.map((value) => (value / scaleTop) * (plotHeight / 2));
  const path = funnelPath(halfHeights, plotWidth, center);
  const stageWidth = plotWidth / Math.max(1, stages.length);

  const summary =
    empty
      ? `${label}. ${emptyLabel}.`
      : `${label}. ${stages
          .map((stage, index) => {
            const total = totals[index] ?? 0;
            const share = first > 0 ? total / first : 0;
            return `${stage.label}, ${format(total)}${
              unit ? ` ${unit}` : ""
            }, ${formatShare(share)} of the start`;
          })
          .join(". ")}.`;

  const reading =
    active === null
      ? null
      : `${stages[active]?.label ?? ""}: ${format(totals[active] ?? 0)}${
          unit ? ` ${unit}` : ""
        }`;

  if (empty) {
    return (
      <figure
        ref={figure}
        className={cx(styles.figure, className)}
        aria-label={label}
      >
        <p className={styles.empty}>{emptyLabel}</p>
        <p className={styles.srOnly}>{summary}</p>
      </figure>
    );
  }

  if (vertical) {
    return (
      <figure
        ref={figure}
        className={cx(styles.figure, styles.vertical, className)}
        aria-label={label}
      >
        <div className={styles.verticalStages}>
          {stages.map((stage, index) => {
            const total = totals[index] ?? 0;
            const value = values[index] ?? 0;
            const next = values[index + 1] ?? 0;
            const share = first > 0 ? total / first : 0;
            const widthShare = value / scaleTop;
            return (
              <div
                key={stage.key}
                className={styles.verticalStage}
                data-active={active === index || undefined}
              >
                <button
                  type="button"
                  className={styles.verticalLabel}
                  onFocus={() => setActive(index)}
                  onBlur={() => setActive(null)}
                  onClick={() =>
                    setActive(active === index ? null : index)
                  }
                >
                  <span>{stage.label}</span>
                  <strong>{compact(value)}</strong>
                  <span>{formatShare(share)} of start</span>
                </button>
                <span
                  className={styles.verticalTrack}
                  data-flow={flow && !reduced ? true : undefined}
                  aria-hidden="true"
                >
                  <span
                    className={styles.verticalBar}
                    style={{ width: `${Math.max(4, widthShare * 100)}%` }}
                  />
                </span>
                {index < stages.length - 1 && (
                  <span className={styles.drop} aria-hidden="true">
                    ↓{" "}
                    {formatShare(
                      value > 0
                        ? Math.max(
                            0,
                            (value - next) / value,
                          )
                        : 0,
                    )}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <p className={styles.srOnly}>{summary}</p>
        <p className={styles.srOnly} aria-live="polite">
          {reading ?? ""}
        </p>
        <div className={styles.srOnly}>
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">Step</th>
                <th scope="col">Value</th>
                <th scope="col">Share of start</th>
              </tr>
            </thead>
            <tbody>
              {stages.map((stage, index) => (
                <tr key={stage.key}>
                  <th scope="row">{stage.label}</th>
                  <td>
                    {format(totals[index] ?? 0)} {unit}
                  </td>
                  <td>
                    {formatShare(
                      first > 0 ? (totals[index] ?? 0) / first : 0,
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    );
  }

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <figure
      ref={figure}
      className={cx(styles.figure, className)}
      aria-label={label}
    >
      <div
        className={styles.stageHeader}
        style={{ "--stage-count": stages.length } as CSSProperties}
      >
        {stages.map((stage, index) => {
          const total = totals[index] ?? 0;
          const share = first > 0 ? total / first : 0;
          return (
            <div
              key={stage.key}
              className={styles.stageSummary}
              data-active={active === index || undefined}
            >
              <span>{stage.label}</span>
              <strong>{compact(total)}</strong>
              <span>{formatShare(share)} of start</span>
            </div>
          );
        })}
      </div>

      <div
        className={styles.plot}
        role="slider"
        tabIndex={0}
        aria-label={`${label}, explore steps`}
        aria-orientation="horizontal"
        aria-valuemin={1}
        aria-valuemax={stages.length}
        aria-valuenow={(active ?? 0) + 1}
        aria-valuetext={reading ?? "No step selected"}
        onPointerMove={pickStage}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKeyDown}
        onFocus={() => {
          if (active === null) setActive(0);
        }}
        onBlur={() => setActive(null)}
      >
        <svg
          className={styles.svg}
          viewBox={`0 0 ${width} ${plotHeight + 20}`}
          width="100%"
          height={plotHeight + 20}
          aria-hidden="true"
          preserveAspectRatio="none"
        >
          <defs>
            <clipPath id={uid}>
              {split || isolated ? null : <path d={path} />}
            </clipPath>
          </defs>

          {[0.25, 0.5, 0.75].map((ratio) => (
            <line
              key={ratio}
              className={styles.grid}
              x1={padding}
              x2={padding + plotWidth}
              y1={ratio * plotHeight}
              y2={ratio * plotHeight}
            />
          ))}

          {split && segments
            ? segments.map((segment, segmentIndex) => (
                <path
                  key={segment.key}
                  d={splitBandPath(
                    stages,
                    segments,
                    segmentIndex,
                    plotWidth,
                    center,
                    scaleTop,
                    plotHeight,
                  )}
                  className={styles.segment}
                  style={
                    {
                      "--funnel-color": `var(--series-${Math.min(
                        4,
                        segmentIndex + 1,
                      )})`,
                    } as CSSProperties
                  }
                  data-active={active !== null || undefined}
                />
              ))
            : (
              <path
                className={styles.band}
                d={
                  isolated
                    ? funnelPath(halfHeights, plotWidth, center)
                    : path
                }
                transform={`translate(${padding} 0)`}
                data-active={active !== null || undefined}
              />
            )}

          {flow && !split && !reduced && (
            <g
              className={styles.dots}
              transform={`translate(${padding} 0)`}
              clipPath={
                isolated
                  ? undefined
                  : `url(#${uid})`
              }
            >
              {Array.from({ length: 36 }, (_, index) => {
                const y =
                  center +
                  ((((index * 37) % 100) / 100) - 0.5) *
                    Math.max(16, (halfHeights[0] ?? 0) * 1.15);
                return (
                  <circle
                    key={index}
                    cx={0}
                    cy={y}
                    r={1.35}
                    className={styles.dot}
                    style={
                      {
                        "--dot-distance": `${plotWidth + 20}px`,
                        "--dot-delay": `${-((index * 0.137) % 4.8)}s`,
                        "--dot-duration": `${3.8 + (index % 5) * 0.26}s`,
                      } as CSSProperties
                    }
                  />
                );
              })}
            </g>
          )}

          {!split &&
            stages.map((stage, index) => {
              return (
                <rect
                  key={stage.key}
                  className={styles.hit}
                  x={padding + index * stageWidth}
                  y={0}
                  width={stageWidth}
                  height={plotHeight + 20}
                  onPointerEnter={() => setActive(index)}
                />
              );
            })}

          {ticks.slice(1).map((ratio) => (
            <line
              key={`axis-${ratio}`}
              className={styles.axisTick}
              x1={padding - 4}
              x2={padding}
              y1={ratio * plotHeight}
              y2={ratio * plotHeight}
            />
          ))}
        </svg>
      </div>

      <div
        className={styles.dropRow}
        style={{ "--steps": Math.max(1, stages.length - 1) } as CSSProperties}
      >
        {stages.slice(1).map((stage, index) => {
          const before = values[index] ?? 0;
          const after = values[index + 1] ?? 0;
          const drop = before > 0 ? Math.max(0, (before - after) / before) : 0;
          return (
            <span key={stage.key} className={styles.dropCell}>
              ↓ {formatShare(drop)}
            </span>
          );
        })}
      </div>

      <p className={styles.srOnly}>{summary}</p>
      <p className={styles.srOnly} aria-live="polite" aria-atomic="true">
        {reading ?? ""}
      </p>
      <div className={styles.srOnly}>
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Step</th>
              {segments?.length ? (
                segments.map((segment) => (
                  <th key={segment.key} scope="col">
                    {segment.label}
                  </th>
                ))
              ) : (
                <th scope="col">Value</th>
              )}
              <th scope="col">Share of start</th>
            </tr>
          </thead>
          <tbody>
            {stages.map((stage, index) => (
              <tr key={stage.key}>
                <th scope="row">{stage.label}</th>
                {segments?.length ? (
                  segments.map((segment) => (
                    <td key={segment.key}>
                      {format(stage.values?.[segment.key] ?? 0)} {unit}
                    </td>
                  ))
                ) : (
                  <td>
                    {format(totals[index] ?? 0)} {unit}
                  </td>
                )}
                <td>
                  {formatShare(
                    first > 0 ? (totals[index] ?? 0) / first : 0,
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
