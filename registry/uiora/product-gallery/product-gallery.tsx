"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, Expand, ImageOff, X } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./product-gallery.module.css";

export interface ProductGalleryImage {
  src: string;
  alt: string;
  srcSet?: string;
}
export interface ProductGalleryColor {
  value: string;
  label: string;
  swatch: string;
  images: ProductGalleryImage[];
  soldOut?: boolean;
}
export interface ProductGallerySize {
  value: string;
  label: string;
  soldOut?: boolean | string[];
}
export interface ProductGalleryProps {
  colors: ProductGalleryColor[];
  sizes?: ProductGallerySize[];
  color?: string;
  defaultColor?: string;
  onColorChange?: (color: string) => void;
  size?: string | null;
  defaultSize?: string | null;
  onSizeChange?: (size: string | null) => void;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  zoom?: number;
  magnifier?: boolean;
  aspectRatio?: number;
  label?: string;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export function isSoldOut(size: ProductGallerySize, color: string) {
  return Array.isArray(size.soldOut) ? size.soldOut.includes(color) : Boolean(size.soldOut);
}

function rove(event: React.KeyboardEvent<HTMLDivElement>) {
  const keys = ["Home", "End", "ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"];
  if (!keys.includes(event.key)) return;
  event.preventDefault();
  const buttons = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not([aria-disabled="true"])'),
  );
  const index = buttons.indexOf(event.target as HTMLButtonElement);
  const step = ["ArrowLeft", "ArrowUp"].includes(event.key) ? -1 : 1;
  let next = (index + step + buttons.length) % buttons.length;
  if (event.key === "Home") next = 0;
  if (event.key === "End") next = buttons.length - 1;
  buttons[next]?.focus();
  buttons[next]?.click();
}

function Image({ image, eager }: { image: ProductGalleryImage; eager: boolean }) {
  const [broken, setBroken] = React.useState(false);
  if (broken) return <ImageOff aria-label="Image unavailable" />;
  return (
    <img
      alt=""
      src={image.src}
      srcSet={image.srcSet}
      draggable={false}
      decoding="async"
      loading={eager ? "eager" : "lazy"}
      onError={() => setBroken(true)}
    />
  );
}

type StageProps = {
  images: ProductGalleryImage[];
  index: number;
  fullscreen?: boolean;
  zoomed?: boolean;
  zoom: number;
  magnifier?: boolean;
  layoutId: string;
  action: () => void;
  select: (index: number) => void;
};

