"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, ImageOff, Maximize2, Minimize2, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./lightbox-gallery.module.css";

export interface LightboxImage {
  src: string;
  width: number;
  height: number;
  alt: string;
  title?: string;
  caption?: string;
}

export interface LightboxGalleryProps extends Omit<React.HTMLAttributes<HTMLElement>, "onChange"> {
  images: LightboxImage[];
  minColumnWidth?: number;
  gap?: number;
  label?: string;
}

type Rect = { left: number; top: number; width: number; height: number };
type Point = { x: number; y: number };

const TOPBAR = 64;
const BOTTOM = 140;
const MAX_ZOOM = 3;
const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

export function lightboxColumns(width: number, minColumnWidth: number, gap: number) {
  return Math.max(2, Math.floor((Math.max(width, minColumnWidth * 2) + gap) / (minColumnWidth + gap)));
}

export function lightboxFit(
  image: Pick<LightboxImage, "width" | "height">,
  viewportWidth: number,
  viewportHeight: number,
  compact = false,
) {
  const stageHeight = Math.max(160, viewportHeight - TOPBAR - BOTTOM);
  const maxWidth = Math.max(120, viewportWidth - (compact ? 24 : 96));
  const maxHeight = Math.max(120, stageHeight - (compact ? 24 : 16));
  const ratio = Math.max(0.05, image.width / Math.max(1, image.height));
  let width = maxWidth;
  let height = width / ratio;
  if (height > maxHeight) {
    height = maxHeight;
    width = height * ratio;
  }
  return { width, height };
}

