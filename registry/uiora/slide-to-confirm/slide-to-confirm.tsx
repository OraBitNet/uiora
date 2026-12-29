"use client";

import * as React from "react";
import { LoaderCircle } from "lucide-react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./slide-to-confirm.module.css";

export interface SlideToConfirmProps {
  label?: string;
  confirmedLabel?: string;
  pendingLabel?: string;
  errorLabel?: string;
  onConfirm?: () => void | Promise<unknown>;
  threshold?: number;
  resetAfter?: number;
  hint?: boolean;
  disabled?: boolean;
  accent?: string;
  className?: string;
  style?: React.CSSProperties;
}

type Phase = "idle" | "pressed" | "pending" | "confirmed" | "error";
const clamp = (value: number) => Math.min(1, Math.max(0, value));

export const SlideToConfirm = React.forwardRef<HTMLDivElement, SlideToConfirmProps>(function SlideToConfirm(
  {
    label = "Slide to pay",
    confirmedLabel = "Paid",
    pendingLabel = "Processing",
    errorLabel = "Payment failed, slide to retry",
    onConfirm,
    threshold = 0.9,
    resetAfter,
    hint = true,
    disabled = false,
    accent,
    className,
    style,
  },
  ref,
) {
  const uid = React.useId();
  const slider = React.useRef<HTMLDivElement>(null);
  const [phase, setPhase] = React.useState<Phase>("idle");
  const [touched, setTouched] = React.useState(false);
  const [box, setBox] = React.useState({ width: 350, height: 56 });
  const drag = React.useRef<{ pointer: number; x: number; start: number } | null>(null);
  const hold = React.useRef<string | null>(null);
  const locked = React.useRef(false);
  const reduced = useReducedMotion();
  const visible = useInView(slider);
  const target = useMotionValue(0);
  const head = useSpring(0, { stiffness: 1050, damping: 47 });
  const tail = useSpring(0, { stiffness: 340, damping: 28 });
  useMotionValueEvent(head, "change", (value) => tail.set(value));
  const swell = useSpring(0, { stiffness: 470, damping: 24 });
  const collapse = useSpring(0, motionTokens.spring.responsive);
  const busy = phase === "pending" || phase === "confirmed";
  const status =
    phase === "pending"
      ? pendingLabel
      : phase === "confirmed"
        ? confirmedLabel
        : phase === "error"
          ? errorLabel
          : "";
  const { width, height } = box;
  const r = height / 2;
  const travel = Math.max(1, width - height);
  React.useImperativeHandle(ref, () => slider.current!, []);
  React.useLayoutEffect(() => {
    const node = slider.current;
    if (!node) return;
    const measure = () => {
      if (node.clientWidth && node.clientHeight)
        setBox({ width: node.clientWidth, height: node.clientHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const progress = reduced ? target : head;
  const position = useTransform(() => progress.get() * travel);
  const scale = useTransform(() => 1 + (reduced ? 0 : swell.get() * 0.08));
  const stretch = useTransform(
    () => 1 + (reduced ? 0 : Math.min(0.13, Math.abs(head.get() - tail.get()) * 0.45)),
  );
  const dim = useTransform(() => Math.max(0, 1 - clamp(progress.get()) * 1.15 - collapse.get()));
  const track = useTransform(() => {
    const x = Math.min(width - r, Math.max(r, r + position.get()));
    const left = Math.min(x, collapse.get() * travel + r);
    const right = Math.max(width - r, r + position.get());
    const bulge = reduced ? 0 : swell.get() * 4;
    // Keep the bulge local as the thumb travels past the center of the track.
    const before = Math.max(left, x - 1.4 * r);
    const after = Math.min(right, x + 1.4 * r);
    const rise = (before + x) / 2;
    const fall = (after + x) / 2;
    return [
      `M ${left} 0 H ${before}`,
      `C ${rise} 0 ${rise} ${-bulge} ${x} ${-bulge} S ${fall} 0 ${after} 0 H ${right}`,
      `a ${r} ${r} 0 0 1 0 ${height} H ${after}`,
      `C ${fall} ${height} ${fall} ${height + bulge} ${x} ${height + bulge} S ${rise} ${height} ${before} ${height}`,
      `H ${left} a ${r} ${r} 0 0 1 0 ${-height} Z`,
    ].join(" ");
  });
  const liquid = useTransform(() => {
    const x = r + Math.max(0, position.get());
    const left = Math.min(x, r + collapse.get() * travel);
    const end = reduced ? x : Math.max(left, Math.min(x, r + tail.get() * travel));
    const neck = Math.min((x - end) * 0.19, r * 0.45);
    const mid = (end + x) / 2;
    const pad = 5;
    if (x - left < 0.5) return "M0 0";
    const radius = r - pad;
    return [
      `M ${left} ${pad} H ${end} Q ${mid} ${pad + neck * 2} ${x} ${pad}`,
      `V ${height - pad} Q ${mid} ${height - pad - neck * 2} ${end} ${height - pad}`,
      `H ${left} a ${radius} ${radius} 0 0 1 0 ${-radius * 2} Z`,
    ].join(" ");
  });
  useMotionValueEvent(target, "change", (value) => {
    head.set(value);
    const percent = Math.round(clamp(value) * 100);
    slider.current?.setAttribute("aria-valuenow", String(percent));
    if (!busy) slider.current?.setAttribute("aria-valuetext", `${percent} percent`);
  });
  React.useEffect(() => {
    if (reduced) collapse.jump(busy ? 1 : 0);
    else collapse.set(busy ? 1 : 0);
  }, [busy, reduced, collapse]);
  React.useEffect(() => {
    if (!hint || !visible || disabled || reduced || touched || phase !== "idle") return;
    const timer = window.setInterval(() => {
      if (!document.hidden) animate(target, [0, 0.04, 0], { duration: 0.65 });
    }, 3800);
    return () => window.clearInterval(timer);
  }, [visible, hint, disabled, reduced, touched, phase, target]);
  function reset(next: Phase = "idle") {
    hold.current = null;
    drag.current = null;
    locked.current = false;
    target.stop();
    target.set(0);
    swell.set(0);
    setPhase(next);
  }
  React.useEffect(() => {
    if (disabled && !locked.current) reset();
  }, [disabled]);
  React.useEffect(() => {
    if (phase !== "confirmed" || resetAfter === undefined) return;
    const timer = setTimeout(() => reset(), Math.max(0, resetAfter));
    return () => clearTimeout(timer);
  }, [phase, resetAfter]);
  React.useEffect(
    () => () => {
      hold.current = null;
      target.stop();
    },
    [target],
  );
  async function confirm() {
    if (locked.current || disabled) return;
    locked.current = true;
    hold.current = null;
    drag.current = null;
    target.stop();
    target.set(1);
    swell.set(0);
    try {
      const response = onConfirm?.();
      if (response) {
        setPhase("pending");
        await response;
      }
      setPhase("confirmed");
    } catch {
      reset("error");
    }
  }
  function keyboard(e: React.KeyboardEvent) {
    if (disabled || locked.current || drag.current || e.metaKey || e.ctrlKey || e.altKey) return;
    const moves: Record<string, number> = {
      ArrowRight: 0.1,
      ArrowUp: 0.1,
      ArrowLeft: -0.1,
      ArrowDown: -0.1,
      PageUp: 0.25,
      PageDown: -0.25,
    };
    if (!(e.key in moves) && !["Enter", " ", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    setTouched(true);
    if (hold.current) return;
    target.stop();
    if (e.key === "Home") {
      reset();
      return;
    }
    if (e.key === "End") {
      if (!e.repeat) confirm();
      return;
    }
    setPhase("pressed");
    if (e.key === "Enter" || e.key === " ") {
      if (e.repeat) return;
      hold.current = e.key;
      swell.set(1);
      animate(target, 1, {
        duration: 0.85,
        ease: "linear",
        onComplete: () => {
          if (hold.current) confirm();
        },
      });
    } else {
      const next = clamp(Math.round((target.get() + moves[e.key]) * 100) / 100);
      target.set(next);
      if (next === 1) confirm();
    }
  }
  return (
    <div className={cx(styles.root, className)} style={{ ...style, "--fill": accent } as React.CSSProperties}>
      <div
        ref={slider}
        className={styles.slider}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-describedby={uid}
        aria-disabled={disabled || busy}
        aria-busy={phase === "pending"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clamp(target.get()) * 100)}
        aria-valuetext={status || `${Math.round(clamp(target.get()) * 100)} percent`}
        data-phase={phase}
        data-disabled={disabled || undefined}
        onKeyDown={keyboard}
        onKeyUp={(e) => {
          if (hold.current === e.key) reset();
        }}
        onBlur={() => {
          if (phase === "pressed" && !locked.current) reset();
        }}
        onPointerDown={(e) => {
          if (locked.current || disabled || drag.current || hold.current || e.button !== 0) return;
          const x = e.clientX - e.currentTarget.getBoundingClientRect().x;
          if (Math.abs(x - r - position.get()) > r) return;
          e.preventDefault();
          target.stop();
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { pointer: e.pointerId, x: e.clientX, start: target.get() };
          setPhase("pressed");
          setTouched(true);
          swell.set(1);
        }}
        onPointerMove={(e) => {
          const start = drag.current;
          if (start?.pointer !== e.pointerId) return;
          const value = start.start + (e.clientX - start.x) / travel;
          const extra = Math.max(0, value - 1) * travel;
          target.set(value > 1 && !reduced ? 1 + (extra * 18) / (extra + 54) / travel : clamp(value));
        }}
        onPointerCancel={(e) => {
          if (drag.current?.pointer === e.pointerId) reset();
        }}
        onLostPointerCapture={(e) => {
          if (drag.current?.pointer === e.pointerId) reset();
        }}
        onPointerUp={(e) => {
          if (drag.current?.pointer !== e.pointerId) return;
          if (target.get() >= Math.max(0.01, clamp(threshold))) confirm();
          else reset();
        }}
      >
        <svg className={styles.surface} width="100%" height="100%" aria-hidden="true">
          <motion.path className={styles.track} d={track} />
          <motion.path className={styles.liquid} d={liquid} />
        </svg>
        <motion.span className={styles.label} style={{ opacity: dim }}>
          {phase === "error" ? errorLabel : label}
        </motion.span>
        <motion.span
          className={styles.result}
          initial={false}
          animate={{ opacity: busy ? 1 : 0, x: busy || reduced ? 0 : -12 }}
          transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
        >
          {status}
        </motion.span>
        <motion.span className={styles.thumb} style={{ x: position, scale, scaleX: stretch }}>
          {phase === "pending" && <LoaderCircle className={styles.spinner} aria-hidden="true" />}
          <svg
            viewBox="0 0 24 24"
            style={{ display: phase === "pending" ? "none" : undefined }}
            aria-hidden="true"
          >
            <motion.path
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              initial={false}
              animate={{ d: phase === "confirmed" ? "M4 12 L10 18 L21 6" : "M9 5 L16 12 L9 19" }}
              transition={reduced ? { duration: 0 } : motionTokens.spring.morph}
            />
          </svg>
        </motion.span>
      </div>
      <span className={styles.hidden} id={uid}>
        Drag the handle to the end, or hold Space or Enter.
      </span>
      <span className={styles.hidden} role="status">
        {status}
      </span>
    </div>
  );
});
