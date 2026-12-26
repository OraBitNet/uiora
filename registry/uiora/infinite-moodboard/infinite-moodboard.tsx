"use client";

import * as React from "react";
import { X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { motionTokens } from "../lib/motion-tokens";
import { cx } from "../lib/cx";
import styles from "./infinite-moodboard.module.css";

export interface MoodboardPhoto {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface InfiniteMoodboardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> {
  /** Photos to scatter. They repeat in a pattern that never places a photo beside a copy of itself with 20 or more photos. */
  photos: MoodboardPhoto[];
  /** Grid cell size in px. Each cell holds one photo. Defaults to about a quarter of the frame width, between 130 and 240. */
  cellSize?: number;
  /** Called when a photo opens or closes. */
  onFocusChange?: (photo: MoodboardPhoto | null) => void;
  /** Accessible name for the board. */
  label?: string;
  /** CSS aspect ratio of the frame. */
  aspectRatio?: string;
  className?: string;
  style?: React.CSSProperties;
}

type Range = { minC: number; maxC: number; minR: number; maxR: number };
type OpenPhoto = {
  photo: MoodboardPhoto;
  from: { x: number; y: number; width: number; height: number };
  target: { width: number; height: number };
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function rangeFor(cameraX: number, cameraY: number, width: number, height: number, cell: number): Range {
  return {
    minC: Math.floor((0 - cameraX) / cell),
    maxC: Math.ceil((width - cameraX) / cell) + 1,
    minR: Math.floor((0 - cameraY) / cell),
    maxR: Math.ceil((height - cameraY) / cell) + 1,
  };
}

function sameRange(a: Range, b: Range) {
  return a.minC === b.minC && a.maxC === b.maxC && a.minR === b.minR && a.maxR === b.maxR;
}

export const InfiniteMoodboard = React.forwardRef<HTMLDivElement, InfiniteMoodboardProps>(
  function InfiniteMoodboard(
    {
      photos,
      cellSize,
      onFocusChange,
      label = "Moodboard",
      aspectRatio = "16 / 11",
      className,
      style,
      ...props
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const rootRef = React.useRef<HTMLDivElement>(null);
    const layerRef = React.useRef<HTMLDivElement>(null);
    const closeRef = React.useRef<HTMLButtonElement>(null);
    const tileRefs = React.useRef(new Map<string, HTMLButtonElement>());
    const [size, setSize] = React.useState({ width: 0, height: 0 });
    const [range, setRange] = React.useState<Range>({ minC: -2, maxC: 3, minR: -2, maxR: 3 });
    const [openPhoto, setOpenPhoto] = React.useState<OpenPhoto | null>(null);
    const camera = React.useRef({ x: 0, y: 0, vx: 0, vy: 0 });
    const drag = React.useRef<{
      pointer: number;
      startX: number;
      startY: number;
      cameraX: number;
      cameraY: number;
      samples: Array<{ t: number; x: number; y: number }>;
      moved: boolean;
    } | null>(null);
    const frame = React.useRef(0);
    const settleFrame = React.useRef(0);
    const initialized = React.useRef(false);
    const suppressClick = React.useRef(false);
    const cell = cellSize ?? clamp(size.width / 4, 130, 240);

    React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);

    const applyCamera = React.useCallback((trail = false) => {
      const node = layerRef.current;
      if (!node) return;
      node.style.transform = `translate3d(${camera.current.x}px, ${camera.current.y}px, 0)`;
      if (!trail) return;
      const tiles = node.querySelectorAll<HTMLElement>("[data-depth]");
      const vx = camera.current.vx;
      const vy = camera.current.vy;
      for (const tile of tiles) {
        const depth = Number(tile.dataset.depth ?? 0);
        tile.style.setProperty("--trail-x", `${vx * depth * 0.04}px`);
        tile.style.setProperty("--trail-y", `${vy * depth * 0.04}px`);
      }
    }, []);

    const updateRange = React.useCallback(() => {
      const width = size.width;
      const height = size.height;
      if (!width || !height || !cell) return;
      const next = rangeFor(camera.current.x, camera.current.y, width, height, cell);
      setRange((current) => (sameRange(current, next) ? current : next));
    }, [cell, size.height, size.width]);

    const stopMomentum = React.useCallback(() => {
      camera.current.vx = 0;
      camera.current.vy = 0;
      if (frame.current) cancelAnimationFrame(frame.current);
      frame.current = 0;
    }, []);

    React.useLayoutEffect(() => {
      const node = rootRef.current;
      if (!node) return;
      const measure = () => {
        const rect = node.getBoundingClientRect();
        const next = { width: rect.width, height: rect.height };
        setSize(next);
        if (!initialized.current && rect.width > 0) {
          initialized.current = true;
          const initialCell = cellSize ?? clamp(rect.width / 4, 130, 240);
          camera.current.x = -initialCell * 1.5;
          camera.current.y = -initialCell * 1.5;
          applyCamera();
          setRange(rangeFor(camera.current.x, camera.current.y, rect.width, rect.height, initialCell));
        }
      };
      measure();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(measure);
      observer.observe(node);
      return () => observer.disconnect();
    }, [applyCamera, cellSize]);

    React.useEffect(() => {
      updateRange();
      applyCamera();
    }, [applyCamera, cell, updateRange]);

    React.useEffect(() => () => {
      if (frame.current) cancelAnimationFrame(frame.current);
      if (settleFrame.current) cancelAnimationFrame(settleFrame.current);
    }, []);

    const momentum = React.useCallback(() => {
      if (reduced) return;
      if (frame.current) cancelAnimationFrame(frame.current);
      const tick = () => {
        const state = camera.current;
        if (Math.abs(state.vx) < 0.02 && Math.abs(state.vy) < 0.02) {
          state.vx = 0;
          state.vy = 0;
          applyCamera(false);
          frame.current = 0;
          return;
        }
        state.x += state.vx;
        state.y += state.vy;
        state.vx *= 0.93;
        state.vy *= 0.93;
        applyCamera(true);
        updateRange();
        frame.current = requestAnimationFrame(tick);
      };
      frame.current = requestAnimationFrame(tick);
    }, [applyCamera, reduced, updateRange]);

    React.useEffect(() => {
      const node = rootRef.current;
      if (!node) return;
      const onWheel = (event: WheelEvent) => {
        if (openPhoto) return;
        event.preventDefault();
        stopMomentum();
        camera.current.x -= event.deltaX;
        camera.current.y -= event.deltaY;
        applyCamera(true);
        updateRange();
        window.clearTimeout(settleFrame.current);
        settleFrame.current = window.setTimeout(() => {
          camera.current.vx = 0;
          camera.current.vy = 0;
          applyCamera(false);
        }, 80);
      };
      node.addEventListener("wheel", onWheel, { passive: false });
      return () => node.removeEventListener("wheel", onWheel);
    }, [applyCamera, openPhoto, stopMomentum, updateRange]);

    const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
      if (openPhoto || event.button !== 0) return;
      stopMomentum();
      const state = camera.current;
      drag.current = {
        pointer: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        cameraX: state.x,
        cameraY: state.y,
        samples: [{ t: event.timeStamp, x: event.clientX, y: event.clientY }],
        moved: false,
      };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    };

    const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
      const state = drag.current;
      if (!state || state.pointer !== event.pointerId) return;
      const dx = event.clientX - state.startX;
      const dy = event.clientY - state.startY;
      if (Math.abs(dx) + Math.abs(dy) > 6) state.moved = true;
      camera.current.x = state.cameraX + dx;
      camera.current.y = state.cameraY + dy;
      state.samples.push({ t: event.timeStamp, x: event.clientX, y: event.clientY });
      if (state.samples.length > 10) state.samples.shift();
      applyCamera(true);
      updateRange();
    };

    const finishDrag = (event: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
      const state = drag.current;
      if (!state || state.pointer !== event.pointerId) return;
      drag.current = null;
      suppressClick.current = state.moved;
      if (cancelled || !state.moved) {
        applyCamera(false);
        return;
      }
      const first = state.samples[0];
      const last = state.samples[state.samples.length - 1];
      if (first && last && event.timeStamp - last.t < 90) {
        const seconds = Math.max(0.016, (last.t - first.t) / 1000);
        camera.current.vx = (last.x - first.x) / seconds / 60;
        camera.current.vy = (last.y - first.y) / seconds / 60;
        momentum();
      } else {
        applyCamera(false);
      }
    };

    const open = (photo: MoodboardPhoto, event: React.MouseEvent<HTMLButtonElement>) => {
      if (suppressClick.current) {
        suppressClick.current = false;
        return;
      }
      const root = rootRef.current?.getBoundingClientRect();
      const rect = event.currentTarget.getBoundingClientRect();
      if (!root) return;
      const targetWidth = Math.min(root.width * 0.86, 760);
      const targetHeight = Math.min(root.height * 0.82, 640);
      setOpenPhoto({
        photo,
        from: {
          x: rect.left - root.left,
          y: rect.top - root.top,
          width: rect.width,
          height: rect.height,
        },
        target: { width: targetWidth, height: targetHeight },
      });
      onFocusChange?.(photo);
    };

    const close = React.useCallback((restore = true) => {
      setOpenPhoto(null);
      onFocusChange?.(null);
      if (restore) {
        window.requestAnimationFrame(() => {
          const node = rootRef.current?.querySelector<HTMLButtonElement>('[data-photo-open="true"]');
          node?.focus({ preventScroll: true });
        });
      }
    }, [onFocusChange]);

    React.useEffect(() => {
      if (!openPhoto) return;
      const frameId = window.requestAnimationFrame(() => closeRef.current?.focus({ preventScroll: true }));
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault();
          close();
        }
      };
      document.addEventListener("keydown", onKeyDown);
      return () => {
        window.cancelAnimationFrame(frameId);
        document.removeEventListener("keydown", onKeyDown);
      };
    }, [close, openPhoto]);

    const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (openPhoto) return;
      let dx = 0;
      let dy = 0;
      if (event.key === "ArrowLeft") dx = cell;
      else if (event.key === "ArrowRight") dx = -cell;
      else if (event.key === "ArrowUp") dy = cell;
      else if (event.key === "ArrowDown") dy = -cell;
      if (!dx && !dy) return;
      event.preventDefault();
      stopMomentum();
      camera.current.x += dx;
      camera.current.y += dy;
      applyCamera(true);
      updateRange();
      window.clearTimeout(settleFrame.current);
      settleFrame.current = window.setTimeout(() => applyCamera(false), 160);
    };

    const tiles: React.ReactNode[] = [];
    if (photos.length > 0 && cell > 0) {
      const gap = 10;
      for (let row = range.minR; row <= range.maxR; row += 1) {
        for (let col = range.minC; col <= range.maxC; col += 1) {
          const index =
            ((col * 7 + row * 11 + Math.floor((col + row * 5) / Math.max(1, photos.length)) * 3) %
              photos.length +
              photos.length) %
            photos.length;
          const photo = photos[index];
          if (!photo) continue;
          const depth = ((((col * 31 + row * 17) % 11) + 11) % 11) / 11 - 0.5;
          tiles.push(
            <button
              key={`${col}:${row}`}
              ref={(node) => {
                if (node) tileRefs.current.set(`${col}:${row}`, node);
                else tileRefs.current.delete(`${col}:${row}`);
              }}
              type="button"
              className={styles.tile}
              data-photo-open={openPhoto?.photo.src === photo.src ? "true" : undefined}
              data-depth={depth}
              style={{
                left: col * cell + gap / 2,
                top: row * cell + gap / 2,
                width: cell - gap,
                height: cell - gap,
              }}
              aria-label={photo.alt}
              onClick={(event) => open(photo, event)}
            >
              <img
                src={photo.src}
                alt=""
                draggable={false}
                loading="lazy"
                decoding="async"
                onLoad={(event) => {
                  event.currentTarget.dataset.loaded = "true";
                }}
              />
            </button>,
          );
        }
      }
    }

    return (
      <div
        ref={rootRef}
        className={cx(styles.root, className)}
        role="region"
        aria-roledescription="pannable board"
        aria-label={label}
        data-open={openPhoto ? "true" : undefined}
        data-reduced={reduced || undefined}
        style={{ ...style, "--board-ratio": aspectRatio } as React.CSSProperties}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => finishDrag(event)}
        onPointerCancel={(event) => finishDrag(event, true)}
        onLostPointerCapture={(event) => finishDrag(event, true)}
        onKeyDown={onKeyDown}
        {...props}
      >
        <div ref={layerRef} className={styles.layer}>
          {tiles}
        </div>
        {openPhoto ? (
          <Lightbox photo={openPhoto} reduced={reduced} closeRef={closeRef} onClose={() => close()} />
        ) : null}
      </div>
    );
  },
);

