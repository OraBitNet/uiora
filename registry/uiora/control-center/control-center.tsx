"use client";

import * as React from "react";
import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
  Ref,
} from "react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { Bell, Check, ChevronRight, Headphones, Monitor, Type, Volume2, VolumeX, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./control-center.module.css";

export interface FocusMode {
  id: string;
  label: string;
  icon: LucideIcon;
  description?: string;
  /** Starting length for the session dial, in minutes. */
  defaultMinutes?: number;
}

export interface ControlCenterChannel {
  id: string;
  label: string;
  description?: string;
  defaultOn?: boolean;
}

export interface ControlCenterPerson {
  id: string;
  name: string;
  avatar: string;
}

export interface ControlCenterState {
  focus: { mode: string; minutes: number; until: string } | null;
  notifications: boolean;
  channels: Record<string, boolean>;
  presenting: boolean;
  volume: number;
  textSize: number;
}

/**
 * A compact quick-settings panel for a workspace. Focus, Sound, and Display are tiles that grow into their
 * own detail with a shared frame; the focus detail holds a circular duration dial, the levels use meters that
 * stretch past their ends and spring back, and the channels below are immediate switches.
 * Use it for a handful of live settings. For a long form, use the individual controls directly.
 */
export interface ControlCenterProps {
  focusModes: FocusMode[];
  channels: ControlCenterChannel[];
  people?: ControlCenterPerson[];
  /** Initial alert volume, where 1 is full. */
  defaultVolume?: number;
  /** Initial text size, where 0.5 is the default size. */
  defaultTextSize?: number;
  /** Formats the end of a focus session. */
  formatTime?: (date: Date) => string;
  onStateChange?: (state: ControlCenterState) => void;
  label?: string;
  className?: string;
}

type DetailKey = "focus" | "channels" | "sound" | "display";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const rubber = (distance: number, size: number) => Math.sign(distance) * (1 - 1 / (Math.abs(distance) * 0.55 / size + 1)) * size;
const subscribe = () => () => {};

function useHydratedReducedMotion() {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  return !!useReducedMotion() && hydrated;
}

const normalVolume = (value: number) => clamp(value > 1 ? value / 100 : value, 0, 1);
const normalText = (value: number) => clamp(value > 1 ? value / 100 : value, 0, 1);

function textPercent(value: number) {
  const normalized = clamp(value, 0, 1);
  return Math.round(normalized <= 0.5 ? 85 + normalized * 30 : 100 + (normalized - 0.5) * 60);
}

const defaultFormatTime = (date: Date) => date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

interface MeterProps {
  label: string;
  value: number;
  icon: ReactNode;
  trailing?: ReactNode;
  format: (value: number) => string;
  formatAria?: (value: number) => string;
  onChange: (value: number) => void;
  onCommit: (value: number) => void;
  pageStep: number;
  reduced: boolean;
}

