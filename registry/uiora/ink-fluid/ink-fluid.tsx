"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import styles from "./ink-fluid.module.css";

export type InkFluidQuality = "low" | "medium" | "high";

export interface InkFluidProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Content drawn above the ink, such as a hero heading and actions. */
  children?: React.ReactNode;
  /** How dark the ink gets, from 0 to 1. */
  intensity?: number;
  /** How much fresh ink takes --accent, from 0 to 1. */
  tint?: number;
  /** How hard the pointer stirs, from 0 to 1. */
  force?: number;
  /** A slow stir while nobody interacts, starting 1.2s after the last pointer move. */
  ambient?: boolean;
  /** Lets the pointer stir the ink. */
  interactive?: boolean;
  /** Particle density and canvas resolution. */
  quality?: InkFluidQuality;
  className?: string;
  style?: React.CSSProperties;
}

type ParticleKind = "ink" | "accent";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  weight: number;
  seed: number;
  kind: ParticleKind;
}

interface Sprite {
  canvas: HTMLCanvasElement;
}

interface FluidState {
  ctx: CanvasRenderingContext2D;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  dpr: number;
  particles: Particle[];
  inkSprite: Sprite;
  accentSprite: Sprite;
  pointer: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    down: boolean;
  };
  lastInteraction: number;
  time: number;
}

type InkConfig = {
  intensity: number;
  tint: number;
  force: number;
  ambient: boolean;
  interactive: boolean;
  reduced: boolean;
};

const PARTICLES: Record<InkFluidQuality, number> = { low: 36, medium: 56, high: 84 };
const SPRITE_SIZE = 96;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function cssColorToRgb(css: string): [number, number, number] {
  if (typeof document === "undefined") return [36, 36, 36];
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) return [36, 36, 36];
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const data = ctx.getImageData(0, 0, 1, 1).data;
  return [data[0] ?? 36, data[1] ?? 36, data[2] ?? 36];
}

