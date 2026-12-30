"use client";

import * as React from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { ArrowUp, Mic, Pause, Play, Square, Trash2 } from "lucide-react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./voice-recorder.module.css";

export interface VoiceMessage {
  id: string;
  duration: number;
  /** Bar heights from 0 to 1, oldest first. */
  peaks: number[];
  from?: string;
  avatar?: string;
  meta?: string;
}

export interface VoiceRecorderProps {
  /** Messages already in the thread, oldest first. */
  defaultMessages?: VoiceMessage[];
  /** Called with each take sent into the thread. */
  onSend?: (message: VoiceMessage) => void;
  /** Called when a take is discarded with the trash button or Escape. */
  onCancel?: () => void;
  /** Seconds before simulated recording stops automatically. */
  maxDuration?: number;
  /** Meta line under messages sent from this recorder. */
  sentMeta?: string;
  /** Accessible name of the recorder and its thread. */
  label?: string;
  className?: string;
}

type Mode = "idle" | "recording" | "review";

type Draft = {
  duration: number;
  peaks: number[];
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function hashSeed(seed: number, index: number) {
  let value =
    (Math.imul(Math.round(seed * 100003), 2246822519) ^
      Math.imul(index + 1, 3266489917)) >>>
    0;
  value = Math.imul(value ^ (value >>> 15), 2246822507) >>> 0;
  value = Math.imul(value ^ (value >>> 13), 3266489909) >>> 0;
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
}

/**
 * Builds deterministic waveform peaks for a simulated voice take.
 */
export function voicePeaks(seed: number, duration: number) {
  const safeDuration = Math.max(0.1, Number.isFinite(duration) ? duration : 0.1);
  const count = Math.max(16, Math.min(48, Math.round(14 + safeDuration * 1.3)));
  return Array.from({ length: count }, (_, index) => {
    const low = hashSeed(seed, index * 2);
    const high = hashSeed(seed, index * 2 + 1);
    const envelope = 0.72 + Math.sin((index / count) * Math.PI) * 0.28;
    return clamp((0.12 + low * 0.41 + high * 0.47) * envelope, 0.12, 1);
  });
}

function livePeaks(seed: number, elapsed: number) {
  const frame = Math.floor(elapsed * 14);
  return Array.from({ length: 36 }, (_, index) => {
    const sourceIndex = ((index + frame * 2) % 108) + Math.round(seed * 19);
    const low = hashSeed(seed, sourceIndex);
    const high = hashSeed(seed + 17, sourceIndex * 3 + frame);
    return clamp(0.12 + low * 0.32 + high * 0.5, 0.12, 1);
  });
}

function formatClock(value: number, precise = false) {
  const safe = Math.max(0, Number.isFinite(value) ? value : 0);
  const totalTenths = precise ? Math.floor(safe * 10) : Math.round(safe);
  const minutes = Math.floor(totalTenths / (precise ? 600 : 60));
  const seconds = precise
    ? Math.floor((totalTenths % 600) / 10)
    : totalTenths % 60;
  const clock = `${minutes}:${String(seconds).padStart(2, "0")}`;
  return precise ? `${clock}.${totalTenths % 10}` : clock;
}

function Waveform({
  peaks,
  progress = 0,
  className,
}: {
  peaks: number[];
  progress?: number;
  className?: string;
}) {
  const bars = () =>
    peaks.map((peak, index) => (
      <span
        // Peaks are deterministic and never reorder.
        key={index}
        className={styles.waveBar}
        style={{ "--peak": clamp(peak, 0.12, 1) } as React.CSSProperties}
      />
    ));
  const played = `${100 - clamp(progress, 0, 1) * 100}%`;

  return (
    <span className={cx(styles.waveform, className)} aria-hidden="true">
      <span className={styles.waveLayer}>{bars()}</span>
      <span
        className={cx(styles.waveLayer, styles.wavePlayed)}
        style={{ clipPath: `inset(0 ${played} 0 0)` }}
      >
        {bars()}
      </span>
    </span>
  );
}

export const VoiceRecorder = React.forwardRef<
  HTMLElement,
  VoiceRecorderProps
>(function VoiceRecorder(
  {
    defaultMessages = [],
    onSend,
    onCancel,
    maxDuration = 60,
    sentMeta = "Just now",
    label = "Voice messages",
    className,
  },
  ref,
) {
  const uid = React.useId();
  const reduced = useReducedMotion() ?? false;
  const rootRef = React.useRef<HTMLElement>(null);
  const threadRef = React.useRef<HTMLOListElement>(null);
  const micRef = React.useRef<HTMLButtonElement>(null);
  const stopRef = React.useRef<HTMLButtonElement>(null);
  const sendRef = React.useRef<HTMLButtonElement>(null);
  const startedAtRef = React.useRef(0);
  const seedRef = React.useRef(1);
  const previousModeRef = React.useRef<Mode>("idle");
  const previousCountRef = React.useRef(defaultMessages.length);
  const previewTimeRef = React.useRef(0);
  const messageTimeRef = React.useRef(0);
  const [messages, setMessages] = React.useState<VoiceMessage[]>(
    () => defaultMessages,
  );
  const [mode, setMode] = React.useState<Mode>("idle");
  const [elapsed, setElapsed] = React.useState(0);
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [previewTime, setPreviewTime] = React.useState(0);
  const [previewPlaying, setPreviewPlaying] = React.useState(false);
  const [playingMessageId, setPlayingMessageId] = React.useState<string | null>(
    null,
  );
  const [messageCursorId, setMessageCursorId] = React.useState<string | null>(
    null,
  );
  const [messageTime, setMessageTime] = React.useState(0);
  const [announcement, setAnnouncement] = React.useState("");
  const hintId = React.useId();
  const safeMax = Math.max(
    0.1,
    Number.isFinite(maxDuration) ? maxDuration : 60,
  );
  const takeLayoutId = reduced ? undefined : `${uid}-take`;
  const layoutTransition = reduced ? { duration: 0 } : motionTokens.spring.morph;
  const faceEnter = reduced
    ? { opacity: 1 }
    : { opacity: 1, filter: "blur(0px)", scale: 1 };
  const faceInitial = reduced
    ? false
    : {
        opacity: 0,
        filter: `blur(${motionTokens.blur.subtle}px)`,
        scale: 0.97,
      };
  const faceExit = reduced
    ? { opacity: 0, transition: { duration: 0 } }
    : {
        opacity: 0,
        filter: `blur(${motionTokens.blur.subtle}px)`,
        scale: 0.985,
        transition: {
          duration: motionTokens.duration.exit,
          ease: motionTokens.ease.exit,
        },
      };
  const faceTransition = reduced
    ? { duration: 0 }
    : {
        duration: motionTokens.duration.standard,
        ease: motionTokens.ease.enter,
      };

  React.useImperativeHandle(ref, () => rootRef.current as HTMLElement, []);

  React.useEffect(() => {
    if (previousModeRef.current === mode) return;
    const previous = previousModeRef.current;
    previousModeRef.current = mode;
    if (mode === "recording") stopRef.current?.focus({ preventScroll: true });
    else if (mode === "review") sendRef.current?.focus({ preventScroll: true });
    else if (previous !== "idle") micRef.current?.focus({ preventScroll: true });
  }, [mode]);

  React.useEffect(() => {
    const node = threadRef.current;
    if (!node) return;
    const initial = previousCountRef.current === messages.length;
    const behavior: ScrollBehavior = initial || reduced ? "auto" : "smooth";
    if (typeof node.scrollTo === "function") {
      node.scrollTo({ top: node.scrollHeight, behavior });
    } else {
      node.scrollTop = node.scrollHeight;
    }
    previousCountRef.current = messages.length;
  }, [messages.length, reduced]);

  React.useEffect(() => {
    if (mode !== "recording") return;
    let frame = 0;
    const tick = (now: number) => {
      const next = Math.max(0, (now - startedAtRef.current) / 1000);
      if (next >= safeMax) {
        const duration = safeMax;
        setElapsed(duration);
        setDraft({ duration, peaks: voicePeaks(seedRef.current, duration) });
        setPreviewTime(0);
        previewTimeRef.current = 0;
        setPreviewPlaying(false);
        setMode("review");
        setAnnouncement(
          `Recording stopped at ${formatClock(duration)}. Ready to review.`,
        );
        return;
      }
      setElapsed(next);
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [mode, safeMax]);

  React.useEffect(() => {
    if (!previewPlaying || !draft || mode !== "review") return;
    let frame = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      const delta = Math.min(0.1, Math.max(0, (now - previous) / 1000));
      previous = now;
      const next = previewTimeRef.current + delta;
      if (next >= draft.duration) {
        previewTimeRef.current = 0;
        setPreviewTime(0);
        setPreviewPlaying(false);
        return;
      }
      previewTimeRef.current = next;
      setPreviewTime(next);
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [draft, mode, previewPlaying]);

  const playingMessage = messages.find(
    (message) => message.id === playingMessageId,
  );

  React.useEffect(() => {
    if (!playingMessage) return;
    let frame = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      const delta = Math.min(0.1, Math.max(0, (now - previous) / 1000));
      previous = now;
      const next = messageTimeRef.current + delta;
      if (next >= playingMessage.duration) {
        messageTimeRef.current = 0;
        setMessageTime(0);
        setPlayingMessageId(null);
        setMessageCursorId(null);
        return;
      }
      messageTimeRef.current = next;
      setMessageTime(next);
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [playingMessage]);

  const stopOtherPlayback = () => {
    setPreviewPlaying(false);
    setPlayingMessageId(null);
    setMessageCursorId(null);
    messageTimeRef.current = 0;
    setMessageTime(0);
  };

  const startRecording = () => {
    stopOtherPlayback();
    seedRef.current += 1;
    startedAtRef.current = performance.now();
    setElapsed(0);
    setDraft(null);
    setPreviewTime(0);
    previewTimeRef.current = 0;
    setMode("recording");
    setAnnouncement("Recording started.");
  };

  const stopRecording = () => {
    if (mode !== "recording") return;
    const duration = clamp(
      (performance.now() - startedAtRef.current) / 1000,
      0.1,
      safeMax,
    );
    setElapsed(duration);
    setDraft({ duration, peaks: voicePeaks(seedRef.current, duration) });
    setPreviewTime(0);
    previewTimeRef.current = 0;
    setPreviewPlaying(false);
    setMode("review");
    setAnnouncement(
      `Recording stopped at ${formatClock(duration)}. Ready to review.`,
    );
  };

  const discard = () => {
    if (mode === "idle") return;
    setMode("idle");
    setDraft(null);
    setElapsed(0);
    setPreviewTime(0);
    previewTimeRef.current = 0;
    setPreviewPlaying(false);
    setAnnouncement("Take discarded.");
    onCancel?.();
  };

  const togglePreview = () => {
    if (!draft) return;
    if (!previewPlaying && previewTimeRef.current >= draft.duration - 0.05) {
      previewTimeRef.current = 0;
      setPreviewTime(0);
    }
    setPreviewPlaying((current) => !current);
  };

  const send = () => {
    if (!draft) return;
    const ids = new Set(messages.map((message) => message.id));
    let index = messages.length + 1;
    let id = `voice-${index}`;
    while (ids.has(id)) {
      index += 1;
      id = `voice-${index}`;
    }
    const message: VoiceMessage = {
      id,
      duration: Number(draft.duration.toFixed(2)),
      peaks: draft.peaks,
      meta: sentMeta,
    };
    setMessages((current) => [...current, message]);
    onSend?.(message);
    setMode("idle");
    setDraft(null);
    setElapsed(0);
    setPreviewTime(0);
    previewTimeRef.current = 0;
    setPreviewPlaying(false);
    setAnnouncement(`Voice message sent, ${formatClock(message.duration)}.`);
  };

  const toggleMessage = (message: VoiceMessage) => {
    setPreviewPlaying(false);
    if (playingMessageId === message.id) {
      setPlayingMessageId(null);
      return;
    }
    if (playingMessageId !== message.id) {
      messageTimeRef.current = 0;
      setMessageTime(0);
    }
    setMessageCursorId(message.id);
    setPlayingMessageId(message.id);
  };

  const seekMessage = (message: VoiceMessage, value: number) => {
    setMessageCursorId(message.id);
    setPlayingMessageId(null);
    messageTimeRef.current = value;
    setMessageTime(value);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape" && mode !== "idle") {
      event.preventDefault();
      discard();
    }
  };

  const currentLivePeaks = livePeaks(seedRef.current, elapsed);
  const previewProgress =
    draft && draft.duration > 0 ? clamp(previewTime / draft.duration, 0, 1) : 0;

  return (
    <LayoutGroup id={uid}>
      <section
        ref={rootRef}
        className={cx(styles.root, className)}
        aria-label={label}
        aria-describedby={hintId}
        aria-busy={mode === "recording" || undefined}
        data-mode={mode}
        onKeyDown={onKeyDown}
      >
        <ol
          ref={threadRef}
          className={styles.thread}
          aria-label={`${label} history`}
          aria-live="polite"
        >
          <AnimatePresence initial={false}>
            {messages.length === 0 ? (
              <li key="empty" className={styles.empty}>
                No voice messages yet.
              </li>
            ) : (
              messages.map((message) => {
                const isPlaying = playingMessageId === message.id;
                const isActive = messageCursorId === message.id;
                const position = isActive ? messageTime : 0;
                const progress =
                  message.duration > 0
                    ? clamp(position / message.duration, 0, 1)
                    : 0;
                const from = message.from ?? "You";
                return (
                  <motion.li
                    key={message.id}
                    className={styles.message}
                    data-mine={message.from ? undefined : true}
                    initial={
                      reduced ? false : { opacity: 0, y: 7, scale: 0.985 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={faceTransition}
                  >
                    {message.from ? (
                      message.avatar ? (
                        <img
                          className={styles.avatar}
                          src={message.avatar}
                          alt=""
                          aria-hidden="true"
                        />
                      ) : (
                        <span className={styles.avatar} aria-hidden="true">
                          {message.from.slice(0, 1).toUpperCase()}
                        </span>
                      )
                    ) : null}
                    <div className={styles.messageBody}>
                      <motion.div
                        layout={reduced ? false : "position"}
                        transition={layoutTransition}
                        className={styles.bubble}
                      >
                        <button
                          type="button"
                          className={styles.playMessage}
                          aria-label={`${isPlaying ? "Pause" : "Play"} voice message from ${from}, ${formatClock(message.duration)}`}
                          onClick={() => toggleMessage(message)}
                        >
                          {isPlaying ? (
                            <Pause size={15} strokeWidth={1.7} aria-hidden="true" />
                          ) : (
                            <Play size={15} strokeWidth={1.7} aria-hidden="true" />
                          )}
                        </button>
                        <span className={styles.messageWave}>
                          <Waveform
                            peaks={message.peaks}
                            progress={progress}
                          />
                          <input
                            className={styles.messageScrubber}
                            type="range"
                            min={0}
                            max={Math.max(0.1, message.duration)}
                            step={0.1}
                            value={position}
                            aria-label={`Playback position for voice message from ${from}`}
                            aria-valuetext={`${formatClock(position)} of ${formatClock(message.duration)}`}
                            onChange={(event) =>
                              seekMessage(
                                message,
                                Number(event.currentTarget.value),
                              )
                            }
                          />
                        </span>
                        <span className={styles.bubbleTime} aria-hidden="true">
                          {isActive
                            ? formatClock(position)
                            : formatClock(message.duration)}
                        </span>
                      </motion.div>
                      {message.meta ? (
                        <span className={styles.messageMeta}>
                          {message.meta}
                        </span>
                      ) : null}
                    </div>
                  </motion.li>
                );
              })
            )}
          </AnimatePresence>
        </ol>

        <div className={styles.composer} data-phase={mode}>
          <AnimatePresence initial={false}>
            {mode === "idle" ? (
              <motion.div
                key="idle"
                className={styles.face}
                initial={faceInitial}
                animate={faceEnter}
                exit={faceExit}
                transition={faceTransition}
              >
                <span className={styles.hint}>Record a voice note</span>
                <motion.button
                  ref={micRef}
                  layoutId={takeLayoutId}
                  transition={layoutTransition}
                  type="button"
                  className={styles.micButton}
                  aria-label="Record voice note"
                  onClick={startRecording}
                >
                  <Mic size={20} strokeWidth={1.6} aria-hidden="true" />
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key="take"
                className={styles.face}
                initial={faceInitial}
                animate={faceEnter}
                exit={faceExit}
                transition={faceTransition}
              >
                <button
                  type="button"
                  className={styles.discardButton}
                  aria-label="Discard voice note"
                  onClick={discard}
                >
                  <Trash2 size={18} strokeWidth={1.6} aria-hidden="true" />
                </button>
                <motion.div
                  layoutId={takeLayoutId}
                  transition={layoutTransition}
                  className={styles.capsule}
                  data-phase={mode}
                >
                  <AnimatePresence initial={false} mode="popLayout">
                    {mode === "recording" ? (
                      <motion.div
                        key="recording"
                        className={styles.capsuleRow}
                        initial={
                          reduced
                            ? false
                            : {
                                opacity: 0,
                                filter: `blur(${motionTokens.blur.subtle}px)`,
                              }
                        }
                        animate={{ opacity: 1, filter: "blur(0px)" }}
                        exit={{
                          opacity: 0,
                          filter: `blur(${motionTokens.blur.subtle}px)`,
                        }}
                        transition={faceTransition}
                      >
                        <span className={styles.recordDot} aria-hidden="true" />
                        <span className={styles.timer} aria-hidden="true">
                          {formatClock(elapsed, true)}
                        </span>
                        <Waveform
                          peaks={currentLivePeaks}
                          className={styles.liveWaveform}
                        />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="review"
                        className={styles.capsuleRow}
                        initial={
                          reduced
                            ? false
                            : {
                                opacity: 0,
                                filter: `blur(${motionTokens.blur.subtle}px)`,
                              }
                        }
                        animate={{ opacity: 1, filter: "blur(0px)" }}
                        exit={{
                          opacity: 0,
                          filter: `blur(${motionTokens.blur.subtle}px)`,
                        }}
                        transition={faceTransition}
                      >
                        <button
                          type="button"
                          className={styles.previewButton}
                          aria-label={`${previewPlaying ? "Pause" : "Play"} preview${draft ? `, ${formatClock(draft.duration)}` : ""}`}
                          onClick={togglePreview}
                        >
                          {previewPlaying ? (
                            <Pause size={14} strokeWidth={1.6} aria-hidden="true" />
                          ) : (
                            <Play size={14} strokeWidth={1.6} aria-hidden="true" />
                          )}
                        </button>
                        <span className={styles.reviewWave}>
                          <Waveform
                            peaks={draft?.peaks ?? []}
                            progress={previewProgress}
                          />
                          <input
                            type="range"
                            min={0}
                            max={Math.max(0.1, draft?.duration ?? 0.1)}
                            step={0.1}
                            value={previewTime}
                            aria-label="Recorded voice note position"
                            aria-valuetext={`${formatClock(previewTime)} of ${formatClock(draft?.duration ?? 0)}`}
                            onChange={(event) => {
                              const value = Number(event.currentTarget.value);
                              setPreviewPlaying(false);
                              previewTimeRef.current = value;
                              setPreviewTime(value);
                            }}
                          />
                        </span>
                        <span className={styles.timer} aria-hidden="true">
                          {formatClock(draft?.duration ?? 0)}
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
                <button
                  ref={mode === "recording" ? stopRef : sendRef}
                  type="button"
                  className={styles.actionButton}
                  aria-label={
                    mode === "recording"
                      ? `Stop recording at ${formatClock(elapsed)}`
                      : "Send voice note"
                  }
                  onClick={mode === "recording" ? stopRecording : send}
                >
                  {mode === "recording" ? (
                    <Square
                      size={14}
                      strokeWidth={1.4}
                      fill="currentColor"
                      aria-hidden="true"
                    />
                  ) : (
                    <ArrowUp size={18} strokeWidth={1.6} aria-hidden="true" />
                  )}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <p id={hintId} className={styles.srOnly}>
          Use the microphone to start simulated recording. Escape discards a
          take while recording or reviewing.
        </p>
        <span className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </span>
      </section>
    </LayoutGroup>
  );
});
