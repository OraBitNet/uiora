"use client";

import { useLayoutEffect, useRef, useState, type HTMLAttributes } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./avatar.module.css";

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  /** 全名。用于可访问名称与前两个首字母。 */
  name: string;
  /** 图片地址。加载失败时回退到首字母。 */
  src?: string;
  size?: "sm" | "md" | "lg" | "xl";
  status?: "online" | "offline";
}

export function Avatar({
  name,
  src,
  size = "md",
  status,
  className,
  ...props
}: AvatarProps) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  const reduceMotion = !!useReducedMotion();
  const image = useRef<HTMLImageElement>(null);
  const [failedSrc, setFailedSrc] = useState<string>();
  // 已经解码完成的照片直接显示；仍在加载的照片先隐藏，再从轻微模糊中淡入。
  useLayoutEffect(() => {
    const node = image.current;
    if (node && !node.complete) node.dataset.loading = "";
  }, [src]);
  const showImage = src && failedSrc !== src;

  return (
    <span
      {...props}
      className={[styles.avatar, styles[size], className]
        .filter(Boolean)
        .join(" ")}
      role="img"
      aria-label={`${name}${status ? `，${status === "online" ? "在线" : "离线"}` : ""}`}
    >
      {showImage ? (
        <img
          key={src}
          ref={image}
          className={styles.image}
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          onLoad={(event) => {
            delete event.currentTarget.dataset.loading;
          }}
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span className={src ? styles.fallback : undefined} aria-hidden="true">
          {initials}
        </span>
      )}
      <AnimatePresence initial={false}>
        {status && (
          <motion.i
            key={status}
            className={[styles.status, styles[status]].join(" ")}
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{
              opacity: 0,
              scale: 0.6,
              transition: { duration: reduceMotion ? 0 : motionTokens.duration.fast },
            }}
            transition={
              reduceMotion ? { duration: 0 } : motionTokens.spring.snappy
            }
          />
        )}
      </AnimatePresence>
    </span>
  );
}

export default Avatar;