"use client";

import * as React from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Heart, ImageOff } from "lucide-react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion } from "motion/react";
import { AnimatedCounter } from "../animated-counter/animated-counter";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./photo-grid.module.css";

export interface GridPhoto {
  id: string;
  src: string;
  srcSet?: string;
  alt: string;
  width: number;
  height: number;
  title: string;
  detail?: string;
}

export interface PhotoGridProps extends React.HTMLAttributes<HTMLDivElement> {
  photos: GridPhoto[];
  title: string;
  zoomLevels?: number[];
  defaultColumns?: number;
  onColumnsChange?: (columns: number) => void;
  defaultFavorites?: string[];
  onFavoriteChange?: (id: string, favorite: boolean) => void;
  onViewerChange?: (id: string | null) => void;
}

const defaults = [5, 3, 2];
const clamp = (n: number, max: number) => Math.max(0, Math.min(n, max));

function Picture({ photo, eager = false }: { photo: GridPhoto; eager?: boolean }) {
  const [broken, setBroken] = React.useState("");
  return broken === photo.src ? (
    <ImageOff aria-hidden="true" />
  ) : (
    <img
      src={photo.src}
      srcSet={photo.srcSet}
      alt=""
      draggable={false}
      decoding="async"
      loading={eager ? "eager" : "lazy"}
      onError={() => setBroken(photo.src)}
    />
  );
}

