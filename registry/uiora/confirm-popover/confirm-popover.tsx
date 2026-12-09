"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useAnimate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { Check, CircleAlert } from "lucide-react";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./confirm-popover.module.css";

/** Where the control is in its life: resting, asking, running the action, done, or failed. */
export type ConfirmPopoverPhase = "idle" | "confirming" | "working" | "success" | "error";

/** Handed to `onConfirm`: report progress from 0 to 1, and stop work when the signal aborts. */
export interface ConfirmPopoverContext {
  setProgress: (value: number) => void;
  signal: AbortSignal;
}

export interface ConfirmPopoverProps {
  /** The trigger label, such as "Delete project". */
  children: ReactNode;
  /** The question, such as "Delete Atlas?". It names the dialog. */
  title: ReactNode;
  /** The consequence in one or two short sentences. */
  description?: ReactNode;
  /** A plain 16px icon before the trigger label. */
  icon?: ReactNode;
  /** A phrase to type before Confirm unlocks, such as the project name. Matching ignores case and outer spaces. */
  confirmText?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Label on the confirm button while `onConfirm` runs, followed by the reported percentage. */
  pendingLabel?: string;
  /** Shown with a check in the surface's shape once `onConfirm` resolves. Keep it no longer than the trigger label. */
  successLabel?: string;
  /** Heading of the failure. The rejection's message is shown under it. */
  errorTitle?: ReactNode;
  retryLabel?: string;
  /** `danger` tints trigger and confirm, for actions that destroy something. `neutral` uses the foreground. */
  tone?: "danger" | "neutral";
  /** Runs the action. `ctx.setProgress(0..1)` drives the bar; without it the bar sweeps. `ctx.signal` aborts on unmount. */
  onConfirm?: (ctx: ConfirmPopoverContext) => void | Promise<unknown>;
  onCancel?: () => void;
  /** Called once the success state has been shown and the button is back at rest. */
  onDone?: () => void;
  onError?: (error: unknown) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onPhaseChange?: (phase: ConfirmPopoverPhase) => void;
  /** Which edge of the button the card keeps. `end` grows toward the start, for buttons at the end of a row. */
  align?: "start" | "center" | "end";
  /** Grow downward, upward, or upward only when there is not room below. */
  side?: "bottom" | "top" | "auto";
  /** Width of the open card, never wider than the window less 32px. */
  width?: number;
  /** Milliseconds the success state holds before the button returns to rest. */
  resultDuration?: number;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

const EDGE = 16;
const GAP = 8;
const enterEase = [...motionTokens.ease.enter] as [number, number, number, number];

function normalize(text: string) {
  return text.trim().toLowerCase();
}

export function ConfirmPopover({
  children,
  title,
  description,
  icon,
  confirmText,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  pendingLabel = "Deleting",
  successLabel = "Deleted",
  errorTitle = "That didn't work",
  retryLabel = "Try again",
  tone = "danger",
  onConfirm,
  onCancel,
  onDone,
  onError,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onPhaseChange,
  align = "start",
  side = "auto",
  width = 320,
  resultDuration = 1600,
  disabled = false,
  className,
  style,
}: ConfirmPopoverProps) {
  const reduced = !!useReducedMotion();
  const uid = useId();
  const titleId = `${uid}-title`;
  const descriptionId = `${uid}-desc`;
  const fieldLabelId = `${uid}-field-label`;
  const invalidId = `${uid}-invalid`;

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);

  const [, animateScope] = useAnimate();
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const isControlled = openProp !== undefined;
  const open = openProp ?? innerOpen;
  const [phase, setPhase] = useState<ConfirmPopoverPhase>("idle");
  const [typed, setTyped] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [announcement, setAnnouncement] = useState("");

  const progress = useMotionValue(0);
  const [percent, setPercent] = useState(0);
  useMotionValueEvent(progress, "change", (value) => setPercent(Math.round(value * 100)));
  const fillClip = useTransform(progress, (value) => `inset(0 ${Math.max(0, 1 - value) * 100}% 0 0)`);
  const reported = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const runToken = useRef(0);
  const timers = useRef<number[]>([]);
  const phaseRef = useRef(phase);
  const openRef = useRef(open);
  useLayoutEffect(() => {
    phaseRef.current = phase;
    openRef.current = open;
  });

