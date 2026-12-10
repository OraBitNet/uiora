"use client";

import { isValidElement, useEffect, useLayoutEffect, useRef } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useIsPresent,
  useMotionValue,
  useReducedMotion,
  type AnimationPlaybackControls,
  type HTMLMotionProps,
  type TargetAndTransition,
  type Transition,
} from "motion/react";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./badge.module.css";

export type BadgeTone = "neutral" | "success" | "info" | "warning" | "danger";
export type BadgeSize = "sm" | "md" | "lg";
export type BadgeColor = "teal" | "sky" | "orchid" | "violet" | "rose" | "amber";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** 状态角色。每种色调都是语义 token 的柔和着色，文字使用同色。 */
  tone?: BadgeTone;
  /** 高度 20 / 24 / 28px，文字 11 / 12 / 14px。 */
  size?: BadgeSize;
  /** 前置图标，按尺寸缩放到 12 / 14 / 16px，并绘制为色调颜色。图标组件变化时交叉淡入。 */
  icon?: ReactNode;
  /** 前置状态圆点，使用色调颜色。设置 icon 时忽略。 */
  dot?: boolean;
  /** 来自共享 --tone-* 调色板的分类颜色，用于方法标签等。会覆盖 tone。 */
  color?: BadgeColor;
  /** 在色调颜色上绘制发丝边框。默认关闭。 */
  outline?: boolean;
  /** 完全圆角两端，替代默认的 5 / 6 / 7px 圆角。 */
  pill?: boolean;
}

const exitFast: Transition = {
  duration: motionTokens.duration.fast,
  ease: [...motionTokens.ease.standard],
};
const textIn: TargetAndTransition = {
  opacity: 0,
  y: "0.3em",
  filter: `blur(${motionTokens.blur.soft}px)`,
};
const textOut: TargetAndTransition = {
  opacity: 0,
  y: "-0.3em",
  filter: `blur(${motionTokens.blur.subtle}px)`,
  transition: exitFast,
};
const iconIn: TargetAndTransition = {
  opacity: 0,
  scale: 0.6,
  filter: `blur(${motionTokens.blur.subtle}px)`,
};
const shown: TargetAndTransition = {
  opacity: 1,
  y: "0em",
  scale: 1,
  filter: "blur(0px)",
};
const fadeOnly: TargetAndTransition = {
  opacity: 0,
  transition: { duration: motionTokens.duration.instant },
};

/** 淡出的旧副本对辅助技术隐藏，确保只朗读当前文本。 */
function Swap(props: HTMLMotionProps<"span">) {
  const present = useIsPresent();
  return <motion.span {...props} aria-hidden={present ? props["aria-hidden"] : true} />;
}

/** 新的图标组件交叉淡入；同一图标重新渲染时保持静止。 */
function iconKey(icon: ReactNode) {
  if (!isValidElement(icon)) return "icon";
  const type = icon.type as string | { displayName?: string; name?: string };
  return typeof type === "string" ? type : (type.displayName ?? type.name ?? "icon");
}

export function Badge({
  tone = "neutral",
  size = "md",
  icon,
  dot = false,
  color,
  outline = false,
  pill = false,
  className,
  children,
  ...props
}: BadgeProps) {
  const reduce = useReducedMotion();
  const text =
    typeof children === "string" || typeof children === "number"
      ? String(children)
      : null;
  const glyphKey = icon ? iconKey(icon) : "";
  const body = useRef<HTMLSpanElement>(null);
  const content = useRef<HTMLSpanElement>(null);
  // 静止时宽度保持 auto。只有新的文字或图标会把宽度从旧尺寸弹到新尺寸；被动重排（字体切换、父级隐藏）直接跟随。
  const width = useMotionValue<number | "auto">("auto");
  const changedAt = useRef(0);

  useLayoutEffect(() => {
    changedAt.current = performance.now();
  }, [text, glyphKey]);

  useEffect(() => {
    const node = content.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    let last: number | undefined;
    let controls: AnimationPlaybackControls | undefined;
    const settle = () => {
      width.jump("auto");
      if (body.current) body.current.style.width = "auto";
    };
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const next = entry.borderBoxSize?.[0]?.inlineSize ?? node.offsetWidth;
      const current = width.get();
      const from = typeof current === "number" ? current : last;
      last = next;
      controls?.stop();
      if (
        reduce ||
        from === undefined ||
        from === next ||
        performance.now() - changedAt.current > 120
      ) {
        return settle();
      }
      // 在绘制这一帧之前锁定旧宽度，再弹到新宽度。
      if (body.current) body.current.style.width = `${from}px`;
      controls = animate(width, [from, next], {
        ...motionTokens.spring.morph,
        onComplete: settle,
      });
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      controls?.stop();
    };
  }, [width, reduce]);

  const enter: Transition = reduce
    ? { duration: motionTokens.duration.instant }
    : {
        duration: motionTokens.duration.standard,
        ease: [...motionTokens.ease.enter],
      };
  const mark = icon ? styles.withIcon : dot ? styles.withDot : undefined;
  const classes = [
    styles.badge,
    styles[tone],
    color ? styles[color] : undefined,
    styles[size],
    mark,
    outline ? styles.outline : undefined,
    pill ? styles.pill : undefined,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  // 徽标跟随内容：文字与图标原地切换，宽度同时弹到新尺寸。
  return (
    <span {...props} className={classes}>
      <motion.span ref={body} className={styles.body} style={{ width }}>
        <span ref={content} className={styles.content}>
          {!icon && dot ? (
            <span className={styles.icon} aria-hidden="true">
              <span className={styles.dot} />
            </span>
          ) : null}
          {icon ? (
            <span className={styles.icon} aria-hidden="true">
              <AnimatePresence mode="popLayout" initial={false}>
                <Swap
                  key={glyphKey}
                  className={styles.glyph}
                  initial={reduce ? { opacity: 0 } : iconIn}
                  animate={shown}
                  exit={
                    reduce ? fadeOnly : { ...iconIn, transition: exitFast }
                  }
                  transition={reduce ? enter : motionTokens.spring.snappy}
                >
                  {icon}
                </Swap>
              </AnimatePresence>
            </span>
          ) : null}
          {text === null ? (
            children
          ) : (
            <span className={styles.label}>
              <AnimatePresence mode="popLayout" initial={false}>
                <Swap
                  key={text}
                  className={styles.text}
                  initial={reduce ? { opacity: 0 } : textIn}
                  animate={shown}
                  exit={reduce ? fadeOnly : textOut}
                  transition={enter}
                >
                  {text}
                </Swap>
              </AnimatePresence>
            </span>
          )}
        </span>
      </motion.span>
    </span>
  );
}

export default Badge;