"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ChartTooltip,
  VisuallyHidden,
  chartSpring,
  formatNumber,
  linePath,
  linearScale,
  seriesColor,
  stackLayers,
  useElementWidth,
  type Point,
  type StackOffset,
} from "../chart-primitives/chart-primitives";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./streamgraph.module.css";

const FALLBACK_WIDTH = 640;
const DIRECT_LABEL_MIN_WIDTH = 420;

interface StreamgraphDatum {
  key: string;
  label: string;
  axisLabel?: string;
  values: Record<string, number>;
}

interface StreamgraphSeriesInput {
  key: string;
  label: string;
  color?: string;
}

interface StreamgraphProps {
  /** Points along the time axis, oldest first. */
  data: readonly StreamgraphDatum[];
  /** Stack order; the first visible series rides the midline. */
  series: readonly StreamgraphSeriesInput[];
  /** Accessible figure name and table caption. */
  label: string;
  /** Appended to every reading unless `formatValue` is provided. */
  unit?: string;
  /** Drawing height in pixels. */
  height?: number;
  /** Stacking baseline: a drifting center, a centered silhouette, or the axis. */
  offset?: StackOffset;
  formatValue?: (value: number) => string;
  /** Controlled list of hidden series keys. */
  hiddenSeries?: readonly string[];
  defaultHiddenSeries?: readonly string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  onActiveChange?: (index: number | null, seriesKey: string | null) => void;
  /** Series toggle row. */
  legend?: boolean;
  /** Names drawn inside layers when there is room. */
  directLabels?: boolean;
  /** Name of the category axis, used in copy and the hidden table. */
  categoryLabel?: string;
  emptyLabel?: string;
  className?: string;
}