function makeSprite(rgb: [number, number, number]): Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = SPRITE_SIZE;
  canvas.height = SPRITE_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { canvas };
  const center = SPRITE_SIZE / 2;
  const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
  gradient.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.72)`);
  gradient.addColorStop(0.28, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.34)`);
  gradient.addColorStop(0.62, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.1)`);
  gradient.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  return { canvas };
}

function readColors(root: HTMLElement) {
  const computed = getComputedStyle(root);
  return {
    ink: cssColorToRgb(
      computed.getPropertyValue("--ink-color").trim() ||
        computed.getPropertyValue("--foreground").trim() ||
        "rgb(32, 32, 32)",
    ),
    accent: cssColorToRgb(
      computed.getPropertyValue("--ink-accent").trim() ||
        computed.getPropertyValue("--accent").trim() ||
        "rgb(31, 125, 207)",
    ),
  };
}

function randomParticle(width: number, height: number, kind: ParticleKind): Particle {
  const maxLife = 5 + Math.random() * 9;
  return {
    x: width * (0.2 + Math.random() * 0.6),
    y: height * (0.2 + Math.random() * 0.6),
    vx: (Math.random() - 0.5) * 16,
    vy: (Math.random() - 0.5) * 16,
    life: maxLife,
    maxLife,
    size: 110 + Math.random() * 110,
    weight: 0.12 + Math.random() * 0.14,
    seed: Math.random() * Math.PI * 2,
    kind,
  };
}

function makeParticles(count: number, width: number, height: number, tint: number) {
  return Array.from({ length: count }, () =>
    randomParticle(width, height, Math.random() < tint * 0.08 ? "accent" : "ink"),
  );
}

function resizeState(state: FluidState, width: number, height: number, quality: InkFluidQuality, tint: number) {
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  state.width = width;
  state.height = height;
  state.dpr = dpr;
  state.canvas.width = Math.max(1, Math.round(width * dpr));
  state.canvas.height = Math.max(1, Math.round(height * dpr));
  state.canvas.style.width = `${width}px`;
  state.canvas.style.height = `${height}px`;
  state.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  state.particles = makeParticles(PARTICLES[quality], width, height, tint);
  state.pointer = {
    x: width / 2,
    y: height / 2,
    vx: 0,
    vy: 0,
    lastX: width / 2,
    lastY: height / 2,
    lastTime: 0,
    down: false,
  };
  state.lastInteraction = 0;
  state.time = 0;
}

function respawn(state: FluidState, particle: Particle, tint: number, nearPointer = false, accent = false) {
  if (nearPointer) {
    const spread = 22 + Math.random() * 90;
    const angle = Math.random() * Math.PI * 2;
    particle.x = clamp(state.pointer.x + Math.cos(angle) * spread, 0, state.width);
    particle.y = clamp(state.pointer.y + Math.sin(angle) * spread, 0, state.height);
    particle.vx = state.pointer.vx * 0.025 + (Math.random() - 0.5) * 28;
    particle.vy = state.pointer.vy * 0.025 + (Math.random() - 0.5) * 28;
    particle.size = 90 + Math.random() * 100;
    particle.weight = 0.12 + Math.random() * 0.14;
    particle.kind = accent ? "accent" : Math.random() < tint * 0.15 ? "accent" : "ink";
  } else {
    Object.assign(particle, randomParticle(state.width, state.height, Math.random() < tint * 0.08 ? "accent" : "ink"));
  }
  particle.seed = Math.random() * Math.PI * 2;
  particle.maxLife = 5 + Math.random() * 9;
  particle.life = particle.maxLife;
}

function drawParticle(state: FluidState, particle: Particle, alpha: number) {
  const sprite = particle.kind === "accent" ? state.accentSprite : state.inkSprite;
  state.ctx.globalAlpha = alpha * particle.weight * (particle.kind === "accent" ? 0.55 : 1);
  state.ctx.drawImage(
    sprite.canvas,
    particle.x - particle.size / 2,
    particle.y - particle.size / 2,
    particle.size,
    particle.size,
  );
}

function step(state: FluidState, now: number, config: InkConfig, dtOverride?: number) {
  const ctx = state.ctx;
  const dt = clamp(dtOverride ?? (now - state.time) / 1000, 0.001, 0.033);
  state.time = now;
  const ambientActive = config.ambient && now - state.lastInteraction > 1200 ? 1 : 0.38;
  const time = now * 0.00022;
  const pointer = state.pointer;
  const pointerSpeed = Math.hypot(pointer.vx, pointer.vy);

  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "rgba(0, 0, 0, 0.032)";
  ctx.fillRect(0, 0, state.width, state.height);
  ctx.globalCompositeOperation = "source-over";

  for (const particle of state.particles) {
    const nx = particle.x / Math.max(1, state.width);
    const ny = particle.y / Math.max(1, state.height);
    const angle =
      Math.sin(nx * 5.2 + time * 3.1 + particle.seed) * 2.2 +
      Math.cos(ny * 5.8 - time * 2.5 + particle.seed * 1.7) * 1.8;
    const flow = (8 + ambientActive * 16) * dt;
    particle.vx += Math.cos(angle) * flow;
    particle.vy += Math.sin(angle) * flow;

    if (config.interactive) {
      const dx = particle.x - pointer.x;
      const dy = particle.y - pointer.y;
      const distance = Math.hypot(dx, dy);
      const reach = 210;
      if (distance < reach && distance > 0.001) {
        const influence = (1 - distance / reach) * (pointer.down ? 1.35 : 1);
        const tangentX = -dy / distance;
        const tangentY = dx / distance;
        const swirl = pointerSpeed * 0.011 * config.force * influence;
        const push = Math.min(54, pointerSpeed * 0.006) * config.force * influence;
        particle.vx += tangentX * swirl + (dx / distance) * push;
        particle.vy += tangentY * swirl + (dy / distance) * push;
      }
    }

    particle.vx *= 0.988;
    particle.vy *= 0.988;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;

    if (
      particle.life <= 0 ||
      particle.x < -90 ||
      particle.x > state.width + 90 ||
      particle.y < -90 ||
      particle.y > state.height + 90
    ) {
      respawn(state, particle, config.tint);
    }

    const lifeFade = clamp(particle.life / 1.4, 0, 1);
    drawParticle(state, particle, config.intensity * 0.17 * lifeFade);
  }

  pointer.vx *= 0.86;
  pointer.vy *= 0.86;
  ctx.globalAlpha = 1;
}

function renderStill(state: FluidState, config: InkConfig) {
  state.ctx.clearRect(0, 0, state.width, state.height);
  for (let index = 0; index < 56; index += 1) {
    step(state, index * 16.7, { ...config, ambient: true, interactive: false }, 0.016);
  }
  state.ctx.globalAlpha = 1;
}

export const InkFluid = React.forwardRef<HTMLDivElement, InkFluidProps>(
  function InkFluid(
    {
      children,
      intensity = 0.5,
      tint = 0.8,
      force = 0.5,
      ambient = true,
      interactive = true,
      quality = "medium",
      className,
      style,
      onPointerMove,
      onPointerDown,
      onPointerUp,
      ...props
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const rootRef = React.useRef<HTMLDivElement>(null);
    const canvasRef = React.useRef<HTMLCanvasElement>(null);
    const stateRef = React.useRef<FluidState | null>(null);
    const visible = React.useRef(true);
    const [supported, setSupported] = React.useState(true);
    const propsRef = React.useRef<InkConfig>({ intensity, tint, force, ambient, interactive, reduced });
    propsRef.current = { intensity, tint, force, ambient, interactive, reduced };

    React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);

    React.useEffect(() => {
      const root = rootRef.current;
      const canvas = canvasRef.current;
      if (!root || !canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        setSupported(false);
        return;
      }
      const rect = root.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const colors = readColors(root);
      const state: FluidState = {
        ctx,
        canvas,
        width: rect.width,
        height: rect.height,
        dpr: 1,
        particles: [],
        inkSprite: makeSprite(colors.ink),
        accentSprite: makeSprite(colors.accent),
        pointer: {
          x: rect.width / 2,
          y: rect.height / 2,
          vx: 0,
          vy: 0,
          lastX: rect.width / 2,
          lastY: rect.height / 2,
          lastTime: 0,
          down: false,
        },
        lastInteraction: 0,
        time: 0,
      };
      resizeState(state, rect.width, rect.height, quality, tint);
      stateRef.current = state;

      if (reduced) renderStill(state, propsRef.current);

      let frame = 0;
      let resizeTimer = 0;
      const tick = (now: number) => {
        if (visible.current && stateRef.current) step(stateRef.current, now, propsRef.current);
        frame = requestAnimationFrame(tick);
      };
      if (!reduced) frame = requestAnimationFrame(tick);

      const resize = () => {
        const next = root.getBoundingClientRect();
        if (!next.width || !next.height || !stateRef.current) return;
        resizeState(stateRef.current, next.width, next.height, quality, tint);
        if (reduced) renderStill(stateRef.current, propsRef.current);
      };
      const onResize = () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(resize, 120);
      };
      const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onResize);
      observer?.observe(root);

      const onVisibility = () => {
        visible.current = !document.hidden;
      };
      document.addEventListener("visibilitychange", onVisibility);
      const intersection = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
        visible.current = entry?.isIntersecting ?? true;
      });
      intersection?.observe(root);

      const themeObserver = new MutationObserver(() => {
        if (!stateRef.current) return;
        const next = readColors(root);
        stateRef.current.inkSprite = makeSprite(next.ink);
        stateRef.current.accentSprite = makeSprite(next.accent);
        if (reduced) renderStill(stateRef.current, propsRef.current);
      });
      themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-accent", "class"] });

      return () => {
        cancelAnimationFrame(frame);
        window.clearTimeout(resizeTimer);
        observer?.disconnect();
        intersection?.disconnect();
        themeObserver.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        stateRef.current = null;
      };
    }, [quality, reduced, tint]);

    const stir = (event: React.PointerEvent<HTMLDivElement>) => {
      const state = stateRef.current;
      const root = rootRef.current;
      if (!state || !root) return;
      const rect = root.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const now = performance.now();
      const pointer = state.pointer;
      if (!pointer.lastTime) {
        pointer.lastX = x;
        pointer.lastY = y;
        pointer.lastTime = now;
        pointer.x = x;
        pointer.y = y;
        return;
      }
      const dt = Math.max(8, now - pointer.lastTime);
      pointer.vx = ((x - pointer.lastX) / dt) * 16;
      pointer.vy = ((y - pointer.lastY) / dt) * 16;
      pointer.lastX = x;
      pointer.lastY = y;
      pointer.lastTime = now;
      pointer.x = x;
      pointer.y = y;
      state.lastInteraction = now;
      if (interactive && Math.hypot(pointer.vx, pointer.vy) > 1.2) {
        for (let index = 0; index < 1; index += 1) {
          const particle = state.particles[(state.particles.length * Math.random()) | 0];
          if (particle) respawn(state, particle, tint, true, Math.random() < tint);
        }
      }
    };

    return (
      <div
        ref={rootRef}
        className={cx(styles.root, className)}
        data-unsupported={supported ? undefined : "true"}
        data-reduced={reduced || undefined}
        style={style}
        onPointerMove={(event) => {
          onPointerMove?.(event);
          if (event.pointerType === "touch" && !event.currentTarget.hasPointerCapture?.(event.pointerId)) return;
          stir(event);
        }}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          if (!stateRef.current) return;
          stateRef.current.pointer.down = true;
          stateRef.current.pointer.lastTime = 0;
          stir(event);
        }}
        onPointerUp={(event) => {
          onPointerUp?.(event);
          if (!stateRef.current) return;
          stateRef.current.pointer.down = false;
          stateRef.current.pointer.lastTime = 0;
        }}
        onPointerLeave={() => {
          if (!stateRef.current) return;
          stateRef.current.pointer.down = false;
          stateRef.current.pointer.lastTime = 0;
        }}
        {...props}
      >
        <canvas ref={canvasRef} className={styles.canvas} />
        {children ? <div className={styles.content}>{children}</div> : null}
      </div>
    );
  },
);

export default InkFluid;
