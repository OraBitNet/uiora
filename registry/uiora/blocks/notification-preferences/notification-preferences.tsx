"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bell,
  BellOff,
  Check,
  Inbox,
  Lock,
  Mail,
  RotateCcw,
  Smartphone,
  X,
} from "lucide-react";
import { Avatar } from "../../avatar/avatar";
import { Button } from "../../button/button";
import { Drawer, DrawerContent } from "../../drawer/drawer";
import { Select } from "../../select/select";
import { cx } from "../../lib/cx";
import { motionTokens } from "../../lib/motion-tokens";
import {
  allNotificationEvents,
  notificationCategories,
  notificationChannels,
  notificationDefaultEvent,
  notificationMuted,
  notificationOverrides,
  notificationProjects,
  notificationRecipient,
  notificationRouting,
  type Channel,
  type ChannelIcon,
  type ChannelId,
  type ChannelOverrides,
  type EventCategory,
  type NotificationEvent,
  type Overrides,
  type Project,
  type Routing,
} from "./notification-preferences.data";
import styles from "./notification-preferences.module.css";

type SavePhase = "idle" | "saving" | "saved" | "error";
type ColumnState = "on" | "off" | "mixed";
type DrawerSide = "right" | "bottom";

interface PreferencesState {
  routing: Routing;
  muted: string[];
  overrides: Overrides;
}

export interface NotificationPreferencesProps {
  /** Block heading. */
  title?: string;
  /** Line under the heading. Pass an empty string to hide it. */
  description?: string;
  /** Event groups in display order. */
  categories?: EventCategory[];
  /** Columns, each with an id, a label, and a short label for narrow layouts. */
  channels?: Channel[];
  /** Initial workspace default: which channels each event goes to. */
  routing?: Routing;
  /** Event ids that start muted. A muted event keeps its channel choices but sends nothing. */
  muted?: string[];
  /** Projects that can override the default, each with an id, name, and lead. */
  projects?: Project[];
  /** Initial per-project cells, keyed by project then event. Only cells that differ from the default count as overrides. */
  overrides?: Overrides;
  /** Who the preview is addressed to: the email destination and the sender name on every channel. */
  recipient?: { name: string; email: string; workspace: string };
  /** Event shown in the preview on first render. Defaults to the first event. */
  defaultEvent?: string;
  /** Called once changes settle (debounced) with the full routing, muted list, and overrides. Return a promise to drive Saving, saved, and retry states. */
  onChange?: (state: {
    routing: Routing;
    muted: string[];
    overrides: Overrides;
  }) => void | Promise<void>;
  /** Class on the root section. */
  className?: string;
}

function cloneRouting(routing: Routing): Routing {
  return Object.fromEntries(
    Object.entries(routing).map(([eventId, row]) => [eventId, { ...row }]),
  );
}

function cloneOverrides(overrides: Overrides): Overrides {
  return Object.fromEntries(
    Object.entries(overrides).map(([projectId, events]) => [
      projectId,
      Object.fromEntries(
        Object.entries(events).map(([eventId, cells]) => [eventId, { ...cells }]),
      ),
    ]),
  );
}

function SlackMark() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 122.8 122.8"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M25.8 77.6c0 7.1-5.8 12.9-12.9 12.9S0 84.7 0 77.6s5.8-12.9 12.9-12.9h12.9v12.9zm6.5 0c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9v32.3c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V77.6z" />
      <path d="M45.2 25.8c-7.1 0-12.9-5.8-12.9-12.9S38.1 0 45.2 0s12.9 5.8 12.9 12.9v12.9H45.2zm0 6.5c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H12.9C5.8 58.1 0 52.3 0 45.2s5.8-12.9 12.9-12.9h32.3z" />
      <path d="M97 45.2c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9-5.8 12.9-12.9 12.9H97V45.2zm-6.5 0c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V12.9C64.7 5.8 70.5 0 77.6 0s12.9 5.8 12.9 12.9v32.3z" />
      <path d="M77.6 97c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9-12.9-5.8-12.9-12.9V97h12.9zm0-6.5c-7.1 0-12.9-5.8-12.9-12.9s5.8-12.9 12.9-12.9h32.3c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H77.6z" />
    </svg>
  );
}

function ChannelGlyph({ icon }: { icon: ChannelIcon }) {
  if (icon === "mail") return <Mail size={16} strokeWidth={1.75} aria-hidden="true" />;
  if (icon === "smartphone") return <Smartphone size={16} strokeWidth={1.75} aria-hidden="true" />;
  if (icon === "slack") return <SlackMark />;
  return <Inbox size={16} strokeWidth={1.75} aria-hidden="true" />;
}

function CheckMark({
  on,
  mixed = false,
  small = false,
  reduceMotion,
}: {
  on: boolean;
  mixed?: boolean;
  small?: boolean;
  reduceMotion: boolean;
}) {
  const transition = reduceMotion ? { duration: 0 } : motionTokens.spring.snappy;
  return (
    <span
      className={cx(styles.mark, small && styles.markSmall)}
      data-on={on ? "" : undefined}
      aria-hidden="true"
    >
      <motion.span
        className={styles.markFill}
        initial={false}
        animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.6 }}
        transition={transition}
      />
      <svg
        className={styles.markGlyph}
        viewBox="0 0 18 18"
        fill="none"
        focusable="false"
        aria-hidden="true"
      >
        <motion.path
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          d={mixed ? "M4.75 9 L9 9 L13.25 9" : "M4.25 9.25 L7.25 12.25 L13.75 5.75"}
          initial={false}
          animate={{ pathLength: on || mixed ? 1 : 0, opacity: on || mixed ? 1 : 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] }}
        />
      </svg>
    </span>
  );
}

