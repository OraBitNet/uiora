"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import * as Popover from "@radix-ui/react-popover";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  Circle,
  Inbox,
  X,
} from "lucide-react";
import { cx } from "../../lib/cx";
import { motionTokens } from "../../lib/motion-tokens";
import { notificationCenterItems } from "./notification-center.data";
import styles from "./notification-center.module.css";

export interface NotificationItem {
  id: string;
  title: string;
  description?: string;
  time: string;
  read?: boolean;
  tone?: "info" | "success" | "warning";
  actor?: { name: string; photo: string };
}

export interface NotificationCenterProps {
  /** Initial notifications. The component keeps its own copy after mount. */
  notifications: NotificationItem[];
  /** Panel heading and trigger label. */
  label?: string;
  /** Called for each item marked read or unread, including Mark all read. */
  onReadChange?: (item: NotificationItem, read: boolean) => void;
  /** Called for each dismissed item, including Clear read. */
  onDismiss?: (item: NotificationItem) => void;
  /** Controlled open state. */
  open?: boolean;
  /** Called when the popover opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Lets the popover flip or shift to stay in the viewport. */
  avoidCollisions?: boolean;
}

type View = "all" | "unread";

function Avatar({ name, photo }: { name: string; photo: string }) {
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const seed = Array.from(name).reduce((total, letter) => total + letter.charCodeAt(0), 0);
  const gradients = [
    "conic-gradient(from 210deg, #7dd3fc, #c084fc, #f472b6, #fb923c, #7dd3fc)",
    "conic-gradient(from 40deg, #a7f3d0, #38bdf8, #c084fc, #f9a8d4, #a7f3d0)",
    "conic-gradient(from 120deg, #fde68a, #fb923c, #f472b6, #a78bfa, #fde68a)",
  ];
  return (
    <span className={styles.avatar} style={photo ? undefined : { background: gradients[seed % gradients.length] }}>
      {photo ? (
        // biome-ignore lint/performance/noImgElement: avatar photos are consumer-provided thumbnails.
        <img src={photo} alt="" loading="lazy" decoding="async" />
      ) : null}
      {photo ? <span aria-hidden="true">{initials}</span> : null}
    </span>
  );
}

function ToneIcon({ item }: { item: NotificationItem }) {
  if (item.actor) return <Avatar name={item.actor.name} photo={item.actor.photo} />;
  const icon: ReactNode =
    item.tone === "success" ? (
      <Check size={13} strokeWidth={2.2} />
    ) : item.tone === "warning" ? (
      <AlertTriangle size={13} strokeWidth={2} />
    ) : (
      <Circle size={11} strokeWidth={2} />
    );
  return <span className={cx(styles.toneIcon, item.tone && styles[`tone-${item.tone}`])} aria-hidden="true">{icon}</span>;
}