/** A segmented level meter that follows the pointer, stretches at the ends, and settles with a spring. */
function Meter({ label, value, icon, trailing, format, formatAria, onChange, onCommit, pageStep, reduced }: MeterProps) {
  const id = useId();
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointer: number; rect: DOMRect } | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const shown = preview ?? value;
  const clamped = clamp(shown, 0, 1);
  const overflow = Math.max(0, -shown) + Math.max(0, shown - 1);
  const filled = Math.round(clamped * 20);

  const position = (clientX: number, rect: DOMRect) => (clientX - rect.left) / (rect.width || 1);

  const apply = (raw: number) => {
    const stretched = raw < 0 ? rubber(raw, 0.22) : raw > 1 ? 1 + rubber(raw - 1, 0.22) : raw;
    setPreview(stretched);
    onChange(clamp(stretched, 0, 1));
  };

  function down(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    event.preventDefault();
    event.currentTarget.dataset.pointer = "true";
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = { pointer: event.pointerId, rect };
    apply(position(event.clientX, rect));
  }

  function move(event: ReactPointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    apply(position(event.clientX, state.rect));
  }

  function up(event: ReactPointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture?.(event.pointerId);
    const final = clamp(preview ?? value, 0, 1);
    setPreview(null);
    onCommit(final);
  }

  function key(event: ReactKeyboardEvent<HTMLDivElement>) {
    let next: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next = value + 0.01;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = value - 0.01;
    else if (event.key === "PageUp") next = value + pageStep;
    else if (event.key === "PageDown") next = value - pageStep;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = 1;
    if (next === null) return;
    delete event.currentTarget.dataset.pointer;
    event.preventDefault();
    const settled = clamp(Number(next.toFixed(3)), 0, 1);
    onChange(settled);
    onCommit(settled);
  }

  return (
    <div className={styles.meter}>
      <div className={styles.meterHead}>
        <span className={styles.meterIcon} aria-hidden="true">{icon}</span>
        <span id={id} className={styles.meterLabel}>{label}</span>
        {trailing ? <span className={styles.meterTrailing} aria-hidden="true">{trailing}</span> : null}
        <span className={styles.meterValue} aria-hidden="true">{format(value)}</span>
      </div>
      <div
        ref={trackRef}
        className={styles.meterTrack}
        role="slider"
        tabIndex={0}
        aria-labelledby={id}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clamped * 100)}
        aria-valuetext={formatAria?.(value) ?? format(value)}
        aria-orientation="horizontal"
        data-dragging={preview !== null || undefined}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onLostPointerCapture={up}
        onKeyDown={key}
      >
        <span
          className={styles.segments}
          aria-hidden="true"
          style={{ transform: overflow > 0 && !reduced ? `scaleX(${1 + overflow * 0.14})` : undefined, transformOrigin: shown < 0 ? "left center" : "right center" }}
        >
          {Array.from({ length: 20 }, (_, index) => (
            <span key={index} data-fill={index < filled ? "" : undefined} />
          ))}
        </span>
      </div>
    </div>
  );
}

interface DialProps {
  minutes: number;
  untilText: string;
  onChange: (minutes: number) => void;
  onCommit: (minutes: number) => void;
  reduced: boolean;
}

/** A 270-degree session dial. The pointer angle is the value; past either end it gives like a band. */
function Dial({ minutes, untilText, onChange, onCommit, reduced }: DialProps) {
  const dialRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointer: number } | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const shown = clamp(preview ?? minutes, 5, 120);
  const angle = ((shown - 5) / 115) * 360;
  const progress = (shown - 5) / 115;

  const pressedValue = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = dialRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = event.clientX - (rect.left + rect.width / 2);
    const y = event.clientY - (rect.top + rect.height / 2);
    let fromTop = (Math.atan2(x, -y) * 180) / Math.PI;
    if (fromTop < 0) fromTop += 360;
    const fraction = fromTop / 360;
    const raw = 5 + fraction * 115;
    return raw;
  };

  function down(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.preventDefault();
    event.currentTarget.dataset.pointer = "true";
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = { pointer: event.pointerId };
    const next = pressedValue(event);
    if (next !== null) {
      setPreview(next);
      onChange(clamp(Math.round(next), 5, 120));
    }
  }

  function move(event: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current || drag.current.pointer !== event.pointerId) return;
    const next = pressedValue(event);
    if (next === null) return;
    setPreview(next);
    onChange(clamp(Math.round(next), 5, 120));
  }

  function up(event: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current || drag.current.pointer !== event.pointerId) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture?.(event.pointerId);
    const settled = clamp(Math.round((preview ?? minutes) / 5) * 5, 5, 120);
    setPreview(null);
    onCommit(settled);
  }

  function key(event: ReactKeyboardEvent<HTMLDivElement>) {
    let next: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next = minutes + 5;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = minutes - 5;
    else if (event.key === "PageUp") next = minutes + 15;
    else if (event.key === "PageDown") next = minutes - 15;
    else if (event.key === "Home") next = 5;
    else if (event.key === "End") next = 120;
    if (next === null) return;
    delete event.currentTarget.dataset.pointer;
    event.preventDefault();
    const settled = clamp(next, 5, 120);
    onChange(settled);
    onCommit(settled);
  }

  return (
    <div className={styles.dialWrap}>
      <div
        ref={dialRef}
        className={styles.dial}
        role="slider"
        tabIndex={0}
        aria-label="Session length"
        aria-valuemin={5}
        aria-valuemax={120}
        aria-valuenow={Math.round(shown)}
        aria-valuetext={`${Math.round(shown)} minutes`}
        data-dragging={preview !== null || undefined}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onLostPointerCapture={up}
        onKeyDown={key}
      >
        <svg className={styles.dialSvg} viewBox="0 0 164 164" fill="none" aria-hidden="true">
          {Array.from({ length: 36 }, (_, index) => {
            const tickAngle = (index / 36) * 360;
            const major = index % 6 === 0;
            return (
              <line
                key={index}
                className={styles.dialTick}
                data-major={major || undefined}
                x1="82"
                y1={major ? "8" : "10"}
                x2="82"
                y2={major ? "15" : "14"}
                transform={`rotate(${tickAngle} 82 82)`}
              />
            );
          })}
          <circle className={styles.dialTrack} cx="82" cy="82" r="66" pathLength="100" transform="rotate(-90 82 82)" />
          <circle className={styles.dialArc} cx="82" cy="82" r="66" pathLength="100" strokeDasharray={`${progress * 100} 100`} transform="rotate(-90 82 82)" />
        </svg>
        <span className={styles.dialArm} style={{ transform: `rotate(${angle}deg)`, transition: preview !== null || reduced ? "none" : undefined }}>
          <span className={styles.dialKnob} />
        </span>
        <span className={styles.dialCenter} aria-hidden="true">
          <span className={styles.dialCount}>{Math.round(shown)}<span className={styles.dialUnit}>min</span></span>
          <span className={styles.dialUntil}>{untilText}</span>
        </span>
      </div>
    </div>
  );
}