export function lightboxFrame(
  image: Pick<LightboxImage, "width" | "height">,
  viewportWidth: number,
  viewportHeight: number,
) {
  const compact = viewportWidth < 640;
  const fitted = lightboxFit(image, viewportWidth, viewportHeight, compact);
  const stageHeight = Math.max(160, viewportHeight - TOPBAR - BOTTOM);
  return {
    ...fitted,
    left: (viewportWidth - fitted.width) / 2,
    top: TOPBAR + (stageHeight - fitted.height) / 2,
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function rubberBand(value: number, size: number) {
  const distance = Math.max(0, value);
  return size * distance / (size + distance);
}

function pointDistance(points: Map<number, Point>) {
  const pair = Array.from(points.values());
  if (pair.length < 2) return 0;
  const first = pair[0] as Point;
  const second = pair[1] as Point;
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function pointCenter(points: Map<number, Point>) {
  const pair = Array.from(points.values());
  if (pair.length < 2) return { x: 0, y: 0 };
  const first = pair[0] as Point;
  const second = pair[1] as Point;
  return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
}

export const LightboxGallery = React.forwardRef<HTMLElement, LightboxGalleryProps>(function LightboxGallery(
  { images, minColumnWidth = 150, gap = 8, label = "Photo gallery", className, style, ...props },
  ref,
) {
  const reduced = useReducedMotion() ?? false;
  const rootRef = React.useRef<HTMLElement>(null);
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const itemRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const thumbRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const pointers = React.useRef(new Map<number, Point>());
  const gesture = React.useRef({
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    startAt: 0,
    startZoom: 1,
    startPan: { x: 0, y: 0 } as Point,
    pinchDistance: 0,
    moved: false,
    axis: "" as "" | "horizontal" | "vertical" | "pinch",
  });
  const [width, setWidth] = React.useState(0);
  const [viewport, setViewport] = React.useState({ width: 1200, height: 800 });
  const [openIndex, setOpenIndex] = React.useState<number | null>(null);
  const returnIndex = React.useRef<number | null>(null);
  const [zoom, setZoom] = React.useState(1);
  const [pan, setPan] = React.useState<Point>({ x: 0, y: 0 });
  const [dragX, setDragX] = React.useState(0);
  const [dismissY, setDismissY] = React.useState(0);
  const [animating, setAnimating] = React.useState(false);
  const [opening, setOpening] = React.useState(false);
  const [openFlight, setOpenFlight] = React.useState<{ origin: Rect; target: Rect; src: string; alt: string } | null>(null);
  const [closing, setClosing] = React.useState<{ start: Rect; target: Rect; src: string; alt: string } | null>(null);
  const [announcement, setAnnouncement] = React.useState("");

  React.useImperativeHandle(ref, () => rootRef.current as HTMLElement, []);

  React.useLayoutEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const measure = () => setWidth(node.getBoundingClientRect().width);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const columns = React.useMemo(
    () => lightboxColumns(width || minColumnWidth * 4, minColumnWidth, gap),
    [gap, minColumnWidth, width],
  );
  const columnItems = React.useMemo(() => {
    const buckets = Array.from({ length: columns }, () => [] as Array<{ image: LightboxImage; index: number }>);
    const heights = Array.from({ length: columns }, () => 0);
    images.forEach((image, index) => {
      let target = 0;
      for (let column = 1; column < heights.length; column += 1) {
        if ((heights[column] ?? Infinity) < (heights[target] ?? Infinity)) target = column;
      }
      buckets[target]?.push({ image, index });
      heights[target] = (heights[target] ?? 0) + image.height / Math.max(1, image.width);
    });
    return buckets;
  }, [columns, images]);

  const image = openIndex === null ? null : images[openIndex];
  const frame = image ? lightboxFrame(image, viewport.width, viewport.height) : null;
  const viewerOpen = openIndex !== null;

  const resetTransform = React.useCallback(() => {
    pointers.current.clear();
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setDragX(0);
    setDismissY(0);
    setAnimating(false);
  }, []);

  const commitIndex = React.useCallback(
    (next: number, announce = true) => {
      const photo = images[next];
      if (!photo) return;
      setOpenIndex(next);
      resetTransform();
      setAnimating(!reduced);
      if (announce) setAnnouncement(`Photo ${next + 1} of ${images.length}, ${photo.title ?? photo.alt}`);
    },
    [images, reduced, resetTransform],
  );

  const openAt = (index: number) => {
    const photo = images[index];
    const trigger = itemRefs.current[index];
    if (!photo || !trigger) return;
    const nextViewport = { width: window.innerWidth, height: window.innerHeight };
    const measured = trigger.getBoundingClientRect();
    const target = lightboxFrame(photo, nextViewport.width, nextViewport.height);
    setViewport(nextViewport);
    setOpenIndex(index);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setDragX(0);
    setDismissY(0);
    setAnnouncement(`Photo ${index + 1} of ${images.length}, ${photo.title ?? photo.alt}`);
    const origin: Rect = { left: measured.left, top: measured.top, width: measured.width, height: measured.height };
    if (reduced) {
      setOpening(false);
      setOpenFlight(null);
    } else {
      setOpening(true);
      setOpenFlight({ origin, target, src: photo.src, alt: photo.alt });
    }
  };

  const finalizeClose = React.useCallback(
    (index: number) => {
      setOpenIndex(null);
      setClosing(null);
      setOpenFlight(null);
      setOpening(false);
      resetTransform();
      returnIndex.current = index;
    },
    [resetTransform],
  );

  const requestClose = React.useCallback(() => {
    if (openIndex === null || closing) return;
    const photo = images[openIndex];
    const trigger = itemRefs.current[openIndex];
    const active = dialogRef.current?.querySelector<HTMLElement>("[data-lightbox-current]");
    if (!photo || !trigger || reduced) {
      finalizeClose(openIndex);
      return;
    }
    const measuredTarget = trigger.getBoundingClientRect();
    const measuredStart = active?.getBoundingClientRect();
    if (!measuredStart || measuredTarget.width < 1 || measuredTarget.height < 1) {
      finalizeClose(openIndex);
      return;
    }
    setClosing({
      start: {
        left: measuredStart.left,
        top: measuredStart.top,
        width: measuredStart.width,
        height: measuredStart.height,
      },
      target: {
        left: measuredTarget.left,
        top: measuredTarget.top,
        width: measuredTarget.width,
        height: measuredTarget.height,
      },
      src: photo.src,
      alt: photo.alt,
    });
  }, [closing, finalizeClose, images, openIndex, reduced]);

  React.useLayoutEffect(() => {
    if (!viewerOpen) {
      if (returnIndex.current !== null) {
        itemRefs.current[returnIndex.current]?.focus({ preventScroll: true });
        returnIndex.current = null;
      }
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [viewerOpen]);

  React.useEffect(() => {
    if (openIndex === null) return;
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      resetTransform();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (closing) return;
      if (event.key === "Escape") {
        event.preventDefault();
        requestClose();
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        commitIndex(Math.max(0, openIndex - 1));
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        commitIndex(Math.min(images.length - 1, openIndex + 1));
        return;
      }
      if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        setZoom((current) => Math.min(MAX_ZOOM, Number((current + 0.5).toFixed(1))));
        return;
      }
      if (event.key === "-") {
        event.preventDefault();
        setZoom((current) => {
          const next = Math.max(1, Number((current - 0.5).toFixed(1)));
          if (next === 1) setPan({ x: 0, y: 0 });
          return next;
        });
        return;
      }
      if (event.key === "0") {
        event.preventDefault();
        resetTransform();
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === dialog)) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    const onFocusIn = (event: FocusEvent) => {
      const dialog = dialogRef.current;
      const target = event.target as Node | null;
      if (dialog && target && !dialog.contains(target)) closeRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener("resize", onResize);
    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      window.removeEventListener("resize", onResize);
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [closing, commitIndex, images.length, openIndex, requestClose, resetTransform]);

  React.useEffect(() => {
    if (openIndex === null) return;
    thumbRefs.current[openIndex]?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [openIndex]);

  const clampPan = (next: Point, nextZoom: number) => {
    if (!frame) return next;
    const maxX = Math.max(0, (frame.width * nextZoom - frame.width) / 2);
    const maxY = Math.max(0, (frame.height * nextZoom - frame.height) / 2);
    return { x: clamp(next.x, -maxX, maxX), y: clamp(next.y, -maxY, maxY) };
  };

  const zoomAround = (nextZoom: number, clientX: number, clientY: number) => {
    if (!frame || !image) return;
    const next = clamp(nextZoom, 1, MAX_ZOOM);
    const slide = dialogRef.current?.querySelector<HTMLElement>("[data-lightbox-current]");
    const rect = slide?.getBoundingClientRect();
    if (!rect || next === 1) {
      setZoom(next);
      setPan({ x: 0, y: 0 });
      return;
    }
    const originX = clientX - (rect.left + rect.width / 2);
    const originY = clientY - (rect.top + rect.height / 2);
    const ratio = next / zoom;
    const nextPan = clampPan({ x: pan.x * ratio - originX * (ratio - 1), y: pan.y * ratio - originY * (ratio - 1) }, next);
    setZoom(next);
    setPan(nextPan);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (opening || closing || (event.button !== 0 && event.pointerType === "mouse")) return;
    setAnimating(false);
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const values = Array.from(pointers.current.values());
    const center = pointCenter(pointers.current);
    gesture.current = {
      startX: values.length >= 2 ? center.x : event.clientX,
      startY: values.length >= 2 ? center.y : event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      startAt: performance.now(),
      startZoom: zoom,
      startPan: pan,
      pinchDistance: values.length >= 2 ? pointDistance(pointers.current) : 0,
      moved: false,
      axis: values.length >= 2 ? "pinch" : "",
    };
    if (values.length >= 2) {
      setDragX(0);
      setDismissY(0);
    }
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId) || closing) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size >= 2) {
      const pinch = pointDistance(pointers.current);
      const start = gesture.current;
      if (start.pinchDistance > 0 && frame) {
        const nextZoom = clamp(start.startZoom * pinch / start.pinchDistance, 1, MAX_ZOOM);
        const center = pointCenter(pointers.current);
        const ratio = nextZoom / start.startZoom;
        setZoom(nextZoom);
        setPan(clampPan({
          x: start.startPan.x * ratio + center.x - start.startX - (start.startX - frame.left - frame.width / 2) * (ratio - 1),
          y: start.startPan.y * ratio + center.y - start.startY - (start.startY - frame.top - frame.height / 2) * (ratio - 1),
        }, nextZoom));
      }
      return;
    }
    const dx = event.clientX - gesture.current.startX;
    const dy = event.clientY - gesture.current.startY;
    gesture.current.moved ||= Math.hypot(dx, dy) > 5;
    if (!gesture.current.moved) return;
    if (zoom > 1) {
      setPan(
        clampPan(
          {
            x: gesture.current.startPan.x + event.clientX - gesture.current.startX,
            y: gesture.current.startPan.y + event.clientY - gesture.current.startY,
          },
          zoom,
        ),
      );
      return;
    }
    if (!gesture.current.axis) gesture.current.axis = Math.abs(dy) > Math.abs(dx) ? "vertical" : "horizontal";
    if (gesture.current.axis === "vertical") {
      setDismissY(Math.sign(dy) * rubberBand(Math.abs(dy), viewport.height * 0.8));
      setDragX(0);
    } else if (gesture.current.axis === "horizontal") {
      const atEdge = (openIndex === 0 && dx > 0) || (openIndex === images.length - 1 && dx < 0);
      setDragX(atEdge ? Math.sign(dx) * rubberBand(Math.abs(dx) * 0.4, viewport.width * 0.22) : dx);
      setDismissY(0);
    }
    gesture.current.lastX = event.clientX;
    gesture.current.lastY = event.clientY;
  };

  const finishPointer = (event: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.delete(event.pointerId);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (closing) return;
    if (pointers.current.size > 0) {
      const remaining = pointers.current.values().next().value;
      if (remaining) {
        gesture.current.startX = remaining.x;
        gesture.current.startY = remaining.y;
        gesture.current.startPan = pan;
      }
      return;
    }
    if (cancelled || gesture.current.axis === "pinch" || !gesture.current.moved) {
      setAnimating(!reduced);
      setDragX(0);
      setDismissY(0);
      return;
    }
    const dx = event.clientX - gesture.current.startX;
    const dy = event.clientY - gesture.current.startY;
    const elapsed = Math.max(1, performance.now() - gesture.current.startAt);
    const velocityX = dx / elapsed;
    const velocityY = dy / elapsed;
    if (zoom > 1) {
      setPan((current) => clampPan(current, zoom));
      return;
    }
    if (gesture.current.axis === "vertical") {
      if (Math.abs(dy) > Math.max(96, (frame?.height ?? 300) * 0.33) || Math.abs(velocityY) > 0.65) {
        requestClose();
      } else {
        setAnimating(!reduced);
        setDismissY(0);
      }
      return;
    }
    const target =
      Math.abs(dx) > Math.min(96, (frame?.width ?? 300) * 0.24) || Math.abs(velocityX) > 0.5
        ? clamp((openIndex ?? 0) + (dx < 0 ? 1 : -1), 0, images.length - 1)
        : openIndex ?? 0;
    commitIndex(target, target !== openIndex);
  };

  const activePhoto = image;

  return (
    <section
      ref={rootRef}
      className={cx(styles.root, className)}
      style={{ ...style, "--lightbox-gap": `${gap}px` } as React.CSSProperties}
      aria-label={label}
      {...props}
    >
      {images.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon} aria-hidden="true">
            <ImageOff size={18} strokeWidth={1.6} />
          </span>
          <p>No photos to show</p>
        </div>
      ) : (
        <div className={styles.columns}>
          {columnItems.map((column, columnIndex) => (
            <div className={styles.column} key={columnIndex}>
              {column.map(({ image: photo, index }) => (
                <button
                  ref={(node) => {
                    itemRefs.current[index] = node;
                  }}
                  key={`${photo.src}-${index}`}
                  type="button"
                  className={styles.tile}
                  style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
                  aria-label={`Open ${photo.title ?? photo.alt}, photo ${index + 1} of ${images.length}`}
                  onClick={() => openAt(index)}
                >
                  <img
                    src={photo.src}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    sizes={`${Math.max(120, Math.round((width || 800) / columns))}px`}
                    draggable={false}
                  />
                  <span className={styles.tileVeil} aria-hidden="true" />
                </button>
              ))}
            </div>
          ))}
        </div>
      )}

      {activePhoto && frame && typeof document !== "undefined"
        ? createPortal(
            <motion.div
              className={styles.layer}
              data-opening={opening || undefined}
              data-closing={closing || undefined}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: reduced ? 0 : motionTokens.duration.fast }}
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) requestClose();
              }}
            >
              <div
                ref={dialogRef}
                className={styles.dialog}
                role="dialog"
                aria-modal="true"
                aria-label={`${label} viewer`}
                tabIndex={-1}
              >
                <div className={styles.topbar}>
                  <span className={styles.counter} aria-hidden="true">
                    {(openIndex ?? 0) + 1} of {images.length}
                  </span>
                  <div className={styles.topActions}>
                    <button
                      type="button"
                      className={styles.iconButton}
                      aria-label={zoom > 1 ? "Zoom out" : "Zoom in"}
                      aria-pressed={zoom > 1}
                      onClick={() => {
                        setZoom(zoom > 1 ? 1 : 2);
                        setPan({ x: 0, y: 0 });
                      }}
                    >
                      {zoom > 1 ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                    </button>
                    <button
                      ref={closeRef}
                      type="button"
                      className={styles.iconButton}
                      aria-label="Close viewer"
                      onClick={requestClose}
                    >
                      <X size={20} />
                    </button>
                  </div>
                </div>

                <div
                  className={styles.stage}
                  data-lightbox-stage=""
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={(event) => finishPointer(event)}
                  onPointerCancel={(event) => finishPointer(event, true)}
                  onLostPointerCapture={(event) => finishPointer(event, true)}
                  onWheel={(event) => {
                    if (!event.ctrlKey && !event.metaKey) return;
                    event.preventDefault();
                    zoomAround(zoom + (event.deltaY < 0 ? 0.25 : -0.25), event.clientX, event.clientY);
                  }}
                  onDoubleClick={(event) => zoomAround(zoom > 1 ? 1 : 2, event.clientX, event.clientY)}
                >
                  {!opening && !closing && (
                    <motion.div
                      className={styles.track}
                      data-lightbox-track=""
                      style={{
                        width: viewport.width * images.length,
                        transformOrigin: `${((openIndex ?? 0) + 0.5) * viewport.width}px 50%`,
                      }}
                      initial={false}
                      animate={{
                        x: -(openIndex ?? 0) * viewport.width + dragX,
                        y: dismissY,
                        scale: 1 - Math.min(0.14, Math.abs(dismissY) / Math.max(1, viewport.height)),
                      }}
                      transition={animating && !reduced ? motionTokens.spring.gentle : { duration: 0 }}
                      onAnimationComplete={() => {
                        if (animating) setAnimating(false);
                      }}
                    >
                      {images.map((photo, index) => {
                        const current = index === openIndex;
                        const size = lightboxFit(photo, viewport.width, viewport.height, viewport.width < 640);
                        return (
                          <div
                            key={`${photo.src}-slide-${index}`}
                            className={styles.slide}
                            data-lightbox-current={current ? "" : undefined}
                            aria-hidden={!current || undefined}
                            style={{
                              width: size.width,
                              height: size.height,
                              marginInline: (viewport.width - size.width) / 2,
                              visibility: current || zoom === 1 ? "visible" : "hidden",
                            }}
                          >
                            <img
                              src={photo.src}
                              alt={current ? photo.alt : ""}
                              decoding="async"
                              draggable={false}
                              style={{
                                transform: current
                                  ? `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`
                                  : undefined,
                              }}
                            />
                          </div>
                        );
                      })}
                    </motion.div>
                  )}

                  {opening && openFlight && (
                    <motion.img
                      className={styles.flight}
                      src={openFlight.src}
                      alt={openFlight.alt}
                      draggable={false}
                      style={{
                        left: openFlight.target.left,
                        top: openFlight.target.top,
                        width: openFlight.target.width,
                        height: openFlight.target.height,
                        transformOrigin: "top left",
                      }}
                      initial={{
                        x: openFlight.origin.left - openFlight.target.left,
                        y: openFlight.origin.top - openFlight.target.top,
                        scaleX: openFlight.origin.width / openFlight.target.width,
                        scaleY: openFlight.origin.height / openFlight.target.height,
                        borderRadius: 12,
                      }}
                      animate={{ x: 0, y: 0, scaleX: 1, scaleY: 1, borderRadius: 12 }}
                      transition={motionTokens.spring.gentle}
                      onAnimationComplete={() => {
                        setOpenFlight(null);
                        setOpening(false);
                      }}
                    />
                  )}
                </div>

                {!opening && !closing && (
                  <>
                    {openIndex !== 0 && <button
                      type="button"
                      className={cx(styles.arrow, styles.arrowPrev)}
                      aria-label="Previous photo"
                      onClick={() => commitIndex(Math.max(0, (openIndex ?? 0) - 1))}
                    >
                      <ChevronLeft size={22} />
                    </button>}
                    {openIndex !== images.length - 1 && <button
                      type="button"
                      className={cx(styles.arrow, styles.arrowNext)}
                      aria-label="Next photo"
                      onClick={() => commitIndex(Math.min(images.length - 1, (openIndex ?? 0) + 1))}
                    >
                      <ChevronRight size={22} />
                    </button>}
                  </>
                )}

                <div className={styles.bottomBar}>
                  <div className={styles.caption}>
                    {activePhoto.title && <p className={styles.title}>{activePhoto.title}</p>}
                    {activePhoto.caption && <p className={styles.copy}>{activePhoto.caption}</p>}
                  </div>
                  <div className={styles.thumbnails} role="group" aria-label="Photos">
                    {images.map((photo, index) => (
                      <button
                        ref={(node) => {
                          thumbRefs.current[index] = node;
                        }}
                        key={`${photo.src}-thumb-${index}`}
                        type="button"
                        className={styles.thumb}
                        aria-label={`Show ${photo.title ?? photo.alt}, photo ${index + 1} of ${images.length}`}
                        aria-current={index === openIndex ? "true" : undefined}
                        onClick={() => commitIndex(index)}
                      >
                        <img src={photo.src} alt="" loading="lazy" draggable={false} />
                      </button>
                    ))}
                  </div>
                </div>

                <span className={styles.srOnly} role="status" aria-live="polite">
                  {announcement}
                </span>
              </div>

              {closing && (
                <motion.img
                  className={styles.closingFlight}
                  src={closing.src}
                  alt=""
                  draggable={false}
                  style={{
                    left: closing.start.left,
                    top: closing.start.top,
                    width: closing.start.width,
                    height: closing.start.height,
                    transformOrigin: "top left",
                  }}
                  initial={{ x: 0, y: 0, scaleX: 1, scaleY: 1, borderRadius: 12 }}
                  animate={{
                    x: closing.target.left - closing.start.left,
                    y: closing.target.top - closing.start.top,
                    scaleX: closing.target.width / closing.start.width,
                    scaleY: closing.target.height / closing.start.height,
                    borderRadius: 12,
                  }}
                  transition={motionTokens.spring.gentle}
                  onAnimationComplete={() => finalizeClose(openIndex ?? 0)}
                />
              )}
            </motion.div>,
            document.body,
          )
        : null}
    </section>
  );
});
