"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type Ref,
} from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import { motionTokens } from "../lib/motion-tokens";
import { cx } from "../lib/cx";
import styles from "./quantity-morph.module.css";

export type QuantityMorphSize = "sm" | "md" | "lg";

export interface QuantityMorphProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    | "onChange"
    | "defaultValue"
    | "onAnimationStart"
    | "onDrag"
    | "onDragEnd"
    | "onDragStart"
  > {
  /** Controlled quantity. Zero or a value below the minimum shows the add button. */
  value?: number;
  /** Starting quantity when uncontrolled. Defaults to zero, which shows the add button. */
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** At the minimum, the minus button removes the item instead of refusing. */
  removable?: boolean;
  /** Form field name. A hidden input carries the quantity while it is above zero. */
  name?: string;
  addLabel?: string;
  /** Announced when a step would pass the minimum or maximum. */
  limitMessage?: string;
  onRefuse?: (reason: "min" | "max") => void;
  /** Accessible name for the spinbutton. */
  label?: string;
  size?: QuantityMorphSize;
  disabled?: boolean;
  ref?: Ref<HTMLDivElement>;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function PlusMark() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M8 2.5v11M2.5 8h11"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function RemoveMark() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M2 4h12M6 4V2h4v2M3.5 4l.6 8.5Q4.2 14 6 14h4q1.8 0 1.9-1.5l.6-8.5M6.5 7v4m3-4v4"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MinusMark() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M2.5 8h11"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const QuantityMorph = forwardRef<HTMLDivElement, QuantityMorphProps>(
  function QuantityMorph(
    {
      value,
      defaultValue = 0,
      onValueChange,
      min = 1,
      max = 10,
      step = 1,
      removable = true,
      name,
      addLabel = "Add",
      limitMessage,
      onRefuse,
      label = "Quantity",
      size = "md",
      disabled = false,
      className,
      "aria-label": addAriaLabel,
      ...props
    },
    ref,
  ) {
    const root = useRef<HTMLDivElement>(null);
    const spin = useRef<HTMLSpanElement>(null);
    const add = useRef<HTMLButtonElement>(null);
    const pendingFocus = useRef<"spin" | "add" | null>(null);
    useImperativeHandle(ref, () => root.current as HTMLDivElement);
    const reduced = !!useReducedMotion();
    const [ownValue, setOwnValue] = useState(defaultValue);
    const current = value ?? ownValue;
    const safeMin = Number.isFinite(min) && min > 0 ? min : 1;
    const safeMax = Math.max(
      safeMin,
      Number.isFinite(max) ? max : safeMin,
    );
    const safeStep =
      Number.isFinite(step) && step > 0 ? step : 1;
    const added = current >= safeMin;
    const [announcement, setAnnouncement] = useState("");
    const [direction, setDirection] = useState(1);
    const [shake, setShake] = useState(false);
    const shakeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(
      () => () => {
        if (shakeTimer.current) clearTimeout(shakeTimer.current);
      },
      [],
    );

    useEffect(() => {
      if (added && pendingFocus.current === "spin") {
        pendingFocus.current = null;
        spin.current?.focus();
      }
      if (!added && pendingFocus.current === "add") {
        pendingFocus.current = null;
        add.current?.focus();
      }
    }, [added]);

    const refuse = (reason: "min" | "max") => {
      setShake(true);
      if (shakeTimer.current) clearTimeout(shakeTimer.current);
      shakeTimer.current = setTimeout(() => setShake(false), 380);
      onRefuse?.(reason);
      setAnnouncement(
        limitMessage ??
          (reason === "max"
            ? `Maximum of ${safeMax} reached.`
            : `Minimum of ${safeMin} reached.`),
      );
    };

    const commit = (next: number, announce?: string) => {
      const bounded = clamp(next, safeMin, safeMax);
      setDirection(bounded >= current ? 1 : -1);
      if (value === undefined) setOwnValue(bounded);
      onValueChange?.(bounded);
      if (announce) setAnnouncement(announce);
    };

    const addOne = () => {
      if (disabled) return;
      pendingFocus.current = "spin";
      commit(safeMin);
      setAnnouncement(`${label}: ${safeMin}.`);
    };

    const increase = () => {
      if (disabled) return;
      const next = current + safeStep;
      if (next > safeMax) {
        refuse("max");
        return;
      }
      commit(next);
      setAnnouncement(`${label}: ${next}.`);
    };

    const remove = () => {
      pendingFocus.current = "add";
      if (value === undefined) setOwnValue(0);
      onValueChange?.(0);
      setAnnouncement(`${label} removed.`);
    };

    const canRemove = current - safeStep < safeMin && removable;
    const decrease = () => {
      if (disabled) return;
      const next = current - safeStep;
      if (next < safeMin) {
        if (removable) {
          remove();
        } else {
          refuse("min");
        }
        return;
      }
      commit(next);
      setAnnouncement(`${label}: ${next}.`);
    };

    const onSpinKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
      if (disabled) return;
      const page = safeStep * 5;
      switch (event.key) {
        case "Delete":
        case "Backspace":
          event.preventDefault();
          if (removable) remove();
          else refuse("min");
          break;
        case "ArrowUp":
        case "ArrowRight":
          event.preventDefault();
          increase();
          break;
        case "ArrowDown":
        case "ArrowLeft":
          event.preventDefault();
          decrease();
          break;
        case "PageUp":
          event.preventDefault();
          if (current + page > safeMax) refuse("max");
          else {
            commit(current + page);
            setAnnouncement(`${label}: ${current + page}.`);
          }
          break;
        case "PageDown":
          event.preventDefault();
          if (current - page < safeMin) {
            if (removable) {
              remove();
            } else {
              refuse("min");
            }
          } else {
            commit(current - page);
            setAnnouncement(`${label}: ${current - page}.`);
          }
          break;
        case "Home":
          event.preventDefault();
          commit(safeMin);
          setAnnouncement(`${label}: ${safeMin}.`);
          break;
        case "End":
          event.preventDefault();
          commit(safeMax);
          setAnnouncement(`${label}: ${safeMax}.`);
          break;
        default:
          break;
      }
    };

    return (
      <motion.div
        ref={root}
        layout
        className={cx(styles.root, styles[size], className)}
        data-state={added ? "stepper" : "add"}
        data-shake={shake || undefined}
        data-disabled={disabled || undefined}
        transition={
          reduced ? { duration: 0 } : motionTokens.spring.morph
        }
        {...props}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {added ? (
            <motion.div
              key="stepper"
              className={styles.stepper}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: reduced ? 0 : motionTokens.duration.fast,
                ease: [...motionTokens.ease.enter],
              }}
            >
              <button
                type="button"
                className={styles.step}
                aria-label={
                  canRemove
                    ? `Remove ${label.toLowerCase()}`
                    : `Decrease ${label.toLowerCase()}`
                }
                disabled={disabled}
                data-remove={canRemove || undefined}
                onClick={decrease}
              >
                {canRemove ? <RemoveMark /> : <MinusMark />}
              </button>
              <span
                ref={spin}
                className={styles.count}
                role="spinbutton"
                tabIndex={disabled ? -1 : 0}
                aria-label={label}
                aria-valuemin={safeMin}
                aria-valuemax={safeMax}
                aria-valuenow={current}
                aria-valuetext={`${current}`}
                aria-disabled={disabled || undefined}
                onKeyDown={onSpinKeyDown}
              >
                <AnimatePresence
                  initial={false}
                  mode="popLayout"
                  custom={direction}
                >
                  <motion.span
                    key={current}
                    className={styles.digit}
                    initial={
                      reduced
                        ? false
                        : { y: direction > 0 ? 9 : -9, opacity: 0 }
                    }
                    animate={{ y: 0, opacity: 1 }}
                    exit={
                      reduced
                        ? { opacity: 0 }
                        : { y: direction > 0 ? -9 : 9, opacity: 0 }
                    }
                    transition={{
                      duration: reduced ? 0 : motionTokens.duration.fast,
                      ease: [...motionTokens.ease.enter],
                    }}
                  >
                    {current}
                  </motion.span>
                </AnimatePresence>
              </span>
              <button
                type="button"
                className={styles.step}
                aria-label={`Increase ${label.toLowerCase()}`}
                disabled={disabled}
                onClick={increase}
              >
                <PlusMark />
              </button>
            </motion.div>
          ) : (
            <motion.button
              key="add"
              ref={add}
              type="button"
              className={styles.add}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: reduced ? 0 : motionTokens.duration.fast,
                ease: [...motionTokens.ease.enter],
              }}
              disabled={disabled}
              aria-label={addAriaLabel}
              onClick={addOne}
            >
              <span>{addLabel}</span>
              <span className={styles.addPlus} aria-hidden="true">
                <PlusMark />
              </span>
            </motion.button>
          )}
        </AnimatePresence>
        {name && (
          <input
            type="hidden"
            name={name}
            value={added ? current : ""}
          />
        )}
        <span className={styles.srOnly} aria-live="polite" aria-atomic="true">
          {announcement}
        </span>
      </motion.div>
    );
  },
);
