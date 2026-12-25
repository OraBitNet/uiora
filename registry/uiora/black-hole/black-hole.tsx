"use client";

import { useCallback, useEffect, useImperativeHandle, useRef } from "react";
import type { CSSProperties, ReactNode, Ref } from "react";
import { cx } from "../lib/cx";
import styles from "./black-hole.module.css";

/** Where the singularity opens and how long the transition runs. */
export interface BlackHoleOptions {
  /** Viewport coordinates for the centre of the hole. Defaults to the centre of the targets. */
  origin?: { x: number; y: number };
  /** Length of the effect in seconds. The reverse runs a little faster. */
  duration?: number;
}

/** Imperative methods exposed on the wrapper. Calls queue in the order they arrive. */
export interface BlackHoleHandle {
  /** Pulls the elements in. They stay hidden afterwards; remove them from your data when the promise resolves. */
  swallow: (targets: Element[], options?: BlackHoleOptions) => Promise<void>;
  /** The reverse. Call it in a layout effect right after the items are back in the DOM. */
  release: (targets: Element[], options?: BlackHoleOptions) => Promise<void>;
}

export interface BlackHoleProps {
  /** The list or grid whose items are removed. */
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Receives `swallow` and `release`. */
  ref?: Ref<BlackHoleHandle>;
}

type EffectKind = "swallow" | "release";

interface ElementState {
  element: HTMLElement;
  rect: DOMRect;
  transform: string;
  opacity: string;
  visibility: string;
  willChange: string;
  delay: number;
  spin: number;
}