  /* Placement: the card hugs the pressed edge and shifts to stay 16px inside the window. */
  const [placement, setPlacement] = useState<{ left: number; side: "top" | "bottom"; width: number }>({
    left: 0,
    side: "bottom",
    width,
  });
  const [sideReady, setSideReady] = useState(false);
  // On success the card itself folds into the trigger's shape, so the result keeps the same surface.
  const [morph, setMorph] = useState<{ fromWidth: number; fromHeight: number; fromLeft: number; width: number; height: number } | null>(null);

  // The card stays mounted through success so one surface can morph into the result capsule.
  const cardVisible = open;

  const goPhase = useCallback((next: ConfirmPopoverPhase) => {
    if (phaseRef.current === next) return;
    phaseRef.current = next;
    setPhase(next);
    onPhaseChange?.(next);
  }, [onPhaseChange]);

  const changeOpen = useCallback((next: boolean) => {
    if (openRef.current === next) return;
    openRef.current = next;
    if (!isControlled) setInnerOpen(next);
    onOpenChange?.(next);
    if (next) {
      setTyped("");
      setInvalid(false);
      setErrorMessage("");
      setMorph(null);
      progress.jump(0);
      reported.current = false;
      setSideReady(false);
      goPhase("confirming");
    } else if (phaseRef.current !== "success") {
      goPhase("idle");
    }
  }, [goPhase, isControlled, onOpenChange, progress]);

  const place = useCallback(() => {
    const root = rootRef.current;
    const card = cardRef.current;
    if (!root) return;
    const rect = root.getBoundingClientRect();
    const cardWidth = Math.min(width, window.innerWidth - EDGE * 2);
    // The card keeps the pressed edge: it covers the trigger rather than hanging below it.
    const left = align === "start" ? 0 : align === "center" ? (rect.width - cardWidth) / 2 : rect.width - cardWidth;
    let resolved: "top" | "bottom" = side === "top" ? "top" : "bottom";
    if (side === "auto") {
      const height = card?.offsetHeight ?? 200;
      const below = window.innerHeight - rect.bottom - GAP - EDGE;
      const above = rect.top - GAP - EDGE;
      resolved = below < height && above > below ? "top" : "bottom";
    }
    setPlacement({ left, side: resolved, width: cardWidth });
    setSideReady(true);
  }, [align, side, width]);

  useLayoutEffect(() => {
    if (!cardVisible) return;
    place();
  }, [cardVisible, place]);

