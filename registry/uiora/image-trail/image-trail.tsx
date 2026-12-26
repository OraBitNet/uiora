"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import styles from "./image-trail.module.css";

export interface ImageTrailImage {
  src: string;
  alt?: string;
}

export interface ImageTrailProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Photos shown in order along the trail. Pass small renditions. */
  images: ImageTrailImage[];
  /** Content laid over the trail, such as a headline. Links and buttons inside stay clickable. */
  children?: React.ReactNode;
  /** Pointer travel between photos, in px. */
  spacing?: number;
  /** How long a photo stays before it fades, in ms. */
  lifetime?: number;
  /** Photo width in px. */
  size?: number;
  /** Photo width divided by height. */
  aspectRatio?: number;
  /** Largest lean in degrees at full pointer speed. */
  maxTilt?: number;
  /** How many photos can be on screen at once. */
  poolSize?: number;
  /** Plays one short S-curve sweep of photos the first time the area scrolls into view. */
  intro?: boolean;
  /** Stops new photos and gives touch scrolling back to the page. */
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const ImageTrail = React.forwardRef<HTMLDivElement, ImageTrailProps>(
  function ImageTrail(
    {
      images,
      children,
      spacing = 90,
      lifetime = 700,
      size = 168,
      aspectRatio = 4 / 5,
      maxTilt = 10,
      poolSize = 14,
      intro = false,
      disabled = false,
      className,
      style,
      ...props
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const rootRef = React.useRef<HTMLDivElement>(null);
    const nodes = React.useRef<Array<HTMLDivElement | null>>([]);
    const photos = React.useRef<Array<HTMLImageElement | null>>([]);
    const cursor = React.useRef({
      x: 0,
      y: 0,
      lastX: 0,
      lastY: 0,
      lastTime: 0,
      travel: 1000,
      index: 0,
      image: 0,
      interacted: false,
      lastSpawn: 0,
    });
    const animations = React.useRef<Animation[]>([]);
    const introPlayed = React.useRef(false);

    React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);

    React.useEffect(() => {
      const pool = nodes.current.filter(Boolean);
      for (const node of pool) node?.getAnimations?.().forEach((animation) => {
        animation.cancel();
      });
      animations.current = [];
      cursor.current.travel = spacing;
      cursor.current.index = 0;
      cursor.current.image = 0;
    }, [images, spacing]);

    React.useEffect(() => {
      for (const image of images) {
        if (!image.src) continue;
        const preload = new window.Image();
        preload.decoding = "async";
        preload.src = image.src;
      }
    }, [images]);

    const spawn = React.useCallback((x: number, y: number, vx: number, vy: number) => {
      if (disabled || images.length === 0 || nodes.current.length === 0) return;
      const nodeIndex = cursor.current.index % poolSize;
      const imageIndex = cursor.current.image % images.length;
      cursor.current.index += 1;
      cursor.current.image += 1;
      const node = nodes.current[nodeIndex];
      const image = photos.current[nodeIndex];
      const item = images[imageIndex];
      if (!node || !image || !item) return;

      node.getAnimations?.().forEach((animation) => {
        animation.cancel();
      });
      image.src = item.src;
      image.alt = "";
      node.dataset.active = "true";
      node.style.zIndex = String(10 + (cursor.current.index % 100));

      const height = size / aspectRatio;
      const speed = Math.hypot(vx, vy);
      const direction = speed > 0 ? Math.sign(vx) : 1;
      const tilt = reduced ? 0 : clamp(vx * 0.55, -maxTilt, maxTilt) + (cursor.current.index % 3 - 1) * 1.2;
      const driftX = reduced ? 0 : direction * Math.min(34, speed * 0.8);
      const driftY = reduced ? 0 : clamp(vy * 0.45, -20, 20);
      const fromTransform = `translate3d(${x - size / 2}px, ${y - height / 2}px, 0) scale(${reduced ? 1 : 0.6}) rotate(${reduced ? 0 : tilt}deg)`;
      const midTransform = `translate3d(${x - size / 2 + driftX * 0.22}px, ${y - height / 2 + driftY * 0.22}px, 0) scale(1) rotate(${tilt}deg)`;
      const toTransform = `translate3d(${x - size / 2 + driftX}px, ${y - height / 2 + driftY}px, 0) scale(${reduced ? 0.98 : 0.82}) rotate(${tilt + (reduced ? 0 : 5)}deg)`;

      if (typeof node.animate !== "function") {
        node.style.opacity = "0";
        return;
      }

      const animation = node.animate(
        [
          { transform: fromTransform, opacity: 0, offset: 0 },
          { transform: midTransform, opacity: 1, offset: reduced ? 0.25 : 0.16 },
          { transform: toTransform, opacity: 0, offset: 1 },
        ],
        {
          duration: reduced ? Math.max(520, lifetime * 0.8) : lifetime,
          easing: "cubic-bezier(0.22, 0.9, 0.28, 1)",
          fill: "forwards",
        },
      );
      animations.current.push(animation);
      void animation.finished
        .then(() => {
          node.dataset.active = "false";
        })
        .catch(() => undefined);
    }, [aspectRatio, disabled, images, lifetime, maxTilt, poolSize, reduced, size]);

    const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
      if (disabled) return;
      const root = rootRef.current;
      if (!root) return;
      const rect = root.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const now = performance.now();
      const state = cursor.current;
      if (!state.interacted) {
        state.interacted = true;
        state.lastX = x;
        state.lastY = y;
        state.lastTime = now;
        state.travel = spacing;
        return;
      }
      const dx = x - state.lastX;
      const dy = y - state.lastY;
      state.travel += Math.hypot(dx, dy);
      state.lastX = x;
      state.lastY = y;
      const dt = Math.max(8, now - state.lastTime);
      state.lastTime = now;
      if (state.travel >= (reduced ? spacing * 1.6 : spacing) && now - state.lastSpawn >= 40) {
        spawn(x, y, dx / dt * 16, dy / dt * 16);
        state.travel = 0;
        state.lastSpawn = now;
      }
    };

    React.useEffect(() => {
      if (!intro || reduced || images.length === 0) return;
      const root = rootRef.current;
      if (!root || typeof IntersectionObserver === "undefined") return;
      let timers: number[] = [];
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry?.isIntersecting || introPlayed.current) return;
        introPlayed.current = true;
        const width = root.clientWidth;
        const height = root.clientHeight;
        const count = Math.min(8, images.length);
        for (let index = 0; index < count; index += 1) {
          timers.push(window.setTimeout(() => {
            if (cursor.current.interacted) return;
            const t = index / Math.max(1, count - 1);
            const x = width * (0.18 + t * 0.64);
            const y = height * (0.58 + Math.sin(t * Math.PI * 1.3) * 0.16);
            spawn(x, y, 90, -40);
          }, index * 150));
        }
      }, { threshold: 0.35 });
      observer.observe(root);
      return () => {
        observer.disconnect();
        for (const timer of timers) window.clearTimeout(timer);
        timers = [];
      };
    }, [images.length, intro, reduced, spawn]);

    React.useEffect(() => () => {
      for (const animation of animations.current) animation.cancel();
    }, []);

    return (
      <div
        ref={rootRef}
        className={cx(styles.root, className)}
        data-disabled={disabled || undefined}
        style={{ ...style, "--trail-size": `${size}px`, "--trail-ratio": aspectRatio } as React.CSSProperties}
        onPointerMove={onPointerMove}
        {...props}
      >
        <div className={styles.layer} aria-hidden="true">
          {Array.from({ length: poolSize }, (_, index) => (
            <div
              key={index}
              ref={(node) => {
                nodes.current[index] = node;
              }}
              className={styles.photo}
              data-active="false"
            >
              <img
                ref={(node) => {
                  photos.current[index] = node;
                }}
                alt=""
                draggable={false}
              />
            </div>
          ))}
        </div>
        {children ? <div className={styles.content}>{children}</div> : null}
      </div>
    );
  },
);

export default ImageTrail;