const DEFAULT_DURATION = 1.05;
const MAX_PIXEL_RATIO = 2;

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function tokenColor(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

/** A soft ease-in that lets the inner edge of a row fall faster than its outer edge. */
function spiralEase(value: number) {
  return value * value * (1.6 - 0.6 * value);
}

function centreOf(rect: DOMRect) {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

export function BlackHole({ children, className, style, ref }: BlackHoleProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const frameRef = useRef(0);
  const runningRef = useRef(false);

  const finish = useCallback(() => {
    runningRef.current = false;
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.removeAttribute("data-active");
      const context = canvas.getContext("2d");
      context?.clearRect(0, 0, canvas.width, canvas.height);
    }
    const root = rootRef.current;
    if (root) {
      root.removeAttribute("data-busy");
    }
  }, []);

  const prepare = useCallback((kind: EffectKind, targets: Element[], options?: BlackHoleOptions) => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return null;
    const elements = targets.filter((target): target is HTMLElement => target instanceof HTMLElement);
    if (!elements.length) return null;

    const states: ElementState[] = elements.map((element, index) => {
      const rect = element.getBoundingClientRect();
      return {
        element,
        rect,
        transform: element.style.transform,
        opacity: element.style.opacity,
        // A release runs after a swallow hid the row; remember what it was before that run.
        visibility: kind === "release" ? (element.dataset.blackHoleVisibility ?? "") : element.style.visibility,
        willChange: element.style.willChange,
        delay: 0,
        spin: index % 2 === 0 ? 1 : -1,
      };
    });

    const union = states.reduce(
      (box, state) => ({
        left: Math.min(box.left, state.rect.left),
        top: Math.min(box.top, state.rect.top),
        right: Math.max(box.right, state.rect.right),
        bottom: Math.max(box.bottom, state.rect.bottom),
      }),
      { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity },
    );
    const fallback = { x: (union.left + union.right) / 2, y: (union.top + union.bottom) / 2 };
    const origin = options?.origin ?? fallback;
    const maxDistance = Math.max(1, ...states.map(state => {
      const centre = centreOf(state.rect);
      return Math.hypot(centre.x - origin.x, centre.y - origin.y);
    }));
    for (const state of states) {
      const centre = centreOf(state.rect);
      state.delay = 0.14 * (1 - Math.hypot(centre.x - origin.x, centre.y - origin.y) / maxDistance);
    }

    const ratio = typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    const width = typeof window === "undefined" ? 0 : window.innerWidth;
    const height = typeof window === "undefined" ? 0 : window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    root.setAttribute("data-busy", "true");
    canvas.setAttribute("data-active", "true");
    if (kind === "release") {
      for (const state of states) {
        state.element.style.visibility = "visible";
        state.element.style.opacity = "0";
      }
    }

    return {
      states,
      origin,
      ratio,
      duration: Math.max(0.2, options?.duration ?? DEFAULT_DURATION) * (kind === "release" ? 0.86 : 1),
    };
  }, []);

  const paint = useCallback((progress: number, origin: { x: number; y: number }, ratio: number, kind: EffectKind) => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const width = canvas.width / ratio;
    const height = canvas.height / ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);

    const open = spiralEase(clamp(progress / 0.18));
    const collapse = progress > 0.84 ? 1 - spiralEase(clamp((progress - 0.84) / 0.16)) : 1;
    const radius = 15 * open * collapse;
    if (radius <= 0.2) return;

    const accent = tokenColor("--accent", "currentColor");
    const ink = tokenColor("--neutral-11", "black");
    const glow = context.createRadialGradient(origin.x, origin.y, radius * 0.3, origin.x, origin.y, radius * 4.2);
    glow.addColorStop(0, accent);
    glow.addColorStop(0.28, tokenColor("--text-muted", accent));
    glow.addColorStop(1, "transparent");
    context.globalAlpha = 0.16 * open * collapse;
    context.fillStyle = glow;
    context.beginPath();
    context.arc(origin.x, origin.y, radius * 4.2, 0, Math.PI * 2);
    context.fill();

    context.globalAlpha = 1;
    context.fillStyle = ink;
    context.beginPath();
    context.arc(origin.x, origin.y, radius, 0, Math.PI * 2);
    context.fill();

    context.globalAlpha = 0.42 * open * collapse;
    context.strokeStyle = accent;
    context.lineWidth = Math.max(1, radius * 0.07);
    for (let index = 0; index < 2; index++) {
      const spin = progress * (kind === "swallow" ? 1 : -1) * (0.8 + index * 0.4) + index * 2.4;
      context.beginPath();
      context.arc(origin.x, origin.y, radius * (1.35 + index * 0.42), spin, spin + 1.75);
      context.stroke();
    }

    if (progress > 0.84) {
      const wave = clamp((progress - 0.84) / 0.16);
      context.globalAlpha = (1 - wave) * 0.3;
      context.strokeStyle = accent;
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(origin.x, origin.y, radius + wave * 54, 0, Math.PI * 2);
      context.stroke();
    }
    context.globalAlpha = 1;
  }, []);

  const run = useCallback(async (kind: EffectKind, targets: Element[], options?: BlackHoleOptions) => {
    const prepared = prepare(kind, targets, options);
    if (!prepared) return;
    const { states, origin, ratio, duration } = prepared;

    if (prefersReducedMotion()) {
      for (const state of states) {
        state.element.style.transition = "opacity 200ms linear";
        if (kind === "swallow") {
          state.element.style.opacity = "0";
        } else {
          state.element.style.visibility = state.visibility;
          state.element.style.opacity = state.opacity || "1";
          state.element.style.opacity = "0";
          requestAnimationFrame(() => {
            state.element.style.opacity = state.opacity || "1";
          });
        }
      }
      await new Promise(resolve => setTimeout(resolve, 220));
      for (const state of states) {
        state.element.style.transition = "";
        if (kind === "swallow") {
          state.element.dataset.blackHoleVisibility = state.visibility;
          state.element.style.visibility = "hidden";
          state.element.style.opacity = state.opacity;
        } else {
          delete state.element.dataset.blackHoleVisibility;
          state.element.style.visibility = state.visibility;
          state.element.style.opacity = state.opacity;
        }
      }
      finish();
      return;
    }

    await new Promise<void>(resolve => {
      const started = performance.now();
      const step = (now: number) => {
        const elapsed = (now - started) / 1000;
        const progress = clamp(elapsed / duration);
        paint(progress, origin, ratio, kind);
        for (const state of states) {
          const local = clamp((progress - state.delay) / (1 - state.delay));
          const eased = local * local;
          const amount = kind === "swallow" ? eased : 1 - eased;
          const centre = centreOf(state.rect);
          const dx = origin.x - centre.x;
          const dy = origin.y - centre.y;
          const distance = Math.max(1, Math.hypot(dx, dy));
          const curve = Math.sin(Math.PI * amount) * Math.min(20, distance * 0.14) * state.spin;
          const x = dx * amount + (-dy / distance) * curve;
          const y = dy * amount + (dx / distance) * curve;
          const scale = Math.max(0.06, 1 - amount * 0.94);
          const rotate = state.spin * Math.sin(Math.PI * amount) * 2.5;
          state.element.style.willChange = "transform, opacity";
          if (kind === "swallow") {
            state.element.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${rotate}deg) scale(${scale})`;
            state.element.style.opacity = `${clamp(1 - local * 1.12)}`;
          } else {
            state.element.style.visibility = "visible";
            state.element.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${rotate}deg) scale(${scale})`;
            state.element.style.opacity = `${clamp(local / 0.28)}`;
          }
        }
        if (progress >= 1) {
          resolve();
          return;
        }
        frameRef.current = requestAnimationFrame(step);
      };
      frameRef.current = requestAnimationFrame(step);
    });

    for (const state of states) {
      state.element.style.willChange = state.willChange;
      if (kind === "swallow") {
        state.element.dataset.blackHoleVisibility = state.visibility;
        state.element.style.visibility = "hidden";
        state.element.style.transform = state.transform;
        state.element.style.opacity = state.opacity;
      } else {
        delete state.element.dataset.blackHoleVisibility;
        state.element.style.visibility = state.visibility;
        state.element.style.transform = state.transform;
        state.element.style.opacity = state.opacity;
      }
    }
    finish();
  }, [finish, paint, prepare]);

  const enqueue = useCallback((kind: EffectKind, targets: Element[], options?: BlackHoleOptions) => {
    const next = queueRef.current.then(() => run(kind, targets, options));
    queueRef.current = next.catch(() => undefined);
    return next;
  }, [run]);

  useImperativeHandle(ref, () => ({
    swallow: (targets, options) => enqueue("swallow", targets, options),
    release: (targets, options) => enqueue("release", targets, options),
  }), [enqueue]);

  useEffect(() => () => {
    cancelAnimationFrame(frameRef.current);
    finish();
  }, [finish]);

  return (
    <div ref={rootRef} className={cx(styles.root, className)} style={style} data-black-hole="">
      {children}
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  );
}
