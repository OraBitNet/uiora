"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import type { CSSProperties, ReactNode, Ref } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { Archive, Check, RotateCcw, Trash2, TriangleAlert } from "lucide-react";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./undo-toast.module.css";

export interface UndoAction {
  /** Stable id used by shortcuts and the toast summary. */
  id: string;
  label: string;
  /** Past-tense word used in the toast, such as "Archived". */
  done: string;
  icon?: ReactNode;
}

export type UndoEntryStatus = "removed" | "restoring" | "restored";

export interface UndoEntry<T> {
  key: string;
  item: T;
  index: number;
  kind: string;
  status: UndoEntryStatus;
  restoredAt: number | null;
}

export interface UndoRowContext {
  /** True while the row is tucked away. */
  removed: boolean;
  /** True while an undo is being confirmed. */
  restoring: boolean;
  /** Timestamp of the last restore, for a one-off highlight. */
  restoredAt: number | null;
  index: number;
  remove: (kind?: string) => void;
}

export interface UndoToastHandle {
  remove: (key: string, kind?: string) => void;
  undo: () => void;
  commit: () => void;
}

export interface UndoToastProps<T> {
  /** Accessible name of the list. */
  label: string;
  getKey: (item: T) => string;
  renderItem: (item: T, context: UndoRowContext) => ReactNode;
  items?: T[];
  defaultItems?: T[];
  onItemsChange?: (items: T[]) => void;
  /** Row actions, in menu order. Defaults to Archive and Delete. */
  actions?: UndoAction[];
  noun?: [string, string];
  /** Milliseconds the toast stays before the removal is kept. Defaults to 6000. */
  duration?: number;
  onRemove?: (item: T, kind: string) => void;
  onUndo?: (entries: UndoEntry<T>[]) => void | Promise<void>;
  onCommit?: (entries: UndoEntry<T>[]) => void | Promise<void>;
  /** Global undo shortcut. Defaults to true. */
  undoShortcut?: boolean;
  pauseOnHover?: boolean;
  empty?: ReactNode;
  toastPlacement?: "container" | "viewport";
  className?: string;
  style?: CSSProperties;
  ref?: Ref<UndoToastHandle>;
}

const DEFAULT_ACTIONS: UndoAction[] = [
  { id: "archive", label: "Archive", done: "Archived", icon: <Archive size={15} /> },
  { id: "delete", label: "Delete", done: "Deleted", icon: <Trash2 size={15} /> },
];

const RING_RADIUS = 10;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const cx = (...parts: Array<string | false | null | undefined>) =>
  parts.filter(Boolean).join(" ");

function isEditableTarget(target: EventTarget | null) {
  const element = target as HTMLElement | null;
  if (!element) return false;
  const tag = element.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    element.isContentEditable
  );
}

