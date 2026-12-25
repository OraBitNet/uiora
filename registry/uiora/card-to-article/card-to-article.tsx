"use client";

import * as React from "react";
import { useEffect, useId, useImperativeHandle, useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties, ReactNode, Ref } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, X } from "lucide-react";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./card-to-article.module.css";

export interface ArticleItem {
  id: string;
  title: string;
  excerpt?: string;
  image?: string;
  imageAlt?: string;
  meta?: string;
  category?: string;
  readTime?: string;
  body?: ReactNode;
}

/**
 * A grid of story cards where a card itself becomes a full article. The card's frame and radius spring into the
 * sheet while its hero grows as one piece; the article body then rises behind the image and the close control
 * arrives last. Closing measures the original slot and lands flush in it again.
 * Use it for journals, case studies, and changelogs with strong imagery. For long-lived pages with their own URL,
 * a normal link is the better choice.
 */
export interface CardToArticleProps {
  items: ArticleItem[];
  /** Id of the open article. Leave it out for uncontrolled use. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string | null) => void;
  /** Ratio of the card and article hero. Keep source images at the same ratio for a pure scale. */
  aspectRatio?: number;
  /** Accessible name of the close button. */
  closeLabel?: string;
  className?: string;
}

const subscribe = () => () => {};

function useHydratedReducedMotion() {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  return !!useReducedMotion() && hydrated;
}

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