interface StreamLayerGeometry {
  key: string;
  label: string;
  color: string;
  top: number[];
  bottom: number[];
  mid: number[];
  path: string;
  labelX: number | null;
  labelY: number | null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Closed smooth band: the top edge curves forward, the bottom edge curves back. */
function streamPath(upper: readonly Point[], lower: readonly Point[]): string {
  const top = linePath(upper, "smooth");
  if (top === "" || lower.length === 0) return "";
  const back = linePath([...lower].reverse(), "smooth");
  return `${top} ${back.replace(/^M/, "L")} Z`;
}

export function Streamgraph({
  data,
  series,
  label,
  unit = "",
  height = 260,
  offset = "wiggle",
  formatValue,
  hiddenSeries,
  defaultHiddenSeries,
  onHiddenSeriesChange,
  onActiveChange,
  legend = true,
  directLabels = true,
  categoryLabel = "日期",
  emptyLabel = "暂无该区间的数据",
  className,
}: StreamgraphProps) {
  const reduce = !!useReducedMotion();
  const canvasRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(canvasRef, FALLBACK_WIDTH);
  const [internalHidden, setInternalHidden] = useState<string[]>(() => [
    ...(defaultHiddenSeries ?? []),
  ]);
  const [index, setIndex] = useState<number | null>(null);
  const [isolated, setIsolated] = useState<string | null>(null);

  const hidden = hiddenSeries ?? internalHidden;
  const hiddenSet = new Set(hidden);
  const hiddenKey = [...hidden].sort().join("|");

  const display = (value: number): string => {
    if (!Number.isFinite(value)) return "—";
    if (formatValue) return formatValue(value);
    return `${formatNumber(value)}${unit ? ` ${unit}` : ""}`;
  };

  const plotLeft = 10;
  const plotRight = Math.max(plotLeft + 40, width - 10);
  const plotTop = 14;
  const plotBottom = Math.max(plotTop + 40, height - 26);
  const plotWidth = plotRight - plotLeft;

  const stack = useMemo(() => {
    const visible = series.filter((item) => !hiddenSet.has(item.key));
    if (data.length === 0 || visible.length === 0) {
      return {
        visible: [] as StreamgraphSeriesInput[],
        layers: [] as { lower: number[]; upper: number[] }[],
        domain: [0, 1] as const,
      };
    }
    const layers = stackLayers(
      visible.map((item) =>
        data.map((point) => Math.max(0, point.values[item.key] ?? 0)),
      ),
      offset,
    );
    let minY = Number.POSITIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;
    for (const layer of layers) {
      for (let point = 0; point < layer.lower.length; point += 1) {
        if (layer.lower[point] < minY) minY = layer.lower[point];
        if (layer.upper[point] > maxY) maxY = layer.upper[point];
      }
    }
    const span = maxY - minY;
    if (!Number.isFinite(span) || span <= 0) {
      return {
        visible: [] as StreamgraphSeriesInput[],
        layers: [] as { lower: number[]; upper: number[] }[],
        domain: [0, 1] as const,
      };
    }
    const padding = span * 0.04;
    const domain: readonly [number, number] = [
      Math.min(minY, 0) - padding,
      Math.max(maxY, 0) + padding,
    ];
    return { visible, layers, domain };
  }, [data, series, hiddenKey, offset]);

  const xs = useMemo(() => {
    const count = data.length;
    if (count === 0) return { path: [] as number[], sample: [] as number[] };
    if (count === 1) {
      return {
        path: [plotLeft, plotRight],
        sample: [plotLeft + plotWidth / 2],
      };
    }
    const sample = Array.from(
      { length: count },
      (_, point) => plotLeft + (plotWidth * point) / (count - 1),
    );
    return { path: sample, sample };
  }, [data.length, plotLeft, plotRight, plotWidth]);

  const geometry = useMemo(() => {
    if (stack.layers.length === 0) return [] as StreamLayerGeometry[];
    const scaleY = linearScale(stack.domain, [plotBottom, plotTop]);
    const duplicate = data.length === 1;
    return stack.layers.map((layer, order) => {
      const item = stack.visible[order];
      const sourceIndex = series.findIndex((entry) => entry.key === item.key);
      const color = seriesColor(
        sourceIndex < 0 ? order : sourceIndex,
        item.color,
      );
      const topSample = layer.upper.map(scaleY);
      const bottomSample = layer.lower.map(scaleY);
      const midSample = topSample.map(
        (top, point) => (top + bottomSample[point]) / 2,
      );
      const topValues = duplicate
        ? [topSample[0], topSample[0]]
        : topSample;
      const bottomValues = duplicate
        ? [bottomSample[0], bottomSample[0]]
        : bottomSample;
      // Inset both shared boundaries by 1px so neighbours keep a 2px surface gap.
      const upperPoints = topValues.map(
        (top, point) =>
          [
            xs.path[point],
            Math.min((top + bottomValues[point]) / 2, top + 1),
          ] as Point,
      );
      const lowerPoints = bottomValues.map(
        (bottom, point) =>
          [
            xs.path[point],
            Math.max((topValues[point] + bottom) / 2, bottom - 1),
          ] as Point,
      );
      let thickest = 0;
      for (let point = 1; point < topSample.length; point += 1) {
        if (
          bottomSample[point] - topSample[point] >
          bottomSample[thickest] - topSample[thickest]
        ) {
          thickest = point;
        }
      }
      const thickness = bottomSample[thickest] - topSample[thickest];
      return {
        key: item.key,
        label: item.label,
        color,
        top: topSample,
        bottom: bottomSample,
        mid: midSample,
        path: streamPath(upperPoints, lowerPoints),
        labelX: thickness >= 16 ? xs.sample[thickest] : null,
        labelY: thickness >= 16 ? midSample[thickest] : null,
      };
    });
  }, [
    stack,
    xs,
    data.length,
    series,
    plotTop,
    plotBottom,
  ]);

  const highlightKey =
    isolated && geometry.some((layer) => layer.key === isolated)
      ? isolated
      : null;
  const highlightLayer =
    geometry.find((layer) => layer.key === highlightKey) ?? null;

  const activeDatum = index !== null ? (data[index] ?? null) : null;
  const isEmpty = data.length === 0 || geometry.length === 0;

  useEffect(() => {
    onActiveChange?.(index, highlightKey);
  }, [index, highlightKey, onActiveChange]);

  const valueAt = (datum: StreamgraphDatum, key: string): number =>
    Math.max(0, datum.values[key] ?? 0);

  const visibleTotal = activeDatum
    ? geometry.reduce(
        (sum, layer) => sum + valueAt(activeDatum, layer.key),
        0,
      )
    : 0;

  const toggleSeries = (key: string): void => {
    const next = hiddenSet.has(key)
      ? hidden.filter((entry) => entry !== key)
      : [...hidden, key];
    if (hiddenSeries === undefined) setInternalHidden(next);
    onHiddenSeriesChange?.(next);
    if (highlightKey === key) setIsolated(null);
  };

  const readPointer = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (isEmpty) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (x < plotLeft - 8 || x > plotRight + 8) {
      if (event.pointerType === "mouse") {
        setIndex(null);
        setIsolated(null);
      }
      return;
    }
    const ratio = data.length === 1 ? 0 : clamp((x - plotLeft) / plotWidth, 0, 1);
    const sample = Math.round(ratio * (data.length - 1));
    let hit: string | null = null;
    for (const layer of geometry) {
      const top = Math.min(layer.top[sample], layer.bottom[sample]) - 2;
      const bottom = Math.max(layer.top[sample], layer.bottom[sample]) + 2;
      if (y >= top && y <= bottom) {
        hit = layer.key;
        break;
      }
    }
    setIndex(sample);
    setIsolated(hit);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (isEmpty) return;
    let nextIndex = index !== null ? index : data.length - 1;
    let nextIsolated = highlightKey;
    const order = geometry.map((layer) => layer.key);
    const jump = Math.max(1, Math.ceil(data.length / 6));
    switch (event.key) {
      case "ArrowLeft":
        nextIndex = Math.max(0, nextIndex - 1);
        break;
      case "ArrowRight":
        nextIndex = Math.min(data.length - 1, nextIndex + 1);
        break;
      case "PageUp":
        nextIndex = Math.max(0, nextIndex - jump);
        break;
      case "PageDown":
        nextIndex = Math.min(data.length - 1, nextIndex + jump);
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = data.length - 1;
        break;
      case "ArrowUp": {
        const position = nextIsolated ? order.indexOf(nextIsolated) : -1;
        nextIsolated = order[position <= 0 ? 0 : position - 1] ?? null;
        break;
      }
      case "ArrowDown": {
        const position = nextIsolated ? order.indexOf(nextIsolated) : -1;
        nextIsolated =
          order[
            position < 0 ? 0 : Math.min(order.length - 1, position + 1)
          ] ?? null;
        break;
      }
      case "Escape":
        event.preventDefault();
        setIndex(null);
        setIsolated(null);
        return;
      default:
        return;
    }
    event.preventDefault();
    setIndex(nextIndex);
    setIsolated(nextIsolated);
  };