interface DetailFrameProps {
  detail: DetailKey;
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  onBack: () => void;
  reduced: boolean;
  register: (node: HTMLDivElement | null) => void;
}

function DetailFrame({ detail, title, icon, children, onBack, reduced, register }: DetailFrameProps) {
  const titleId = useId();
  return (
    <motion.div
      ref={register}
      layoutId={reduced ? undefined : `cc-${detail}`}
      className={styles.detail}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      initial={false}
      transition={reduced ? { duration: 0 } : motionTokens.spring.morph}
    >
      <div className={styles.detailHead}>
        {icon ? (
          <motion.span
            layoutId={reduced ? undefined : `cc-${detail}-icon`}
            layout="position"
            className={styles.tileIcon}
            data-active=""
            aria-hidden="true"
          >
            {icon}
          </motion.span>
        ) : null}
        <motion.h2
          layoutId={reduced ? undefined : `cc-${detail}-title`}
          layout="position"
          id={titleId}
          className={styles.detailTitle}
        >
          {title}
        </motion.h2>
        <motion.button
          layoutId={reduced ? undefined : `cc-${detail}-action`}
          layout="position"
          type="button"
          className={styles.back}
          aria-label="Close"
          onClick={onBack}
        >
          <X size={17} strokeWidth={1.8} aria-hidden="true" />
        </motion.button>
      </div>
      <motion.div
        layout="position"
        className={styles.detailBody}
        initial={reduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: reduced ? 0 : motionTokens.duration.standard,
          ease: [...motionTokens.ease.enter],
        }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

export const ControlCenter = React.forwardRef<HTMLElement, ControlCenterProps>(function ControlCenter(
  {
    focusModes,
    channels,
    people = [],
    defaultVolume = 0.6,
    defaultTextSize = 0.5,
    formatTime = defaultFormatTime,
    onStateChange,
    label = "Quick settings",
    className,
  }: ControlCenterProps,
  ref: Ref<HTMLElement>,
) {
  const reduced = useHydratedReducedMotion();
  const rootRef = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLElement, []);
  const [volume, setVolume] = useState(() => normalVolume(defaultVolume));
  const [textSize, setTextSize] = useState(() => normalText(defaultTextSize));
  const [focus, setFocus] = useState<ControlCenterState["focus"]>(null);
  const [channelState, setChannelState] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(channels.map((channel) => [channel.id, channel.defaultOn ?? true])),
  );
  const [presenting, setPresenting] = useState(false);
  const [clock, setClock] = useState(() => Date.now());
  const [detail, setDetail] = useState<DetailKey | null>(null);
  const [draftMode, setDraftMode] = useState(() => focusModes[0]?.id ?? "");
  const [draftMinutes, setDraftMinutes] = useState(() => focusModes[0]?.defaultMinutes ?? 45);
  const [announcement, setAnnouncement] = useState("");
  const detailRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<DetailKey | null>(null);
  const chevronRefs = useRef(new Map<DetailKey, HTMLButtonElement>());
  const firstEmit = useRef(true);

  const notifications = Object.values(channelState).some(Boolean);
  const remaining = focus ? Math.max(0, Math.ceil((new Date(focus.until).getTime() - clock) / 60000)) : 0;

  useEffect(() => {
    if (!focus) return;
    const timer = window.setInterval(() => setClock(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, [focus]);

  useEffect(() => {
    if (focus && new Date(focus.until).getTime() <= clock) {
      setFocus(null);
      setAnnouncement("Focus session finished");
    }
  }, [clock, focus]);

  // One state shape for persistence. Focus draft edits are not included until Start or Update is pressed.
  useEffect(() => {
    if (firstEmit.current) {
      firstEmit.current = false;
      return;
    }
    onStateChange?.({
      focus,
      notifications,
      channels: channelState,
      presenting,
      volume,
      textSize,
    });
  }, [channelState, focus, notifications, onStateChange, presenting, textSize, volume]);

  const openDetail = (key: DetailKey) => {
    setDraftMode(focus?.mode ?? focusModes[0]?.id ?? "");
    setDraftMinutes(focus ? Math.max(5, remaining) : (focusModes[0]?.defaultMinutes ?? 45));
    returnFocus.current = null;
    setDetail(key);
  };

  const closeDetail = () => {
    if (!detail) return;
    returnFocus.current = detail;
    setDetail(null);
  };

  // Focus enters the detail, cycles inside it, and returns to the chevron that opened it.
  useEffect(() => {
    if (!detail) {
      const target = returnFocus.current;
      if (!target) return;
      returnFocus.current = null;
      const frame = requestAnimationFrame(() => chevronRefs.current.get(target)?.focus({ preventScroll: true }));
      return () => cancelAnimationFrame(frame);
    }
    const node = detailRef.current;
    if (!node) return;
    const frame = requestAnimationFrame(() => {
      const preferred = node.querySelector<HTMLElement>("[aria-checked='true'], [role='slider'], button");
      preferred?.focus({ preventScroll: true });
    });
    const focusables = () => Array.from(node.querySelectorAll<HTMLElement>(
      "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])",
    ));
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closeDetail();
        return;
      }
      if (event.key !== "Tab") return;
      const list = focusables();
      const first = list[0];
      const last = list[list.length - 1];
      if (!first || !last) {
        event.preventDefault();
        node.focus({ preventScroll: true });
        return;
      }
      if (event.shiftKey && (document.activeElement === first || document.activeElement === node)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as Node | null;
      if (target && node.contains(target)) return;
      node.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [detail]);

  const startFocus = (modeId: string, minutes: number) => {
    const mode = focusModes.find((entry) => entry.id === modeId);
    if (!mode) return;
    setFocus({
      mode: mode.id,
      minutes,
      until: new Date(Date.now() + minutes * 60000).toISOString(),
    });
    setAnnouncement(`${mode.label} session started for ${minutes} minutes`);
  };

  const endFocus = () => {
    setFocus(null);
    setAnnouncement("Focus session ended");
  };

  const toggleFocus = () => {
    if (focus) {
      endFocus();
      return;
    }
    const mode = focusModes[0];
    if (mode) startFocus(mode.id, mode.defaultMinutes ?? 45);
  };

  const toggleChannel = (channel: ControlCenterChannel) => {
    const next = !channelState[channel.id];
    setChannelState((current) => ({ ...current, [channel.id]: next }));
    setAnnouncement(`${channel.label} ${next ? "on" : "off"}`);
  };

  const toggleAllChannels = () => {
    const next = !notifications;
    setChannelState(Object.fromEntries(channels.map((channel) => [channel.id, next])));
    setAnnouncement(next ? "Notifications on" : "Notifications off");
  };

  const chooseMode = (modeId: string) => {
    setDraftMode(modeId);
  };

  const onModeKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!focusModes.length) return;
    const current = Math.max(0, focusModes.findIndex((mode) => mode.id === draftMode));
    let next: number | null = null;
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (current - 1 + focusModes.length) % focusModes.length;
    else if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (current + 1) % focusModes.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = focusModes.length - 1;
    if (next === null) return;
    event.preventDefault();
    const mode = focusModes[next];
    if (mode) {
      chooseMode(mode.id);
      requestAnimationFrame(() => {
        const buttons = detailRef.current?.querySelectorAll<HTMLButtonElement>("[role='radio']");
        buttons?.[next]?.focus({ preventScroll: true });
      });
    }
  };

  const selectedMode = focusModes.find((mode) => mode.id === draftMode) ?? focusModes[0];
  const draftUntil = new Date(Date.now() + draftMinutes * 60000);
  const activeMode = focus ? focusModes.find((mode) => mode.id === focus.mode) : undefined;

  const panel = (
    <section
      ref={rootRef}
      className={[styles.panel, className].filter(Boolean).join(" ")}
      aria-label={label}
      data-detail={detail ?? undefined}
    >
      <div className={styles.panelInner} inert={detail ? true : undefined} aria-hidden={detail ? true : undefined}>
        <div className={styles.grid}>
          <div className={styles.slot} data-wide="">
            {detail !== "focus" ? (
              <motion.div
                layoutId={reduced ? undefined : "cc-focus"}
                className={styles.tileSurface}
                data-active={focus ? "" : undefined}
                transition={reduced ? { duration: 0 } : motionTokens.spring.morph}
              >
                <button type="button" className={styles.tileMain} data-wide="" aria-pressed={!!focus} onClick={toggleFocus}>
                  <motion.span
                    layoutId={reduced ? undefined : "cc-focus-icon"}
                    layout="position"
                    className={styles.tileIcon}
                    data-active={focus ? "" : undefined}
                  >
                    {activeMode ? <activeMode.icon size={19} strokeWidth={1.6} aria-hidden="true" /> : <Headphones size={19} strokeWidth={1.6} aria-hidden="true" />}
                  </motion.span>
                  <span className={styles.tileText}>
                    <motion.span
                      layoutId={reduced ? undefined : "cc-focus-title"}
                      layout="position"
                      className={styles.tileTitle}
                    >
                      Focus
                    </motion.span>
                    <motion.span layout="position" className={styles.tileStatus}>
                      {focus ? `${activeMode?.label ?? "Session"} · ${remaining} min` : "Off"}
                    </motion.span>
                  </span>
                </button>
                {focusModes.length > 0 && (
                  <motion.button
                    layoutId={reduced ? undefined : "cc-focus-action"}
                    layout="position"
                    ref={(node) => { if (node) chevronRefs.current.set("focus", node); else chevronRefs.current.delete("focus"); }}
                    type="button"
                    className={styles.tileExpand}
                    data-wide=""
                    aria-label="Focus session settings"
                    aria-haspopup="dialog"
                    onClick={() => openDetail("focus")}
                  >
                    <ChevronRight size={16} strokeWidth={1.7} aria-hidden="true" />
                  </motion.button>
                )}
              </motion.div>
            ) : null}
          </div>
          <div className={styles.slot}>
            {detail !== "channels" ? (
              <motion.div
                layoutId={reduced ? undefined : "cc-channels"}
                className={styles.tileSurface}
                data-active={notifications ? "" : undefined}
                transition={reduced ? { duration: 0 } : motionTokens.spring.morph}
              >
                <button type="button" className={styles.tileMain} aria-pressed={notifications} onClick={toggleAllChannels}>
                  <motion.span
                    layoutId={reduced ? undefined : "cc-channels-icon"}
                    layout="position"
                    className={styles.tileIcon}
                    data-active={notifications ? "" : undefined}
                  >
                    <Bell size={18} strokeWidth={1.6} aria-hidden="true" />
                  </motion.span>
                  <span className={styles.tileText}>
                    <motion.span
                      layoutId={reduced ? undefined : "cc-channels-title"}
                      layout="position"
                      className={styles.tileTitle}
                    >
                      Notifications
                    </motion.span>
                    <motion.span layout="position" className={styles.tileStatus}>
                      {Object.values(channelState).filter(Boolean).length} of {channels.length} channels
                    </motion.span>
                  </span>
                </button>
                <motion.button
                  layoutId={reduced ? undefined : "cc-channels-action"}
                  layout="position"
                  ref={(node) => { if (node) chevronRefs.current.set("channels", node); else chevronRefs.current.delete("channels"); }}
                  type="button"
                  className={styles.tileExpand}
                  aria-label="Notification settings"
                  aria-haspopup="dialog"
                  onClick={() => openDetail("channels")}
                >
                  <ChevronRight size={16} strokeWidth={1.7} aria-hidden="true" />
                </motion.button>
              </motion.div>
            ) : null}
          </div>
          <div className={styles.slot}>
            {detail !== "display" ? (
              <motion.div
                layoutId={reduced ? undefined : "cc-display"}
                className={styles.tileSurface}
                data-active={presenting ? "" : undefined}
                transition={reduced ? { duration: 0 } : motionTokens.spring.morph}
              >
                <button type="button" className={styles.tileMain} aria-pressed={presenting} onClick={() => setPresenting(value => !value)}>
                  <motion.span
                    layoutId={reduced ? undefined : "cc-display-icon"}
                    layout="position"
                    className={styles.tileIcon}
                    data-active={presenting ? "" : undefined}
                  >
                    <Monitor size={18} strokeWidth={1.6} aria-hidden="true" />
                  </motion.span>
                  <span className={styles.tileText}>
                    <motion.span
                      layoutId={reduced ? undefined : "cc-display-title"}
                      layout="position"
                      className={styles.tileTitle}
                    >
                      Presenting
                    </motion.span>
                    <motion.span layout="position" className={styles.tileStatus}>
                      {presenting ? "On" : "Off"}
                    </motion.span>
                  </span>
                </button>
                <motion.button
                  layoutId={reduced ? undefined : "cc-display-action"}
                  layout="position"
                  ref={(node) => { if (node) chevronRefs.current.set("display", node); else chevronRefs.current.delete("display"); }}
                  type="button"
                  className={styles.tileExpand}
                  aria-label="Presentation settings"
                  aria-haspopup="dialog"
                  onClick={() => openDetail("display")}
                >
                  <ChevronRight size={16} strokeWidth={1.7} aria-hidden="true" />
                </motion.button>
              </motion.div>
            ) : null}
          </div>
          <div className={styles.meters}>
            <Meter
              label="Alert volume"
              value={volume}
              icon={volume > 0 ? <Volume2 size={16} strokeWidth={1.7} aria-hidden="true" /> : <VolumeX size={16} strokeWidth={1.7} aria-hidden="true" />}
              format={(value) => `${Math.round(value * 100)}%`}
              formatAria={(value) => `${Math.round(value * 100)} percent`}
              onChange={setVolume}
              onCommit={setVolume}
              pageStep={0.1}
              reduced={reduced}
            />
            <Meter
              label="Text size"
              value={textSize}
              icon={<span className={styles.textSizeGlyph}>Aa</span>}
              trailing={<span className={styles.textSizeGlyph}>Aa</span>}
              format={() => `${textPercent(textSize)}%`}
              formatAria={() => `${textPercent(textSize)} percent`}
              onChange={setTextSize}
              onCommit={setTextSize}
              pageStep={0.15}
              reduced={reduced}
            />
          </div>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {detail && (
          <motion.div
            key="scrim"
            className={styles.scrim}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : motionTokens.duration.standard }}
            onClick={closeDetail}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>
      {detail && (
        <>
          {detail === "focus" && (
            <DetailFrame
              detail="focus"
              title="Focus"
              icon={selectedMode ? <selectedMode.icon size={19} strokeWidth={1.6} /> : <Headphones size={19} strokeWidth={1.6} />}
              onBack={closeDetail}
              reduced={reduced}
              register={(node) => { detailRef.current = node; }}
            >
              <div className={styles.modes} role="radiogroup" aria-label="Focus mode" onKeyDown={onModeKeyDown}>
                {focusModes.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    role="radio"
                    className={styles.mode}
                    aria-checked={draftMode === mode.id}
                    tabIndex={draftMode === mode.id ? 0 : -1}
                    onClick={() => chooseMode(mode.id)}
                  >
                    <span>{mode.label}</span>
                  </button>
                ))}
              </div>
              {selectedMode?.description && <p className={styles.modeNote}>{selectedMode.description}</p>}
              <Dial
                minutes={draftMinutes}
                untilText={`Until ${formatTime(draftUntil)}`}
                onChange={setDraftMinutes}
                onCommit={setDraftMinutes}
                reduced={reduced}
              />
              <div className={styles.actions}>
                {focus && (
                  <button type="button" className={styles.secondary} onClick={() => { endFocus(); closeDetail(); }}>
                    End session
                  </button>
                )}
                <button
                  type="button"
                  className={styles.primary}
                  onClick={() => {
                    startFocus(draftMode, draftMinutes);
                    closeDetail();
                  }}
                >
                  <Check size={16} strokeWidth={2} aria-hidden="true" />
                  {focus ? "Update session" : "Start session"}
                </button>
              </div>
              {people.length > 0 && (
                <div className={styles.detailPeople}>
                  <span className={styles.avatars} aria-hidden="true">
                    {people.slice(0, 4).map((person) => <img key={person.id} src={person.avatar} alt="" />)}
                  </span>
                  <span>These people can still reach you.</span>
                </div>
              )}
            </DetailFrame>
          )}
          {detail === "channels" && (
            <DetailFrame
              detail="channels"
              title="Notifications"
              icon={<Bell size={19} strokeWidth={1.6} />}
              onBack={closeDetail}
              reduced={reduced}
              register={(node) => { detailRef.current = node; }}
            >
              <p className={styles.detailLead}>Choose where this workspace can reach you.</p>
              <div className={styles.channels}>
                {channels.map((channel) => {
                  const on = !!channelState[channel.id];
                  return (
                    <div className={styles.channelRow} key={channel.id}>
                      <span className={styles.channelText}>
                        <span className={styles.channelLabel}>{channel.label}</span>
                        {channel.description && <span className={styles.channelDescription}>{channel.description}</span>}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        className={styles.switch}
                        aria-checked={on}
                        aria-label={channel.label}
                        data-on={on ? "" : undefined}
                        onClick={() => toggleChannel(channel)}
                      >
                        <span className={styles.switchThumb} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </DetailFrame>
          )}
          {detail === "sound" && (
            <DetailFrame
              detail="sound"
              title="Sound"
              icon={<Volume2 size={19} strokeWidth={1.6} />}
              onBack={closeDetail}
              reduced={reduced}
              register={(node) => { detailRef.current = node; }}
            >
              <p className={styles.detailLead}>Set how loudly alerts arrive in this workspace.</p>
              <Meter
                label="Alert volume"
                value={volume}
                icon={volume > 0 ? <Volume2 size={16} strokeWidth={1.7} aria-hidden="true" /> : <VolumeX size={16} strokeWidth={1.7} aria-hidden="true" />}
                format={(value) => value === 0 ? "Muted" : `${Math.round(value * 100)} percent`}
                onChange={setVolume}
                onCommit={setVolume}
                pageStep={0.1}
                reduced={reduced}
              />
              <div className={styles.toneRow}>
                <span className={styles.toneLabel}>Texture</span>
                <span className={styles.toneValue}>Soft attack · short decay</span>
              </div>
            </DetailFrame>
          )}
          {detail === "display" && (
            <DetailFrame
              detail="display"
              title="Display"
              icon={<Monitor size={19} strokeWidth={1.6} />}
              onBack={closeDetail}
              reduced={reduced}
              register={(node) => { detailRef.current = node; }}
            >
              <p className={styles.detailLead}>Adjust the reading size across this panel.</p>
              <Meter
                label="Text size"
                value={textSize}
                icon={<Type size={16} strokeWidth={1.7} aria-hidden="true" />}
                format={() => `${textPercent(textSize)} percent`}
                onChange={setTextSize}
                onCommit={setTextSize}
                pageStep={0.15}
                reduced={reduced}
              />
              <div className={styles.preview} style={{ "--cc-preview-scale": String(0.85 + textSize * 0.45) } as CSSProperties}>
                <span className={styles.previewKicker}>Preview</span>
                <span className={styles.previewText}>A quieter way to work.</span>
                <span className={styles.previewSub}>The panel keeps its shape while the words grow.</span>
              </div>
            </DetailFrame>
          )}
        </>
      )}
      <span className={styles.srOnly} role="status" aria-live="polite">{announcement}</span>
    </section>
  );

  return <MotionConfig reducedMotion="user">{panel}</MotionConfig>;
});

export default ControlCenter;
