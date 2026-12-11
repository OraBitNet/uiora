"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  RollingNumber,
  VisuallyHidden,
  chartSpring,
  formatNumber,
  formatShare,
  seriesColor,
  useElementWidth,
} from "../chart-primitives/chart-primitives";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./split-bar.module.css";

export interface SplitSegment {
  id: string;
  label: string;
  value: number;
  color?: string;
}

export interface SplitBarProps {
  segments: readonly SplitSegment[];
  title?: ReactNode;
  description?: ReactNode;
  format?: Intl.NumberFormatOptions;
  unit?: string;
  totalLabel?: string;
  hidden?: readonly string[];
  defaultHidden?: readonly string[];
  onHiddenChange?: (hidden: string[]) => void;
  legend?: boolean;
  locale?: string;
  /** Accessible name for the root figure and the bar group. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

const WIDE_CHAR = /[\u2e80-\u9fff\uf900-\ufaff\uff01-\uff60]/;
const widthCache = new Map<string, number>();

/** Approximate text width from the font scale, cached so no layout is read while animating. */
function textWidth(text: string, size: number, weight = 500): number {
  const key = `${size}|${weight}|${text}`;
  const cached = widthCache.get(key);
  if (cached !== undefined) return cached;
  let units = 0;
  for (const char of text) {
    if (WIDE_CHAR.test(char)) units += 1;
    else if (char === " ") units += 0.32;
    else if (/[A-Z0-9]/.test(char)) units += 0.63;
    else if (/[a-z]/.test(char)) units += 0.52;
    else units += 0.4;
  }
  const estimate = units * size * (weight >= 600 ? 1.05 : 1);
  widthCache.set(key, estimate);
  return estimate;
}

const GUIDE_HEIGHT = 15;

export function SplitBar({
  segments,
  title,
  description,
  format,
  unit = "",
  totalLabel = "合计",
  hidden,
  defaultHidden = [],
  onHiddenChange,
  legend = true,
  locale = "en-US",
  label,
  className,
  style,
}: SplitBarProps) {
  const reduce = !!useReducedMotion();
  const helpId = useId();
  const barRef = useRef<HTMLDivElement>(null);
  const width = useElementWidth(barRef, 640);
  const layoutWidth = Math.max(1, width);

  const [innerHidden, setInnerHidden] = useState<string[]>([
    ...defaultHidden,
  ]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState({ text: "", nonce: 0 });
  const [shakeId, setShakeId] = useState<string | null>(null);
  const outsideNodes = useRef(new Map<string, HTMLSpanElement>());
  const [outsideWidths, setOutsideWidths] = useState<Record<string, number>>(
    {},
  );

  useEffect(() => {
    if (!shakeId) return;
    const timer = setTimeout(() => setShakeId(null), 420);
    return () => clearTimeout(timer);
  }, [shakeId]);

  // Arc centres the leader on a box four pixels wider than the rendered text,
  // so the measured label width — not a glyph estimate — drives the geometry.
  useLayoutEffect(() => {
    const next: Record<string, number> = {};
    for (const [id, node] of outsideNodes.current) {
      next[id] = node.offsetWidth;
    }
    setOutsideWidths((previous) => {
      const keys = Object.keys(next);
      const settled =
        keys.length === Object.keys(previous).length &&
        keys.every((key) => Math.abs((previous[key] ?? 0) - next[key]) < 0.5);
      return settled ? previous : next;
    });
  });

  const eligible = segments.filter(
    (segment) => Number.isFinite(segment.value) && segment.value > 0,
  );
  const resolvedHidden = hidden ?? innerHidden;
  const hiddenSet = new Set(resolvedHidden);
  const visible = eligible.filter((segment) => !hiddenSet.has(segment.id));
  const visibleTotal = visible.reduce((sum, segment) => sum + segment.value, 0);
  const shares = visible.map((segment) =>
    visibleTotal > 0 ? segment.value / visibleTotal : 0,
  );
  // Keyed by segment id so hiding one segment never recolours the rest.
  const segmentColors = new Map(
    eligible.map((segment, index) => [
      segment.id,
      segment.color ?? seriesColor(index),
    ]),
  );

  const digits = format?.maximumFractionDigits ?? 1;
  const formatValue = (value: number) => formatNumber(value, locale, format);
  const shareText = (share: number) => formatShare(share, locale, digits);
  const shareFormat: Intl.NumberFormatOptions = {
    style: "percent",
    maximumFractionDigits: digits,
  };

  const activeIndex = activeId
    ? visible.findIndex((segment) => segment.id === activeId)
    : -1;
  const active = activeIndex >= 0 ? visible[activeIndex] : null;
  const activeShare = activeIndex >= 0 ? shares[activeIndex] : 0;

  // Arc borrows six percent of every other segment for the one under the pointer,
  // so hovering never changes the total width.
  const widened = (() => {
    if (!active) return shares;
    const others = 1 - shares[activeIndex];
    if (others <= 0.0001) return shares;
    const factor = 0.94;
    return shares.map((value, index) =>
      index === activeIndex ? 1 - others * factor : value * factor,
    );
  })();

  const spans: { start: number; end: number }[] = [];
  let cursor = 0;
  for (const share of widened) {
    spans.push({ start: cursor, end: cursor + share });
    cursor += share;
  }

  /** One pixel of breathing room on each interior edge, rounded like Arc's segments. */
  const clipFor = (span: { start: number; end: number }) => {
    const left =
      span.start > 0.0005
        ? `calc(${(span.start * 100).toFixed(3)}% + 1px)`
        : "0%";
    const right =
      span.end < 0.9995
        ? `calc(${((1 - span.end) * 100).toFixed(3)}% + 1px)`
        : "0%";
    return `inset(0 ${right} 0 ${left} round 4px)`;
  };

  const decorations = visible.map((segment, index) => {
    const span = spans[index];
    const pixel = (span.end - span.start) * layoutWidth;
    const share = shareText(shares[index]);
    const shareWidth = textWidth(share, 12, 500);
    const nameWidth = textWidth(segment.label, 12, 400);
    const showName = pixel >= shareWidth + nameWidth + 34;
    const showShare = pixel >= shareWidth + 24;
    return {
      share,
      shareWidth,
      nameWidth,
      showName,
      showShare,
      external: !showShare,
    };
  });

  const externals = decorations
    .map((decoration, index) => {
      const span = spans[index];
      const center = ((span.start + span.end) / 2) * layoutWidth;
      return {
        ...decoration,
        segment: visible[index],
        center,
        labelWidth:
          outsideWidths[visible[index].id] !== undefined
            ? outsideWidths[visible[index].id] + 4
            : decoration.nameWidth + decoration.shareWidth + 12,
      };
    })
    .filter((decoration) => decoration.external);

  // Pack outside labels from the right edge so two narrow segments never overlap.
  const placed = externals.map((item) => ({ ...item, x: item.center }));
  let placedCursor = layoutWidth;
  for (let index = placed.length - 1; index >= 0; index -= 1) {
    const item = placed[index];
    const half = item.labelWidth / 2;
    const center = Math.max(
      half + 2,
      Math.min(item.center, placedCursor - half),
    );
    placed[index] = { ...item, x: center };
    placedCursor = center - half - 12;
  }
  const hasExternals = placed.length > 0;

  const ariaBase = label ?? (typeof title === "string" ? title : "分段条");
  const barLabel = visible.length
    ? `${ariaBase}：${visible
        .map((segment, index) => `${segment.label} ${shareText(shares[index])}`)
        .join("，")}`
    : `${ariaBase}：暂无可见分段`;

  const announce = (text: string) => {
    setAnnouncement((previous) => ({ text, nonce: previous.nonce + 1 }));
  };
  const readingOf = (segment: SplitSegment, share: number) =>
    `${segment.label}，${formatValue(segment.value)}${unit ?? ""}，占比 ${shareText(share)}`;

  const toggleSegment = (segment: SplitSegment) => {
    const isOff = hiddenSet.has(segment.id);
    const currentIndex = visible.findIndex((item) => item.id === segment.id);
    if (!isOff && visible.length <= 1) {
      if (!reduce) setShakeId(segment.id);
      announce(`至少保留一个分段，无法关闭「${segment.label}」`);
      return;
    }
    const nextHidden = isOff
      ? resolvedHidden.filter((id) => id !== segment.id)
      : [...resolvedHidden, segment.id];
    if (hidden === undefined) setInnerHidden(nextHidden);
    onHiddenChange?.(nextHidden);
    if (isOff) {
      announce(`已恢复「${segment.label}」`);
    } else {
      announce(`已关闭「${segment.label}」`);
      if (activeId === segment.id) {
        const remaining = visible.filter((item) => item.id !== segment.id);
        const next = remaining[Math.min(currentIndex, remaining.length - 1)];
        setActiveId(next?.id ?? null);
      }
    }
  };

  const selectAt = (index: number) => {
    const segment = visible[index];
    if (!segment) return;
    setActiveId(segment.id);
    announce(readingOf(segment, shares[index]));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!visible.length) return;
    const base = Math.max(activeIndex, 0);
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      selectAt((base + 1) % visible.length);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      selectAt((base - 1 + visible.length) % visible.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      selectAt(0);
    } else if (event.key === "End") {
      event.preventDefault();
      selectAt(visible.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggleSegment(visible[base]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setActiveId(null);
      announce("已清除高亮");
    }
  };

  const segmentAt = (clientX: number): number => {
    const node = barRef.current;
    if (!node) return -1;
    const box = node.getBoundingClientRect();
    if (!box.width) return -1;
    const ratio = (clientX - box.left) / box.width;
    let running = 0;
    for (let index = 0; index < shares.length; index += 1) {
      running += shares[index];
      if (ratio <= running + 1e-6) return index;
    }
    return shares.length - 1;
  };

  return (
    <figure
      className={[styles.root, className].filter(Boolean).join(" ")}
      style={style}
      aria-label={ariaBase}
    >
      {eligible.length === 0 ? (
        <div className={styles.empty}>暂无数据</div>
      ) : (
        <>
          <div className={styles.head}>
            <div className={styles.heading}>
              {title ? <span className={styles.title}>{title}</span> : null}
              {description ? (
                <span className={styles.description}>{description}</span>
              ) : null}
            </div>
            <div className={styles.readout} aria-hidden="true">
              {active ? (
                <span
                  className={styles.readoutSwatch}
                  style={{
                    background:
                      segmentColors.get(active.id) ?? seriesColor(0),
                  }}
                />
              ) : null}
              <span className={styles.readoutName}>
                {active ? active.label : totalLabel}
              </span>
              <RollingNumber
                className={styles.readoutShare}
                value={active ? activeShare : visibleTotal}
                locale={locale}
                format={active ? shareFormat : format}
              />
              <span className={styles.readoutValue}>
                {active ? (
                  <>
                    <RollingNumber
                      value={active.value}
                      locale={locale}
                      format={format}
                    />
                    {unit ? <span>{unit}</span> : null}
                  </>
                ) : (
                  unit
                )}
              </span>
            </div>
          </div>
          <div className={styles.barFrame}>
            <div
              ref={barRef}
              className={styles.bar}
              role="group"
              aria-roledescription="分段条"
              aria-label={barLabel}
              aria-describedby={`${helpId}-help`}
              tabIndex={visible.length ? 0 : -1}
              onKeyDown={handleKeyDown}
              onFocus={() => {
                if (activeIndex < 0 && visible.length)
                  setActiveId(visible[0].id);
              }}
              onBlur={() => setActiveId(null)}
              onPointerMove={(event) => {
                if (event.pointerType !== "mouse") return;
                const index = segmentAt(event.clientX);
                setActiveId(index >= 0 ? visible[index].id : null);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") setActiveId(null);
              }}
              onClick={(event) => {
                const index = segmentAt(event.clientX);
                setActiveId(index >= 0 ? visible[index].id : null);
              }}
            >
              {visible.length ? (
                visible.map((segment, index) => {
                  const decoration = decorations[index];
                  const span = spans[index];
                  const isLast = index === visible.length - 1;
                  const colour =
                    segmentColors.get(segment.id) ?? seriesColor(index);
                  return (
                    <motion.div
                      key={segment.id}
                      className={styles.segment}
                      aria-hidden="true"
                      data-active={
                        segment.id === activeId ? "" : undefined
                      }
                      data-dim={
                        activeId && segment.id !== activeId ? "" : undefined
                      }
                      initial={false}
                      animate={{ clipPath: clipFor(span) }}
                      transition={
                        reduce ? { duration: 0 } : chartSpring.glide
                      }
                      style={
                        {
                          "--segment-color": colour,
                        } as CSSProperties
                      }
                    >
                      <motion.span
                        className={styles.cap}
                        initial={false}
                        animate={{
                          x: isLast
                            ? layoutWidth - 3
                            : span.end * layoutWidth - 4,
                          opacity: 1,
                        }}
                        transition={
                          reduce ? { duration: 0 } : chartSpring.glide
                        }
                      />
                      <motion.div
                        className={styles.inside}
                        initial={false}
                        animate={{
                          x: span.start * layoutWidth + 10,
                          opacity: decoration.showShare ? 1 : 0,
                        }}
                        transition={
                          reduce ? { duration: 0 } : chartSpring.glide
                        }
                      >
                        <motion.span
                          className={styles.insideName}
                          initial={false}
                          animate={{
                            opacity: decoration.showName ? 1 : 0,
                            maxWidth: decoration.showName
                              ? decoration.nameWidth + 4
                              : 0,
                          }}
                          transition={
                            reduce ? { duration: 0 } : chartSpring.morph
                          }
                        >
                          {segment.label}
                        </motion.span>
                        {decoration.showShare ? (
                          <RollingNumber
                            className={styles.insideShare}
                            value={shares[index]}
                            locale={locale}
                            format={shareFormat}
                          />
                        ) : null}
                      </motion.div>
                    </motion.div>
                  );
                })
              ) : (
                <span className={styles.emptyBarText}>暂无可见分段</span>
              )}
            </div>
            {hasExternals ? (
              <div className={styles.lane}>
                <svg
                  className={styles.leaders}
                  width={layoutWidth}
                  height={GUIDE_HEIGHT}
                  aria-hidden="true"
                >
                  {placed.map((item) => (
                    <motion.path
                      key={item.segment.id}
                      className={styles.leader}
                      initial={false}
                      animate={{
                        d: `M${item.center} 0 C${item.center} 10 ${item.x} 6 ${item.x} ${GUIDE_HEIGHT}`,
                      }}
                      transition={
                        reduce ? { duration: 0 } : chartSpring.glide
                      }
                    />
                  ))}
                </svg>
                {placed.map((item) => (
                  <motion.span
                    key={item.segment.id}
                    className={styles.outside}
                    aria-hidden="true"
                    ref={(node) => {
                      if (node) outsideNodes.current.set(item.segment.id, node);
                      else outsideNodes.current.delete(item.segment.id);
                    }}
                    initial={false}
                    animate={{
                      x: item.x - item.labelWidth / 2,
                    }}
                    transition={
                      reduce ? { duration: 0 } : chartSpring.glide
                    }
                  >
                    <span className={styles.outsideName}>
                      {item.segment.label}
                    </span>
                    <span className={styles.outsideShare}>{item.share}</span>
                  </motion.span>
                ))}
              </div>
            ) : null}
          </div>
          {legend ? (
            <ul className={styles.legend}>
              {eligible.map((segment, index) => {
                const off = hiddenSet.has(segment.id);
                const visibleIndex = visible.findIndex(
                  (item) => item.id === segment.id,
                );
                const share = visibleIndex >= 0 ? shares[visibleIndex] : 0;
                const colour =
                  segmentColors.get(segment.id) ?? seriesColor(index);
                const shaking = !reduce && shakeId === segment.id;
                return (
                  <li key={segment.id} className={styles.legendItem}>
                    <motion.button
                      type="button"
                      className={styles.legendButton}
                      data-off={off ? "" : undefined}
                      aria-pressed={!off}
                      aria-label={`${segment.label}${off ? "，已关闭" : `，${shareText(share)}`}`}
                      initial={false}
                      animate={
                        shaking
                          ? { x: [0, -4, 4, -3, 2, 0] }
                          : { x: 0 }
                      }
                      transition={{
                        duration: motionTokens.duration.considered,
                        ease: motionTokens.ease.inOut,
                      }}
                      style={
                        {
                          "--segment-color": colour,
                        } as CSSProperties
                      }
                      onClick={() => toggleSegment(segment)}
                    >
                      <span className={styles.swatch} aria-hidden="true" />
                      <span className={styles.legendLabel}>
                        {segment.label}
                      </span>
                      {off ? (
                        <span className={styles.offTag}>已关闭</span>
                      ) : (
                        <span className={styles.legendShare}>
                          {shareText(share)}
                        </span>
                      )}
                    </motion.button>
                  </li>
                );
              })}
            </ul>
          ) : null}
          <VisuallyHidden>
            <p id={`${helpId}-help`}>
              分段条。使用方向键切换分段，Home 与 End 跳到首尾分段，Enter
              或空格关闭或恢复当前分段，Escape 清除高亮。
            </p>
            <p>
              {`${ariaBase}：合计 ${formatValue(visibleTotal)}${unit}，共 ${eligible.length} 个分段，可见 ${visible.length} 个。`}
            </p>
            <table className={styles.dataTable}>
              <caption>{ariaBase}</caption>
              <thead>
                <tr>
                  <th scope="col">分段</th>
                  <th scope="col">数值</th>
                  <th scope="col">占比</th>
                  <th scope="col">状态</th>
                </tr>
              </thead>
              <tbody>
                {eligible.map((segment) => {
                  const visibleIndex = visible.findIndex(
                    (item) => item.id === segment.id,
                  );
                  return (
                    <tr key={segment.id}>
                      <th scope="row">{segment.label}</th>
                      <td>{formatValue(segment.value)}</td>
                      <td>
                        {visibleIndex >= 0
                          ? shareText(shares[visibleIndex])
                          : "—"}
                      </td>
                      <td>{visibleIndex >= 0 ? "可见" : "已关闭"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </VisuallyHidden>
          <VisuallyHidden>
            <div role="status" aria-live="polite">
              <span key={announcement.nonce}>{announcement.text}</span>
            </div>
          </VisuallyHidden>
        </>
      )}
    </figure>
  );
}