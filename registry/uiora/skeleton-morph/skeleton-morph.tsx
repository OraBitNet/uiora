"use client";

import * as React from "react";
import { animate, useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./skeleton-morph.module.css";

export interface SkeletonMorphProps {
  loading: boolean;
  children: React.ReactNode;
  stagger?: number;
  loadingLabel?: string;
  as?: React.ElementType;
  className?: string;
  style?: React.CSSProperties;
}
export interface MorphBlockProps {
  children?: React.ReactNode;
  width?: string | number;
  height?: string | number;
  radius?: string | number;
  lines?: number;
  lineHeight?: number;
  as?: "div" | "span" | "p" | "li" | "section" | "article" | "header" | "footer" | "h2" | "h3" | "h4";
  className?: string;
  style?: React.CSSProperties;
}
const Region = React.createContext({ loading: false, stagger: 0.04 });

export const SkeletonMorph = React.forwardRef<HTMLElement, SkeletonMorphProps>(function SkeletonMorph(
  { loading, stagger = 0.04, loadingLabel = "Loading", children, as: Root = "div", className, style },
  ref,
) {
  const el = React.useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const lastHeight = React.useRef(0);
  React.useImperativeHandle(ref, () => el.current!, [Root]);
  React.useLayoutEffect(() => {
    const node = el.current;
    if (!node) return;
    const from = lastHeight.current;
    const to = node.offsetHeight;
    lastHeight.current = to;
    const observer = new ResizeObserver(() => {
      lastHeight.current = node.offsetHeight;
    });
    observer.observe(node);
    if (!from || loading || reduced || from === to) return () => observer.disconnect();
    const reset = () => {
      node.style.removeProperty("--morph-height");
      delete node.dataset.resizing;
    };
    node.dataset.resizing = "";
    node.style.setProperty("--morph-height", `${from}px`);
    const control = animate(from, to, {
      ...motionTokens.spring.smooth,
      onUpdate: (height) => node.style.setProperty("--morph-height", `${height}px`),
      onComplete: reset,
    });
    return () => {
      observer.disconnect();
      control.stop();
      reset();
    };
  }, [loading, reduced, Root]);
  return (
    <Region.Provider value={{ loading, stagger }}>
      <Root
        ref={el}
        className={cx(styles.region, className)}
        style={style}
        aria-busy={loading}
        data-morph-region=""
      >
        {loading && (
          <span role="status" className={styles.hidden}>
            {loadingLabel}
          </span>
        )}
        {children}
      </Root>
    </Region.Provider>
  );
});

export const MorphBlock = React.forwardRef<HTMLElement, MorphBlockProps>(function MorphBlock(
  {
    children,
    width = "100%",
    height,
    radius = 6,
    lines,
    lineHeight = 20,
    as: Block = "div",
    className,
    style,
  },
  ref,
) {
  const { loading, stagger } = React.useContext(Region);
  const reduced = useReducedMotion();
  const block = React.useRef<HTMLElement>(null);
  const [placeholder, show] = React.useState(loading);
  const skeletonBox = React.useRef<{ width: number; height: number } | null>(null);
  const count = Math.max(1, Math.floor(lines ?? 1));
  React.useImperativeHandle(ref, () => block.current!, [Block]);
  React.useLayoutEffect(() => {
    const node = block.current;
    if (!node) return;
    if (loading) {
      show(true);
      const box = node.querySelector<HTMLElement>("[data-placeholder]");
      if (box) skeletonBox.current = { width: box.offsetWidth, height: box.offsetHeight };
      return;
    }
    if (!placeholder) return;
    const ghost = node.querySelector<HTMLElement>("[data-placeholder]");
    const content = node.querySelector<HTMLElement>("[data-content]");
    if (!ghost || !content) return;
    const region = node.closest("[data-morph-region]");
    const order = Array.from(region?.querySelectorAll("[data-morph-block]") ?? []).indexOf(node);
    const delay = reduced ? 0 : Math.max(0, order * stagger);
    const fromWidth = skeletonBox.current?.width || ghost.offsetWidth;
    const fromHeight = skeletonBox.current?.height || ghost.offsetHeight;
    ghost.style.width = `${fromWidth}px`;
    ghost.style.height = `${fromHeight}px`;
    ghost.style.maxWidth = "none";
    const toWidth = content.offsetWidth;
    const toHeight = content.offsetHeight;
    const reveal = animate(
      content,
      { opacity: [0, 1], filter: [reduced ? "blur(0px)" : "blur(4px)", "blur(0px)"] },
      {
        duration: motionTokens.duration.considered,
        delay,
      },
    );
    const stretch = animate(
      ghost,
      {
        opacity: 0,
        scaleX: reduced ? 1 : toWidth / Math.max(1, fromWidth),
        scaleY: reduced ? 1 : toHeight / Math.max(1, fromHeight),
      },
      { ...motionTokens.spring.smooth, delay, opacity: { duration: motionTokens.duration.standard, delay } },
    );
    let live = true;
    Promise.all([reveal, stretch]).then(() => {
      if (live) show(false);
    });
    return () => {
      live = false;
      reveal.stop();
      stretch.stop();
    };
  }, [loading, placeholder, stagger, reduced]);
  return React.createElement(
    Block,
    {
      ref: block,
      className: cx(styles.block, className),
      style,
      "data-morph-block": "",
    },
    (loading || placeholder) && (
      <span
        key={loading ? "skeleton" : "resolving"}
        data-placeholder=""
        aria-hidden="true"
        className={styles.placeholder}
        style={{
          width,
          height: height ?? (lines ? count * lineHeight : 12),
          position: loading ? "relative" : "absolute",
        }}
      >
        {Array.from({ length: count }, (_, i) => (
          <span
            key={i}
            style={{
              height: lines ? Math.min(12, lineHeight * 0.6) : "100%",
              width: count > 1 && i === count - 1 ? "68%" : "100%",
              borderRadius: radius === "circle" ? "50%" : radius,
            }}
          />
        ))}
      </span>
    ),
    !loading && (
      <span data-content="" className={styles.content}>
        {children}
      </span>
    ),
  );
});
