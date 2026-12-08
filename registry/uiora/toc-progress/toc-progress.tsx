"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, MouseEvent, RefObject } from "react";
import { Check } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./toc-progress.module.css";

export interface TocProgressItem {
  /** Matching id of the heading element in the article. */
  id: string;
  label: string;
  /** Level sets the lane the line bends into and the label indent. */
  level?: 1 | 2 | 3;
}

export interface TocProgressProps {
  items: TocProgressItem[];
  /** The element that scrolls the article. Defaults to the nearest scrolling ancestor of the first heading, or the page. */
  scrollContainer?: RefObject<HTMLElement | null> | HTMLElement | null;
  /** Distance in px from the top of the scroll viewport at which a heading counts as reached. */
  offset?: number;
  /** The current heading, controlled. By default it follows the reading position. */
  activeId?: string;
  onActiveChange?: (id: string) => void;
  /** Called with the heading id when a heading in the list is chosen, before the article scrolls. */
  onNavigate?: (id: string) => void;
  /** Reading time of the whole article in minutes. Defaults to an estimate from the words in the scroll container. */
  readingTime?: number;
  /** Heading above the list and the accessible name of the navigation. Pass an empty string to hide it. */
  title?: string;
  /** Shows the minutes left beside the title. */
  showTimeLeft?: boolean;
  /** Label for the minutes left. Defaults to the English copy. */
  formatTimeLeft?: (minutes: number) => string;
  /** Label shown once the whole article has been read. */
  doneLabel?: string;
  /** Accessible name of the navigation when title is empty. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

interface Geometry {
  /** One point per heading, in the body's coordinate space. */
  points: { x: number; y: number }[];
  /** Path length up to and including each point. */
  lengths: number[];
  total: number;
  path: string;
  height: number;
}

const LANE = 9;
const LANE_STEP = 12;
const BEND = 10;

function laneOf(level: number) {
  return LANE + (Math.min(Math.max(level, 1), 3) - 1) * LANE_STEP;
}

/** A point per heading, joined by vertical runs and short S bends where the level changes. */
function buildPath(points: { x: number; y: number }[], height: number): Geometry {
  if (points.length === 0) return { points, lengths: [], total: 0, path: "", height };
  const parts: string[] = [`M ${points[0].x} 0`];
  const lengths: number[] = [];
  let total = 0;
  let cursor = { x: points[0].x, y: 0 };

  const advance = (next: { x: number; y: number }, curve: boolean) => {
    if (curve) {
      const mid = cursor.y + (next.y - cursor.y) / 2;
      parts.push(`C ${cursor.x} ${mid} ${next.x} ${mid} ${next.x} ${next.y}`);
      // A bend is a short arc, so the chord is close enough for the fill and the marker.
      total += Math.hypot(next.x - cursor.x, next.y - cursor.y) * 1.02 + Math.abs(next.y - cursor.y) * 0.5;
    } else {
      parts.push(`L ${next.x} ${next.y}`);
      total += Math.abs(next.y - cursor.y);
    }
    cursor = next;
  };

  for (const point of points) {
    advance(point, point.x !== cursor.x);
    lengths.push(total);
  }
  advance({ x: cursor.x, y: Math.max(height, cursor.y) }, false);
  return { points, lengths, total, path: parts.join(" "), height };
}