  useEffect(() => {
    if (!cardVisible) return;
    const onResize = () => place();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [cardVisible, place]);

  // Focus moves into the card: the phrase field when there is one, otherwise Cancel.
  useLayoutEffect(() => {
    if (!cardVisible) return;
    const node = confirmText ? fieldRef.current : cancelRef.current;
    node?.focus({ preventScroll: true });
  }, [cardVisible, confirmText]);

  useEffect(() => () => {
    timers.current.forEach((timer) => {
      window.clearTimeout(timer);
    });
    abortRef.current?.abort();
  }, []);

  const dismiss = useCallback((notify: boolean) => {
    if (phaseRef.current === "working" || phaseRef.current === "success") return;
    if (notify) onCancel?.();
    setAnnouncement("Cancelled");
    changeOpen(false);
  }, [changeOpen, onCancel]);

  // Escape and an outside press cancel the question; the result state holds still.
  useEffect(() => {
    if (!cardVisible || phase === "working" || phase === "success") return;
    const onPointerDown = (event: PointerEvent) => {
      const root = rootRef.current;
      if (root && !root.contains(event.target as Node)) dismiss(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [cardVisible, dismiss, phase]);

  const phrase = confirmText ?? "";
  const normalizedPhrase = normalize(phrase);
  const normalizedTyped = normalize(typed);
  const matches = normalizedPhrase === "" || normalizedTyped === normalizedPhrase;
  const ratio = normalizedPhrase
    ? normalizedPhrase.startsWith(normalizedTyped)
      ? normalizedTyped.length / normalizedPhrase.length
      : 0
    : 0;

  // Typing fills Confirm to the share of the phrase matched so far.
  useEffect(() => {
    if (phase !== "confirming") return;
    if (!phrase) {
      progress.set(0);
      return;
    }
    progress.set(Math.min(1, ratio));
  }, [phase, phrase, progress, ratio]);

  // A working state without reported progress sweeps, so the bar never looks stuck.
  useEffect(() => {
    if (phase !== "working") return;
    if (reported.current) return;
    const control = animate(progress, 1, { duration: 1.2, ease: "linear", repeat: Infinity });
    return () => control.stop();
  }, [phase, progress]);

  const shake = () => {
    const root = rootRef.current;
    if (reduced || !root) return;
    void animateScope(root, { x: [0, -6, 6, -4, 4, 0] }, { duration: 0.42, ease: "easeInOut" });
  };

  const fail = useCallback((error: unknown) => {
    const message = error instanceof Error ? error.message : typeof error === "string" ? error : "";
    setErrorMessage(message);
    setAnnouncement(`${typeof errorTitle === "string" ? errorTitle : "Error"}. ${message}`);
    progress.set(0);
    goPhase("error");
    onError?.(error);
    window.setTimeout(() => retryRef.current?.focus({ preventScroll: true }), 30);
  }, [errorTitle, goPhase, onError, progress]);

  const succeed = useCallback(() => {
    abortRef.current = null;
    progress.set(1);
    setAnnouncement(successLabel);
    // Measure both boxes before the phase changes: the card folds into the trigger's exact shape.
    const card = cardRef.current;
    const trigger = triggerRef.current;
    const root = rootRef.current;
    if (card && trigger && root) {
      const cardRect = card.getBoundingClientRect();
      const triggerRect = trigger.getBoundingClientRect();
      const rootRect = root.getBoundingClientRect();
      setMorph({
        fromWidth: cardRect.width,
        fromHeight: cardRect.height,
        fromLeft: cardRect.left - rootRect.left,
        width: triggerRect.width,
        height: triggerRect.height,
      });
    }
    goPhase("success");
    const timer = window.setTimeout(() => {
      changeOpen(false);
      goPhase("idle");
      onDone?.();
    }, resultDuration);
    timers.current.push(timer);
  }, [changeOpen, goPhase, onDone, progress, resultDuration, successLabel]);

  const run = useCallback(async () => {
    const token = ++runToken.current;
    setErrorMessage("");
    setInvalid(false);
    reported.current = false;
    progress.set(0);
    const controller = new AbortController();
    abortRef.current = controller;
    goPhase("working");
    setAnnouncement(pendingLabel);
    let result: void | Promise<unknown>;
    try {
      result = onConfirm?.({
        setProgress: (value) => {
          reported.current = true;
          progress.set(Math.min(1, Math.max(0, value)));
          setAnnouncement(`${pendingLabel} ${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`);
        },
        signal: controller.signal,
      });
    } catch (error) {
      if (token === runToken.current) fail(error);
      return;
    }
    if (!result || typeof (result as Promise<unknown>).then !== "function") {
      if (token === runToken.current) succeed();
      return;
    }
    try {
      await result;
    } catch (error) {
      if (token !== runToken.current) return;
      fail(error);
      return;
    }
    if (token !== runToken.current) return;
    succeed();
  }, [fail, goPhase, onConfirm, pendingLabel, progress, succeed]);

  const answer = () => {
    if (phase === "working") return;
    if (phrase && !matches) {
      setInvalid(true);
      setAnnouncement(`The phrase does not match ${phrase}`);
      shake();
      fieldRef.current?.focus({ preventScroll: true });
      return;
    }
    void run();
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      if (phase === "confirming") {
        event.preventDefault();
        event.stopPropagation();
        dismiss(true);
      } else if (phase === "error") {
        event.preventDefault();
        event.stopPropagation();
        dismiss(true);
      }
      return;
    }
    if (event.key === "Enter" && phase === "confirming" && !(event.target instanceof HTMLButtonElement) && !event.repeat) {
      event.preventDefault();
      answer();
    }
  };

  const openQuestion = () => {
    if (disabled) return;
    changeOpen(true);
  };

  // The trigger keeps its resting face; the result is shown by the surface that covers it.
  const triggerBody = (
    <span className={styles.face}>
      {icon ? (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className={styles.label}>{children}</span>
    </span>
  );

  // Both layers of the button share one label so the progress wipe recolors the same glyphs instead of overlapping two texts.
  const workingBody = (
    <>
      <span>{pendingLabel}</span>
      <span className={styles.percent}>{percent}%</span>
    </>
  );

  const confirmButton = phase === "error" ? (
    <button
      ref={retryRef}
      type="button"
      className={styles.retry}
      onClick={() => void run()}
    >
      {retryLabel}
    </button>
  ) : (
    <button
      type="button"
      className={styles.confirm}
      aria-disabled={phase === "working" ? true : !matches || undefined}
      aria-busy={phase === "working" || undefined}
      data-locked={!matches || undefined}
      data-working={phase === "working" || undefined}
      onClick={answer}
    >
      <span className={styles.confirmBase}>
        {phase === "working" ? workingBody : confirmLabel}
      </span>
      <motion.span className={styles.confirmFill} style={{ clipPath: fillClip }} aria-hidden="true">
        <span className={styles.confirmFillLabel}>
          {phase === "working" ? workingBody : confirmLabel}
        </span>
      </motion.span>
    </button>
  );

  return (
    <div
      ref={rootRef}
      className={[styles.root, className].filter(Boolean).join(" ")}
      data-tone={tone}
      data-phase={phase}
      data-open={open || undefined}
      style={style}
      onKeyDown={onKeyDown}
    >
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={disabled}
        data-hidden={open || undefined}
        onClick={openQuestion}
      >
        {triggerBody}
      </button>

      <AnimatePresence
        onExitComplete={() => {
          triggerRef.current?.focus({ preventScroll: true });
        }}
      >
        {cardVisible ? (
          <motion.div
            key="card"
            ref={(node) => {
              cardRef.current = node;
            }}
            role="alertdialog"
            aria-modal={false}
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            aria-busy={phase === "working" || undefined}
            aria-invalid={invalid || undefined}
            className={styles.card}
            data-side={placement.side}
            data-align={align}
            data-phase={phase}
            data-ready={sideReady || undefined}
            style={{ left: placement.left, width: placement.width }}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
            animate={
              morph
                ? {
                    opacity: 1,
                    scale: 1,
                    width: [morph.fromWidth, morph.width],
                    height: [morph.fromHeight, morph.height],
                    left: [morph.fromLeft, 0],
                  }
                : { opacity: 1, scale: 1 }
            }
            exit={morph ? { opacity: 0 } : reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
            transition={
              morph
                ? reduced
                  ? { duration: motionTokens.duration.instant }
                  : {
                      width: motionTokens.spring.morph,
                      height: motionTokens.spring.morph,
                      left: motionTokens.spring.morph,
                      opacity: { duration: motionTokens.duration.instant },
                      scale: { duration: motionTokens.duration.instant },
                    }
                : {
                    duration: reduced ? motionTokens.duration.instant : motionTokens.duration.fast,
                    ease: enterEase,
                  }
            }
          >
            <div className={styles.head}>
              <h2 id={titleId} className={styles.title}>{title}</h2>
              {description ? <p id={descriptionId} className={styles.description}>{description}</p> : null}
            </div>

            {phrase ? (
              <div className={styles.field}>
                <label id={fieldLabelId} htmlFor={`${uid}-input`} className={styles.fieldLabel}>
                  Type <span className={styles.phrase}>{phrase}</span> to confirm
                </label>
                <input
                  id={`${uid}-input`}
                  ref={fieldRef}
                  className={styles.input}
                  value={typed}
                  onChange={(event) => {
                    setTyped(event.target.value);
                    setInvalid(false);
                  }}
                  aria-invalid={invalid || !matches && typed.length > 0 || undefined}
                  aria-describedby={invalid ? invalidId : undefined}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  disabled={phase === "working"}
                />
                {invalid ? (
                  <p id={invalidId} className={styles.invalidText} role="alert">
                    That doesn't match the phrase.
                  </p>
                ) : null}
              </div>
            ) : null}

            {phase === "error" ? (
              <div className={styles.errorBlock}>
                <div className={styles.errorHead} role="alert">
                  <CircleAlert className={styles.errorIcon} size={16} strokeWidth={1.75} aria-hidden="true" />
                  <span>{typeof errorTitle === "string" ? errorTitle : "Error"}</span>
                </div>
                {errorMessage ? <p className={styles.errorMessage}>{errorMessage}</p> : null}
              </div>
            ) : null}

            <div className={styles.actions}>
              {phase === "working" ? (
                confirmButton
              ) : phase === "error" ? (
                confirmButton
              ) : (
                <>
                  <button ref={cancelRef} type="button" className={styles.cancel} onClick={() => dismiss(true)}>
                    {cancelLabel}
                  </button>
                  {confirmButton}
                </>
              )}
            </div>

            {/* The result face sits in the folded surface once the panel has faded. */}
            <div className={styles.faceSuccess} aria-hidden="true">
              <Check size={16} strokeWidth={2} />
              <span>{successLabel}</span>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <span className={styles.srOnly} role="status" aria-live="polite">{announcement}</span>
      <span className={styles.srOnly} aria-live="polite">
        {invalid ? `The phrase does not match ${phrase}` : ""}
      </span>
    </div>
  );
}