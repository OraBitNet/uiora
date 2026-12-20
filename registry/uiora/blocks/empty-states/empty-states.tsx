"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { cx } from "../../lib/cx";
import { motionTokens } from "../../lib/motion-tokens";
import { emptyStateScenes } from "./empty-states.data";
import { EmptyStatesArt } from "./empty-states-art";
import styles from "./empty-states.module.css";

export function EmptyStates() {
  const reduce = useReducedMotion() ?? false;
  const [index, setIndex] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const scene = emptyStateScenes[index];

  function go(next: number) {
    setIndex((next + emptyStateScenes.length) % emptyStateScenes.length);
  }

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      go(index + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      setIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setIndex(emptyStateScenes.length - 1);
    }
  }

  return (
    <section className={styles.frame} aria-label="Empty states">
      <div className={styles.tabs} role="tablist" aria-label="Empty state scenes">
        {emptyStateScenes.map((item, itemIndex) => (
          <button
            key={item.id}
            ref={(node) => {
              tabRefs.current[itemIndex] = node;
            }}
            type="button"
            role="tab"
            id={`${baseId}-tab-${item.id}`}
            aria-controls={`${baseId}-panel-${item.id}`}
            aria-selected={itemIndex === index}
            tabIndex={itemIndex === index ? 0 : -1}
            className={styles.tab}
            onClick={() => setIndex(itemIndex)}
            onKeyDown={onTabKeyDown}
          >
            {itemIndex === index ? (
              <motion.span
                layoutId={`${baseId}-active`}
                className={styles.tabGlow}
                transition={reduce ? { duration: 0 } : motionTokens.spring.snappy}
              />
            ) : null}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {emptyStateScenes.map((item, itemIndex) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${baseId}-panel-${item.id}`}
          aria-labelledby={`${baseId}-tab-${item.id}`}
          hidden={itemIndex !== index}
          className={styles.panel}
        >
          <div className={styles.artFrame}>
            <EmptyStatesArt scene={item} />
          </div>
          <AnimatePresence initial={false} mode="wait">
            <motion.div
              key={item.id}
              className={styles.copy}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={reduce ? { duration: 0 } : { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }}
            >
              <h2 className={styles.title}>{item.title}</h2>
              <p className={styles.description}>{item.description}</p>
              <button type="button" className={styles.action} onClick={() => setAnnouncement(item.status)}>
                {item.id === "offline" ? <RotateCcw size={13} aria-hidden="true" /> : null}
                <span>{item.action}</span>
                {item.id === "offline" ? null : <ArrowRight size={13} aria-hidden="true" />}
              </button>
            </motion.div>
          </AnimatePresence>
        </div>
      ))}
      <p className={cx(styles.srOnly, styles.status)} role="status" aria-live="polite">
        {announcement || scene.label}
      </p>
    </section>
  );
}

export default EmptyStates;