export const CardToArticle = React.forwardRef<HTMLDivElement, CardToArticleProps>(function CardToArticle(
  { items, value, defaultValue = null, onValueChange, aspectRatio = 1.33, closeLabel = "Close", className }: CardToArticleProps,
  ref: Ref<HTMLDivElement>,
) {
  const reduced = useHydratedReducedMotion();
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  const [ownValue, setOwnValue] = useState<string | null>(defaultValue);
  const openId = value !== undefined ? value : ownValue;
  const openIndex = openId === null ? -1 : items.findIndex((item) => item.id === openId);
  const openItem = openIndex >= 0 ? items[openIndex] : null;
  const openRef = useRef(openItem);
  openRef.current = openItem;
  const triggerRefs = useRef(new Map<string, HTMLButtonElement>());
  const returnFocus = useRef<string | null>(null);
  const slotHeights = useRef(new Map<string, number>());
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const progressFrame = useRef<number | null>(null);

  const open = (item: ArticleItem) => {
    const trigger = triggerRefs.current.get(item.id);
    const slot = trigger?.parentElement;
    if (slot) slotHeights.current.set(item.id, slot.getBoundingClientRect().height);
    returnFocus.current = item.id;
    if (value === undefined) setOwnValue(item.id);
    onValueChange?.(item.id);
  };

  const close = () => {
    if (!openId) return;
    returnFocus.current = openId;
    if (value === undefined) setOwnValue(null);
    onValueChange?.(null);
  };

  // The page behind a modal article must not scroll; reserving the scrollbar keeps the grid still when it locks.
  useEffect(() => {
    if (!openItem) return;
    const body = document.body;
    const previousOverflow = body.style.overflow;
    const previousPadding = body.style.paddingRight;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPadding;
    };
  }, [openItem]);

  // Focus enters the sheet, stays inside while it is open, and lands back on the exact card when it closes.
  useEffect(() => {
    if (!openItem) {
      const id = returnFocus.current;
      if (!id) return;
      returnFocus.current = null;
      const frame = requestAnimationFrame(() => triggerRefs.current.get(id)?.focus({ preventScroll: true }));
      return () => cancelAnimationFrame(frame);
    }
    const sheet = sheetRef.current;
    if (!sheet) return;
    const frame = requestAnimationFrame(() => closeRef.current?.focus({ preventScroll: true }));
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(sheet.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!focusable.length) {
        event.preventDefault();
        sheet.focus({ preventScroll: true });
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || active === sheet) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as Node | null;
      if (target && sheet.contains(target)) return;
      closeRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [openItem]);

  useEffect(() => () => {
    if (progressFrame.current !== null) cancelAnimationFrame(progressFrame.current);
  }, []);

  const updateProgress = () => {
    const node = scrollerRef.current;
    if (!node) return;
    if (progressFrame.current !== null) return;
    progressFrame.current = requestAnimationFrame(() => {
      progressFrame.current = null;
      const max = node.scrollHeight - node.clientHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, node.scrollTop / max)) : 0);
    });
  };

  const layoutTransition = reduced ? { duration: 0 } : motionTokens.spring.morph;
  const rootStyle = { "--cta-ratio": aspectRatio } as CSSProperties;

  return (
    <div ref={rootRef} className={[styles.root, className].filter(Boolean).join(" ")} style={rootStyle}>
      {items.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyMark} aria-hidden="true"><ArrowUpRight size={18} strokeWidth={1.6} /></span>
          <p className={styles.emptyTitle}>No stories yet</p>
          <p className={styles.emptyHint}>Add a first article and its card will appear here.</p>
        </div>
      ) : (
        <ul className={styles.grid} inert={openItem ? true : undefined} aria-hidden={openItem ? true : undefined}>
          {items.map((item) => {
            const isOpen = openId === item.id;
            const locked = isOpen ? slotHeights.current.get(item.id) : undefined;
            return (
              <li className={styles.slot} key={item.id} style={locked ? { height: locked } : undefined}>
                {openId !== item.id && (
                  <button
                    ref={(node) => {
                      if (node) triggerRefs.current.set(item.id, node);
                      else triggerRefs.current.delete(item.id);
                    }}
                    type="button"
                    className={styles.cardButton}
                    aria-haspopup="dialog"
                    aria-expanded={false}
                    aria-label={item.title}
                    onClick={() => open(item)}
                  >
                    <motion.div
                      layoutId={`article-${item.id}`}
                      layout
                      transition={layoutTransition}
                      className={styles.surface}
                      data-view="card"
                    >
                      <motion.div layout className={styles.hero}>
                        {item.image ? (
                          <img className={styles.image} src={item.image} alt={item.imageAlt ?? ""} draggable={false} />
                        ) : (
                          <span className={styles.imageFallback} aria-hidden="true">{item.title.slice(0, 1)}</span>
                        )}
                        <span className={styles.heroScrim} aria-hidden="true" />
                        {(item.category || item.meta) && <span className={styles.cardTag}>{item.category ?? item.meta}</span>}
                        <span className={styles.cardOverlay}>
                          <span className={styles.cardTitle}>{item.title}</span>
                          {(item.readTime || item.meta) && <span className={styles.cardMeta}>{item.readTime ?? item.meta}</span>}
                        </span>
                      </motion.div>
                    </motion.div>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {openItem && (
          <motion.div
            key="article-layer"
            className={styles.layer}
            initial={reduced ? { opacity: 0 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: reduced ? motionTokens.duration.instant : motionTokens.duration.fast }}
          >
            <button type="button" className={styles.backdrop} aria-label={closeLabel} tabIndex={-1} onClick={close} />
            <motion.div
              ref={sheetRef}
              layoutId={`article-${openItem.id}`}
              layout
              transition={layoutTransition}
              className={styles.sheet}
              data-open=""
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${uid}-title`}
              tabIndex={-1}
              initial={false}
            >
              <div className={styles.scroller} ref={scrollerRef} onScroll={updateProgress}>
                <motion.div layout className={styles.sheetHero}>
                  {openItem.image ? (
                    <img className={styles.image} src={openItem.image} alt={openItem.imageAlt ?? ""} draggable={false} />
                  ) : (
                    <span className={styles.imageFallback} aria-hidden="true">{openItem.title.slice(0, 1)}</span>
                  )}
                  <span className={styles.heroScrim} aria-hidden="true" />
                </motion.div>
                <motion.div
                  className={styles.article}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={reduced
                    ? { duration: motionTokens.duration.instant }
                    : { duration: motionTokens.duration.considered, ease: [...motionTokens.ease.enter], delay: motionTokens.duration.fast }}
                >
                  {openItem.meta && <span className={styles.articleMeta}>{openItem.meta}</span>}
                  <h2 id={`${uid}-title`} className={styles.articleTitle}>{openItem.title}</h2>
                  {openItem.excerpt && <p className={styles.lead}>{openItem.excerpt}</p>}
                  <div className={styles.body}>
                    {openItem.body ?? <p>{openItem.excerpt ?? "This story is still being written."}</p>}
                  </div>
                </motion.div>
              </div>
              <span className={styles.progress} aria-hidden="true" style={{ transform: `scaleX(${progress})` }} />
              <motion.button
                ref={closeRef}
                type="button"
                className={styles.close}
                aria-label={closeLabel}
                onClick={close}
                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={reduced
                  ? { duration: motionTokens.duration.instant }
                  : { ...motionTokens.spring.snappy, delay: motionTokens.duration.considered }}
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </motion.button>
            </motion.div>
          </motion.div>
      )}
    </div>
  );
});

export default CardToArticle;