function ChannelCaption({
  channel,
  recipient,
}: {
  channel: Channel;
  recipient: { name: string; email: string; workspace: string };
}) {
  const to =
    channel.id === "email"
      ? recipient.email
      : channel.id === "push"
        ? "iPhone and Mac"
        : channel.id === "slack"
          ? `Direct message from ${recipient.workspace}`
          : `${recipient.workspace} inbox`;
  return (
    <div className={styles.caption}>
      <ChannelGlyph icon={channel.icon} />
      <span className={styles.captionName}>{channel.label}</span>
      <span className={styles.captionTo}>{to}</span>
    </div>
  );
}

function AppMark({ workspace, small = false }: { workspace: string; small?: boolean }) {
  return (
    <span className={cx(styles.appMark, small && styles.appMarkSmall)} aria-hidden="true">
      {workspace.trim().charAt(0).toUpperCase()}
    </span>
  );
}

function EmailPreviewCard({
  event,
  recipient,
}: {
  event: NotificationEvent;
  recipient: { name: string; email: string; workspace: string };
}) {
  return (
    <div className={cx(styles.surface, styles.email)}>
      <div className={styles.emailTop}>
        <span className={styles.sender}>{recipient.workspace}</span>
        <span className={styles.time}>09:41</span>
      </div>
      <span className={styles.subject}>{event.preview.email.subject}</span>
      <span className={styles.preheader}>{event.preview.email.preheader}</span>
    </div>
  );
}

function PushPreviewCard({
  event,
  recipient,
}: {
  event: NotificationEvent;
  recipient: { name: string; email: string; workspace: string };
}) {
  return (
    <div className={cx(styles.surface, styles.push)}>
      <AppMark workspace={recipient.workspace} />
      <div className={styles.pushCopy}>
        <div className={styles.pushTop}>
          <span className={styles.pushApp}>{recipient.workspace}</span>
          <span className={styles.time}>now</span>
        </div>
        <span className={styles.pushTitle}>{event.preview.push.title}</span>
        <span className={styles.pushBody}>{event.preview.push.body}</span>
      </div>
    </div>
  );
}

function SlackPreviewCard({
  event,
  recipient,
}: {
  event: NotificationEvent;
  recipient: { name: string; email: string; workspace: string };
}) {
  return (
    <div className={cx(styles.surface, styles.slack)}>
      <AppMark workspace={recipient.workspace} />
      <div className={styles.slackCopy}>
        <div className={styles.slackTop}>
          <span className={styles.sender}>{recipient.workspace}</span>
          <span className={styles.appTag}>App</span>
          <span className={styles.time}>09:41</span>
        </div>
        <span className={styles.slackLead}>{event.preview.slack.lead}</span>
        <p className={styles.slackQuote}>{event.preview.slack.detail}</p>
      </div>
    </div>
  );
}

function InAppPreviewCard({
  event,
  recipient,
}: {
  event: NotificationEvent;
  recipient: { name: string; email: string; workspace: string };
}) {
  return (
    <div className={cx(styles.surface, styles.inApp)}>
      {event.actor ? (
        <Avatar name={event.actor.name} size="sm" />
      ) : (
        <AppMark workspace={recipient.workspace} small />
      )}
      <div className={styles.inAppCopy}>
        <span className={styles.inAppText}>{event.preview.inApp.text}</span>
        <span className={styles.inAppMeta}>
          {event.preview.inApp.context} <span aria-hidden="true">·</span> now
        </span>
      </div>
      <span className={styles.unread} role="img" aria-label="Unread" />
    </div>
  );
}

