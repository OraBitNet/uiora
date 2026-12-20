"use client";

import { motion, useReducedMotion } from "motion/react";
import { motionTokens } from "../../lib/motion-tokens";
import type { EmptyStateScene } from "./empty-states.data";
import styles from "./empty-states.module.css";

export function EmptyStatesArt({ scene }: { scene: EmptyStateScene }) {
  const reduce = useReducedMotion() ?? false;
  return (
    <svg
      className={styles.art}
      viewBox="0 0 360 243"
      role="img"
      aria-label={scene.illustrationLabel}
    >
      <motion.path
        className={styles.artShade}
        animate={{ d: scene.paths[0] }}
        transition={reduce ? { duration: 0 } : { ...motionTokens.spring.morph, delay: 0 }}
      />
      <motion.path
        className={styles.artPaper}
        animate={{ d: scene.paths[1] }}
        transition={reduce ? { duration: 0 } : { ...motionTokens.spring.morph, delay: 0.025 }}
      />
      <motion.path
        className={styles.artAccent}
        animate={{ d: scene.paths[2] }}
        transition={reduce ? { duration: 0 } : { ...motionTokens.spring.morph, delay: 0.05 }}
      />
      <motion.path
        className={styles.artLine}
        animate={{ d: scene.paths[3] }}
        transition={reduce ? { duration: 0 } : { ...motionTokens.spring.morph, delay: 0.075 }}
      />
      <motion.circle
        className={styles.artDot}
        animate={{
          cx: scene.id === "not-found" ? 264 : scene.id === "no-results" ? 212 : 96,
          cy: scene.id === "offline" ? 54 : scene.id === "no-results" ? 124 : 188,
          r: scene.id === "caught-up" ? 7 : scene.id === "no-results" ? 0 : 4,
        }}
        transition={reduce ? { duration: 0 } : { ...motionTokens.spring.snappy, delay: 0.08 }}
      />
    </svg>
  );
}
