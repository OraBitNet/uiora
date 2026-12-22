"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { cx } from "../../lib/cx";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./selection-toolbar.module.css";

export interface SelectionAction {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  destructive?: boolean;
}

export interface SelectionToolbarProps {
  /** Number of selected items. The bar mounts above 0 and leaves at 0. */
  count: number;
  /** Bulk actions rendered after the count. Keep labels unique. */
  actions: SelectionAction[];
  /** Called by the clear button. Reset your selection here. */
  onClear: () => void;
  /** Singular noun; an s is added when count is not 1. */
  noun?: string;
  className?: string;
}

export function SelectionToolbar({
  count,
  actions,
  onClear,
  noun = "item",
  className,
}: SelectionToolbarProps) {
  const reduce = useReducedMotion() ?? false;
  const previousCount = useRef(count);
  const [direction, setDirection] = useState(1);
  const countRowRef = useRef<HTMLSpanElement>(null);
  const [slotWidth, setSlotWidth] = useState<number | null>(null);
  const plural = count !== 1;

  useEffect(() => {
    setDirection(count >= previousCount.current ? 1 : -1);
    previousCount.current = count;
  }, [count]);

  const measureCount = useCallback(() => {
    const row = countRowRef.current;
    if (!row) return;
    setSlotWidth(Number(row.getBoundingClientRect().width.toFixed(3)));
  }, []);

  useLayoutEffect(() => {
    measureCount();
    const row = countRowRef.current;
    if (!row || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measureCount);
    observer.observe(row);
    return () => observer.disconnect();
  }, [measureCount, count, noun]);

  return (
    <AnimatePresence>
      {count > 0 ? (
        <motion.div
          className={cx(styles.bar, className)}
          role="toolbar"
          aria-label="Selection actions"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.96 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={
            reduce
              ? { opacity: 0 }
              : {
                  opacity: 0,
                  y: 16,
                  scale: 0.97,
                  transition: { duration: motionTokens.duration.exit, ease: motionTokens.ease.exit },
                }
          }
          transition={reduce ? { duration: 0.12 } : motionTokens.spring.gentle}
        >
          <span className={styles.count}>
            <motion.span
              className={styles.countSlot}
              aria-hidden="true"
              style={{ width: reduce || slotWidth === null ? "auto" : slotWidth }}
              animate={reduce || slotWidth === null ? undefined : { width: slotWidth }}
              transition={reduce ? { duration: 0 } : motionTokens.spring.morph}
            >
              <span ref={countRowRef} className={styles.countRow}>
                <span className={styles.countNumber}>
                  <AnimatePresence initial={false} mode="popLayout" custom={direction}>
                    <motion.span
                      className={styles.digits}
                      key={count}
                      custom={direction}
                      initial={
                        reduce
                          ? { opacity: 0 }
                          : { y: `${direction * 0.8}em`, opacity: 0, filter: "blur(4px)" }
                      }
                      animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                      exit={
                        reduce
                          ? { opacity: 0 }
                          : { y: `${direction * -0.8}em`, opacity: 0, filter: "blur(4px)" }
                      }
                      transition={reduce ? { duration: 0 } : motionTokens.spring.snappy}
                    >
                      {count}
                    </motion.span>
                  </AnimatePresence>
                </span>
                <span className={styles.words}>
                  {" "}
                  {noun}
                  <motion.span
                    className={styles.plural}
                    animate={{ opacity: plural ? 1 : 0, filter: "blur(0px)" }}
                    transition={reduce ? { duration: 0 } : motionTokens.spring.snappy}
                  >
                    s
                  </motion.span>
                  <span className={styles.selected}> selected</span>
                </span>
              </span>
            </motion.span>
            <span className={styles.srOnly} aria-live="polite">
              {count} {noun}
              {plural ? "s" : ""} selected
            </span>
          </span>
          <span className={styles.divider} aria-hidden="true" />
          <div className={styles.actions}>
            {actions.map((action) => (
              <button
                type="button"
                className={cx(action.destructive && styles.destructive)}
                key={action.label}
                onClick={action.onClick}
              >
                {action.icon ? (
                  <span className={styles.actionIcon} aria-hidden="true">
                    {action.icon}
                  </span>
                ) : null}
                {action.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={styles.clear}
            aria-label="Clear selection"
            onClick={onClear}
          >
            <X size={15} strokeWidth={2} aria-hidden="true" />
          </button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export default SelectionToolbar;