  const sampleX = activeDatum && index !== null ? xs.sample[index] : 0;
  const tooltipY =
    activeDatum && index !== null
      ? clamp(
          (highlightLayer
            ? highlightLayer.mid[index]
            : Math.min(
                ...geometry.map((layer) => layer.top[index]),
              )) - 12,
          plotTop,
          plotBottom,
        )
      : 0;

  const announcement = activeDatum && !isEmpty
    ? `${activeDatum.label}：${geometry
        .map((layer) => `${layer.label} ${display(valueAt(activeDatum, layer.key))}`)
        .join("，")}；合计 ${display(visibleTotal)}${
        highlightLayer ? `；已突出 ${highlightLayer.label}` : ""
      }`
    : "";

  const summary = isEmpty
    ? `${label}。${emptyLabel}`
    : `${label}。${data.length} 个${categoryLabel}，${series.length} 个序列。最新${categoryLabel}为 ${data[data.length - 1].label}。`;

  const orderedLayers = highlightKey
    ? [...geometry].sort((a, b) =>
        a.key === highlightKey ? 1 : b.key === highlightKey ? -1 : 0,
      )
    : geometry;

  const tickIndices: number[] = [];
  if (!isEmpty) {
    const spacing = data.length > 1 ? plotWidth / (data.length - 1) : plotWidth;
    const tickStep = Math.max(1, Math.ceil(72 / Math.max(spacing, 1)));
    for (let point = data.length - 1; point >= 0; point -= tickStep) {
      tickIndices.unshift(point);
    }
  }
  const axisText = (text: string): string => {
    const limit = width < 440 ? 8 : 14;
    return text.length > limit ? `${text.slice(0, limit - 1)}…` : text;
  };
  const zeroY = geometry.length > 0
    ? linearScale(stack.domain, [plotBottom, plotTop])(0)
    : 0;

