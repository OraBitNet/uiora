"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import styles from "./sand-text.module.css";

export interface SandTextProps {
  text: string;
  grain?: number;
  radius?: number;
  palette?: string[];
  as?: "h1" | "h2" | "h3" | "p";
  className?: string;
  style?: React.CSSProperties;
}

type Grain = { x: number; y: number; vx: number; vy: number; color: number; target?: number; life: number };

export const SandText = React.forwardRef<HTMLDivElement, SandTextProps>(function SandText(
  { text, grain = 2, radius = 14, palette, as: Heading = "h2", className, style },
  ref,
) {
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const previous = React.useRef<{ width: number; height: number; text: string; pixels: Uint32Array } | null>(
    null,
  );
  const colors = palette?.join("|") ?? "";
  React.useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d", { willReadFrequently: true });
    if (!el || !ctx) return;
    let disposed = false;
    let frame = 0;
    let visible = true;
    let dig: ((event: PointerEvent) => void) | undefined;
    let resume: (() => void) | undefined;
    function rebuild() {
      if (disposed || !el || !ctx) return;
      const box = { width: el.clientWidth, height: el.clientHeight };
      if (!box.width || !box.height) return;
      cancelAnimationFrame(frame);
      frame = 0;
      const cell = Math.max(1, grain, box.width / 1400, box.height / 480);
      const w = Math.max(1, Math.round(box.width / cell));
      const h = Math.max(1, Math.round(box.height / cell));
      el.width = w;
      el.height = h;
      const css = getComputedStyle(el);
      const entries = colors ? colors.split("|") : [css.color];
      const swatches = entries.map((color) => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        return ctx.getImageData(0, 0, 1, 1).data;
      });
      ctx.clearRect(0, 0, w, h);
      const font = (size: number) => `${css.fontWeight} ${size}px ${css.fontFamily}`;
      const size = parseFloat(css.fontSize) / cell;
      ctx.font = font(size);
      ctx.letterSpacing = `${-size * 0.035}px`;
      const fit = Math.min(1, (w * 0.94) / Math.max(1, ctx.measureText(text).width));
      ctx.font = font(size * fit);
      ctx.letterSpacing = `${-size * fit * 0.035}px`;
      ctx.textAlign = "center";
      const m = ctx.measureText(text);
      ctx.fillStyle = css.color;
      ctx.fillText(
        text,
        w / 2,
        (h + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 - size * 0.09,
      );
      const mask = ctx.getImageData(0, 0, w, h).data;
      const image = ctx.createImageData(w, h);
      const pixels = new Uint32Array(image.data.buffer);
      const targets = new Uint32Array(w * h);
      const settled = new Uint32Array(w * h);
      const active: Grain[] = [];
      const holes = new Set<number>();
      const old = previous.current;
      const swapping = old?.width === w && old.height === h && old.text !== text;
      const start = performance.now();
      const shade = new Uint8ClampedArray(4);
      const tone = new Uint32Array(shade.buffer);
      // Later arrivals in the same column land higher, filling each letter from below.
      const depth = new Uint32Array(w);
      function pour(i: number, delay: number) {
        active.push({
          x: i % w,
          y: -delay,
          vx: 0,
          vy: 0.6 + Math.random(),
          color: targets[i],
          target: i,
          life: 0,
        });
      }
      for (let i = targets.length - 1; i >= 0; i--) {
        if (swapping && old.pixels[i] && !reduced) {
          active.push({
            x: i % w,
            y: Math.floor(i / w),
            vx: Math.random() - 0.5,
            vy: Math.random(),
            color: old.pixels[i],
            life: 65 + Math.random() * 36,
          });
        }
        if (mask[i * 4 + 3] < 90) continue;
        const base = swatches[Math.floor(Math.random() * swatches.length)];
        const tint = (Math.random() - 0.35) * 46;
        for (let channel = 0; channel < 3; channel++) shade[channel] = base[channel] + tint;
        shade[3] = base[3];
        targets[i] = tone[0];
        if (reduced || old?.text === text) settled[i] = targets[i];
        else pour(i, depth[i % w]++ * 6 + Math.random() * 110 + (swapping ? 60 : 0));
      }
      previous.current = { width: w, height: h, text, pixels: settled };
      el.dataset.ready = "";
      let last = start;
      let healAt = 0;
      const pile = new Int32Array(w);
      function request() {
        if (!disposed && visible && !frame) frame = requestAnimationFrame(draw);
      }
      function draw(now: number) {
        frame = 0;
        if (!visible || !ctx) return;
        const dt = Math.min(2.5, Math.max(0.2, (now - last) / 16.67));
        last = now;
        if (holes.size && now >= healAt) {
          for (const i of holes) pour(i, Math.random() * 75);
          holes.clear();
        }
        pixels.set(settled);
        pile.fill(0);
        for (let i = active.length - 1; i >= 0; i--) {
          const p = active[i];
          p.vy = Math.min(7, p.vy + 0.32 * dt);
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const x = Math.floor(p.x);
          let done = x < 0 || x >= w;
          if (p.target !== undefined) {
            const dest = Math.floor(p.target / w);
            if (p.y >= dest) {
              settled[p.target] = p.color;
              pixels[p.target] = p.color;
              done = true;
            }
          } else if (!done) {
            p.life -= dt;
            if (p.life <= 0) done = true;
            else if (p.y >= h - 1 - pile[x]) {
              p.y = h - 1 - pile[x]++;
              p.vy = 0;
              p.vx *= 0.52;
              const side = x + (Math.random() < 0.5 ? -1 : 1);
              if (pile[x] > pile[side] + 2) p.vx = side - x;
            }
          }
          if (done) {
            active[i] = active[active.length - 1];
            active.pop();
          } else if (p.y >= 0 && p.y < h) pixels[Math.floor(p.y) * w + x] = p.color;
        }
        ctx.putImageData(image, 0, 0);
        if (active.length || holes.size) request();
      }
      let cursor = { x: 0, y: 0, time: 0 };
      dig = (e) => {
        if (reduced || !el) return;
        const bounds = el.getBoundingClientRect();
        const x = ((e.clientX - bounds.x) * w) / bounds.width;
        const y = ((e.clientY - bounds.y) * h) / bounds.height;
        const time = performance.now();
        const dx = time - cursor.time < 90 ? x - cursor.x : 0;
        const dy = time - cursor.time < 90 ? y - cursor.y : 0;
        const r = Math.max(1, radius / cell);
        const steps = Math.min(32, Math.ceil(Math.hypot(dx, dy) / r) + 1);
        for (let s = 0; s < steps; s++) {
          const cx = x - (dx * s) / steps;
          const cy = y - (dy * s) / steps;
          for (let row = Math.max(0, Math.floor(cy - r)); row <= Math.min(cy + r, h - 1); row++) {
            for (let col = Math.max(0, Math.floor(cx - r)); col <= Math.min(cx + r, w - 1); col++) {
              const i = row * w + col;
              if (!settled[i] || Math.hypot(col - cx, row - cy) > r) continue;
              active.push({
                x: col,
                y: row,
                vx: ((col - cx) / r) * 1.8 + Math.max(-3, Math.min(3, dx * 0.18)),
                vy: -Math.random() * 3.8,
                color: settled[i],
                life: 48 + Math.random() * 32,
              });
              settled[i] = 0;
              holes.add(i);
            }
          }
        }
        cursor = { x, y, time };
        if (holes.size) {
          healAt = time + 700;
          request();
        }
      };
      resume = request;
      draw(start);
    }
    const resize = new ResizeObserver(rebuild);
    resize.observe(el);
    const theme = new MutationObserver(rebuild);
    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-accent", "class"],
    });
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) resume?.();
    });
    visibility.observe(el);
    const move = (e: PointerEvent) => dig?.(e);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", move);
    document.fonts?.addEventListener("loadingdone", rebuild);
    return () => {
      disposed = true;
      document.fonts?.removeEventListener("loadingdone", rebuild);
      cancelAnimationFrame(frame);
      resize.disconnect();
      theme.disconnect();
      visibility.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", move);
    };
  }, [text, grain, radius, colors, reduced, className, style?.color, style?.fontFamily, style?.fontWeight]);
  return (
    <div ref={ref} className={cx(styles.root, className)} style={style}>
      <Heading>{text}</Heading>
      <span aria-hidden="true">
        <canvas ref={canvas} />
      </span>
    </div>
  );
});
