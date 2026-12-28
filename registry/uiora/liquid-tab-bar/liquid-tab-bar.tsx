"use client";

import * as React from "react";
import {
  animate,
  motion,
  motionValue,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react";
import { AnimatedCounter } from "../animated-counter/animated-counter";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./liquid-tab-bar.module.css";

export interface LiquidTab {
  value: string;
  label: string;
  icon: React.ReactNode;
  activeIcon?: React.ReactNode;
  badge?: number;
  badgeLabel?: string;
}

export interface LiquidTabBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  tabs: LiquidTab[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  labels?: "active" | "always" | "none";
  label?: string;
  id?: string;
}

type TabRect = { left: number; width: number };
type LabelMode = NonNullable<LiquidTabBarProps["labels"]>;

const PADDING = 4;
const GAP = 2;
const SLOT = 44;
const LABEL_LEFT = 40;
const LABEL_END = 14;
const PRESS_INSET = 2;
const FLICK_SPEED = 0.45;

export function liquidTabId(id: string, value: string) {
  return `${id}-tab-${encodeURIComponent(value)}`;
}

export function liquidPanelId(id: string, value: string) {
  return `${id}-panel-${encodeURIComponent(value)}`;
}

export const liquidTabPanelId = liquidPanelId;

export function liquidTabTarget(
  startIndex: number,
  tabCount: number,
  dx: number,
  velocity: number,
  rects: TabRect[],
) {
  if (tabCount <= 0) return -1;
  const start = rects[startIndex];
  if (!start) return -1;
  const flick = Math.abs(velocity) > FLICK_SPEED ? Math.sign(velocity) : 0;
  const projected = start.left + start.width / 2 + dx + velocity * 96;
  let target = startIndex;
  let closest = Infinity;
  rects.forEach((rect, index) => {
    const distance = Math.abs(rect.left + rect.width / 2 - projected);
    if (distance < closest) {
      closest = distance;
      target = index;
    }
  });
  if (flick && target === startIndex && dx * flick >= 0) target += flick;
  return Math.min(tabCount - 1, Math.max(0, target));
}

function badgeCount(tab: LiquidTab) {
  return Number.isFinite(tab.badge) ? Math.max(0, Math.floor(tab.badge ?? 0)) : 0;
}

function labelOffset(tab: LiquidTab) {
  const count = badgeCount(tab);
  return count ? LABEL_LEFT + 6 + (String(count).length - 1) * 7 : LABEL_LEFT;
}

function tabRects(widths: MotionValue<number>[]) {
  let left = PADDING;
  return widths.map((width) => {
    const rect = { left, width: width.get() };
    left += rect.width + GAP;
    return rect;
  });
}

function lensAt(rects: TabRect[], position: number) {
  const index = Math.max(0, Math.min(rects.length - 1, Math.floor(position)));
  const current = rects[index] ?? { left: PADDING, width: SLOT };
  const next = rects[index + 1] ?? current;
  const progress = Math.max(0, Math.min(1, position - index));
  const left = current.left + (next.left - current.left) * progress;
  const width = current.width + (next.width - current.width) * progress;
  return { left, width };
}

function dragPosition(rects: TabRect[], center: number) {
  const centers = rects.map((rect) => rect.left + rect.width / 2);
  const first = centers[0] ?? 0;
  const last = centers.at(-1) ?? 0;
  const overshoot = center - Math.min(last, Math.max(first, center));
  const edge = 16 * Math.tanh(overshoot / 64);
  for (let index = 1; index < centers.length; index += 1) {
    const before = centers[index - 1];
    const after = centers[index];
    if (center <= after) {
      return { position: index - 1 + Math.max(0, (center - before) / (after - before)), edge };
    }
  }
  return { position: centers.length - 1, edge };
}

interface TabFaceProps {
  tab: LiquidTab;
  filled?: boolean;
  selected: boolean;
  labels: LabelMode;
  reduced: boolean;
}

function TabFace({ tab, filled, selected, labels, reduced }: TabFaceProps) {
  const visible = labels === "always" || (labels === "active" && selected);
  return (
    <span className={styles.clip} aria-hidden="true">
      <span className={styles.icon}>
        {filled ? tab.activeIcon ?? <span className={styles.filled}>{tab.icon}</span> : tab.icon}
      </span>
      {(filled || labels === "always") && (
        <motion.span
          className={styles.label}
          initial={false}
          style={{ left: labelOffset(tab) }}
          animate={{ opacity: visible ? 1 : 0, x: visible || reduced ? 0 : -4 }}
          transition={reduced ? { duration: 0 } : visible ? {
            duration: motionTokens.duration.considered,
            delay: labels === "always" ? 0 : motionTokens.duration.standard,
            ease: motionTokens.ease.standard,
          } : { duration: motionTokens.stagger.item, ease: "linear" }}
        >
          {tab.label}
        </motion.span>
      )}
    </span>
  );
}

type Gesture = {
  pointer: number;
  startX: number;
  lastX: number;
  lastAt: number;
  velocity: number;
  startIndex: number;
  center: number;
  rects: TabRect[];
  moved: boolean;
};

function TabBadge({ count }: { count: number }) {
  return (
    <span className={styles.badgeAnchor} aria-hidden="true">
      <span className={styles.badge} data-value={count}>
        <AnimatedCounter value={count} />
      </span>
    </span>
  );
}

export const LiquidTabBar = React.forwardRef<HTMLDivElement, LiquidTabBarProps>(function LiquidTabBar(
  {
    tabs,
    value,
    defaultValue,
    onValueChange,
    labels = "active",
    label = "Sections",
    id,
    className,
    style,
    ...props
  },
  ref,
) {
  const reduced = useReducedMotion() ?? false;
  const generatedId = React.useId().replace(/:/g, "");
  const baseId = id ?? `liquid-tabs-${generatedId}`;
  const rootRef = React.useRef<HTMLDivElement>(null);
  const measureRefs = React.useRef<Array<HTMLSpanElement | null>>([]);
  const baseRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const gesture = React.useRef<Gesture | null>(null);
  const suppressClick = React.useRef(false);
  const [ownValue, setOwnValue] = React.useState(defaultValue ?? tabs[0]?.value ?? "");
  const selectedIndex = Math.max(0, tabs.findIndex((tab) => tab.value === (value ?? ownValue)));
  const [labelWidths, setLabelWidths] = React.useState<number[]>([]);
  const widths = React.useMemo(
    () => Array.from({ length: tabs.length }, () => motionValue(SLOT)),
    [tabs.length],
  );
  const position = useMotionValue(selectedIndex);
  const edge = useMotionValue(0);
  const press = useMotionValue(0);
  const lean = useMotionValue(0);
  const clipPath = useTransform(() => {
    const rects = tabRects(widths);
    const last = rects.at(-1);
    const total = last ? last.left + last.width + PADDING : SLOT + PADDING * 2;
    const lens = lensAt(rects, position.get());
    const inset = press.get();
    const top = PADDING + inset;
    const left = lens.left + edge.get() + inset + Math.min(0, lean.get());
    const right = total - lens.left - lens.width - edge.get() + inset - Math.max(0, lean.get());
    return `inset(${top}px ${right}px ${top}px ${left}px round ${SLOT / 2 - inset}px)`;
  });

  React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);

  React.useLayoutEffect(() => {
    const measure = () => {
      const next = tabs.map((_, index) => Math.round(measureRefs.current[index]?.getBoundingClientRect().width ?? 0));
      setLabelWidths((current) =>
        current.length === next.length && current.every((width, index) => width === next[index]) ? current : next,
      );
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    for (const node of measureRefs.current) if (node) observer.observe(node);
    return () => observer.disconnect();
  }, [tabs]);

  const previousWidths = React.useRef<number[]>([]);
  React.useLayoutEffect(() => {
    if (labelWidths.length !== tabs.length) return;
    const initial = previousWidths.current.length !== tabs.length;
    const targets = tabs.map((tab, index) => {
      const open = labels === "always" || (labels === "active" && index === selectedIndex);
      return open ? labelOffset(tab) + labelWidths[index] + LABEL_END : SLOT;
    });
    widths.forEach((width, index) => {
      const target = targets[index];
      if (reduced || initial) width.jump(target);
      else if (previousWidths.current[index] !== target) animate(width, target, motionTokens.spring.morph);
    });
    previousWidths.current = targets;
  }, [labelWidths, labels, reduced, selectedIndex, tabs, widths]);

  const settle = React.useCallback((index: number) => {
    if (reduced) {
      position.jump(index);
      edge.jump(0);
      press.jump(0);
      lean.jump(0);
    } else {
      animate(position, index, motionTokens.spring.morph);
      animate(edge, 0, motionTokens.spring.morph);
      animate(press, 0, motionTokens.spring.snappy);
      animate(lean, 0, motionTokens.spring.snappy);
    }
  }, [edge, lean, position, press, reduced]);

  React.useLayoutEffect(() => {
    gesture.current = null;
    rootRef.current?.removeAttribute("data-held");
    settle(selectedIndex);
  }, [labels, selectedIndex, settle, widths]);

  React.useEffect(() => () => {
    for (const width of widths) width.stop();
  }, [widths]);

  React.useEffect(() => {
    const root = rootRef.current;
    const button = baseRefs.current[selectedIndex];
    if (!root || !button) return;
    const reveal = () => {
      if (root.scrollWidth <= root.clientWidth) return;
      const left = button.offsetLeft - PADDING;
      const right = button.offsetLeft + button.offsetWidth + PADDING;
      if (left < root.scrollLeft) root.scrollLeft = left;
      else if (right > root.scrollLeft + root.clientWidth) root.scrollLeft = right - root.clientWidth;
    };
    reveal();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(reveal);
    observer.observe(root);
    observer.observe(button);
    return () => observer.disconnect();
  }, [labels, selectedIndex, widths]);

  const select = (index: number) => {
    const tab = tabs[index];
    if (!tab) return;
    baseRefs.current[index]?.focus({ preventScroll: true });
    if (index === selectedIndex) return;
    if (value === undefined) setOwnValue(tab.value);
    onValueChange?.(tab.value);
  };

  React.useEffect(() => {
    const first = tabs[0];
    if (!first || tabs.some((tab) => tab.value === (value ?? ownValue))) return;
    if (value === undefined) setOwnValue(first.value);
    onValueChange?.(first.value);
  }, [onValueChange, ownValue, tabs, value]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (tabs.length === 0) return;
    let next = index;
    if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    select(next);
  };

  const hover = (index: number) => {
    if (reduced || gesture.current) return;
    const distance = Math.sign(index - selectedIndex) * (SLOT + GAP) * 0.14;
    if (distance === lean.get() && !lean.isAnimating()) return;
    animate(lean, distance, motionTokens.spring.snappy);
  };

  const beginDrag = (event: React.PointerEvent<HTMLButtonElement>, index: number) => {
    if (gesture.current || event.button !== 0) return;
    suppressClick.current = false;
    if (index !== selectedIndex) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const rects = tabRects(widths);
    const lens = lensAt(rects, position.get());
    gesture.current = {
      pointer: event.pointerId,
      startX: event.clientX,
      lastX: event.clientX,
      lastAt: performance.now(),
      startIndex: index,
      center: lens.left + lens.width / 2 + edge.get(),
      rects,
      velocity: 0,
      moved: false,
    };
    rootRef.current?.setAttribute("data-held", "");
    lean.jump(0);
    edge.stop();
    position.stop();
    if (!reduced) animate(press, PRESS_INSET, motionTokens.spring.snappy);
  };

  const drag = (event: React.PointerEvent<HTMLButtonElement>) => {
    const active = gesture.current;
    if (!active || active.pointer !== event.pointerId) return;
    const delta = event.clientX - active.startX;
    if (!active.moved && Math.abs(delta) < 4) return;
    active.moved = true;
    const now = performance.now();
    const elapsed = Math.max(1, now - active.lastAt);
    active.velocity = (event.clientX - active.lastX) / elapsed;
    active.lastX = event.clientX;
    active.lastAt = now;
    const next = dragPosition(tabRects(widths), active.center + delta);
    position.set(next.position);
    edge.set(reduced ? 0 : next.edge);
  };

  const finishDrag = (event: React.PointerEvent<HTMLButtonElement>, cancelled = false) => {
    const active = gesture.current;
    if (!active || active.pointer !== event.pointerId) return;
    gesture.current = null;
    rootRef.current?.removeAttribute("data-held");
    suppressClick.current = active.moved;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (cancelled || !active.moved) {
      settle(selectedIndex);
      return;
    }
    const age = performance.now() - active.lastAt;
    const velocity = Math.max(-2, Math.min(2, active.velocity)) * Math.max(0, 1 - age / 80);
    const next = liquidTabTarget(active.startIndex, tabs.length, event.clientX - active.startX, velocity, active.rects);
    select(next);
    if (next === selectedIndex) settle(selectedIndex);
    else if (value !== undefined) {
      window.requestAnimationFrame(() => {
        if (!gesture.current && baseRefs.current[selectedIndex]?.getAttribute("aria-selected") === "true") {
          settle(selectedIndex);
        }
      });
    }
  };

  return (
    <div
      ref={rootRef}
      className={cx(styles.root, className)}
      role="tablist"
      aria-label={label}
      data-labels={labels}
      style={style}
      {...props}
    >
      {tabs.length === 0 ? (
        <span className={styles.empty}>No sections</span>
      ) : (
        <div className={styles.track} onPointerLeave={() => hover(selectedIndex)}>
          <div className={styles.row}>
            {tabs.map((tab, index) => {
              const selected = index === selectedIndex;
              const count = badgeCount(tab);
              const badgeText = tab.badgeLabel ?? `${count} items`;
              return (
                <motion.button
                  ref={(node) => { baseRefs.current[index] = node; }}
                  key={tab.value}
                  id={liquidTabId(baseId, tab.value)}
                  type="button"
                  role="tab"
                  className={styles.tab}
                  style={{ width: widths[index] }}
                  aria-label={count ? `${tab.label}, ${badgeText}` : tab.label}
                  aria-selected={selected}
                  aria-controls={liquidPanelId(baseId, tab.value)}
                  tabIndex={selected ? 0 : -1}
                  onClick={(event) => {
                    if (!suppressClick.current || event.detail === 0) select(index);
                    suppressClick.current = false;
                  }}
                  onKeyDown={(event) => onKeyDown(event, index)}
                  onPointerEnter={(event) => { if (event.pointerType === "mouse") hover(index); }}
                  onPointerDown={(event) => beginDrag(event, index)}
                  onPointerMove={drag}
                  onPointerUp={(event) => finishDrag(event)}
                  onPointerCancel={(event) => finishDrag(event, true)}
                  onLostPointerCapture={(event) => finishDrag(event, true)}
                >
                  <TabFace tab={tab} selected={selected} labels={labels} reduced={reduced} />
                  {count > 0 && <TabBadge count={count} />}
                </motion.button>
              );
            })}
          </div>
          <motion.div className={styles.lens} aria-hidden="true" style={{ clipPath }}>
            <div className={styles.row}>
              {tabs.map((tab, index) => (
                <motion.span key={tab.value} className={styles.tab} style={{ width: widths[index] }}>
                  <TabFace tab={tab} selected={index === selectedIndex} labels={labels} reduced={reduced} filled />
                </motion.span>
              ))}
            </div>
          </motion.div>
          <span className={styles.measure} aria-hidden="true">
            {tabs.map((tab, index) => (
              <span key={tab.value} ref={(node) => { measureRefs.current[index] = node; }}>
                {tab.label}
              </span>
            ))}
          </span>
        </div>
      )}
    </div>
  );
});
