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
  /** People in display order. name is also the key, so keep it unique. */
  members: AvatarGroupMember[];
  /** Number of avatars shown before folding into the overflow count. */
  max?: number;
  size?: "sm" | "md" | "lg";
  /** Accessible name for the group, also used to describe the overflow count. */
  label?: string;
}

/** The overflow count rolls with the direction of change: rising from below as people join, falling from above as they leave. */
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
// The same key set as rise, so every branch lands identically during server rendering.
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
// Joining or leaving people expand or collapse their own slot, and the rest slide into place instead of jumping.
const slot = {
  initial: { width: 0, opacity: 0, scale: 0.9 },
  animate: { width: "auto", opacity: 1, scale: 1 },
  exit: { width: 0, opacity: 0, scale: 0.9 },
};

export function AvatarGroup({
  members,
  max = 4,
  size = "md",
  label = "Team members",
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
              aria-label={`${overflow} more ${label}`}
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