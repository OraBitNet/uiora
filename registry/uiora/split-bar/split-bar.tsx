"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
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

const GUIDE_WIDTH = 18;
const GUIDE_HEIGHT = 8;
const GUIDE_TEMPLATE = `M0 0 C0 5 ${GUIDE_WIDTH} 3 ${GUIDE_WIDTH} ${GUIDE_HEIGHT}`;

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

  useEffect(() => {
    if (!shakeId) return;
    const timer = setTimeout(() => setShakeId(null), 420);
    return () => clearTimeout(timer);
  }, [shakeId]);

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

  const activeIndex = activeId
    ? visible.findIndex((segment) => segment.id === activeId)
    : -1;
  const active = activeIndex >= 0 ? visible[activeIndex] : null;
  const activeShare = activeIndex >= 0 ? shares[activeIndex] : 0;

  const widened = (() => {
    if (!active) return shares;
    const share = shares[activeIndex];
    const others = 1 - share;
    if (others <= 0.0001) return shares;
    const need =
      textWidth(active.label, 12, 600) +
      textWidth(shareText(share), 12, 600) +
      22;
    const target = Math.min(
      0.82,
      Math.max(share * 1.045, Math.min(0.55, need / layoutWidth)),
    );
    const extra = Math.min(target - share, others * 0.6);
    if (extra <= 0) return shares;
    const factor = (others - extra) / others;
    return shares.map((value, index) =>
      index === activeIndex ? value + extra : value * factor,
    );
  })();

  const spans: { start: number; end: number }[] = [];
  let cursor = 0;
  for (const share of widened) {
    spans.push({ start: cursor, end: cursor + share });
    cursor += share;
  }
  const gapPercent = Math.min(0.6, (2 / layoutWidth) * 100);
  const clipFor = (span: { start: number; end: number }) => {
    const left = Math.min(100, span.start * 100 + gapPercent / 2);
    const right = Math.max(0, 100 - span.end * 100 + gapPercent / 2);
    return `inset(0 ${right.toFixed(3)}% 0 ${left.toFixed(3)}%)`;
  };

  const decorations = visible.map((segment, index) => {
    const span = spans[index];
    const pixel = (span.end - span.start) * layoutWidth;
    const share = shareText(shares[index]);
    const shareWidth = textWidth(share, 12, 600);
    const nameWidth = textWidth(segment.label, 12, 600);
    const showShare = pixel >= shareWidth + 18;
    const showName = pixel >= shareWidth + nameWidth + 26;
    const external = !showName;
    const externalText = showShare
      ? segment.label
      : `${segment.label} ${share}`;
    return {
      segment,
      share,
      showShare,
      showName,
      external,
      externalText,
      nameWidth,
    };
  });

  const externals = decorations
    .map((decoration, index) => {
      const span = spans[index];
      const center = ((span.start + span.end) / 2) * layoutWidth;
      return {
        ...decoration,
        center,
        labelWidth: textWidth(decoration.externalText, 12, 500),
      };
    })
    .filter((decoration) => decoration.external);

  let placedCursor = 0;
  const placed = externals.map((item) => {
    const half = item.labelWidth / 2;
    let x = Math.max(item.center, placedCursor + half + 4);
    placedCursor = x + half + 4;
    const min = half + 2;
    const max = Math.max(min, layoutWidth - half - 2);
    x = Math.min(Math.max(x, min), max);
    return { ...item, x };
  });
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
    for (let index = 0; index < widened.length; index += 1) {
      running += widened[index];
      if (ratio <= running + 1e-6) return index;
    }
    return widened.length - 1;
  };

  const readoutName = active ? active.label : totalLabel;
  const readoutValue = active ? active.value : visibleTotal;

  return (
    <figure
      className={[styles.root, className].filter(Boolean).join(" ")}
      style={style}
      aria-label={ariaBase}
    >
      {title ? <div className={styles.title}>{title}</div> : null}
      {description ? (
        <div className={styles.description}>{description}</div>
      ) : null}
      {eligible.length === 0 ? (
        <div className={styles.empty}>暂无数据</div>
      ) : (
        <>
          <div className={styles.readoutFrame} aria-hidden="true">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={active ? active.id : "__total"}
                className={styles.readout}
                initial={
                  reduce
                    ? false
                    : {
                        opacity: 0,
                        y: 5,
                        filter: `blur(${motionTokens.blur.subtle}px)`,
                      }
                }
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={
                  reduce
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        y: -5,
                        filter: `blur(${motionTokens.blur.subtle}px)`,
                      }
                }
                transition={
                  reduce ? { duration: 0 } : chartSpring.snappy
                }
              >
                <span className={styles.readoutName}>{readoutName}</span>
                <RollingNumber
                  className={styles.readoutValue}
                  value={readoutValue}
                  locale={locale}
                  format={format}
                />
                {unit ? (
                  <span className={styles.readoutUnit}>{unit}</span>
                ) : null}
                {active ? (
                  <span className={styles.readoutShare}>
                    {shareText(activeShare)}
                  </span>
                ) : null}
              </motion.div>
            </AnimatePresence>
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
                      animate={{ clipPath: clipFor(spans[index]) }}
                      transition={
                        reduce ? { duration: 0 } : chartSpring.glide
                      }
                      style={{ background: colour }}
                    >
                      <motion.div
                        className={styles.segmentInner}
                        initial={false}
                        animate={{
                          left: `${spans[index].start * 100}%`,
                          width: `${(spans[index].end - spans[index].start) * 100}%`,
                        }}
                        transition={
                          reduce ? { duration: 0 } : chartSpring.glide
                        }
                      >
                        {decoration.showShare ? (
                          <span className={styles.segmentShare}>
                            {decoration.share}
                          </span>
                        ) : null}
                        <motion.span
                          className={styles.segmentName}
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
                      </motion.div>
                    </motion.div>
                  );
                })
              ) : (
                <span className={styles.emptyBarText}>暂无可见分段</span>
              )}
            </div>
            <motion.div
              className={styles.lane}
              initial={false}
              animate={{
                height: hasExternals ? 28 : 0,
                opacity: hasExternals ? 1 : 0,
              }}
              transition={reduce ? { duration: 0 } : chartSpring.morph}
            >
              <svg
                className={styles.guides}
                width={layoutWidth}
                height={GUIDE_HEIGHT}
                aria-hidden="true"
              >
                {placed.map((item) => (
                  <motion.g
                    key={item.segment.id}
                    initial={false}
                    animate={{
                      x: item.center,
                      scaleX: (item.x - item.center) / GUIDE_WIDTH,
                    }}
                    transition={
                      reduce ? { duration: 0 } : chartSpring.glide
                    }
                    style={{ transformOrigin: "0px 0px" }}
                  >
                    <path className={styles.guide} d={GUIDE_TEMPLATE} />
                  </motion.g>
                ))}
              </svg>
              {placed.map((item) => (
                <motion.span
                  key={item.segment.id}
                  className={styles.externalLabel}
                  aria-hidden="true"
                  initial={false}
                  animate={{ x: item.x, opacity: 1 }}
                  transition={reduce ? { duration: 0 } : chartSpring.glide}
                >
                  {item.externalText}
                </motion.span>
              ))}
            </motion.div>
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
                      onClick={() => toggleSegment(segment)}
                    >
                      <span
                        className={styles.swatch}
                        aria-hidden="true"
                        style={{
                          background: off ? "transparent" : colour,
                          boxShadow: off
                            ? `inset 0 0 0 1.5px ${colour}`
                            : undefined,
                        }}
                      />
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