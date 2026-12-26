"use client";

import * as React from "react";
import {
  AlertCircle,
  Annoyed,
  ArrowUp,
  Check,
  Frown,
  Laugh,
  Loader2,
  Meh,
  MessageSquare,
  Smile,
  X,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { motionTokens } from "../lib/motion-tokens";
import { cx } from "../lib/cx";
import styles from "./feedback-morph.module.css";

export interface FeedbackMood {
  value: string;
  label: string;
  icon: React.ReactNode;
  prompt: string;
}

export const defaultFeedbackMoods: FeedbackMood[] = [
  {
    value: "frustrated",
    label: "Frustrated",
    icon: <Annoyed size={24} strokeWidth={1.55} />,
    prompt: "What got in the way?",
  },
  {
    value: "not-great",
    label: "Not great",
    icon: <Frown size={24} strokeWidth={1.55} />,
    prompt: "What could feel better?",
  },
  {
    value: "okay",
    label: "Okay",
    icon: <Meh size={24} strokeWidth={1.55} />,
    prompt: "What would make it better?",
  },
  {
    value: "good",
    label: "Good",
    icon: <Smile size={24} strokeWidth={1.55} />,
    prompt: "What worked well?",
  },
  {
    value: "love",
    label: "Love it",
    icon: <Laugh size={24} strokeWidth={1.55} />,
    prompt: "What did you love?",
  },
];

export type FeedbackMorphSide = "bottom" | "top";
export type FeedbackMorphAlign = "start" | "center" | "end";

export interface FeedbackMorphProps {
  /** The pill's label. */
  label?: string;
  /** Question at the top of the panel. */
  title?: string;
  /** Mood faces; five read best, three or more work. */
  moods?: FeedbackMood[];
  /** Prompt in the empty note before a mood is picked. */
  placeholder?: string;
  /** Character limit of the note. */
  maxLength?: number;
  /** Text in the success pill. */
  successLabel?: string;
  /** Receives the note. Return a promise to hold the sending state. */
  onSubmit?: (feedback: { mood: string | null; message: string }) => void | Promise<unknown>;
  /** Milliseconds the success pill stays before folding back into the button. */
  resetAfter?: number;
  /** Whether the panel grows down from the pill or up from it. */
  side?: FeedbackMorphSide;
  /** Horizontal anchor of the growing panel. */
  align?: FeedbackMorphAlign;
  className?: string;
}

type Phase = "closed" | "open" | "sending" | "success" | "error";

export const FeedbackMorph = React.forwardRef<HTMLDivElement, FeedbackMorphProps>(
  function FeedbackMorph(
    {
      label = "Send feedback",
      title = "How is it going?",
      moods = defaultFeedbackMoods,
      placeholder = "Tell us what you think",
      maxLength = 500,
      successLabel = "Thanks, we read every note",
      onSubmit,
      resetAfter = 3200,
      side = "bottom",
      align = "center",
      className,
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const rootRef = React.useRef<HTMLDivElement>(null);
    const moodRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
    const textareaRef = React.useRef<HTMLTextAreaElement>(null);
    const [phase, setPhase] = React.useState<Phase>("closed");
    const [mood, setMood] = React.useState<string | null>(null);
    const [message, setMessage] = React.useState("");
    const [error, setError] = React.useState("");
    const [announcement, setAnnouncement] = React.useState("");
    const [shake, setShake] = React.useState(false);
    const timer = React.useRef(0);
    const shakeTimer = React.useRef(0);
    const uid = React.useId();
    const isOpen = phase !== "closed";
    const selectedMood = moods.find((item) => item.value === mood);
    const prompt = selectedMood?.prompt ?? "Pick the face that fits";
    const remaining = maxLength - message.length;

    React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);

    const close = React.useCallback((restoreFocus = true) => {
      window.clearTimeout(timer.current);
      setPhase("closed");
      setError("");
      setAnnouncement("");
      if (restoreFocus) {
        window.requestAnimationFrame(() => {
          rootRef.current?.querySelector<HTMLButtonElement>("[data-feedback-trigger]")?.focus();
        });
      }
    }, []);

    React.useEffect(() => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(shakeTimer.current);
    }, []);

    React.useEffect(() => {
      if (!isOpen) return;
      const onPointerDown = (event: PointerEvent) => {
        if (phase === "sending") return;
        const root = rootRef.current;
        if (root && !root.contains(event.target as Node)) close(false);
      };
      document.addEventListener("pointerdown", onPointerDown);
      return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [close, isOpen, phase]);

    React.useEffect(() => {
      if (!isOpen || phase === "success") return;
      const target = mood ? moodRefs.current[moods.findIndex((item) => item.value === mood)] : moodRefs.current[0];
      target?.focus({ preventScroll: true });
    }, [isOpen, mood, moods, phase]);

    const chooseMood = (value: string) => {
      setMood(value);
      setError("");
    };

    const moveMood = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? moods.length - 1
            : (index + (event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1) + moods.length) % moods.length;
      chooseMood(moods[next]?.value ?? "");
      moodRefs.current[next]?.focus();
    };

    const revealError = (text: string) => {
      setError(text);
      setPhase("error");
      setAnnouncement(text);
    };

    const send = async () => {
      if (phase === "sending" || phase === "success") return;
      if (!mood && message.trim() === "") {
        setShake(true);
        window.clearTimeout(shakeTimer.current);
        shakeTimer.current = window.setTimeout(() => setShake(false), 420);
        textareaRef.current?.focus();
        return;
      }
      setError("");
      setPhase("sending");
      try {
        const result = onSubmit?.({ mood, message });
        if (result && typeof (result as Promise<unknown>).then === "function") {
          await result;
        } else if (!onSubmit) {
          await new Promise((resolve) => window.setTimeout(resolve, 680));
        }
        setPhase("success");
        setAnnouncement(successLabel);
        timer.current = window.setTimeout(() => {
          setPhase("closed");
          setMood(null);
          setMessage("");
          setAnnouncement("");
        }, resetAfter);
      } catch {
        revealError("Could not send your note. Try again.");
      }
    };

    const onRootKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Escape" && isOpen) {
        event.preventDefault();
        if (phase !== "sending") close();
      }
    };

    const onTextareaKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        void send();
      }
    };

    return (
      <div
        ref={rootRef}
        data-phase={phase}
        data-side={side}
        data-align={align}
        className={cx(styles.root, className)}
        onKeyDown={onRootKeyDown}
      >
        {phase === "closed" ? (
          <button
            type="button"
            data-feedback-trigger
            className={styles.pill}
            aria-haspopup="dialog"
            aria-expanded="false"
            onClick={() => setPhase("open")}
          >
            <MessageSquare size={16} strokeWidth={1.8} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ) : (
          <div className={styles.popover}>
            {phase === "success" ? (
          <motion.div
            className={styles.success}
            initial={reduced ? false : { opacity: 0, scale: 0.86, y: side === "top" ? 10 : -10 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={reduced ? { duration: 0 } : motionTokens.spring.morph}
          >
            <span className={styles.successIcon} aria-hidden="true">
              <Check size={16} strokeWidth={2.2} />
            </span>
            <span>{successLabel}</span>
          </motion.div>
            ) : (
          <motion.div
            className={styles.panel}
            role="dialog"
            aria-labelledby={`${uid}-title`}
            aria-describedby={`${uid}-prompt`}
            initial={reduced ? false : { opacity: 0, scale: 0.78, y: side === "top" ? 14 : -14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={reduced ? { duration: 0 } : motionTokens.spring.morph}
          >
            <div className={styles.head}>
              <h2 id={`${uid}-title`} className={styles.title}>{title}</h2>
              <button
                type="button"
                className={styles.close}
                aria-label="Close feedback"
                onClick={() => close()}
                disabled={phase === "sending"}
              >
                <X size={17} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>

            <div className={styles.moods} role="radiogroup" aria-label="How does it feel?">
              {moods.map((item, index) => {
                const active = item.value === mood;
                return (
                  <button
                    key={item.value}
                    ref={(node) => {
                      moodRefs.current[index] = node;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={item.label}
                    tabIndex={active || (!mood && index === 0) ? 0 : -1}
                    className={styles.mood}
                    data-active={active || undefined}
                    onClick={() => chooseMood(item.value)}
                    onKeyDown={(event) => moveMood(event, index)}
                  >
                    {active ? (
                      <motion.span
                        layoutId="feedback-morph-mood"
                        className={styles.moodActive}
                        transition={reduced ? { duration: 0 } : motionTokens.spring.snappy}
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className={styles.moodIcon} aria-hidden="true">{item.icon}</span>
                  </button>
                );
              })}
            </div>

            <p id={`${uid}-prompt`} className={styles.prompt}>{prompt}</p>

            <textarea
              ref={textareaRef}
              className={styles.note}
              value={message}
              maxLength={maxLength}
              placeholder={placeholder}
              aria-label={prompt}
              onChange={(event) => {
                setMessage(event.target.value.slice(0, maxLength));
                setError("");
                if (phase === "error") setPhase("open");
              }}
              onKeyDown={onTextareaKeyDown}
              aria-keyshortcuts="Meta+Enter Control+Enter"
            />

            {error ? (
              <p className={styles.error} role="alert">
                <AlertCircle size={15} strokeWidth={1.8} aria-hidden="true" />
                {error}
              </p>
            ) : null}

            <div className={styles.footer}>
              <span className={styles.count} aria-live="polite">
                {message.length > 0 ? `${remaining} left` : ""}
              </span>
              <button
                type="button"
                className={styles.send}
                data-shake={shake || undefined}
                onClick={() => void send()}
                disabled={phase === "sending"}
              >
                {phase === "sending" ? (
                  <>
                    <Loader2 className={styles.spinner} size={15} strokeWidth={2} aria-hidden="true" />
                    <span>Sending</span>
                  </>
                ) : (
                  <>
                    <span>Send</span>
                    <ArrowUp size={15} strokeWidth={2} aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </motion.div>
            )}
          </div>
        )}

        <span className={styles.srOnly} role="status" aria-live="polite">{announcement}</span>
      </div>
    );
  },
);

export default FeedbackMorph;
