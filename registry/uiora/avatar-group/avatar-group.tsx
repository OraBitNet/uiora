"use client";

import { useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "motion/react";
import { motionTokens } from "../lib/motion-tokens";
import { Avatar } from "../avatar/avatar";
import styles from "./avatar-group.module.css";

export interface AvatarGroupMember {
  name: string;
  src?: string;
  status?: "online" | "offline";
}

export interface AvatarGroupProps {
  /** 展示顺序中的人。name 同时作为 key，请保持唯一。 */
  members: AvatarGroupMember[];
  /** 折叠进溢出计数之前展示的头像数量。 */
  max?: number;
  size?: "sm" | "md" | "lg";
  /** 整组的可访问名称，也用于溢出计数的描述。 */
  label?: string;
}

/** 溢出计数按变化方向滚动：人数增加时从下方升入，减少时从上方落入。 */
const rise: Variants = {
  hidden: (direction: number) => ({
    opacity: 0,
    y: `${0.4 * direction}em`,
    filter: `blur(${motionTokens.blur.subtle}px)`,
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
    y: `${-0.4 * direction}em`,
    filter: `blur(${motionTokens.blur.subtle}px)`,
    transition: {
      duration: motionTokens.duration.fast,
      ease: [...motionTokens.ease.standard],
    },
  }),
};
// 与 rise 使用同一组 key，保证任何分支在服务端渲染时落点一致。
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
// 加入或离开的人会展开或收起自己的槽位，其余头像顺势滑动而不是跳变。
const slot = {
  initial: { width: 0, opacity: 0, scale: 0.9 },
  animate: { width: "auto", opacity: 1, scale: 1 },
  exit: { width: 0, opacity: 0, scale: 0.9 },
};

export function AvatarGroup({
  members,
  max = 4,
  size = "md",
  label = "团队成员",
}: AvatarGroupProps) {
  const reduceMotion = !!useReducedMotion();
  const visible = members.slice(0, Math.max(0, max));
  const overflow = Math.max(0, members.length - visible.length);
  const transition = reduceMotion ? { duration: 0 } : motionTokens.spring.morph;
  const [count, setCount] = useState({ overflow, direction: 1 });
  if (count.overflow !== overflow) {
    setCount({ overflow, direction: overflow < count.overflow ? -1 : 1 });
  }

  return (
    <div
      className={[styles.group, styles[size]].join(" ")}
      role="group"
      aria-label={label}
    >
      <AnimatePresence initial={false}>
        {visible.map((member) => (
          <motion.span
            key={member.name}
            className={styles.slot}
            {...slot}
            transition={transition}
          >
            <span className={styles.lift}>
              <Avatar
                className={styles.avatar}
                name={member.name}
                src={member.src}
                status={member.status}
                size={size}
              />
              <span className={styles.tip} aria-hidden="true">
                {member.name}
              </span>
            </span>
          </motion.span>
        ))}
        {overflow > 0 ? (
          <motion.span
            key="overflow"
            className={styles.slot}
            {...slot}
            transition={transition}
          >
            <span
              className={[styles.lift, styles.overflow, styles[size]].join(" ")}
              role="img"
              aria-label={`还有 ${overflow} 位${label}`}
            >
              <AnimatePresence
                mode="popLayout"
                initial={false}
                custom={count.direction}
              >
                <motion.span
                  key={overflow}
                  className={styles.count}
                  custom={count.direction}
                  variants={reduceMotion ? fade : rise}
                  initial="hidden"
                  animate="shown"
                  exit="gone"
                  aria-hidden="true"
                >
                  +{overflow}
                </motion.span>
              </AnimatePresence>
            </span>
          </motion.span>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export default AvatarGroup;