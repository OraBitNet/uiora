"use client";

import * as React from "react";
import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
  Ref,
} from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import type { MotionValue } from "motion/react";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./cover-flow.module.css";

export interface CoverFlowItem {
  id: string;
  title: string;
  subtitle?: string;
  image?: string;
  color?: string;
  meta?: string;
  imagePosition?: string;
  alt?: string;
}

/**
 * A depth rail for browsing a short collection of images one at a time. The front cover stands forward while its
 * neighbours recede, turn toward the centre, and drop a soft grounded shadow; the active cover keeps a quiet
 * reflection below it. Throw the rail, flick it, scroll sideways, or use the arrow keys, and it lands on a cover.
 * Use it for six to twelve visual items where seeing one large is the point: albums, places, or collections.
 */
export interface CoverFlowProps {
  /** Covers in order. */
  items: CoverFlowItem[];
  /** Accessible name of the rail, such as "Places to visit this fall". */
  label: string;
  /** Controlled front cover. Pair with `onIndexChange`. */
  index?: number;
  defaultIndex?: number;
  /** Called when a different cover settles in front, and while a drag passes over one. */
  onIndexChange?: (index: number) => void;
  /** Replaces the caption under the rail. It follows the front cover. */
  renderCaption?: (item: CoverFlowItem, index: number) => ReactNode;
  className?: string;
}