function pluralWord(count: number, noun: [string, string]) {
  return count === 1 ? noun[0] : noun[1];
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * A list with a second chance: rows collapse in place, one toast summarises every removal, and Undo (or the undo
 * shortcut) puts each row back exactly where it was. Timers pause while the toast is hovered or focused.
 */
export function UndoToast<T>({
  label,
  getKey,
  renderItem,
  items,
  defaultItems = [],
  onItemsChange,
  actions = DEFAULT_ACTIONS,
  noun = ["item", "items"],
  duration = 6000,
  onRemove,
  onUndo,
  onCommit,
  undoShortcut = true,
  pauseOnHover = true,
  empty = "Nothing left.",
  toastPlacement = "container",
  className,
  style,
  ref,
}: UndoToastProps<T>) {
  const reduce = useReducedMotion() ?? false;
  const [innerItems, setInnerItems] = useState<T[]>(defaultItems);
  const currentItems = items ?? innerItems;
  const itemsRef = useRef(currentItems);
  itemsRef.current = currentItems;

  const [removed, setRemoved] = useState<UndoEntry<T>[]>([]);
  const removedRef = useRef(removed);
  removedRef.current = removed;
  const [phase, setPhase] = useState<
    "idle" | "live" | "committing" | "restored" | "error"
  >("idle");
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [resetToken, setResetToken] = useState(0);
  const [seconds, setSeconds] = useState(Math.max(1, Math.ceil(duration / 1000)));
  const [announcement, setAnnouncement] = useState("");
  const [isApple, setIsApple] = useState(false);

  const ring = useMotionValue(1);
  const ringOffset = useTransform(ring, value => RING_CIRCUMFERENCE * (1 - value));
  const remainingRef = useRef(duration);
  const deadlineRef = useRef(0);
  const rowNodes = useRef(new Map<string, HTMLLIElement>());
  const undoButtonRef = useRef<HTMLButtonElement | null>(null);

  const actionById = useMemo(
    () => new Map(actions.map(action => [action.id, action])),
    [actions],
  );

  const busy = phase === "committing" || removed.some(entry => entry.status === "restoring");
  const paused =
    phase !== "live" ||
    !removed.length ||
    busy ||
    (pauseOnHover && hovered) ||
    focused ||
    tabHidden;

  const commitRef = useRef<() => void>(() => {});
  const undoRef = useRef<() => void>(() => {});

  useEffect(() => {
    setIsApple(/Mac|iPhone|iPad|iPod/.test(navigator.platform));
  }, []);

  useEffect(() => {
    const listener = () => setTabHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", listener);
    return () => document.removeEventListener("visibilitychange", listener);
  }, []);

  const shortcutLabel = isApple ? "⌘Z" : "Ctrl Z";

  const summary = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of removed) {
      if (entry.status === "restored") continue;
      counts.set(entry.kind, (counts.get(entry.kind) ?? 0) + 1);
    }
    const parts = actions
      .filter(action => counts.has(action.id))
      .map(action => {
        const count = counts.get(action.id) ?? 0;
        return count === 1 ? action.done : `${count} ${action.done.toLowerCase()}`;
      });
    if (!parts.length) return "";
    if (parts.length > 1) return parts.join(", ");
    const first = actions.find(action => counts.has(action.id));
    const count = first ? counts.get(first.id) ?? 0 : 0;
    if (count === 1) return `${capitalize(noun[0])} ${first?.done.toLowerCase() ?? ""}`.trim();
    return `${count} ${noun[1]} ${first?.done.toLowerCase() ?? ""}`.trim();
  }, [actions, noun, removed]);

  const removedCount = removed.filter(entry => entry.status !== "restored").length;
  const restoredCount = removed.filter(entry => entry.status === "restored").length;
  const messageCount = phase === "restored" ? restoredCount : removedCount;

  useEffect(() => {
    if (phase === "live" && messageCount) {
      setAnnouncement(
        `${summary}. Press ${isApple ? "Command Z" : "Control Z"} or the Undo button to undo.`,
      );
    } else if (phase === "restored" && messageCount) {
      setAnnouncement(`${messageCount} ${pluralWord(messageCount, noun)} restored.`);
    } else if (phase === "error") {
      setAnnouncement("Couldn't save changes. The items are back.");
    }
  }, [phase, messageCount, summary, noun, isApple]);

  const focusRow = useCallback((key?: string) => {
    if (!key) {
      undoButtonRef.current?.focus();
      return;
    }
    const node = rowNodes.current.get(key);
    const target = node?.querySelector<HTMLElement>('button, [tabindex="0"], a[href]');
    (target ?? node)?.focus();
  }, []);

  const remove = useCallback(
    (key: string, kind?: string) => {
      if (phaseRef.current === "committing") return;
      if (removedRef.current.some(entry => entry.key === key && entry.status !== "restored")) {
        return;
      }
      const list = itemsRef.current;
      const index = list.findIndex(item => getKey(item) === key);
      if (index < 0) return;
      const item = list[index];
      const resolvedKind = kind ?? actions[0]?.id ?? "remove";
      const active = document.activeElement as HTMLElement | null;
      const activeWrap = active?.closest<HTMLElement>("[data-undo-wrap]");
      const focusedKey = activeWrap?.dataset.undoKey;

      setRemoved(previous => [
        ...previous.filter(entry => entry.key !== key || entry.status === "restored"),
        { key, item, index, kind: resolvedKind, status: "removed", restoredAt: null },
      ]);
      setPhase("live");
      remainingRef.current = duration;
      ring.jump(1);
      setSeconds(Math.max(1, Math.ceil(duration / 1000)));
      setResetToken(token => token + 1);
      onRemove?.(item, resolvedKind);

      if (focusedKey === key) {
        const next = list[index + 1] ?? list[index - 1];
        window.setTimeout(() => focusRow(next ? getKey(next) : undefined), 60);
      }
    },
    [actions, duration, focusRow, getKey, onRemove, ring],
  );

  const undo = useCallback(async () => {
    if (!removedRef.current.length || busy) return;
    const entries = [...removedRef.current].sort((a, b) => a.index - b.index);
    setRemoved(previous => previous.map(entry => ({ ...entry, status: "restoring" })));
    try {
      await onUndo?.(entries);
      const at = Date.now();
      setRemoved(previous =>
        previous.map(entry => ({ ...entry, status: "restored", restoredAt: at })),
      );
      setPhase("restored");
      window.setTimeout(() => {
        setRemoved(previous => previous.filter(entry => entry.status !== "restored"));
      }, 1400);
      window.setTimeout(() => {
        setPhase(current => (current === "restored" ? "idle" : current));
      }, 1800);
      window.setTimeout(() => focusRow(entries[0]?.key), 60);
    } catch {
      setRemoved(previous => previous.map(entry => ({ ...entry, status: "removed" })));
      setPhase("live");
      remainingRef.current = duration;
      ring.jump(1);
      setResetToken(token => token + 1);
      setAnnouncement("Couldn't undo. The items stay removed.");
    }
  }, [busy, duration, focusRow, onUndo, ring]);

  const commit = useCallback(async () => {
    if (!removedRef.current.length || phaseRef.current === "committing") return;
    const entries = [...removedRef.current].sort((a, b) => a.index - b.index);
    setPhase("committing");
    try {
      await onCommit?.(entries);
      if (items === undefined) {
        const removedKeys = new Set(entries.map(entry => entry.key));
        const next = itemsRef.current.filter(item => !removedKeys.has(getKey(item)));
        setInnerItems(next);
        onItemsChange?.(next);
      }
      setRemoved([]);
      setPhase("idle");
    } catch {
      const at = Date.now();
      setRemoved(previous =>
        previous.map(entry => ({ ...entry, status: "restored", restoredAt: at })),
      );
      setPhase("error");
      window.setTimeout(() => {
        setRemoved([]);
        setPhase("idle");
      }, 1800);
    }
  }, [getKey, items, onCommit, onItemsChange]);

  commitRef.current = () => {
    void commit();
  };
  undoRef.current = () => {
    void undo();
  };

  useImperativeHandle(ref, () => ({ remove, undo, commit }), [commit, remove, undo]);

  useEffect(() => {
    if (paused) return;
    const ms = Math.max(0, remainingRef.current);
    if (ms <= 0) {
      commitRef.current();
      return;
    }
    deadlineRef.current = Date.now() + ms;
    const controls = animate(ring, 0, { duration: ms / 1000, ease: "linear" });
    const timer = window.setTimeout(() => commitRef.current(), ms);
    return () => {
      controls.stop();
      window.clearTimeout(timer);
      remainingRef.current = Math.max(0, deadlineRef.current - Date.now());
    };
  }, [paused, resetToken, removed.length, ring]);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setSeconds(Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000)));
    }, 200);
    return () => window.clearInterval(timer);
  }, [paused, resetToken, removed.length]);

  useEffect(() => {
    if (!undoShortcut) return;
    const handler = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) return;
      if (event.key.toLowerCase() !== "z") return;
      if (isEditableTarget(event.target)) return;
      if (!removedRef.current.length) return;
      event.preventDefault();
      undoRef.current();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [undoShortcut]);

  const removedMap = useMemo(
    () => new Map(removed.map(entry => [entry.key, entry])),
    [removed],
  );

  const restoreOrder = useMemo(() => {
    const restored = removed
      .filter(entry => entry.status === "restored")
      .sort((a, b) => a.index - b.index);
    return new Map(restored.map((entry, order) => [entry.key, order]));
  }, [removed]);

  const lastKind = [...removed].reverse().find(entry => entry.status !== "restored")?.kind;
  const toastIcon =
    phase === "restored" ? (
      <Check size={15} />
    ) : phase === "error" ? (
      <TriangleAlert size={15} />
    ) : (
      actionById.get(lastKind ?? "")?.icon ?? <RotateCcw size={15} />
    );

  const toastTitle =
    phase === "restored"
      ? `${messageCount} ${pluralWord(messageCount, noun)} restored`
      : phase === "error"
        ? "Couldn't save changes"
        : summary;

  const toastHint =
    phase === "restored"
      ? "Back in place"
      : phase === "error"
        ? "The items are back"
        : `Undo or ${shortcutLabel} to restore`;

  const showToast = removed.length > 0 && phase !== "idle";

  return (
    <div
      className={cx(styles.root, className)}
      style={style}
      data-placement={toastPlacement}
    >
      <p className={styles.srOnly} role="status" aria-live="polite">
        {announcement}
      </p>

      {currentItems.length ? (
        <ul className={styles.list} aria-label={label}>
          {currentItems.map((item, index) => {
            const key = getKey(item);
            const entry = removedMap.get(key);
            const isRemoved = Boolean(entry) && entry?.status !== "restored";
            const restoredOrder = restoreOrder.get(key);
            const context: UndoRowContext = {
              removed: isRemoved,
              restoring: entry?.status === "restoring",
              restoredAt: entry?.restoredAt ?? null,
              index,
              remove: (kind?: string) => remove(key, kind),
            };
            return (
              <motion.li
                key={key}
                ref={node => {
                  if (node) rowNodes.current.set(key, node);
                  else rowNodes.current.delete(key);
                }}
                className={styles.wrap}
                data-undo-wrap=""
                data-undo-key={key}
                data-removed={isRemoved || undefined}
                data-restored={restoredOrder !== undefined || undefined}
                aria-hidden={isRemoved || undefined}
                inert={isRemoved || undefined}
                initial={false}
                animate={{ height: isRemoved ? 0 : "auto" }}
                transition={
                  reduce
                    ? { duration: 0 }
                    : {
                        height: motionTokens.spring.smooth,
                        delay: (restoredOrder ?? 0) * motionTokens.stagger.item,
                      }
                }
              >
                <div className={styles.rowInner}>
                  <motion.div
                    animate={
                      reduce
                        ? { opacity: isRemoved ? 0 : 1 }
                        : {
                            opacity: isRemoved ? 0 : 1,
                            x: isRemoved ? 28 : 0,
                            scale: isRemoved ? 0.985 : 1,
                            filter: isRemoved ? "blur(4px)" : "blur(0px)",
                          }
                    }
                    transition={{
                      duration: motionTokens.duration.fast,
                      ease: motionTokens.ease.enter,
                    }}
                  >
                    {renderItem(item, context)}
                  </motion.div>
                </div>
              </motion.li>
            );
          })}
        </ul>
      ) : (
        <div className={styles.empty}>{empty}</div>
      )}

      <div className={styles.toastLayer}>
        <AnimatePresence>
          {showToast ? (
            <motion.div
              key="undo-toast"
              className={styles.toast}
              data-phase={phase}
              role="group"
              aria-label={`${label} undo`}
              onPointerEnter={event => {
                if (event.pointerType === "mouse") setHovered(true);
              }}
              onPointerLeave={event => {
                if (event.pointerType === "mouse") setHovered(false);
              }}
              onFocusCapture={() => setFocused(true)}
              onBlurCapture={event => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setFocused(false);
                }
              }}
              onKeyDown={event => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  commitRef.current();
                }
              }}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97, filter: "blur(6px)" }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98, filter: "blur(4px)" }}
              transition={{
                duration: motionTokens.duration.standard,
                ease: motionTokens.ease.enter,
              }}
            >
              {phase === "live" ? (
                <span className={styles.ring} aria-hidden="true">
                  <svg aria-hidden="true" width={26} height={26} viewBox="0 0 26 26">
                    <circle
                      className={styles.ringTrack}
                      cx={13}
                      cy={13}
                      r={RING_RADIUS}
                      fill="none"
                      strokeWidth={2}
                    />
                    <motion.circle
                      className={styles.ringValue}
                      cx={13}
                      cy={13}
                      r={RING_RADIUS}
                      fill="none"
                      strokeWidth={2}
                      strokeDasharray={RING_CIRCUMFERENCE}
                      style={{ strokeDashoffset: ringOffset }}
                    />
                  </svg>
                  <span className={styles.ringSeconds}>{seconds}</span>
                </span>
              ) : (
                <span className={styles.toastIcon} aria-hidden="true">
                  {toastIcon}
                </span>
              )}
              <span className={styles.toastCopy}>
                <span className={styles.toastTitle}>{toastTitle}</span>
                {phase !== "live" ? (
                  <span className={styles.toastHint}>{toastHint}</span>
                ) : null}
              </span>
              {phase === "live" ? (
                <span className={styles.toastActions}>
                  <button
                    ref={undoButtonRef}
                    type="button"
                    className={styles.undoButton}
                    onClick={() => {
                      void undo();
                    }}
                    aria-keyshortcuts={
                      undoShortcut ? (isApple ? "Meta+Z" : "Control+Z") : undefined
                    }
                  >
                    Undo
                    <kbd className={styles.undoKey}>{shortcutLabel}</kbd>
                  </button>
                </span>
              ) : null}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

