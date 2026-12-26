"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import styles from "./dot-grid.module.css";

export interface DotGridProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Distance between dots in px. Lower is denser. */
  gap?: number;
  /** Dot radius in px at rest. */
  dotSize?: number;
  /** Lens radius around the pointer in px. */
  radius?: number;
  /** How far dots are pushed at the strongest point of the lens, in px. */
  strength?: number;
  /** Clicks and taps send a ripple through the field. */
  ripple?: boolean;
  /** Fades the field toward its edges. */
  fade?: boolean;
  /** Dot color at rest. Defaults to the strong border token. */
  color?: string;
  /** Color dots take under the lens and in ripples. Defaults to the accent token. */
  activeColor?: string;
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

type Ripple = { x: number; y: number; start: number };

const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export const DotGrid = React.forwardRef<HTMLDivElement, DotGridProps>(
  function DotGrid(
    {
      gap = 22,
      dotSize = 1.4,
      radius = 150,
      strength = 16,
      ripple = true,
      fade = true,
      color,
      activeColor,
      children,
      className,
      style,
      onPointerMove,
      onPointerDown,
      onPointerLeave,
      ...props
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const rootRef = React.useRef<HTMLDivElement>(null);
    const canvasRef = React.useRef<HTMLCanvasElement>(null);
    const dots = React.useRef({
      count: 0,
      x: new Float32Array(0),
      y: new Float32Array(0),
      offsetX: new Float32Array(0),
      offsetY: new Float32Array(0),
      velocityX: new Float32Array(0),
      velocityY: new Float32Array(0),
      brightness: new Float32Array(0),
      width: 0,
      height: 0,
      dpr: 1,
    });
    const pointer = React.useRef({ x: 0, y: 0, targetX: 0, targetY: 0, active: false, touch: false, intensity: 0 });
    const ripples = React.useRef<Ripple[]>([]);
    const frame = React.useRef(0);
    const visible = React.useRef(true);
    const running = React.useRef(false);
    const colors = React.useRef({ base: "oklch(88.5% 0 0)", active: "oklch(33% 0 0)" });
    const reducedRef = React.useRef(reduced);

    React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
    reducedRef.current = reduced;

    const readColors = React.useCallback(() => {
      const node = rootRef.current;
      if (!node) return;
      const computed = getComputedStyle(node);
      colors.current.base =
        color ?? computed.getPropertyValue("--border-strong").trim() ?? "oklch(88.5% 0 0)";
      colors.current.active =
        activeColor ?? computed.getPropertyValue("--accent").trim() ?? "oklch(33% 0 0)";
    }, [activeColor, color]);

    const paint = React.useCallback((now: number) => {
      const canvas = canvasRef.current;
      const data = dots.current;
      if (!canvas) return;
      const context = canvas.getContext("2d");
      if (!context) return;
      const { width, height, dpr } = data;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);

      const lens = pointer.current;
      lens.x = lerp(lens.x, lens.targetX, 0.18);
      lens.y = lerp(lens.y, lens.targetY, 0.18);
      const lensIntensity = lerp(lens.intensity, lens.active ? 1 : 0, 0.14);
      lens.intensity = lensIntensity;

      const activeRipples = ripples.current.filter((item) => (now - item.start) / 1000 < 1.5);
      ripples.current = activeRipples;
      let maxVelocity = 0;
      let maxOffset = 0;
      const resting: Array<{ x: number; y: number; radius: number }> = [];
      const active: Array<{ x: number; y: number; radius: number; opacity: number; color: string }> = [];
      const baseRadius = Math.max(0.5, dotSize);

      for (let index = 0; index < data.count; index += 1) {
        const baseX = data.x[index] ?? 0;
        const baseY = data.y[index] ?? 0;
        let targetX = 0;
        let targetY = 0;
        let brightness = 0;

        if (lensIntensity > 0.001 && radius > 0) {
          const dx = baseX - lens.x;
          const dy = baseY - lens.y;
          const distance = Math.hypot(dx, dy);
          if (distance < radius) {
            const normalized = distance / radius;
            const profile = 6.75 * normalized * (1 - normalized) ** 2;
            const push = strength * profile * lensIntensity;
            if (distance > 0.001) {
              targetX += (dx / distance) * push;
              targetY += (dy / distance) * push;
            }
            brightness = Math.max(brightness, profile * lensIntensity);
          }
        }

        for (const item of activeRipples) {
          const age = (now - item.start) / 1000;
          const waveRadius = age * 620;
          const dx = baseX - item.x;
          const dy = baseY - item.y;
          const distance = Math.hypot(dx, dy);
          const ring = 1 - Math.abs(distance - waveRadius) / 58;
          if (ring > 0) {
            const wave = ring * (1 - age / 1.5);
            if (distance > 0.001) {
              targetX += (dx / distance) * wave * 9;
              targetY += (dy / distance) * wave * 9;
            }
            brightness = Math.max(brightness, wave);
          }
        }

        if (reducedRef.current) {
          targetX = 0;
          targetY = 0;
        }

        const spring = 0.16;
        const damping = 0.76;
        data.velocityX[index] += (targetX - (data.offsetX[index] ?? 0)) * spring;
        data.velocityY[index] += (targetY - (data.offsetY[index] ?? 0)) * spring;
        data.velocityX[index] *= damping;
        data.velocityY[index] *= damping;
        data.offsetX[index] = (data.offsetX[index] ?? 0) + (data.velocityX[index] ?? 0);
        data.offsetY[index] = (data.offsetY[index] ?? 0) + (data.velocityY[index] ?? 0);
        data.brightness[index] = lerp(data.brightness[index] ?? 0, brightness, 0.22);

        const velocity = Math.hypot(data.velocityX[index] ?? 0, data.velocityY[index] ?? 0);
        const offset = Math.hypot(data.offsetX[index] ?? 0, data.offsetY[index] ?? 0);
        maxVelocity = Math.max(maxVelocity, velocity);
        maxOffset = Math.max(maxOffset, offset);

        const x = baseX + (data.offsetX[index] ?? 0);
        const y = baseY + (data.offsetY[index] ?? 0);
        const glow = data.brightness[index] ?? 0;
        const edge = fade
          ? clamp01(Math.min(x, y, width - x, height - y) / 44)
          : 1;
        const opacity = edge * (0.72 + glow * 0.28);
        const dotRadius = baseRadius * (1 + glow * 1.7);

        if (glow > 0.025) {
          active.push({ x, y, radius: dotRadius, opacity, color: colors.current.active });
        } else if (opacity > 0.01) {
          resting.push({ x, y, radius: dotRadius });
        }
      }

      context.fillStyle = colors.current.base;
      context.globalAlpha = 0.95;
      if (typeof Path2D !== "undefined") {
        const path = new Path2D();
        for (const dot of resting) {
          path.moveTo(dot.x + dot.radius, dot.y);
          path.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
        }
        context.fill(path);
      } else {
        for (const dot of resting) {
          context.beginPath();
          context.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
          context.fill();
        }
      }
      for (const dot of active) {
        context.globalAlpha = dot.opacity;
        context.fillStyle = dot.color;
        context.beginPath();
        context.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;

      const stillMoving =
        lensIntensity > 0.002 ||
        activeRipples.length > 0 ||
        maxVelocity > 0.04 ||
        maxOffset > 0.08;
      if (!stillMoving) {
        running.current = false;
        cancelAnimationFrame(frame.current);
        frame.current = 0;
      }
    }, [dotSize, fade, radius, strength]);

    const start = React.useCallback(() => {
      if (running.current || !visible.current) return;
      running.current = true;
      const tick = (now: number) => {
        if (!running.current) return;
        if (visible.current) paint(now);
        frame.current = requestAnimationFrame(tick);
      };
      frame.current = requestAnimationFrame(tick);
    }, [paint]);

    const rebuild = React.useCallback(() => {
      const root = rootRef.current;
      const canvas = canvasRef.current;
      if (!root || !canvas) return;
      const rect = root.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const spacing = Math.max(8, gap);
      const cols = Math.max(1, Math.floor((width - spacing) / spacing) + 1);
      const rows = Math.max(1, Math.floor((height - spacing) / spacing) + 1);
      const startX = (width - (cols - 1) * spacing) / 2;
      const startY = (height - (rows - 1) * spacing) / 2;
      const count = cols * rows;
      const data = dots.current;
      data.count = count;
      data.width = width;
      data.height = height;
      data.dpr = dpr;
      data.x = new Float32Array(count);
      data.y = new Float32Array(count);
      data.offsetX = new Float32Array(count);
      data.offsetY = new Float32Array(count);
      data.velocityX = new Float32Array(count);
      data.velocityY = new Float32Array(count);
      data.brightness = new Float32Array(count);
      let index = 0;
      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          data.x[index] = startX + col * spacing;
          data.y[index] = startY + row * spacing;
          index += 1;
        }
      }
      readColors();
      paint(performance.now());
    }, [gap, paint, readColors]);

    React.useLayoutEffect(() => {
      rebuild();
      const root = rootRef.current;
      if (!root || typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(rebuild);
      observer.observe(root);
      return () => observer.disconnect();
    }, [rebuild]);

    React.useEffect(() => {
      readColors();
      const observer = new MutationObserver(readColors);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-accent", "class"] });
      return () => observer.disconnect();
    }, [readColors]);

    React.useEffect(() => {
      if (typeof IntersectionObserver === "undefined") return;
      const root = rootRef.current;
      if (!root) return;
      const observer = new IntersectionObserver(([entry]) => {
        visible.current = entry?.isIntersecting ?? true;
        if (visible.current) start();
      });
      observer.observe(root);
      return () => observer.disconnect();
    }, [start]);

    React.useEffect(() => () => cancelAnimationFrame(frame.current), []);

    const updatePointer = (event: React.PointerEvent<HTMLDivElement>) => {
      const root = rootRef.current;
      if (!root) return;
      const rect = root.getBoundingClientRect();
      const state = pointer.current;
      state.targetX = event.clientX - rect.left;
      state.targetY = event.clientY - rect.top;
      if (!state.active) {
        state.x = state.targetX;
        state.y = state.targetY;
      }
      if (event.pointerType !== "touch") state.active = true;
      start();
    };

    const addRipple = (x: number, y: number) => {
      if (!ripple || reduced) return;
      ripples.current = [...ripples.current.slice(-5), { x, y, start: performance.now() }];
      start();
    };

    return (
      <div
        ref={rootRef}
        className={cx(styles.root, className)}
        style={style}
        onPointerMove={(event) => {
          onPointerMove?.(event);
          updatePointer(event);
        }}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          if ((event.target as HTMLElement).closest("button, a, input, textarea, select")) return;
          updatePointer(event);
          if (event.pointerType === "touch") {
            pointer.current.touch = true;
            pointer.current.active = true;
          }
          const rect = event.currentTarget.getBoundingClientRect();
          addRipple(event.clientX - rect.left, event.clientY - rect.top);
        }}
        onPointerUp={(event) => {
          if (event.pointerType === "touch") pointer.current.active = false;
          start();
        }}
        onPointerCancel={() => {
          pointer.current.active = false;
          pointer.current.touch = false;
          start();
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          if (event.pointerType !== "touch") {
            pointer.current.active = false;
            pointer.current.touch = false;
            start();
          }
        }}
        {...props}
      >
        <canvas ref={canvasRef} className={styles.canvas} />
        {children ? <div className={styles.content}>{children}</div> : null}
      </div>
    );
  },
);

export default DotGrid;