type DragState = {
  pointer: number;
  startX: number;
  startY: number;
  startPosition: number;
  samples: { t: number; x: number }[];
  locked: "x" | "y" | null;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const rubber = (distance: number, size: number) => Math.sign(distance) * (1 - 1 / (Math.abs(distance) * 0.55 / size + 1)) * size;
const project = (velocity: number, rate = 0.995) => velocity / 1000 * rate / (1 - rate);
const subscribe = () => () => {};

function useHydratedReducedMotion() {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  return !!useReducedMotion() && hydrated;
}

function Cover({
  item,
  index,
  count,
  active,
  position,
  reduced,
  onSelect,
}: {
  item: CoverFlowItem;
  index: number;
  count: number;
  active: boolean;
  position: MotionValue<number>;
  reduced: boolean;
  onSelect: (index: number) => void;
}) {
  const transform = useTransform(position, (value) => {
    const distance = index - value;
    const absolute = Math.abs(distance);
    if (absolute > 2.7) return "translate3d(0, 0, -200px)";
    if (reduced) return `translate3d(${distance * 44}px, 0, 0)`;
    const x = distance * 178;
    const z = -Math.min(absolute, 2.6) * 112;
    const rotate = clamp(-distance * 42, -54, 54);
    const scale = 1 - Math.min(absolute, 2) * 0.075;
    return `translate3d(${x}px, 0, ${z}px) rotateY(${rotate}deg) scale(${scale})`;
  });
  const opacity = useTransform(position, (value) => {
    const distance = Math.abs(index - value);
    if (distance > 2.7) return 0;
    if (reduced) return distance > 1.2 ? 0 : distance > 0.55 ? 0.35 : 1;
    return distance > 2.2 ? 1 - (distance - 2.2) / 0.5 : 1;
  });
  const visibility = useTransform(position, (value) => (Math.abs(index - value) > 2.8 || (reduced && Math.abs(index - value) > 1.2) ? "hidden" : "visible"));
  const zIndex = active ? 100 : Math.max(1, 90 - Math.round(Math.abs(index - position.get()) * 10));
  const image = item.image;

  return (
    <motion.li
      className={styles.slot}
      style={{ transform, opacity, visibility, zIndex }}
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${count}: ${item.title}`}
      aria-hidden={active ? undefined : true}
    >
      <button
        type="button"
        className={styles.card}
        data-active={active || undefined}
        aria-current={active ? "true" : undefined}
        aria-label={`${index + 1} of ${count}: ${item.title}`}
        tabIndex={-1}
        onClick={() => onSelect(index)}
        onDragStart={(event) => event.preventDefault()}
      >
        <span className={styles.ambient} aria-hidden="true" />
        <span className={styles.contact} aria-hidden="true" />
        <span className={styles.face} style={!image && item.color ? { background: item.color } : undefined}>
          {image ? (
            <img
              className={styles.image}
              src={image}
              alt={active ? (item.alt ?? item.title) : ""}
              draggable={false}
              style={{ objectPosition: item.imagePosition ?? "50% 50%" }}
            />
          ) : (
            <span className={styles.initial} aria-hidden="true">{item.title.slice(0, 1)}</span>
          )}
          <span className={styles.veil} aria-hidden="true" style={{ opacity: active ? 0 : 0.46 }} />
          <span className={styles.edge} aria-hidden="true" style={{ opacity: active ? 0 : 0.4 }} />
        </span>
      </button>
      <span className={styles.reflection} aria-hidden="true" style={{ opacity: active ? 0.5 : 0.24 }}>
        {image ? (
          <img className={styles.reflectionImage} src={image} alt="" draggable={false} style={{ objectPosition: item.imagePosition ?? "50% 50%" }} />
        ) : (
          <span className={styles.reflectionColor} style={{ background: item.color }} />
        )}
      </span>
    </motion.li>
  );
}

export const CoverFlow = React.forwardRef<HTMLElement, CoverFlowProps>(function CoverFlow(
  { items, label, index: controlledIndex, defaultIndex = 0, onIndexChange, renderCaption, className }: CoverFlowProps,
  ref: Ref<HTMLElement>,
) {
  const last = Math.max(0, items.length - 1);
  const reduced = useHydratedReducedMotion();
  const uid = useId();
  const rootRef = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLElement, []);
  const stageRef = useRef<HTMLDivElement>(null);
  const sizerRef = useRef<HTMLDivElement>(null);
  const [ownIndex, setOwnIndex] = useState(() => clamp(controlledIndex ?? defaultIndex, 0, last));
  const index = clamp(ownIndex, 0, last);
  const indexRef = useRef(index);
  indexRef.current = index;
  const [announcement, setAnnouncement] = useState("");
  const [dragging, setDragging] = useState(false);
  const [direction, setDirection] = useState(1);
  const directionRef = useRef(1);
  const position = useMotionValue(index);
  const stepRef = useRef(180);
  const drag = useRef<DragState | null>(null);
  const animation = useRef<ReturnType<typeof animate> | null>(null);
  const lastEmitted = useRef<number | null>(null);
  const wheel = useRef({ active: false, timer: 0 });
  const swallowClick = useRef(false);

  const band = useCallback((raw: number) => {
    const size = stepRef.current * 1.2;
    if (raw < 0) return rubber(raw, size);
    if (raw > last) return last + rubber(raw - last, size);
    return raw;
  }, [last]);

  const unband = useCallback((shown: number) => {
    if (shown < 0) return 0;
    if (shown > last) return last;
    return shown;
  }, [last]);

  const announce = useCallback((next: number) => {
    const item = items[next];
    setAnnouncement(item ? `${next + 1} of ${items.length}: ${item.title}` : "");
  }, [items]);

  const adopt = useCallback((next: number, announceChange = true) => {
    const bounded = clamp(next, 0, last);
    if (bounded === indexRef.current) return;
    const previous = indexRef.current;
    directionRef.current = bounded >= previous ? 1 : -1;
    setDirection(directionRef.current);
    indexRef.current = bounded;
    setOwnIndex(bounded);
    lastEmitted.current = bounded;
    onIndexChange?.(bounded);
    if (announceChange) announce(bounded);
  }, [announce, last, onIndexChange]);

  const glide = useCallback((next: number, velocity = 0) => {
    animation.current?.stop();
    animation.current = null;
    const target = clamp(next, 0, last);
    if (reduced) {
      position.jump(target);
      adopt(target);
      return;
    }
    animation.current = animate(position, target, { ...motionTokens.spring.smooth, velocity: velocity * 0.72 });
    adopt(target);
  }, [adopt, last, position, reduced]);

  const measure = useCallback(() => {
    const node = sizerRef.current;
    const width = node?.getBoundingClientRect().width || node?.offsetWidth || 0;
    // Keep the snap distance in line with the rendered cover width. A slightly
    // wider step prevents a short drag from crossing two covers at once.
    if (width) stepRef.current = Math.max(132, width * 0.92);
  }, []);

  useLayoutEffect(() => {
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const node = sizerRef.current;
    if (!node) return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [measure]);

  // Anything that moves the rail updates the front cover as it passes, so the caption and aria-current stay honest.
  useEffect(() => {
    const unsubscribe = position.on("change", (value) => {
      const nearest = clamp(Math.round(value), 0, last);
      if (nearest !== indexRef.current) adopt(nearest);
    });
    return unsubscribe;
  }, [adopt, last, position]);

  // A controlled index can arrive from anywhere; the rail turns to it from where it stands.
  const previousIndex = useRef(index);
  useEffect(() => {
    if (controlledIndex === undefined) return;
    if (previousIndex.current === index) return;
    if (lastEmitted.current === controlledIndex) {
      lastEmitted.current = null;
      previousIndex.current = index;
      return;
    }
    previousIndex.current = index;
    animation.current?.stop();
    setOwnIndex(index);
    if (reduced) position.jump(index);
    else animation.current = animate(position, index, motionTokens.spring.smooth);
  }, [controlledIndex, index, position, reduced]);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      animation.current?.stop();
      if (!wheel.current.active) {
        wheel.current.active = true;
        position.set(unband(position.get()));
      }
      const next = position.get() - event.deltaX / stepRef.current;
      position.set(band(next));
      window.clearTimeout(wheel.current.timer);
      wheel.current.timer = window.setTimeout(() => {
        wheel.current.active = false;
        const velocity = position.getVelocity() / stepRef.current * 0.72;
        const target = clamp(Math.round(position.get() + project(velocity)), 0, last);
        glide(target, velocity);
      }, 110);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      node.removeEventListener("wheel", onWheel);
      window.clearTimeout(wheel.current.timer);
    };
  }, [band, glide, last, position, unband]);

  useEffect(() => () => animation.current?.stop(), []);

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (items.length < 2) return;
    swallowClick.current = false;
    animation.current?.stop();
    drag.current = {
      pointer: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startPosition: position.get(),
      samples: [{ t: event.timeStamp, x: event.clientX }],
      locked: null,
    };
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;
    if (!state.locked) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        state.locked = "y";
        return;
      }
      state.locked = "x";
      setDragging(true);
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
    if (state.locked !== "x") return;
    position.set(band(state.startPosition - dx / stepRef.current));
    state.samples.push({ t: event.timeStamp, x: event.clientX });
    if (state.samples.length > 12) state.samples.shift();
  }

  function finishPointer(event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    drag.current = null;
    if (state.locked === "x") {
      swallowClick.current = true;
      setDragging(false);
      const samples = state.samples;
      const first = samples[0];
      const lastSample = samples[samples.length - 1];
      const seconds = first && lastSample ? (lastSample.t - first.t) / 1000 : 0;
      const velocity = cancelled || !first || !lastSample || seconds <= 0.008 || event.timeStamp - lastSample.t > 70
        ? 0
        : -(lastSample.x - first.x) / seconds / stepRef.current;
      let target = clamp(Math.round(position.get() + project(velocity)), 0, last);
      if (Math.abs(velocity) > 2.8) {
        const sign = velocity > 0 ? 1 : -1;
        if ((target - Math.round(state.startPosition)) * sign < 1) target = Math.round(state.startPosition) + sign;
      }
      target = clamp(target, 0, last);
      glide(target, velocity);
    } else if (state.locked === "y") {
      glide(indexRef.current, 0);
    }
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    let target: number | null = null;
    if (event.key === "ArrowLeft") target = indexRef.current - 1;
    else if (event.key === "ArrowRight") target = indexRef.current + 1;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = last;
    if (target === null) return;
    event.preventDefault();
    glide(target);
  }

  const caption = items[index];
  const captionNode = caption && (renderCaption ? renderCaption(caption, index) : (
    <span className={styles.captionText}>
      <span className={styles.title}>{caption.title}</span>
      {caption.subtitle && <span className={styles.subtitle}>{caption.subtitle}</span>}
      {caption.meta && <span className={styles.meta}>{caption.meta}</span>}
    </span>
  ));

  if (!items.length) {
    return (
      <section ref={rootRef} className={[styles.root, className].filter(Boolean).join(" ")} aria-label={label}>
        <div className={styles.empty}>
          <span className={styles.emptyIcon} aria-hidden="true" />
          <p className={styles.emptyTitle}>Nothing to browse yet</p>
          <p className={styles.emptyHint}>Add a few covers and they will line up here.</p>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={rootRef}
      className={[styles.root, className].filter(Boolean).join(" ")}
      aria-roledescription="carousel"
      aria-label={label}
      data-reduced={reduced || undefined}
      onKeyDown={onKeyDown}
    >
      <div
        ref={stageRef}
        className={styles.stage}
        role="group"
        aria-label={`${label} covers`}
        aria-describedby={`${uid}-hint`}
        tabIndex={0}
        data-dragging={dragging || undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => finishPointer(event, false)}
        onPointerCancel={(event) => finishPointer(event, true)}
        onLostPointerCapture={(event) => finishPointer(event, true)}
        onClickCapture={(event) => {
          if (swallowClick.current) {
            event.preventDefault();
            event.stopPropagation();
            swallowClick.current = false;
          }
        }}
      >
        <div ref={sizerRef} className={styles.sizer} aria-hidden="true" />
        <ul className={styles.rail} role="list">
          {items.map((item, itemIndex) => (
            <Cover
              key={item.id}
              item={item}
              index={itemIndex}
              count={items.length}
              active={itemIndex === index}
              position={position}
              reduced={reduced}
              onSelect={(next) => {
                if (next === indexRef.current) return;
                glide(next);
              }}
            />
          ))}
        </ul>
      </div>
      <div className={styles.footer}>
        <div className={styles.caption} aria-live="polite">
          <AnimatePresence initial={false} mode="popLayout" custom={direction}>
            <motion.div
              key={caption?.id ?? "empty"}
              className={styles.captionItem}
              custom={direction}
              initial={reduced ? { opacity: 0 } : { opacity: 0, x: direction * 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, x: direction * -10 }}
              transition={reduced ? { duration: motionTokens.duration.instant } : { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] }}
            >
              {captionNode}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className={styles.ticks} role="group" aria-label="Choose a cover">
          {items.map((item, itemIndex) => (
            <button
              key={item.id}
              type="button"
              className={styles.tick}
              aria-label={`Show ${item.title}`}
              aria-current={itemIndex === index ? "true" : undefined}
              tabIndex={-1}
              onClick={() => glide(itemIndex)}
            >
              <span className={styles.tickDot} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
      <span id={`${uid}-hint`} className={styles.srOnly}>
        Drag or throw the rail, scroll sideways, or use the left and right arrow keys. Home and End jump to the ends.
      </span>
      <span className={styles.srOnly} role="status" aria-live="polite">{announcement}</span>
    </section>
  );
});

export default CoverFlow;