export interface UndoToastRowProps {
  title: string;
  leading?: ReactNode;
  /** Secondary text shown on the title line, after the title. */
  description?: ReactNode;
  /** Third line under the title, such as a message preview. */
  snippet?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  /** Actions that fire on a single key press while the row is focused, keyed by action id. */
  shortcuts?: Record<string, string>;
  onShortcut?: (actionId: string) => void;
  /** Accessible name of the row. Defaults to the title. */
  label?: string;
  unread?: boolean;
  className?: string;
}

/** One focusable line in an undo list. Hovering or focusing swaps the meta line for the row actions in place. */
export function UndoToastRow({
  title,
  leading,
  description,
  snippet,
  meta,
  actions,
  shortcuts,
  onShortcut,
  label,
  unread,
  className,
}: UndoToastRowProps) {
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!shortcuts || !onShortcut) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (isEditableTarget(event.target)) return;
    const pressed = event.key.toLowerCase();
    for (const [actionId, keys] of Object.entries(shortcuts)) {
      const parts = keys
        .toLowerCase()
        .split(/[,\s]+/)
        .filter(Boolean);
      if (parts.includes(pressed)) {
        event.preventDefault();
        onShortcut(actionId);
        return;
      }
    }
  };

  return (
    <div
      className={cx(styles.undoRow, className)}
      role="group"
      aria-label={label ?? title}
      data-unread={unread || undefined}
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      {leading ? <span className={styles.leading}>{leading}</span> : null}
      <span className={styles.rowBody}>
        <span className={styles.rowTop}>
          <span className={styles.rowTitle}>{title}</span>
          {description ? <span className={styles.rowDescription}>{description}</span> : null}
        </span>
        {snippet ? <span className={styles.rowSnippet}>{snippet}</span> : null}
      </span>
      {meta || actions ? (
        <span className={styles.rowTrailing}>
          <span className={styles.rowMeta}>{meta}</span>
          <span className={styles.rowActions}>{actions}</span>
        </span>
      ) : null}
    </div>
  );
}

export interface UndoToastRowActionProps {
  label: string;
  icon: ReactNode;
  onClick?: () => void;
  /** Key hint shown in the tooltip and used by the row shortcut map. */
  shortcut?: string;
  className?: string;
}

/** A compact icon action on an undo row. */
export function UndoToastRowAction({
  label,
  icon,
  onClick,
  shortcut,
  className,
}: UndoToastRowActionProps) {
  return (
    <button
      type="button"
      className={cx(styles.rowAction, className)}
      aria-label={label}
      title={shortcut ? `${label} (${shortcut})` : label}
      onClick={event => {
        event.stopPropagation();
        onClick?.();
      }}
    >
      {icon}
    </button>
  );
}