export const PhotoGrid = React.forwardRef<HTMLDivElement, PhotoGridProps>(function PhotoGrid(
  {
    photos,
    title,
    zoomLevels = defaults,
    defaultColumns = 3,
    onColumnsChange,
    defaultFavorites = [],
    onFavoriteChange,
    onViewerChange,
    className,
    ...props
  },
  ref,
) {
  const levels = React.useMemo(() => {
    const valid = [...new Set(zoomLevels.filter((n) => Number.isInteger(n) && n > 0))];
    return valid.length ? valid.sort((a, b) => b - a) : defaults;
  }, [zoomLevels]);
  const [columns, setColumns] = React.useState(defaultColumns);
  const count = levels.reduce((best, n) => (Math.abs(n - columns) < Math.abs(best - columns) ? n : best));
  const [favorites, setFavorites] = React.useState(() => new Set(defaultFavorites));
  const [index, setIndex] = React.useState(0);
  const [open, setOpen] = React.useState(false);
  const current = clamp(index, photos.length - 1);
  const photo = photos[current];
  const grid = React.useRef<HTMLDivElement>(null);
  const cells = React.useRef<(HTMLButtonElement | null)[]>([]);
  const back = React.useRef<HTMLButtonElement>(null);
  const anchor = React.useRef<{ index: number; offset: number } | null>(null);
  const scale = useMotionValue(1);
  const reduced = useReducedMotion();
  const spring = reduced ? { duration: 0 } : motionTokens.spring.morph;
  const uid = React.useId();
  const favoriteCount = photos.filter((p) => favorites.has(p.id)).length;

  function zoom(next: number, x?: number, y?: number) {
    if (!next || next === count) return;
    let target = current;
    const visibleGrid = grid.current;
    if (
      x === undefined &&
      visibleGrid &&
      visibleGrid.scrollTop > 0 &&
      !visibleGrid.contains(document.activeElement)
    ) {
      const rect = visibleGrid.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }
    if (x !== undefined && y !== undefined) {
      const cell = document.elementFromPoint?.(x, y)?.closest<HTMLElement>("[data-photo]");
      if (cell && grid.current?.contains(cell)) target = Number(cell.dataset.photo);
    }
    const box = cells.current[target]?.getBoundingClientRect();
    if (box && (x !== undefined || visibleGrid?.contains(document.activeElement))) {
      anchor.current = { index: target, offset: box.top + box.height / 2 };
    }
    setColumns(next);
    onColumnsChange?.(next);
  }
  React.useLayoutEffect(() => {
    const saved = anchor.current;
    if (!saved || !grid.current) return;
    const cell = cells.current[saved.index];
    if (cell) {
      const root = grid.current;
      const row = cell.parentElement;
      const top = row?.offsetParent === root ? row.offsetTop : cell.offsetTop;
      root.scrollTop = top + cell.offsetHeight / 2 - (saved.offset - root.getBoundingClientRect().top);
    }
    anchor.current = null;
  }, [count]);

  const stepZoom = React.useEffectEvent((step: number, x: number, y: number) => {
    zoom(levels[levels.indexOf(count) + step], x, y);
  });
  React.useEffect(() => {
    const node = grid.current;
    if (!node) return;
    let pinch: { distance: number; x: number; y: number } | null = null;
    let sum = 0;
    let last = 0;
    function wheel(e: WheelEvent) {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      if (e.timeStamp - last > 180) sum = 0;
      sum -= e.deltaY;
      if (Math.abs(sum) >= 32) {
        stepZoom(Math.sign(sum), e.clientX, e.clientY);
        sum = 0;
      }
      last = e.timeStamp;
    }
    function touch(e: TouchEvent) {
      if (e.touches.length !== 2 || !node) return;
      e.preventDefault();
      const [a, b] = Array.from(e.touches);
      const distance = Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY));
      if (!pinch) {
        const x = (a.clientX + b.clientX) / 2;
        const y = (a.clientY + b.clientY) / 2;
        pinch = { x, y, distance };
        const bounds = node.getBoundingClientRect();
        node.style.transformOrigin = `${x - bounds.x}px ${y - bounds.y}px`;
      }
      const ratio = distance / pinch.distance;
      if (!reduced) scale.set(Math.min(1.24, Math.max(0.8, ratio)));
      if (ratio > 1.24 || ratio < 0.8) {
        stepZoom(ratio > 1 ? 1 : -1, pinch.x, pinch.y);
        pinch.distance = distance;
        scale.set(1);
      }
    }
    function end() {
      pinch = null;
      scale.set(1);
    }
    const controller = new AbortController();
    const { signal } = controller;
    node.addEventListener("wheel", wheel, { signal, passive: false });
    node.addEventListener("touchstart", touch, { signal, passive: false });
    node.addEventListener("touchmove", touch, { signal, passive: false });
    node.addEventListener("touchend", end, { signal });
    node.addEventListener("touchcancel", end, { signal });
    return () => controller.abort();
  }, [scale, reduced]);

  function view(next: number) {
    setIndex(next);
    setOpen(true);
    onViewerChange?.(photos[next].id);
  }
  function close() {
    setOpen(false);
    onViewerChange?.(null);
  }
  const wasOpen = React.useRef(false);
  React.useLayoutEffect(() => {
    if (open && !photo) close();
    else if (open) back.current?.focus({ preventScroll: true });
    else if (wasOpen.current) cells.current[current]?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open, Boolean(photo)]);
  React.useLayoutEffect(() => {
    if (!open || !grid.current) return;
    const cell = cells.current[current];
    if (!cell) return;
    const root = grid.current;
    if (
      cell.offsetTop < root.scrollTop + 60 ||
      cell.offsetTop + cell.offsetHeight > root.scrollTop + root.clientHeight
    ) {
      root.scrollTop = cell.offsetTop - (root.clientHeight - cell.offsetHeight) / 2;
    }
  }, [current, open]);

  function navigate(e: React.KeyboardEvent, i: number) {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    if (open && e.key === "Tab") {
      const group = e.currentTarget as HTMLElement;
      const last = group.querySelector<HTMLElement>('[role="slider"]');
      if (e.shiftKey && e.target === back.current) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && e.target === last) {
        e.preventDefault();
        back.current?.focus();
      }
      return;
    }
    if (open && e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (!open && ["+", "=", "-"].includes(e.key)) {
      e.preventDefault();
      zoom(levels[levels.indexOf(count) + (e.key === "-" ? -1 : 1)]);
      return;
    }
    const targets: Record<string, number> = {
      ArrowLeft: i - 1,
      ArrowRight: i + 1,
      Home: 0,
      End: photos.length - 1,
      ArrowDown: i + (open ? 1 : count),
      ArrowUp: i - (open ? 1 : count),
      PageDown: i + count * 3,
      PageUp: i - count * 3,
    };
    if (!(e.key in targets)) return;
    e.preventDefault();
    const next = clamp(targets[e.key], photos.length - 1);
    setIndex(next);
    if (!open) cells.current[next]?.focus();
  }
  function favorite() {
    const next = new Set(favorites);
    if (!next.delete(photo.id)) next.add(photo.id);
    setFavorites(next);
    onFavoriteChange?.(photo.id, next.has(photo.id));
  }
  const scrub = React.useRef({ x: 0, start: 0, moved: false });
  return (
    <div {...props} ref={ref} className={cx(styles.root, className)}>
      <div className={styles.header} inert={open}>
        <div className={styles.title}>
          <strong>{title}</strong>
          <span>
            {photos.length} {photos.length === 1 ? "photo" : "photos"}{" "}
            <Heart size={13} aria-label="Favorites" fill="currentColor" />
            <AnimatedCounter value={favoriteCount} />
          </span>
        </div>
        <div className={styles.levels} role="group" aria-label="Grid density">
          {levels.map((n) => (
            <button
              type="button"
              key={n}
              aria-label={`${n} photos per row`}
              aria-pressed={count === n}
              onClick={() => zoom(n)}
            >
              {count === n && (
                <motion.span className={styles.active} layoutId={`${uid}-level`} transition={spring} />
              )}
              <span
                className={styles.icon}
                style={{ gridTemplateColumns: `repeat(${Math.min(n, 6)}, 1fr)` }}
                aria-hidden="true"
              >
                {Array.from({ length: Math.min(n, 6) ** 2 }, (_, j) => (
                  <i key={j} />
                ))}
              </span>
            </button>
          ))}
        </div>
      </div>
      <motion.div className={styles.scroller} ref={grid} inert={open} layoutScroll style={{ scale }}>
        <ul
          aria-label={title}
          className={styles.list}
          style={{ gridTemplateColumns: `repeat(${count}, 1fr)` }}
        >
          {photos.map((item, i) => (
            <motion.li layout={!reduced && !open} transition={spring} key={item.id}>
              <button
                type="button"
                ref={(el) => {
                  cells.current[i] = el;
                }}
                data-photo={i}
                aria-label={item.alt + (favorites.has(item.id) ? ", favorite" : "")}
                tabIndex={i === current ? 0 : -1}
                onFocus={() => setIndex(i)}
                onKeyDown={(e) => navigate(e, i)}
                onClick={() => view(i)}
              >
                <motion.span
                  className={styles.picture}
                  layoutId={reduced ? undefined : uid + item.id}
                  transition={spring}
                >
                  <Picture photo={item} />
                </motion.span>
                {favorites.has(item.id) && (
                  <Heart className={styles.heart} aria-hidden="true" size={15} fill="currentColor" />
                )}
              </button>
            </motion.li>
          ))}
        </ul>
        {!photos.length && <p>No photos</p>}
      </motion.div>
      <AnimatePresence>
        {open && photo && (
          <motion.div
            role="dialog"
            aria-label={`${title} viewer`}
            className={styles.viewer}
            onKeyDown={(e) => navigate(e, current)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: motionTokens.duration.fast }}
          >
            <div className={styles.bar}>
              <button type="button" ref={back} aria-label="Back to all photos" onClick={close}>
                <ArrowLeft />
              </button>
              <div className={styles.title} aria-live="polite">
                <strong>{photo.title}</strong>
                <span>
                  {photo.detail && `${photo.detail} · `}
                  {current + 1} of {photos.length}
                </span>
              </div>
              <button
                type="button"
                aria-label="Favorite"
                aria-pressed={favorites.has(photo.id)}
                onClick={favorite}
              >
                <motion.span
                  key={String(favorites.has(photo.id))}
                  initial={{ scale: reduced ? 1 : 0.65 }}
                  animate={{ scale: 1 }}
                  transition={spring}
                >
                  <Heart fill={favorites.has(photo.id) ? "currentColor" : "none"} />
                </motion.span>
              </button>
            </div>
            <div className={styles.stage}>
              <button
                type="button"
                disabled={!current}
                aria-label="Previous photo"
                onClick={() => setIndex(current - 1)}
              >
                <ChevronLeft />
              </button>
              <motion.div
                key={photo.id}
                className={styles.full}
                layoutId={reduced ? undefined : uid + photo.id}
                transition={spring}
                style={{
                  aspectRatio: Math.max(1, photo.width) / Math.max(1, photo.height),
                  width: `min(100cqw, ${(100 * Math.max(1, photo.width)) / Math.max(1, photo.height)}cqh)`,
                }}
                drag
                dragSnapToOrigin
                dragMomentum={false}
                dragElastic={0.65}
                dragConstraints={{ top: 0, left: 0, right: 0, bottom: 0 }}
                onDragEnd={(_, { offset, velocity }) => {
                  if (offset.y > 60 && offset.y > Math.abs(offset.x)) close();
                  else if (Math.abs(offset.x) > 40 || Math.abs(velocity.x) > 420)
                    setIndex(clamp(current - Math.sign(offset.x), photos.length - 1));
                }}
              >
                <Picture photo={photo} eager />
              </motion.div>
              <button
                type="button"
                disabled={current === photos.length - 1}
                aria-label="Next photo"
                onClick={() => setIndex(current + 1)}
              >
                <ChevronRight />
              </button>
            </div>
            <div
              className={styles.strip}
              role="slider"
              aria-label="Photos"
              tabIndex={0}
              aria-valuemin={1}
              aria-valuemax={photos.length}
              aria-valuenow={current + 1}
              aria-valuetext={photo.title}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                scrub.current = { x: e.clientX, start: current, moved: false };
              }}
              onPointerMove={(e) => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                const delta = scrub.current.x - e.clientX;
                if (Math.abs(delta) > 4) scrub.current.moved = true;
                setIndex(clamp(scrub.current.start + Math.round(delta / 24), photos.length - 1));
              }}
              onPointerUp={(e) => {
                if (scrub.current.moved) return;
                const thumb = document
                  .elementFromPoint?.(e.clientX, e.clientY)
                  ?.closest<HTMLElement>("[data-thumb]");
                if (thumb && e.currentTarget.contains(thumb)) setIndex(Number(thumb.dataset.thumb));
              }}
            >
              <motion.div animate={{ x: -current * 24 }} transition={spring}>
                {photos.map((item, i) => (
                  <span key={item.id} data-thumb={i} data-current={i === current || undefined}>
                    <Picture photo={item} />
                  </span>
                ))}
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