function Stage({ images, index, fullscreen, zoomed, zoom, magnifier, layoutId, action, select }: StageProps) {
  const reduce = useReducedMotion();
  const image = images[index];
  const [lens, setLens] = React.useState(false);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const x = useSpring(0, motionTokens.spring.responsive);
  const y = useSpring(0, motionTokens.spring.responsive);
  const lensX = useTransform(reduce ? px : x, (value) => -value * zoom);
  const lensY = useTransform(reduce ? py : y, (value) => -value * zoom);
  const drag = React.useRef<{ id: number; x: number; y: number; at: number; moved: boolean } | null>(null);
  const position = useMotionValue(0);
  const [width, setWidth] = React.useState(0);
  const stage = React.useRef<HTMLButtonElement>(null);
  const spring = reduce ? { duration: 0 } : motionTokens.spring.smooth;
  React.useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const previousWidth = React.useRef(0);
  React.useLayoutEffect(() => {
    if (previousWidth.current !== width) position.jump(-index * width);
    else animate(position, -index * width, spring);
    previousWidth.current = width;
  }, [index, width]);
  function point(e: React.PointerEvent<HTMLButtonElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const left = Math.max(0, Math.min(box.width, e.clientX - box.x));
    const top = Math.max(0, Math.min(box.height, e.clientY - box.y));
    px.set(left);
    py.set(top);
    if (!lens) {
      x.jump(left);
      y.jump(top);
    } else {
      x.set(left);
      y.set(top);
    }
    e.currentTarget.style.setProperty(
      "--origin",
      `${(left / box.width) * 100}% ${(top / box.height) * 100}%`,
    );
  }
  return (
    <motion.button
      type="button"
      className={styles.stage}
      ref={stage}
      data-zoomed={zoomed || undefined}
      layoutId={reduce ? undefined : layoutId}
      transition={spring}
      aria-label={`${image.alt}. Photo ${index + 1} of ${images.length}${fullscreen ? (zoomed ? ". Zoom out" : ". Zoom in") : ". Open fullscreen"}`}
      onClick={(e) => {
        if (e.detail && drag.current?.moved) {
          drag.current = null;
          return;
        }
        if (!e.detail) e.currentTarget.style.setProperty("--origin", "center");
        setLens(false);
        action();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          e.stopPropagation();
          select(index + (e.key === "ArrowRight" ? 1 : -1));
        }
      }}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        point(e);
        setLens(false);
        position.stop();
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        point(e);
        const start = drag.current;
        if (!start || !e.currentTarget.hasPointerCapture(e.pointerId)) {
          setLens(Boolean(magnifier && e.pointerType === "mouse"));
          return;
        }
        const dx = e.clientX - start.x;
        if (Math.hypot(dx, e.clientY - start.y) > 5) start.moved = true;
        if (zoomed) return;
        const edge = (index === 0 && dx > 0) || (index === images.length - 1 && dx < 0);
        position.set(-index * width + (edge ? dx * 0.22 : dx));
      }}
      onPointerLeave={() => setLens(false)}
      onPointerCancel={() => {
        animate(position, -index * width, spring);
        drag.current = null;
      }}
      onPointerUp={(e) => {
        const start = drag.current;
        if (!start || start.id !== e.pointerId || zoomed) return;
        const dx = e.clientX - start.x;
        if (
          Math.abs(dx) > Math.min(width * 0.22, 70) ||
          (Math.abs(dx) > 10 && Math.abs(dx) / (e.timeStamp - start.at) > 0.42)
        ) {
          select(index - Math.sign(dx));
        }
        animate(position, -index * width, spring);
      }}
    >
      <motion.span className={styles.track} style={{ x: position }}>
        {images.map((img, i) => (
          <span className={styles.frame} key={i}>
            <AnimatePresence initial={false}>
              <motion.span
                key={img.src}
                className={styles.photo}
                initial={{ opacity: 0, filter: reduce ? "none" : "blur(4px)" }}
                animate={{ opacity: 1, filter: "blur(0px)", scale: zoomed ? zoom : 1 }}
                exit={{ opacity: 0 }}
                transition={{ ...spring, opacity: { duration: motionTokens.duration.standard } }}
              >
                <Image image={img} eager={index === i} />
              </motion.span>
            </AnimatePresence>
          </span>
        ))}
      </motion.span>
      {lens && (
        <motion.span className={styles.lens} style={{ left: reduce ? px : x, top: reduce ? py : y }}>
          <motion.span style={{ width: width * zoom, x: lensX, y: lensY, aspectRatio: "var(--ratio)" }}>
            <img src={image.src} srcSet={image.srcSet} alt="" />
          </motion.span>
        </motion.span>
      )}
      {!fullscreen && (
        <>
          <Expand className={styles.expand} size={18} aria-hidden="true" />
          <span className={styles.dots}>
            {images.map((img, i) => (
              <i key={img.src} data-active={index === i} />
            ))}
          </span>
        </>
      )}
    </motion.button>
  );
}