function Lightbox({
  photo,
  reduced,
  closeRef,
  onClose,
}: {
  photo: OpenPhoto;
  reduced: boolean;
  closeRef: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}) {
  const fromX = photo.from.x + photo.from.width / 2 - photo.target.width / 2;
  const fromY = photo.from.y + photo.from.height / 2 - photo.target.height / 2;

  return (
    <motion.div
      className={styles.lightbox}
      role="presentation"
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={reduced ? { duration: 0 } : { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.standard] }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.lightboxDialog} role="dialog" aria-modal="true" aria-label={photo.photo.alt}>
        <button ref={closeRef} type="button" className={styles.lightboxClose} aria-label="Close photo" onClick={onClose}>
          <X size={16} strokeWidth={1.8} aria-hidden="true" />
        </button>
        <motion.div
          className={styles.lightboxFrame}
          style={{ width: photo.target.width, height: photo.target.height }}
          initial={reduced ? { opacity: 0 } : {
            x: fromX,
            y: fromY,
            scaleX: photo.from.width / Math.max(1, photo.target.width),
            scaleY: photo.from.height / Math.max(1, photo.target.height),
          }}
          animate={{ x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1 }}
          transition={reduced ? { duration: 0 } : motionTokens.spring.morph}
        >
          <img src={photo.photo.src} alt={photo.photo.alt} draggable={false} />
        </motion.div>
      </div>
    </motion.div>
  );
}

export default InfiniteMoodboard;