export function NotificationCenter({
  notifications,
  label = "Notifications",
  onReadChange,
  onDismiss,
  open,
  onOpenChange,
  avoidCollisions = true,
}: NotificationCenterProps) {
  const reduce = useReducedMotion() ?? false;
  const [items, setItems] = useState<NotificationItem[]>(() =>
    notifications.map((item) => ({ ...item })),
  );
  const [view, setView] = useState<View>("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [internalOpen, setInternalOpen] = useState(false);
  const baseId = useId();
  const rowRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const viewRefs = useRef<Record<View, HTMLButtonElement | null>>({ all: null, unread: null });
  const isControlled = open !== undefined;
  const actualOpen = isControlled ? open : internalOpen;
  const unread = items.filter((item) => !item.read).length;
  const visible = useMemo(
    () => (view === "all" ? items : items.filter((item) => !item.read)),
    [items, view],
  );

  useEffect(() => {
    const total = items.filter((item) => !item.read).length;
    if (total > 0) setAnnouncement(`${total} unread notifications`);
  }, []);

  function setOpen(next: boolean) {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  }

  function changeRead(item: NotificationItem, read: boolean) {
    setItems((current) => current.map((entry) => (entry.id === item.id ? { ...entry, read } : entry)));
    onReadChange?.(item, read);
    setAnnouncement(read ? `${item.title} marked as read` : `${item.title} marked as unread`);
  }

  function dismiss(item: NotificationItem) {
    const index = items.findIndex((entry) => entry.id === item.id);
    const nextItem = items[index + 1] ?? items[index - 1];
    setItems((current) => current.filter((entry) => entry.id !== item.id));
    onDismiss?.(item);
    setExpanded((current) => (current === item.id ? null : current));
    setAnnouncement(`${item.title} dismissed`);
    requestAnimationFrame(() => {
      if (nextItem) rowRefs.current[nextItem.id]?.focus();
      else viewRefs.current[view]?.focus();
    });
  }

  function markAllRead() {
    for (const item of items) {
      if (!item.read) onReadChange?.(item, true);
    }
    setItems((current) => current.map((item) => ({ ...item, read: true })));
    setAnnouncement("All notifications marked as read");
  }

  function clearRead() {
    const removed = items.filter((item) => item.read);
    for (const item of removed) onDismiss?.(item);
    setItems((current) => current.filter((item) => !item.read));
    setExpanded(null);
    setAnnouncement(`${removed.length} read notifications cleared`);
    requestAnimationFrame(() => viewRefs.current[view]?.focus());
  }

  return (
    <Popover.Root open={actualOpen} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          className={styles.trigger}
          aria-label={`${label}, ${unread} unread`}
        >
          <motion.span
            className={styles.bell}
            animate={reduce ? undefined : { rotate: actualOpen ? -8 : 0 }}
            transition={reduce ? { duration: 0 } : motionTokens.spring.snappy}
          >
            <Bell size={18} strokeWidth={1.8} aria-hidden="true" />
          </motion.span>
          {unread > 0 ? (
            <span className={styles.unreadBadge} aria-hidden="true">
              {unread > 9 ? "9+" : unread}
            </span>
          ) : null}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className={styles.panel}
          sideOffset={10}
          align="end"
          avoidCollisions={avoidCollisions}
          aria-label={label}
        >
          <div className={styles.header}>
            <div className={styles.heading}>
              <div className={styles.titleRow}>
                <h2>{label}</h2>
                {unread > 0 ? (
                  <span className={styles.countBadge} aria-hidden="true">
                    {unread}
                  </span>
                ) : null}
              </div>
              <p>{unread > 0 ? `${unread} updates waiting for you` : "You're all caught up"}</p>
            </div>
            <button type="button" className={styles.closeButton} aria-label="Close notifications" onClick={() => setOpen(false)}>
              <X size={16} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>

          <div className={styles.toolbar}>
            <div className={styles.views} role="group" aria-label="Notification views">
              {(["all", "unread"] as const).map((entry) => (
                <button
                  key={entry}
                  ref={(node) => {
                    viewRefs.current[entry] = node;
                  }}
                  type="button"
                  className={styles.viewButton}
                  aria-pressed={view === entry}
                  onClick={() => setView(entry)}
                >
                  {entry === "all" ? "All" : "Unread"}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={styles.markAll}
              onClick={markAllRead}
              aria-label="Mark all read"
              disabled={unread === 0}
            >
              <CheckCheck size={14} strokeWidth={1.9} aria-hidden="true" />
              <span>Mark all read</span>
            </button>
          </div>

          <div className={styles.list}>
            <AnimatePresence initial={false}>
              {visible.length === 0 ? (
                <motion.div
                  className={styles.empty}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={reduce ? { duration: 0 } : motionTokens.spring.smooth}
                >
                  <Inbox size={19} strokeWidth={1.7} aria-hidden="true" />
                  <span>{view === "unread" ? "No unread notifications" : "Nothing here yet"}</span>
                  <small>New updates will land in this panel.</small>
                </motion.div>
              ) : (
                visible.map((item) => {
                  const isExpanded = expanded === item.id;
                  const detailsId = `${baseId}-details-${item.id}`;
                  return (
                    <motion.article
                      className={styles.row}
                      data-unread={!item.read ? "" : undefined}
                      data-expanded={isExpanded ? "" : undefined}
                      key={item.id}
                      layout
                      initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      transition={reduce ? { duration: 0 } : motionTokens.spring.smooth}
                    >
                      <div className={styles.rowMain}>
                        <span className={styles.rowIcon}>
                          <ToneIcon item={item} />
                        </span>
                        <button
                          ref={(node) => {
                            rowRefs.current[item.id] = node;
                          }}
                          type="button"
                          className={styles.rowButton}
                          aria-expanded={isExpanded}
                          aria-controls={detailsId}
                          onClick={() => setExpanded(isExpanded ? null : item.id)}
                        >
                          <span className={styles.rowCopy}>
                            <span className={styles.rowTitleLine}>
                              <span className={styles.rowTitle}>{item.title}</span>
                              {!item.read ? <span className={styles.unreadDot} role="img" aria-label="Unread" /> : null}
                            </span>
                            {item.description ? <span className={styles.rowDescription}>{item.description}</span> : null}
                          </span>
                          <span className={styles.rowMeta}>{item.time}</span>
                          <ChevronDown size={13} className={styles.chevron} aria-hidden="true" />
                        </button>
                      </div>
                      <AnimatePresence initial={false}>
                        {isExpanded ? (
                          <motion.div
                            id={detailsId}
                            className={styles.details}
                            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                            transition={reduce ? { duration: 0 } : motionTokens.spring.smooth}
                          >
                            <div className={styles.rowActions}>
                              <button type="button" className={styles.rowAction} onClick={() => changeRead(item, !item.read)}>
                                {item.read ? "Mark unread" : "Mark read"}
                              </button>
                              <button type="button" className={styles.rowAction} onClick={() => dismiss(item)}>
                                Dismiss
                              </button>
                            </div>
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </motion.article>
                  );
                })
              )}
            </AnimatePresence>
          </div>

          <footer className={styles.footer}>
            <span>{items.filter((item) => item.read).length} read</span>
            <button type="button" className={styles.clearButton} onClick={clearRead} disabled={items.every((item) => !item.read)}>
              Clear read
            </button>
          </footer>
          <p className={styles.srOnly} role="status" aria-live="polite">
            {announcement}
          </p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export { notificationCenterItems };
export default NotificationCenter;