export function TocProgress({
  items,
  scrollContainer,
  offset = 96,
  activeId,
  onActiveChange,
  onNavigate,
  readingTime,
  title = "On this page",
  showTimeLeft = true,
  formatTimeLeft = (minutes) => `${minutes} min left`,
  doneLabel = "Finished",
  label = "On this page",
  className,
  style,
}: TocProgressProps) {
  const reduced = useReducedMotion() ?? false;
  const titleId = useId();
  const bodyRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const trackRef = useRef<SVGPathElement>(null);
  const progressRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const displayed = useRef(0);
  const target = useRef(0);
  const frame = useRef(0);
  const pathLength = useRef(0);
  const [geometry, setGeometry] = useState<Geometry>({ points: [], lengths: [], total: 0, path: "", height: 0 });
  const [current, setCurrent] = useState(() => activeId ?? items[0]?.id ?? "");
  const [minutes, setMinutes] = useState<number | null>(null);

  const containerRef = useRef<HTMLElement | null>(null);
  const resolveContainer = useCallback(() => {
    const given = scrollContainer && "current" in scrollContainer ? scrollContainer.current : scrollContainer;
    if (given) return given;
    const first = typeof document === "undefined" ? null : document.getElementById(items[0]?.id ?? "");
    let node = first?.parentElement ?? null;
    while (node) {
      const overflow = getComputedStyle(node).overflowY;
      if ((overflow === "auto" || overflow === "scroll") && node.scrollHeight > node.clientHeight) return node;
      node = node.parentElement;
    }
    return null;
  }, [items, scrollContainer]);

  const paint = useCallback(
    (fraction: number, geometryValue: Geometry) => {
      const clamped = Math.min(1, Math.max(0, fraction));
      const progress = progressRef.current;
      if (!progress || geometryValue.total <= 0) return;
      // The drawn path is a little longer than the estimate the bends were built from, so the dash uses its real length.
      const length = pathLength.current || geometryValue.total;
      progress.style.strokeDasharray = `${length}`;
      progress.style.strokeDashoffset = `${length * (1 - clamped)}`;
      const { points, lengths } = geometryValue;
      const fill = clamped * geometryValue.total;
      let index = 0;
      while (index < lengths.length - 1 && lengths[index + 1] <= fill) index += 1;
      const from = points[index];
      const to = points[index + 1] ?? { x: from.x, y: geometryValue.height };
      const span = (lengths[index + 1] ?? geometryValue.total) - lengths[index];
      const local = span > 0 ? Math.min(1, Math.max(0, (fill - lengths[index]) / span)) : 1;
      const dot = dotRef.current;
      if (dot) {
        dot.setAttribute("cx", `${from.x + (to.x - from.x) * local}`);
        dot.setAttribute("cy", `${from.y + (to.y - from.y) * local}`);
      }
    },
    [],
  );

  // Rebuild the line whenever the list, its labels or the viewport size change.
  useLayoutEffect(() => {
    const list = listRef.current;
    const body = bodyRef.current;
    if (!list || !body || items.length === 0) return;
    const rows = Array.from(list.children) as HTMLElement[];
    const measure = () => {
      const points = rows.map((row, index) => ({
        x: laneOf(items[index]?.level ?? 1),
        y: row.offsetTop + row.offsetHeight / 2,
      }));
      const next = buildPath(points, list.offsetHeight);
      setGeometry((previous) => (previous.path === next.path ? previous : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    for (const row of rows) observer.observe(row);
    return () => observer.disconnect();
  }, [items]);

  // The dash needs the path's real length, which the bend estimate only approximates.
  useLayoutEffect(() => {
    pathLength.current = trackRef.current?.getTotalLength() ?? 0;
    if (geometry.total > 0) paint(displayed.current, geometry);
  }, [geometry, paint]);

  // Reading position: the section index plus how far through that section the scroll sits.
  const read = useCallback(() => {
    if (geometry.points.length === 0) return;
    const container = containerRef.current;
    const scrollTop = container ? container.scrollTop : window.scrollY;
    const maxScroll = container
      ? Math.max(0, container.scrollHeight - container.clientHeight)
      : Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const viewportHeight = container ? container.clientHeight : window.innerHeight;
    // Near the end the judging line eases from the offset down to the viewport's bottom edge,
    // so the short last sections are still reached when the scroll bottoms out.
    const ease = Math.min(1, Math.max(0, 1 - (maxScroll - scrollTop) / Math.max(1, viewportHeight)));
    const lineOffset = offset + Math.max(0, viewportHeight - offset) * ease;
    const bounds = geometry.points.map((_, index) => {
      const element = document.getElementById(items[index]?.id ?? "");
      if (!element) return 0;
      const top = container
        ? element.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop
        : element.getBoundingClientRect().top + window.scrollY;
      return top - lineOffset;
    });
    if (bounds.length > 0) bounds[bounds.length - 1] = Math.max(bounds[bounds.length - 1], maxScroll);
    let index = 0;
    while (index < bounds.length - 1 && bounds[index + 1] <= scrollTop) index += 1;
    const startBound = bounds[index] ?? 0;
    const endBound = bounds[index + 1] ?? maxScroll;
    // Above the first heading nothing has been read yet, so the fill starts empty instead of at the first stub.
    const local =
      scrollTop < (bounds[0] ?? 0)
        ? 0
        : endBound > startBound
          ? Math.min(1, Math.max(0, (scrollTop - startBound) / (endBound - startBound)))
          : 1;
    const { lengths, total } = geometry;
    const fill = (lengths[index] ?? 0) + ((lengths[index + 1] ?? total) - (lengths[index] ?? 0)) * local;
    target.current = total > 0 ? fill / total : 0;
    const nextId = items[index]?.id;
    if (nextId) {
      setCurrent((previous) => {
        if (previous === nextId) return previous;
        onActiveChange?.(nextId);
        return nextId;
      });
    }
    if (readingTime) setMinutes(Math.max(0, Math.ceil(readingTime * (1 - target.current))));
    else {
      const text = container ? container.textContent ?? "" : document.body.textContent ?? "";
      const words = text.trim().split(/\s+/).filter(Boolean).length;
      setMinutes(Math.max(0, Math.ceil((words / 230) * (1 - target.current))));
    }
  }, [geometry, items, offset, onActiveChange, readingTime]);

  // Follow the scroll on a smoothed value so a wheel step glides instead of jumping.
  useEffect(() => {
    containerRef.current = resolveContainer();
    const container = containerRef.current;
    const tick = () => {
      frame.current = 0;
      const delta = target.current - displayed.current;
      if (reduced || Math.abs(delta) < 0.0005) {
        displayed.current = target.current;
        paint(displayed.current, geometry);
        return;
      }
      displayed.current += delta * 0.22;
      paint(displayed.current, geometry);
      frame.current = requestAnimationFrame(tick);
    };
    const onScroll = () => {
      read();
      if (!frame.current) frame.current = requestAnimationFrame(tick);
    };
    const host: HTMLElement | Window = container ?? window;
    host.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    read();
    displayed.current = target.current;
    paint(displayed.current, geometry);
    return () => {
      host.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [geometry, paint, read, reduced, resolveContainer]);

  const shown = activeId ?? current;
  const readIndex = Math.max(0, items.findIndex((item) => item.id === shown));

  const goTo = useCallback(
    (id: string) => {
      onNavigate?.(id);
      // A chosen heading becomes current at once; it stays current if the article cannot scroll it to the line.
      const chosen = items.findIndex((item) => item.id === id);
      if (chosen >= 0) {
        setCurrent(id);
        onActiveChange?.(id);
      }
      const element = typeof document === "undefined" ? null : document.getElementById(id);
      if (!element) return;
      const container = containerRef.current;
      if (container) {
        const top = element.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - offset;
        container.scrollTo({ top: Math.max(0, top), behavior: reduced ? "auto" : "smooth" });
      } else {
        element.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      }
      if (!element.hasAttribute("tabindex")) element.setAttribute("tabindex", "-1");
      element.focus({ preventScroll: true });
    },
    [offset, onActiveChange, onNavigate, reduced, items],
  );

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const links = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("a"));
    const index = links.indexOf(document.activeElement as HTMLElement);
    if (index < 0) return;
    const last = links.length - 1;
    const next =
      event.key === "ArrowDown" ? Math.min(last, index + 1)
        : event.key === "ArrowUp" ? Math.max(0, index - 1)
          : event.key === "Home" ? 0
            : event.key === "End" ? last
              : -1;
    if (next < 0) return;
    event.preventDefault();
    links[next]?.focus();
  };

  const onChoose = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    goTo(id);
  };

  const timeText = minutes === null ? "" : minutes > 0 ? formatTimeLeft(minutes) : doneLabel;

  return (
    <nav
      className={cx(styles.root, className)}
      style={style}
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : label}
      onKeyDown={onKeyDown}
    >
      <div className={styles.head}>
        {title ? (
          <p id={titleId} className={styles.title}>
            {title}
          </p>
        ) : (
          <span />
        )}
        {showTimeLeft ? (
          <span className={styles.time} data-done={minutes === 0 || undefined} aria-hidden="true">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={timeText}
                className={styles.timeText}
                initial={reduced ? false : { opacity: 0, filter: `blur(${motionTokens.blur.subtle}px)`, y: 4 }}
                animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, filter: `blur(${motionTokens.blur.subtle}px)`, y: -4 }}
                transition={reduced ? { duration: 0 } : motionTokens.spring.snappy}
              >
                {minutes === 0 ? <Check aria-hidden="true" /> : null}
                {timeText}
              </motion.span>
            </AnimatePresence>
          </span>
        ) : null}
      </div>
      <div ref={bodyRef} className={styles.body}>
        <svg className={styles.line} aria-hidden="true" focusable="false">
          <path ref={trackRef} className={styles.track} d={geometry.path} />
          <path ref={progressRef} className={styles.progress} d={geometry.path} />
          <circle ref={dotRef} className={styles.markerDot} r={3} cx={0} cy={0} />
        </svg>
        <ol ref={listRef} className={styles.list}>
          {items.map((item, index) => (
            <li
              key={item.id}
              className={styles.row}
              data-level={item.level ?? 1}
              data-state={index < readIndex ? "read" : index === readIndex ? "current" : "ahead"}
            >
              <a
                href={`#${item.id}`}
                className={styles.link}
                aria-current={index === readIndex ? "location" : undefined}
                onClick={(event) => onChoose(event, item.id)}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
