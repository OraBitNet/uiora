"use client";

import {
  isValidElement,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useIsPresent,
  useMotionValue,
  useReducedMotion,
  type AnimationPlaybackControls,
  type HTMLMotionProps,
  type MotionProps,
  type TargetAndTransition,
  type Transition,
} from "motion/react";
import { Folder } from "lucide-react";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./empty-state.module.css";

export interface EmptyStateProps {
  /** 主文案，说明当前为什么是空的。 */
  title: string;
  /** 补充说明，告诉用户下一步能做什么。 */
  description: string;
  /** 引导动作，例如新建按钮。 */
  action?: ReactNode;
  /** 自定义图标，默认是一个文件夹。 */
  icon?: ReactNode;
  className?: string;
  /** 区域的可访问名称。 */
  label?: string;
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
const fadeOut: TargetAndTransition = {
  opacity: 0,
  transition: { duration: motionTokens.duration.instant },
};

/** 离场的那份文案对辅助技术隐藏，只作为淡出的视觉残留。 */
function Swap(props: HTMLMotionProps<"span">) {
  const present = useIsPresent();
  return (
    <motion.span {...props} aria-hidden={present ? props["aria-hidden"] : true} />
  );
}

/** 换一个图标组件才交叉淡入；同一个图标重新渲染保持静止。 */
function iconKey(icon: ReactNode) {
  if (!isValidElement(icon)) return "icon";
  const type = icon.type as string | { displayName?: string; name?: string };
  return typeof type === "string"
    ? type
    : (type.displayName ?? type.name ?? "icon");
}

/**
 * 跟随内容高度。`morphKey` 变化后，高度先从旧尺寸弹到新尺寸，再回到 auto，
 * 这样被动重排（容器缩放、字体替换）会立即跟随；只有移动过程中才裁切，
 * 静止时焦点环不会被切掉。
 */
function HeightFrame({
  reduce,
  morphKey,
  children,
}: {
  reduce: boolean | null;
  morphKey: string;
  children: ReactNode;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const height = useMotionValue<number | "auto">("auto");
  const changedAt = useRef(0);
  useLayoutEffect(() => {
    changedAt.current = performance.now();
  }, [morphKey]);
  useEffect(() => {
    const node = content.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    let last: number | undefined;
    let controls: AnimationPlaybackControls | undefined;
    const settle = () => {
      height.jump("auto");
      if (frame.current) {
        Object.assign(frame.current.style, { overflow: "", height: "auto" });
      }
    };
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const next = entry.borderBoxSize?.[0]?.blockSize ?? node.offsetHeight;
      const current = height.get();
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
      // 在本帧绘制前固定旧高度，再弹到新高度。
      if (frame.current) {
        Object.assign(frame.current.style, {
          overflow: "hidden",
          height: `${from}px`,
        });
      }
      controls = animate(height, [from, next], {
        ...motionTokens.spring.smooth,
        onComplete: settle,
      });
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      controls?.stop();
    };
  }, [height, reduce]);
  return (
    <motion.div ref={frame} className={styles.frame} style={{ height }}>
      <div ref={content} className={styles.copy}>
        {children}
      </div>
    </motion.div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
  label,
}: EmptyStateProps) {
  const reduce = useReducedMotion();
  const glyph = icon ?? <Folder width={24} height={24} strokeWidth={1.75} />;
  const enter: Transition = reduce
    ? { duration: motionTokens.duration.instant }
    : {
        duration: motionTokens.duration.standard,
        ease: [...motionTokens.ease.enter],
      };
  const swap: MotionProps = {
    initial: reduce ? { opacity: 0 } : textIn,
    animate: shown,
    exit: reduce ? fadeOut : textOut,
    transition: enter,
  };
  // 动作的结果就地变形：图标交叉淡入，新文案升起、旧文案离开。
  return (
    <section
      className={[styles.root, className].filter(Boolean).join(" ")}
      aria-label={label}
    >
      <div className={styles.icon} aria-hidden="true">
        <AnimatePresence mode="popLayout" initial={false}>
          <Swap
            key={iconKey(glyph)}
            className={styles.glyph}
            initial={reduce ? { opacity: 0 } : iconIn}
            animate={shown}
            exit={reduce ? fadeOut : { ...iconIn, transition: exitFast }}
            transition={reduce ? enter : motionTokens.spring.snappy}
          >
            {glyph}
          </Swap>
        </AnimatePresence>
      </div>
      <HeightFrame reduce={reduce} morphKey={`${title}\n${description}`}>
        <h3>
          <AnimatePresence mode="popLayout" initial={false}>
            <Swap key={title} className={styles.line} {...swap}>
              {title}
            </Swap>
          </AnimatePresence>
        </h3>
        <p>
          <AnimatePresence mode="popLayout" initial={false}>
            <Swap key={description} className={styles.line} {...swap}>
              {description}
            </Swap>
          </AnimatePresence>
        </p>
      </HeightFrame>
      {action && <div className={styles.action}>{action}</div>}
    </section>
  );
}