export const ProductGallery = React.forwardRef<HTMLDivElement, ProductGalleryProps>(function ProductGallery(
  {
    colors,
    sizes = [],
    color,
    defaultColor,
    onColorChange,
    size,
    defaultSize = null,
    onSizeChange,
    index,
    defaultIndex = 0,
    onIndexChange,
    zoom = 2.4,
    magnifier = true,
    aspectRatio = 4 / 5,
    label = "Product photos",
    header,
    footer,
    className,
  },
  ref,
) {
  const [localColor, setColor] = React.useState(defaultColor);
  const [localSize, setSize] = React.useState(defaultSize);
  const [localIndex, setIndex] = React.useState(defaultIndex);
  const [open, setOpen] = React.useState(false);
  const [zoomed, setZoomed] = React.useState(false);
  const current =
    colors.find((c) => c.value === (color ?? localColor)) ?? colors.find((c) => !c.soldOut) ?? colors[0];
  const images = current?.images ?? [];
  const selected = Math.max(0, Math.min(Math.trunc(index ?? localIndex) || 0, images.length - 1));
  const chosenSize = size === undefined ? localSize : size;
  const available = sizes.filter((s) => !current?.soldOut && !isSoldOut(s, current?.value));
  const fit = available.find((s) => s.value === chosenSize);
  const uid = React.useId();
  const reduce = useReducedMotion();
  const spring = reduce ? { duration: 0 } : motionTokens.spring.morph;
  const main = React.useRef<HTMLDivElement>(null);
  const lastUnavailable = React.useRef<string | null>(null);
  React.useLayoutEffect(() => {
    const thumb = main.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    const rail = thumb?.parentElement;
    if (!thumb || !rail) return;
    const outer = rail.getBoundingClientRect();
    const inner = thumb.getBoundingClientRect();
    const dx = Math.min(0, inner.left - outer.left - 4) + Math.max(0, inner.right - outer.right + 4);
    const dy = Math.min(0, inner.top - outer.top - 4) + Math.max(0, inner.bottom - outer.bottom + 4);
    if (dx || dy) rail.scrollBy?.({ left: dx, top: dy, behavior: reduce ? "instant" : "smooth" });
  }, [selected, current?.value, reduce]);
  React.useEffect(() => {
    if (!images.length) {
      setOpen(false);
      setZoomed(false);
    }
    if (fit || chosenSize === null) {
      lastUnavailable.current = null;
    } else if (lastUnavailable.current !== chosenSize) {
      lastUnavailable.current = chosenSize;
      chooseSize(null);
    }
  }, [images.length, chosenSize, fit]);
  function chooseSize(value: string | null) {
    if (size === undefined) setSize(value);
    onSizeChange?.(value);
  }
  function select(next: number) {
    if (next < 0 || next >= images.length || next === selected) return;
    setZoomed(false);
    if (index === undefined) setIndex(next);
    onIndexChange?.(next);
  }
  function changeColor(option: ProductGalleryColor) {
    if (option.soldOut || option === current) return;
    if (color === undefined) setColor(option.value);
    onColorChange?.(option.value);
    if (fit && isSoldOut(fit, option.value)) {
      lastUnavailable.current = fit.value;
      chooseSize(null);
    }
    select(0);
  }
  const ratio = { "--ratio": Math.max(0.1, aspectRatio) } as React.CSSProperties;
  const stageProps = { images, index: selected, zoom: Math.max(1, zoom), select, layoutId: `${uid}-image` };
  return (
    <div ref={ref} className={cx(styles.root, className)} role="group" aria-label={label} style={ratio}>
      <div className={styles.layout}>
        {images.length ? (
          <div ref={main} className={styles.media}>
            <Dialog.Root
              open={open}
              onOpenChange={(next) => {
                setOpen(next);
                setZoomed(false);
              }}
            >
              <Stage {...stageProps} action={() => setOpen(true)} magnifier={magnifier} />
              <Dialog.Portal>
                <Dialog.Overlay asChild>
                  <motion.div
                    className={styles.veil}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: motionTokens.duration.fast }}
                  />
                </Dialog.Overlay>
                <Dialog.Content
                  asChild
                  aria-describedby={undefined}
                  onCloseAutoFocus={(e) => {
                    e.preventDefault();
                    main.current?.querySelector("button")?.focus({ preventScroll: true });
                  }}
                  onEscapeKeyDown={(e) => {
                    if (zoomed) {
                      e.preventDefault();
                      setZoomed(false);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                      e.preventDefault();
                      select(selected + (e.key === "ArrowRight" ? 1 : -1));
                    }
                  }}
                >
                  <motion.div className={styles.viewer} style={ratio}>
                    <Dialog.Title className={styles.hidden}>{label}</Dialog.Title>
                    <div className={styles.top}>
                      <span aria-live="polite">
                        {selected + 1} / {images.length}
                      </span>
                      <span>{zoomed ? "Click to zoom out" : "Click the photo to zoom"}</span>
                      <Dialog.Close aria-label="Close">
                        <X size={16} />
                      </Dialog.Close>
                    </div>
                    <div className={styles.center}>
                      <Stage {...stageProps} fullscreen zoomed={zoomed} action={() => setZoomed(!zoomed)} />
                    </div>
                    <div className={styles.bottom}>
                      <button
                        type="button"
                        aria-label="Previous photo"
                        disabled={!selected}
                        onClick={() => select(selected - 1)}
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <span className={styles.dots}>
                        {images.map((img, i) => (
                          <i key={img.src} data-active={i === selected} />
                        ))}
                      </span>
                      <button
                        type="button"
                        aria-label="Next photo"
                        disabled={selected === images.length - 1}
                        onClick={() => select(selected + 1)}
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </motion.div>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
            {images.length > 1 && (
              <div className={styles.rail} role="tablist" aria-label="Photos" onKeyDown={rove}>
                {images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    role="tab"
                    aria-selected={selected === i}
                    tabIndex={i === selected ? 0 : -1}
                    aria-label={`Photo ${i + 1}: ${img.alt}`}
                    onClick={() => select(i)}
                  >
                    <Image image={img} key={img.src} eager={false} />
                    {selected === i && (
                      <motion.span layoutId={`${uid}-thumb`} className={styles.ring} transition={spring} />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className={styles.empty}>No photos available</div>
        )}
        <div className={styles.details}>
          {header}
          {current && (
            <div>
              <p>
                Color <strong>{current.label}</strong>
              </p>
              <div className={styles.options} role="radiogroup" aria-label="Color" onKeyDown={rove}>
                {colors.map((c) => (
                  <button
                    key={c.value}
                    className={styles.swatch}
                    type="button"
                    role="radio"
                    aria-label={c.soldOut ? `${c.label}, sold out` : c.label}
                    style={{ backgroundColor: c.swatch }}
                    aria-disabled={c.soldOut}
                    aria-checked={current === c}
                    tabIndex={
                      (current.soldOut ? colors.find((option) => !option.soldOut) : current) === c ? 0 : -1
                    }
                    onClick={() => changeColor(c)}
                  >
                    {current === c && (
                      <motion.span layoutId={`${uid}-color`} className={styles.ring} transition={spring} />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
          {sizes.length > 0 && current && (
            <div>
              <p>
                Size <strong>{fit?.label ?? "Select a size"}</strong>
              </p>
              <div
                className={cx(styles.options, styles.sizes)}
                role="radiogroup"
                aria-label="Size"
                onKeyDown={rove}
              >
                {sizes.map((s) => {
                  const sold = !available.includes(s);
                  return (
                    <button
                      type="button"
                      key={s.value}
                      role="radio"
                      tabIndex={(fit ?? available[0]) === s ? 0 : -1}
                      aria-disabled={sold}
                      aria-label={sold ? `${s.label}, sold out` : undefined}
                      aria-checked={fit === s}
                      onClick={() => {
                        if (!sold) chooseSize(s.value);
                      }}
                    >
                      {fit === s && (
                        <motion.span
                          className={styles.selected}
                          layoutId={`${uid}-size`}
                          transition={spring}
                        />
                      )}
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {footer}
        </div>
      </div>
    </div>
  );
});
