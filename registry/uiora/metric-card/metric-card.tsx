"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type Variants,
} from "motion/react";
import { motionTokens } from "../lib/motion-tokens";
import { AnimatedCounter } from "./animated-counter";
import styles from "./metric-card.module.css";

export interface MetricCardProps {
  /** 指标名称。 */
  label: string;
  /** 当前数值。 */
  value: number;
  /** 数值后缀，例如 % 或 k。 */
  suffix?: string;
  /** 一句话解释这个数值在说什么。 */
  context: string;
  /** 带符号的变化量，例如 +12.4% 或 -0.8%。 */
  change?: string;
}

/** 带数字的文案从它移动的方向进入：数值变大时从下方升起，变小时从上方落下。 */
const rise: Variants = {
  hidden: (direction: number) => ({
    opacity: 0,
    y: `${0.3 * direction}em`,
    filter: `blur(${motionTokens.blur.soft}px)`,
  }),
  shown: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: motionTokens.duration.standard,
      ease: [...motionTokens.ease.enter],
    },
  },
  gone: (direction: number) => ({
    opacity: 0,
    y: `${-0.3 * direction}em`,
    filter: `blur(${motionTokens.blur.subtle}px)`,
    transition: {
      duration: motionTokens.duration.fast,
      ease: [...motionTokens.ease.standard],
    },
  }),
};
const fade: Variants = {
  hidden: { opacity: 0, y: 0, filter: "blur(0px)" },
  shown: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: motionTokens.duration.instant },
  },
  gone: {
    opacity: 0,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: motionTokens.duration.instant },
  },
};
const amountIn = (text: string) =>
  Number(text.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/)?.[0] ?? NaN);

/** 新文案升起、旧文案离开；`morph` 让外层宽度弹到新文案的宽度，而不是直接跳变。 */
function Swap({
  text,
  morph = false,
  block = false,
}: {
  text: string;
  morph?: boolean;
  block?: boolean;
}) {
  const reduceMotion = !!useReducedMotion();
  const sizer = useRef<HTMLSpanElement>(null);
  const width = useMotionValue<number | "auto">("auto");
  const [shown, setShown] = useState({ text, direction: 1 });
  if (shown.text !== text) {
    setShown({
      text,
      direction: amountIn(text) < amountIn(shown.text) ? -1 : 1,
    });
  }
  useEffect(() => {
    const node = sizer.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    let measured: string | null = null;
    // 用布局尺寸而不是变换后的矩形，父级缩放时文案也不会被裁切；只有文案变化才弹动，字体加载直接跳。
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const next = entry.borderBoxSize?.[0]?.inlineSize ?? node.offsetWidth;
      if (
        next &&
        measured !== null &&
        measured !== node.textContent &&
        !reduceMotion
      ) {
        animate(width, next, motionTokens.spring.morph);
      } else {
        width.jump(next || "auto");
      }
      measured = next ? node.textContent : null;
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [morph, reduceMotion, width]);
  return (
    <motion.span
      className={block ? styles.swapBlock : styles.swap}
      style={morph ? { width } : undefined}
    >
      {morph && (
        <span ref={sizer} className={styles.sizer} aria-hidden="true">
          {text}
        </span>
      )}
      <AnimatePresence mode="popLayout" initial={false} custom={shown.direction}>
        <motion.span
          key={text}
          className={styles.text}
          custom={shown.direction}
          variants={reduceMotion ? fade : rise}
          initial="hidden"
          animate="shown"
          exit="gone"
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}

export function MetricCard({
  label,
  value,
  suffix,
  context,
  change,
}: MetricCardProps) {
  const reduceMotion = !!useReducedMotion();
  return (
    <article className={styles.card}>
      <div className={styles.top}>
        <span>
          <Swap text={label} block />
        </span>
        <AnimatePresence initial={false}>
          {change && (
            <motion.small
              key="change"
              data-trend={
                /^[+]/.test(change) ? "up" : /^[-−]/.test(change) ? "down" : undefined
              }
              initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{
                opacity: 0,
                scale: reduceMotion ? 1 : 0.96,
                transition: {
                  duration: motionTokens.duration.fast,
                  ease: [...motionTokens.ease.standard],
                },
              }}
              transition={
                reduceMotion ? { duration: 0 } : motionTokens.spring.snappy
              }
            >
              <Swap text={change} morph />
            </motion.small>
          )}
        </AnimatePresence>
      </div>
      <AnimatedCounter value={value} suffix={suffix} animateOnView />
      <p>
        <Swap text={context} block />
      </p>
    </article>
  );
}