function EventPreviewStack({
  event,
  channels,
  routing,
  recipient,
  muted,
  reduceMotion,
  onEnableEmail,
}: {
  event: NotificationEvent;
  channels: Channel[];
  routing: Record<string, Record<ChannelId, boolean>>;
  recipient: { name: string; email: string; workspace: string };
  muted: boolean;
  reduceMotion: boolean;
  onEnableEmail: () => void;
}) {
  const enabled = muted ? [] : channels.filter((channel) => routing[event.id]?.[channel.id]);
  return (
    <div className={styles.stackFrame}>
      <AnimatePresence initial={false} mode="popLayout">
        {enabled.length === 0 ? (
          <motion.div
            key="empty"
            className={styles.previewEmpty}
            initial={reduceMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={reduceMotion ? { duration: 0 } : motionTokens.spring.smooth}
          >
            <BellOff size={20} strokeWidth={1.75} aria-hidden="true" />
            <span className={styles.emptyTitle}>Nothing will send</span>
            <span className={styles.emptyBody}>
              {muted
                ? `“${event.label}” is muted. Unmute it to start receiving updates again.`
                : "All channels are off for this event."}
            </span>
            {!muted && channels.some((channel) => channel.id === "email") ? (
              <Button type="button" variant="secondary" size="sm" onClick={onEnableEmail}>
                Turn on email
              </Button>
            ) : null}
          </motion.div>
        ) : (
          enabled.map((channel) => (
            <motion.div
              key={channel.id}
              className={styles.previewItem}
              layout
              initial={reduceMotion ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={reduceMotion ? { duration: 0 } : motionTokens.spring.smooth}
            >
              <div className={styles.previewPad}>
                <div className={styles.channelPreview}>
                  <ChannelCaption channel={channel} recipient={recipient} />
                  {channel.id === "email" ? <EmailPreviewCard event={event} recipient={recipient} /> : null}
                  {channel.id === "push" ? <PushPreviewCard event={event} recipient={recipient} /> : null}
                  {channel.id === "slack" ? <SlackPreviewCard event={event} recipient={recipient} /> : null}
                  {channel.id === "inApp" ? <InAppPreviewCard event={event} recipient={recipient} /> : null}
                </div>
              </div>
            </motion.div>
          ))
        )}
      </AnimatePresence>
    </div>
  );
}

export function NotificationPreferences({
  title = "Notifications",
  description = "Choose where each event reaches you. Changes save as you go.",
  categories = notificationCategories,
  channels = notificationChannels,
  routing = notificationRouting,
  muted = notificationMuted,
  projects = notificationProjects,
  overrides = notificationOverrides,
  recipient = notificationRecipient,
  defaultEvent,
  onChange,
  className,
}: NotificationPreferencesProps) {
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const hintId = `${baseId}-hint`;
  const reduceMotion = useReducedMotion() ?? false;
  const rootRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const navRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const statusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rippleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tickTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const history = useRef<PreferencesState[]>([]);
  const lastSave = useRef<{ state: PreferencesState; keys: string[] } | null>(null);
  const toastSeq = useRef(0);
  const rippleSeq = useRef(0);

  const initialEvent = defaultEvent ?? notificationDefaultEvent;
  const [state, setState] = useState<PreferencesState>(() => ({
    routing: cloneRouting(routing),
    muted: [...muted],
    overrides: cloneOverrides(overrides),
  }));
  const [selectedEvent, setSelectedEvent] = useState(initialEvent);
  const [phase, setPhase] = useState<SavePhase>("idle");
  const [savedTick, setSavedTick] = useState<Record<string, number>>({});
  const [ripple, setRipple] = useState<{ channel: ChannelId; seq: number; eventIds: string[] } | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [focusKey, setFocusKey] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerProject, setDrawerProject] = useState(projects[0]?.id ?? "");
  const [drawerContainer, setDrawerContainer] = useState<HTMLElement | null>(null);
  const [drawerSide, setDrawerSide] = useState<DrawerSide>("right");

  const events = useMemo(() => allNotificationEvents(categories), [categories]);
  const mutedSet = useMemo(() => new Set(state.muted), [state.muted]);

  const navRows = useMemo(() => {
    const rows: Array<Array<string | null>> = [
      [null, ...channels.map((channel) => `head:${channel.id}`)],
    ];
    for (const category of categories) {
      for (const event of category.events) {
        rows.push([
          `label:${event.id}`,
          ...channels.map((channel) => `cell:${event.id}:${channel.id}`),
          `mute:${event.id}`,
        ]);
      }
    }
    return rows;
  }, [categories, channels]);

  const navOrder = useMemo(
    () =>
      navRows.flatMap((row, rowIndex) =>
        row.flatMap((key, columnIndex) => (key ? [{ key, row: rowIndex, column: columnIndex }] : [])),
      ),
    [navRows],
  );

  const navPosition = useMemo(
    () => new Map(navOrder.map((position) => [position.key, position])),
    [navOrder],
  );

  const firstEventKey = navOrder.find((position) => position.key.startsWith("label:"))?.key ?? "";
  const activeFocusKey = focusKey || firstEventKey;

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (statusTimer.current) clearTimeout(statusTimer.current);
      if (rippleTimer.current) clearTimeout(rippleTimer.current);
      for (const timer of tickTimers.current.values()) clearTimeout(timer);
    };
  }, []);

  const markSaved = useCallback((keys: string[]) => {
    const stamp = Date.now();
    setSavedTick((current) => {
      const next = { ...current };
      for (const key of keys) next[key] = stamp;
      return next;
    });
    for (const key of keys) {
      const existing = tickTimers.current.get(key);
      if (existing) clearTimeout(existing);
      tickTimers.current.set(
        key,
        setTimeout(() => {
          setSavedTick((current) => {
            const next = { ...current };
            if (next[key] === stamp) delete next[key];
            return next;
          });
          tickTimers.current.delete(key);
        }, 1800),
      );
    }
  }, []);

  const runSave = useCallback(
    (next: PreferencesState, keys: string[]) => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (statusTimer.current) clearTimeout(statusTimer.current);
      lastSave.current = { state: next, keys };
      setPhase("saving");
      saveTimer.current = setTimeout(async () => {
        try {
          if (onChange) {
            await onChange({
              routing: cloneRouting(next.routing),
              muted: [...next.muted],
              overrides: cloneOverrides(next.overrides),
            });
          } else {
            await new Promise((resolve) => setTimeout(resolve, 620));
          }
          setPhase("saved");
          setAnnouncement("All changes saved");
          markSaved(keys);
          statusTimer.current = setTimeout(() => setPhase("idle"), 1500);
        } catch {
          setPhase("error");
          setAnnouncement("Couldn't save changes");
        }
      }, 380);
    },
    [markSaved, onChange],
  );

  const applyChange = useCallback(
    (next: PreferencesState, message: string, keys: string[]) => {
      history.current.push(state);
      if (history.current.length > 50) history.current.shift();
      setState(next);
      setToast({ id: ++toastSeq.current, message });
      setAnnouncement(message);
      runSave(next, keys);
    },
    [runSave, state],
  );

  const undo = useCallback(() => {
    const previous = history.current.pop();
    if (!previous) return;
    setState(previous);
    setToast({ id: ++toastSeq.current, message: "Change undone" });
    setAnnouncement("Change undone");
    runSave(previous, []);
  }, [runSave]);

  const retrySave = useCallback(() => {
    if (!lastSave.current) {
      setPhase("idle");
      return;
    }
    runSave(lastSave.current.state, lastSave.current.keys);
  }, [runSave]);

  useEffect(() => {
    function onGlobalKeyDown(event: globalThis.KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "z") return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      const root = rootRef.current;
      const inside = target ? root?.contains(target) : false;
      if (!inside && !drawerOpen) return;
      event.preventDefault();
      undo();
    }
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, [drawerOpen, undo]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  function channelState(channelId: ChannelId): ColumnState {
    const targets = events.filter(
      (event) => !mutedSet.has(event.id) && !event.locked?.[channelId],
    );
    const onCount = targets.filter((event) => state.routing[event.id]?.[channelId]).length;
    if (onCount === 0) return "off";
    if (onCount === targets.length) return "on";
    return "mixed";
  }

  function toggleChannel(channel: Channel) {
    const targets = events.filter(
      (event) => !mutedSet.has(event.id) && !event.locked?.[channel.id],
    );
    if (targets.length === 0) return;
    const allOn = targets.every((event) => state.routing[event.id]?.[channel.id]);
    const nextValue = !allOn;
    const nextRouting = cloneRouting(state.routing);
    for (const event of targets) {
      if (!nextRouting[event.id]) {
        nextRouting[event.id] = { email: false, push: false, slack: false, inApp: false };
      }
      nextRouting[event.id][channel.id] = nextValue;
    }
    applyChange(
      { ...state, routing: nextRouting },
      `${channel.label} turned ${nextValue ? "on" : "off"} for ${targets.length} events`,
      targets.map((event) => `${event.id}:${channel.id}`),
    );
    setRipple({ channel: channel.id, seq: ++rippleSeq.current, eventIds: targets.map((event) => event.id) });
    if (rippleTimer.current) clearTimeout(rippleTimer.current);
    rippleTimer.current = setTimeout(() => setRipple(null), 900);
  }

  function toggleCell(event: NotificationEvent, channel: Channel) {
    if (mutedSet.has(event.id) || event.locked?.[channel.id]) return;
    const value = state.routing[event.id]?.[channel.id] ?? false;
    const nextRouting = cloneRouting(state.routing);
    if (!nextRouting[event.id]) {
      nextRouting[event.id] = { email: false, push: false, slack: false, inApp: false };
    }
    nextRouting[event.id][channel.id] = !value;
    applyChange(
      { ...state, routing: nextRouting },
      `${channel.label} ${value ? "off" : "on"} for ${event.label.toLowerCase()}`,
      [`${event.id}:${channel.id}`],
    );
  }

  function toggleMute(event: NotificationEvent) {
    if (event.unmutable) return;
    const isMuted = mutedSet.has(event.id);
    const nextMuted = isMuted
      ? state.muted.filter((id) => id !== event.id)
      : [...state.muted, event.id];
    applyChange(
      { ...state, muted: nextMuted },
      `${event.label} ${isMuted ? "unmuted" : "muted"}`,
      [`${event.id}:mute`],
    );
  }

  function openDrawer(projectId?: string) {
    if (projectId) setDrawerProject(projectId);
    const narrow = typeof window !== "undefined" && window.matchMedia("(max-width: 559px)").matches;
    setDrawerSide(narrow ? "bottom" : "right");
    setDrawerContainer(narrow ? null : cardRef.current);
    setDrawerOpen(true);
  }

  function effectiveOverride(projectId: string, eventId: string, channelId: ChannelId) {
    const overridden = state.overrides[projectId]?.[eventId]?.[channelId];
    return overridden ?? state.routing[eventId]?.[channelId] ?? false;
  }

  function isOverridden(projectId: string, eventId: string, channelId: ChannelId) {
    const cell = state.overrides[projectId]?.[eventId]?.[channelId];
    return cell !== undefined && cell !== state.routing[eventId]?.[channelId];
  }

  function toggleOverride(projectId: string, event: NotificationEvent, channel: Channel) {
    if (event.locked?.[channel.id]) return;
    const base = state.routing[event.id]?.[channel.id] ?? false;
    const current = effectiveOverride(projectId, event.id, channel.id);
    const nextValue = !current;
    const nextOverrides = cloneOverrides(state.overrides);
    const projectCells = nextOverrides[projectId] ?? {};
    const eventCells: ChannelOverrides = { ...(projectCells[event.id] ?? {}) };
    if (nextValue === base) {
      delete eventCells[channel.id];
    } else {
      eventCells[channel.id] = nextValue;
    }
    if (Object.keys(eventCells).length === 0) delete projectCells[event.id];
    else projectCells[event.id] = eventCells;
    if (Object.keys(projectCells).length === 0) delete nextOverrides[projectId];
    else nextOverrides[projectId] = projectCells;
    const project = projects.find((entry) => entry.id === projectId);
    applyChange(
      { ...state, overrides: nextOverrides },
      `${channel.label} ${nextValue ? "on" : "off"} for ${event.label.toLowerCase()} in ${project?.name ?? "project"}`,
      [`override:${projectId}:${event.id}:${channel.id}`],
    );
  }

  function resetOverride(projectId: string, eventId: string, channelId: ChannelId) {
    const nextOverrides = cloneOverrides(state.overrides);
    const projectCells = nextOverrides[projectId];
    if (!projectCells) return;
    const eventCells = projectCells[eventId];
    if (!eventCells) return;
    delete eventCells[channelId];
    if (Object.keys(eventCells).length === 0) delete projectCells[eventId];
    if (Object.keys(projectCells).length === 0) delete nextOverrides[projectId];
    applyChange({ ...state, overrides: nextOverrides }, "Override reset to default", []);
  }

  function resetProject(projectId: string) {
    const nextOverrides = cloneOverrides(state.overrides);
    delete nextOverrides[projectId];
    applyChange({ ...state, overrides: nextOverrides }, "Project reset to defaults", []);
  }

  function focusNav(key: string) {
    setFocusKey(key);
    navRefs.current[key]?.focus();
  }

  function handleGridKeyDown(event: KeyboardEvent<HTMLButtonElement>, key: string) {
    const position = navPosition.get(key);
    if (!position) return;
    const row = navRows[position.row];
    if (!row) return;
    let nextKey: string | undefined;

    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const direction = event.key === "ArrowRight" ? 1 : -1;
      let column = position.column + direction;
      while (column >= 0 && column < row.length) {
        const candidate = row[column];
        if (candidate) {
          nextKey = candidate;
          break;
        }
        column += direction;
      }
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      const direction = event.key === "ArrowDown" ? 1 : -1;
      let nextRowIndex = position.row + direction;
      while (nextRowIndex >= 0 && nextRowIndex < navRows.length) {
        const candidateRow = navRows[nextRowIndex];
        if (candidateRow) {
          let column = Math.min(position.column, candidateRow.length - 1);
          while (column >= 0) {
            const candidate = candidateRow[column];
            if (candidate) {
              nextKey = candidate;
              break;
            }
            column -= 1;
          }
          if (!nextKey) {
            nextKey = candidateRow.find((entry): entry is string => Boolean(entry));
          }
        }
        if (nextKey) break;
        nextRowIndex += direction;
      }
    } else if (event.key === "Home" || event.key === "End") {
      if (event.metaKey || event.ctrlKey) {
        nextKey =
          event.key === "Home"
            ? navOrder[0]?.key
            : navOrder[navOrder.length - 1]?.key;
      } else if (event.key === "Home") {
        nextKey = row.find((entry): entry is string => Boolean(entry));
      } else {
        nextKey = [...row].reverse().find((entry): entry is string => Boolean(entry));
      }
    }

    if (!nextKey) return;
    event.preventDefault();
    focusNav(nextKey);
  }

  const overrideCount = useMemo(() => {
    let count = 0;
    for (const [projectId, projectCells] of Object.entries(state.overrides)) {
      for (const [eventId, cells] of Object.entries(projectCells)) {
        for (const [channelId, value] of Object.entries(cells)) {
          if (value !== undefined && value !== state.routing[eventId]?.[channelId as ChannelId]) {
            count += 1;
          }
        }
      }
      void projectId;
    }
    return count;
  }, [state.overrides, state.routing]);

  const selected = events.find((event) => event.id === selectedEvent) ?? events[0];
  const selectedMuted = selected ? mutedSet.has(selected.id) : false;
  const enabledCount =
    selected && !selectedMuted
      ? channels.filter((channel) => state.routing[selected.id]?.[channel.id]).length
      : 0;

  const overrideProject = useMemo(() => {
    if (!selected) return undefined;
    return projects.find((project) =>
      Object.keys(state.overrides[project.id]?.[selected.id] ?? {}).some(
        (channelId) =>
          state.overrides[project.id]?.[selected.id]?.[channelId as ChannelId] !==
          state.routing[selected.id]?.[channelId as ChannelId],
      ),
    );
  }, [projects, selected, state.overrides, state.routing]);

  const activeProject = projects.find((project) => project.id === drawerProject) ?? projects[0];

  const projectDiffs = useMemo(() => {
    if (!activeProject) return [];
    const diffs: Array<{ eventId: string; channelId: ChannelId; value: boolean }> = [];
    const projectCells = state.overrides[activeProject.id] ?? {};
    for (const [eventId, cells] of Object.entries(projectCells)) {
      for (const [channelId, value] of Object.entries(cells)) {
        if (value === undefined) continue;
        if (value === state.routing[eventId]?.[channelId as ChannelId]) continue;
        diffs.push({ eventId, channelId: channelId as ChannelId, value });
      }
    }
    return diffs;
  }, [activeProject, state.overrides, state.routing]);

  const statusText =
    phase === "saving" ? "Saving changes" : phase === "error" ? "Couldn't save" : "All changes saved";

  return (
    <section ref={rootRef} className={cx(styles.root, className)} aria-labelledby={titleId}>
      <div ref={cardRef} className={styles.card}>
        <header className={styles.header}>
          <div className={styles.heading}>
            <h2 id={titleId}>{title}</h2>
            {description ? <p>{description}</p> : null}
          </div>
          <div className={styles.headerActions}>
            <span className={styles.status} data-phase={phase}>
              <span className={styles.statusDot} aria-hidden="true" />
              <span className={styles.statusText}>
                <span className={styles.statusSizer} aria-hidden="true">All changes saved</span>
                <span className={styles.statusSizer} aria-hidden="true">Saving changes</span>
                <span className={styles.statusSizer} aria-hidden="true">Couldn't save</span>
                <span className={styles.statusLine}>{statusText}</span>
              </span>
              {phase === "error" ? (
                <button type="button" className={styles.retry} onClick={retrySave}>
                  Retry
                </button>
              ) : null}
            </span>
            <Button type="button" variant="secondary" size="sm" onClick={() => openDrawer()}>
              Project overrides
              <span className={styles.count}>{overrideCount}</span>
            </Button>
          </div>
        </header>

        <div className={styles.layout}>
          <div className={styles.matrixWrap}>
            <div role="grid" aria-labelledby={titleId} aria-describedby={hintId} className={styles.matrix}>
              <p id={hintId} className={styles.srOnly}>
                Arrow keys move between cells. Space turns a channel on or off. Changes save automatically.
              </p>
              <div role="row" className={cx(styles.row, styles.headRow)}>
                <div role="columnheader" className={styles.corner}>
                  Event
                </div>
                {channels.map((channel) => {
                  const column = channelState(channel.id);
                  const key = `head:${channel.id}`;
                  return (
                    <div role="columnheader" className={styles.colHead} key={channel.id}>
                      <button
                        ref={(node) => {
                          navRefs.current[key] = node;
                        }}
                        type="button"
                        role="checkbox"
                        aria-checked={column === "mixed" ? "mixed" : column === "on"}
                        aria-label={`${channel.label} for every event`}
                        className={styles.colButton}
                        tabIndex={activeFocusKey === key ? 0 : -1}
                        onClick={() => toggleChannel(channel)}
                        onFocus={() => setFocusKey(key)}
                        onKeyDown={(event) => handleGridKeyDown(event, key)}
                      >
                        <span className={styles.colIcon}>
                          <ChannelGlyph icon={channel.icon} />
                        </span>
                        <span className={styles.colLabel}>
                          <CheckMark
                            on={column !== "off"}
                            mixed={column === "mixed"}
                            small
                            reduceMotion={reduceMotion}
                          />
                          <span>{channel.label}</span>
                        </span>
                      </button>
                    </div>
                  );
                })}
                <div role="columnheader" className={styles.muteHead}>
                  <span className={styles.srOnly}>Mute</span>
                </div>
              </div>

              {categories.map((category) => (
                <div role="rowgroup" aria-label={category.label} className={styles.group} key={category.id}>
                  <div className={styles.groupLabel} aria-hidden="true">
                    {category.label}
                  </div>
                  {category.events.map((event) => {
                    const isMuted = mutedSet.has(event.id);
                    const isSelected = selected?.id === event.id;
                    const labelKey = `label:${event.id}`;
                    const muteKey = `mute:${event.id}`;
                    return (
                      <div
                        role="row"
                        className={styles.row}
                        data-muted={isMuted ? "" : undefined}
                        data-selected={isSelected ? "" : undefined}
                        key={event.id}
                      >
                        <div role="rowheader" className={styles.labelCell}>
                          {isSelected ? <span className={styles.selectedBar} aria-hidden="true" /> : null}
                          <button
                            ref={(node) => {
                              navRefs.current[labelKey] = node;
                            }}
                            type="button"
                            className={styles.labelButton}
                            aria-current={isSelected ? "true" : undefined}
                            aria-label={`${event.label}${isMuted ? ", muted" : ""}. Show preview`}
                            tabIndex={activeFocusKey === labelKey ? 0 : -1}
                            onClick={() => setSelectedEvent(event.id)}
                            onFocus={() => setFocusKey(labelKey)}
                            onKeyDown={(keyEvent) => handleGridKeyDown(keyEvent, labelKey)}
                          >
                            <span className={styles.eventName}>{event.label}</span>
                            <AnimatePresence initial={false}>
                              {isMuted ? (
                                <motion.span
                                  className={styles.mutedTag}
                                  initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.9 }}
                                  transition={reduceMotion ? { duration: 0 } : motionTokens.spring.snappy}
                                >
                                  Muted
                                </motion.span>
                              ) : null}
                            </AnimatePresence>
                          </button>
                        </div>
                        {channels.map((channel) => {
                          const key = `cell:${event.id}:${channel.id}`;
                          const locked = event.locked?.[channel.id];
                          const on = locked ? true : (state.routing[event.id]?.[channel.id] ?? false);
                          const tick = savedTick[`${event.id}:${channel.id}`];
                          return (
                            <div role="gridcell" className={styles.cellWrap} key={channel.id}>
                              <button
                                ref={(node) => {
                                  navRefs.current[key] = node;
                                }}
                                type="button"
                                role="checkbox"
                                aria-checked={on}
                                aria-disabled={isMuted || locked ? true : undefined}
                                aria-label={
                                  locked
                                    ? `${channel.label} for ${event.label.toLowerCase()}, Always on. ${locked}`
                                    : `${channel.label} for ${event.label.toLowerCase()}, ${on ? "On" : "Off"}`
                                }
                                className={styles.cell}
                                data-locked={locked ? "" : undefined}
                                tabIndex={activeFocusKey === key ? 0 : -1}
                                onClick={() => toggleCell(event, channel)}
                                onFocus={() => setFocusKey(key)}
                                onKeyDown={(keyEvent) => handleGridKeyDown(keyEvent, key)}
                              >
                                <span className={styles.cellTile} aria-hidden="true" />
                                {ripple && ripple.channel === channel.id && ripple.eventIds.includes(event.id) ? (
                                  <span
                                    className={styles.ripple}
                                    style={{ animationDelay: `${ripple.eventIds.indexOf(event.id) * 26}ms` }}
                                    aria-hidden="true"
                                    key={`${ripple.seq}-${event.id}`}
                                  />
                                ) : null}
                                {locked ? (
                                  <span className={styles.lock} aria-hidden="true">
                                    <Lock size={13} strokeWidth={1.75} />
                                  </span>
                                ) : (
                                  <CheckMark on={on} reduceMotion={reduceMotion} />
                                )}
                                {tick ? (
                                  <span className={styles.tick} key={tick} aria-hidden="true">
                                    <Check size={9} strokeWidth={3} />
                                  </span>
                                ) : null}
                              </button>
                            </div>
                          );
                        })}
                        <div role="gridcell" className={styles.muteCell}>
                          {event.unmutable ? (
                            <span className={styles.muteLocked} title={event.unmutable}>
                              <Lock size={13} strokeWidth={1.75} aria-hidden="true" />
                              <span className={styles.srOnly}>{event.unmutable}</span>
                            </span>
                          ) : (
                            <button
                              ref={(node) => {
                                navRefs.current[muteKey] = node;
                              }}
                              type="button"
                              className={styles.muteButton}
                              aria-pressed={isMuted}
                              aria-label={`Mute ${event.label.toLowerCase()}`}
                              tabIndex={activeFocusKey === muteKey ? 0 : -1}
                              onClick={() => toggleMute(event)}
                              onFocus={() => setFocusKey(muteKey)}
                              onKeyDown={(keyEvent) => handleGridKeyDown(keyEvent, muteKey)}
                            >
                              <span className={styles.muteIcon} aria-hidden="true">
                                <AnimatePresence initial={false} mode="wait">
                                  <motion.span
                                    className={styles.muteGlyph}
                                    key={isMuted ? "off" : "on"}
                                    initial={reduceMotion ? false : { opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.8 }}
                                    transition={reduceMotion ? { duration: 0 } : motionTokens.spring.snappy}
                                  >
                                    {isMuted ? (
                                      <BellOff size={16} strokeWidth={1.75} />
                                    ) : (
                                      <Bell size={16} strokeWidth={1.75} />
                                    )}
                                  </motion.span>
                                </AnimatePresence>
                              </span>
                              {savedTick[`${event.id}:mute`] ? (
                                <span className={styles.tick} aria-hidden="true">
                                  <Check size={9} strokeWidth={3} />
                                </span>
                              ) : null}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <aside className={styles.preview} aria-label="Notification preview">
            {selected ? (
              <>
                <div className={styles.previewHead}>
                  <h3 className={styles.previewTitle}>Preview</h3>
                  <p className={styles.previewEvent}>
                    <span>{selected.label}</span>
                    <span aria-hidden="true"> · </span>
                    <span className={styles.previewSummary}>
                      Sent to {enabledCount} of {channels.length} channels
                    </span>
                  </p>
                </div>
                <AnimatePresence initial={false} mode="wait">
                  <motion.div
                    key={selected.id}
                    initial={reduceMotion ? false : { opacity: 0, y: 3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={reduceMotion ? { duration: 0 } : { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }}
                  >
                    <EventPreviewStack
                      event={selected}
                      channels={channels}
                      routing={state.routing}
                      recipient={recipient}
                      muted={selectedMuted}
                      reduceMotion={reduceMotion}
                      onEnableEmail={() => {
                        const channel = channels.find((entry) => entry.id === "email");
                        if (channel) toggleCell(selected, channel);
                      }}
                    />
                  </motion.div>
                </AnimatePresence>
                {overrideProject ? (
                  <div className={styles.overrideNote}>
                    <span>Different in</span>
                    <button
                      type="button"
                      className={styles.linkButton}
                      onClick={() => openDrawer(overrideProject.id)}
                    >
                      {overrideProject.name}
                    </button>
                  </div>
                ) : null}
              </>
            ) : null}
          </aside>
        </div>

        <div className={styles.toastLayer}>
          <AnimatePresence initial={false}>
            {toast ? (
              <motion.div
                key={toast.id}
                className={styles.toast}
                role="status"
                initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6 }}
                transition={reduceMotion ? { duration: 0 } : motionTokens.spring.smooth}
              >
                <span className={styles.toastText}>{toast.message}</span>
                <button type="button" className={styles.toastUndo} onClick={undo}>
                  Undo
                </button>
                <button
                  type="button"
                  className={styles.toastClose}
                  aria-label="Dismiss"
                  onClick={() => setToast(null)}
                >
                  <X size={14} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      <p className={styles.srOnly} role="status" aria-live="polite">
        {announcement}
      </p>

      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DrawerContent
          title="Project overrides"
          description="Adjust where events go for one project. Everything else follows your defaults."
          side={drawerSide}
          container={drawerContainer}
          className={styles.drawer}
        >
          {activeProject ? (
            <div className={styles.drawerBody}>
              <Select
                label="Project"
                value={drawerProject}
                onValueChange={setDrawerProject}
                options={projects.map((project) => ({
                  value: project.id,
                  label: `${project.name} · ${project.lead}`,
                }))}
              />

              <div className={styles.mini} role="table" aria-label={`${activeProject.name} overrides`}>
                <div className={styles.miniRow} role="row">
                  <div className={styles.miniCorner} role="columnheader">
                    Event
                  </div>
                  {channels.map((channel) => (
                    <div className={styles.miniColHead} role="columnheader" key={channel.id}>
                      <ChannelGlyph icon={channel.icon} />
                      <span className={styles.srOnly}>{channel.shortLabel}</span>
                    </div>
                  ))}
                </div>
                {events.map((event) => (
                  <div
                    className={styles.miniRow}
                    role="row"
                    data-muted={mutedSet.has(event.id) ? "" : undefined}
                    key={event.id}
                  >
                    <div className={styles.miniLabel} role="rowheader">
                      <span>{event.label}</span>
                      {mutedSet.has(event.id) ? <span className={styles.mutedTag}>Muted</span> : null}
                    </div>
                    {channels.map((channel) => {
                      const locked = event.locked?.[channel.id];
                      const on = locked ? true : effectiveOverride(activeProject.id, event.id, channel.id);
                      const differs = isOverridden(activeProject.id, event.id, channel.id);
                      return (
                        <div className={styles.miniCellWrap} role="gridcell" key={channel.id}>
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={on}
                            aria-disabled={locked ? true : undefined}
                            aria-label={`${channel.label} for ${event.label.toLowerCase()} in ${activeProject.name}, ${on ? "On" : "Off"}`}
                            className={styles.miniCell}
                            data-differs={differs ? "" : undefined}
                            data-locked={locked ? "" : undefined}
                            onClick={() => toggleOverride(activeProject.id, event, channel)}
                          >
                            <span className={styles.cellTile} aria-hidden="true" />
                            {locked ? (
                              <span className={styles.lock} aria-hidden="true">
                                <Lock size={13} strokeWidth={1.75} />
                              </span>
                            ) : (
                              <CheckMark on={on} small reduceMotion={reduceMotion} />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

              <div className={styles.diffs}>
                <div className={styles.diffsHead}>
                  <h3>Changes in this project</h3>
                  <span className={styles.diffCount}>{projectDiffs.length}</span>
                </div>
                {projectDiffs.length === 0 ? (
                  <p className={styles.diffEmpty}>
                    Everything here follows the workspace defaults.
                  </p>
                ) : (
                  <ul className={styles.diffList}>
                    {projectDiffs.map((diff) => {
                      const event = events.find((entry) => entry.id === diff.eventId);
                      const channel = channels.find((entry) => entry.id === diff.channelId);
                      if (!event || !channel) return null;
                      return (
                        <li className={styles.diffItem} key={`${diff.eventId}:${diff.channelId}`}>
                          <div className={styles.diffInner}>
                            <span className={styles.diffIcon} aria-hidden="true">
                              <ChannelGlyph icon={channel.icon} />
                            </span>
                            <span className={styles.diffCopy}>
                              <span className={styles.diffName}>
                                {channel.label} {diff.value ? "on" : "off"} for {event.label.toLowerCase()}
                              </span>
                              <span className={styles.diffNote}>Differs from the workspace default</span>
                            </span>
                            <button
                              type="button"
                              className={styles.resetButton}
                              onClick={() => resetOverride(activeProject.id, diff.eventId, diff.channelId)}
                            >
                              <RotateCcw size={12} strokeWidth={1.75} aria-hidden="true" />
                              Reset
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {projectDiffs.length > 0 ? (
                  <div className={styles.diffFooter}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => resetProject(activeProject.id)}
                    >
                      Reset all in {activeProject.name}
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </DrawerContent>
      </Drawer>
    </section>
  );
}