  return (
    <figure
      className={[styles.figure, className].filter(Boolean).join(" ")}
      aria-label={label}
    >
      {legend && series.length > 0 ? (
        <div className={styles.legend} role="group" aria-label="序列开关">
          {series.map((item, order) => {
            const visible = !hiddenSet.has(item.key);
            return (
              <button
                key={item.key}
                type="button"
                className={styles.legendButton}
                aria-pressed={visible}
                onClick={() => toggleSeries(item.key)}
              >
                <span
                  className={styles.swatch}
                  style={
                    {
                      "--swatch": seriesColor(order, item.color),
                    } as CSSProperties
                  }
                />
                <span className={styles.legendLabel}>{item.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}
      <div
        ref={canvasRef}
        className={styles.canvas}
        tabIndex={0}
        role="group"
        aria-roledescription="流图"
        aria-label={`${label}。使用左右方向键按${categoryLabel}浏览，上下方向键切换层，Home 与 End 跳到两端，Esc 清除。`}
        onKeyDown={handleKeyDown}
        onFocus={(event) => {
          if (event.target !== event.currentTarget) return;
          if (index === null && !isEmpty) setIndex(data.length - 1);
        }}
        onPointerMove={readPointer}
        onPointerDown={readPointer}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") {
            setIndex(null);
            setIsolated(null);
          }
        }}
      >
        {isEmpty ? (
          <div className={styles.empty}>{emptyLabel}</div>
        ) : (
          <>
            <svg
              className={styles.svg}
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              aria-hidden="true"
            >
              <line
                className={styles.zeroLine}
                x1={plotLeft}
                x2={plotRight}
                y1={zeroY}
                y2={zeroY}
              />
              <AnimatePresence>
                {orderedLayers.map((layer, order) => (
                <motion.path
                  key={layer.key}
                  className={styles.layer}
                  d={layer.path}
                  style={
                    { "--layer-color": layer.color } as CSSProperties
                  }
                  initial={
                    reduce ? false : { scaleY: 0, opacity: 0.6 }
                  }
                  animate={{
                    scaleY: 1,
                    opacity:
                      highlightKey && layer.key !== highlightKey ? 0.3 : 1,
                    d: layer.path,
                  }}
                  exit={
                    reduce
                      ? { opacity: 0, transition: { duration: 0 } }
                      : { scaleY: 0, opacity: 0 }
                  }
                  transition={
                    reduce
                      ? { duration: 0 }
                      : {
                          d: chartSpring.morph,
                          scaleY: {
                            ...chartSpring.gentle,
                            delay: order * motionTokens.stagger.item,
                          },
                          opacity: {
                            duration: motionTokens.duration.standard,
                          },
                        }
                  }
                />
                ))}
              </AnimatePresence>
              {activeDatum && index !== null ? (
                <g>
                  <line
                    className={styles.crosshair}
                    x1={xs.sample[index]}
                    x2={xs.sample[index]}
                    y1={plotTop}
                    y2={plotBottom}
                  />
                  {geometry.map((layer) => (
                    <circle
                      key={layer.key}
                      className={styles.dot}
                      cx={xs.sample[index]}
                      cy={layer.mid[index]}
                      r={2.5}
                      style={
                        {
                          "--layer-color": layer.color,
                        } as CSSProperties
                      }
                    />
                  ))}
                </g>
              ) : null}
              {tickIndices.map((point) => {
                const x = xs.sample[point];
                const anchor =
                  x < plotLeft + 16
                    ? "start"
                    : x > plotRight - 16
                      ? "end"
                      : "middle";
                return (
                  <text
                    key={point}
                    className={styles.tick}
                    x={x}
                    y={plotBottom + 17}
                    textAnchor={anchor}
                  >
                    {axisText(
                      data[point].axisLabel ?? data[point].label,
                    )}
                  </text>
                );
              })}
            </svg>
            {activeDatum && index !== null ? (
              <ChartTooltip
                x={clamp(sampleX, 80, Math.max(80, width - 80))}
                y={tooltipY}
                visible
                placement={tooltipY < 56 ? "bottom" : "top"}
              >
                <div className={styles.tipLabel}>{activeDatum.label}</div>
                {geometry.map((layer) => (
                  <div
                    key={layer.key}
                    className={styles.tipRow}
                    data-active={
                      highlightKey === layer.key ? "" : undefined
                    }
                  >
                    <span className={styles.tipName}>
                      <span
                        className={styles.tipDot}
                        style={
                          {
                            "--layer-color": layer.color,
                          } as CSSProperties
                        }
                      />
                      {layer.label}
                    </span>
                    <span className={styles.tipValue}>
                      {display(valueAt(activeDatum, layer.key))}
                    </span>
                  </div>
                ))}
                <div className={styles.tipTotal}>
                  <span>合计</span>
                  <span className={styles.tipValue}>
                    {display(visibleTotal)}
                  </span>
                </div>
              </ChartTooltip>
            ) : null}
            {directLabels && width >= DIRECT_LABEL_MIN_WIDTH ? (
              <div className={styles.directLabels} aria-hidden="true">
                {geometry.map((layer) =>
                  layer.labelX !== null && layer.labelY !== null ? (
                    <span
                      key={layer.key}
                      className={styles.directLabel}
                      data-dim={
                        highlightKey && layer.key !== highlightKey
                          ? ""
                          : undefined
                      }
                      style={{
                        left: layer.labelX,
                        top: layer.labelY,
                      }}
                    >
                      {layer.label}
                    </span>
                  ) : null,
                )}
              </div>
            ) : null}
          </>
        )}
        <VisuallyHidden>
          <p>{summary}</p>
          <span aria-live="polite">{announcement}</span>
          <table>
            <caption>{`${label} 数据`}</caption>
            <thead>
              <tr>
                <th scope="col">{categoryLabel}</th>
                {series.map((item) => (
                  <th key={item.key} scope="col">
                    {item.label}
                  </th>
                ))}
                <th scope="col">合计</th>
              </tr>
            </thead>
            <tbody>
              {data.map((datum) => (
                <tr key={datum.key}>
                  <th scope="row">{datum.label}</th>
                  {series.map((item) => (
                    <td key={item.key}>{display(valueAt(datum, item.key))}</td>
                  ))}
                  <td>
                    {display(
                      series.reduce(
                        (sum, item) => sum + valueAt(datum, item.key),
                        0,
                      ),
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </VisuallyHidden>
      </div>
    </figure>
  );
}