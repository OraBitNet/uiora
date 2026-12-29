"use client";

import * as React from "react";
import { BadgeCheck, X } from "lucide-react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./social-proof-toast.module.css";

export interface SocialProofEvent {
  id: string;
  name: string;
  action: string;
  meta?: string;
  time?: Date | number | string;
  avatar?: string;
  logo?: React.ReactNode;
  verified?: boolean | string;
}
export interface SocialProofToastProps {
  events?: SocialProofEvent[];
  interval?: number;
  initialDelay?: number;
  maxVisible?: number;
  prefill?: number;
  position?: "inline" | "bottom-left" | "bottom-right" | "top-left" | "top-right";
  expandOnHover?: boolean;
  loop?: boolean;
  limit?: number;
  paused?: boolean;
  onShow?: (event: SocialProofEvent) => void;
  onDismiss?: (event: SocialProofEvent) => void;
  onSelect?: (event: SocialProofEvent) => void;
  label?: string;
  className?: string;
}
export const sampleSocialProofEvents: SocialProofEvent[] = [
  { id: "sofia", name: "Sofia", action: "started a Pro trial", meta: "Madrid", time: "2 min ago" },
  {
    id: "linear",
    name: "Linear",
    action: "upgraded to Business",
    meta: "48 seats",
    time: "4 min ago",
    verified: true,
  },
  {
    id: "daniel",
    name: "Daniel",
    action: "subscribed to Pro yearly",
    meta: "Seoul",
    time: "7 min ago",
    verified: true,
  },
  {
    id: "vercel",
    name: "Vercel",
    action: "added 12 seats to Team",
    meta: "San Francisco",
    time: "11 min ago",
    verified: true,
  },
  { id: "jasmine", name: "Jasmine", action: "started a team trial", meta: "New York", time: "14 min ago" },
];
function relative(time: SocialProofEvent["time"], now: number) {
  if (typeof time === "string") return time;
  if (!now || time === undefined || !Number.isFinite(+time)) return "";
  const minutes = Math.floor((now - +time) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`;
  return `${Math.floor(minutes / 1440)} d ago`;
}
function Content({ item, now }: { item: SocialProofEvent; now: number }) {
  const time = relative(item.time, now);
  const initials = item.name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2);
  return (
    <>
      <span className={styles.icon} aria-hidden="true">
        {item.avatar ? <img src={item.avatar} alt="" /> : (item.logo ?? initials)}
      </span>
      <span className={styles.copy}>
        <span title={`${item.name} ${item.action}`}>
          <strong>{item.name}</strong> {item.action}
        </span>
        <small>
          {[item.meta, time].filter(Boolean).join(" · ")}
          {item.verified && (
            <>
              {(item.meta || time) && " · "}
              <BadgeCheck aria-hidden="true" size={13} />{" "}
              {item.verified === true ? "Verified" : item.verified}
            </>
          )}
        </small>
      </span>
    </>
  );
}

export const SocialProofToast = React.forwardRef<HTMLDivElement, SocialProofToastProps>(
  function SocialProofToast(
    {
      events = sampleSocialProofEvents,
      interval = 4000,
      initialDelay = 800,
      maxVisible = 3,
      prefill = 0,
      position = "inline",
      expandOnHover = true,
      loop = true,
      limit = Infinity,
      paused = false,
      onShow,
      onDismiss,
      onSelect,
      label = "Recent activity",
      className,
    },
    ref,
  ) {
    const count = Math.max(1, Math.floor(maxVisible));
    const initial = Math.max(0, Math.min(Math.floor(prefill), count, events.length, limit));
    const [ids, setIds] = React.useState(() =>
      events
        .slice(0, initial)
        .map((e) => e.id)
        .reverse(),
    );
    const [shown, setShown] = React.useState(initial);
    const [hover, setHover] = React.useState(false);
    const [focus, setFocus] = React.useState(false);
    const [hidden, setHidden] = React.useState(false);
    const [now, setNow] = React.useState(0);
    const [notice, setNotice] = React.useState("");
    const root = React.useRef<HTMLDivElement>(null);
    const remaining = React.useRef(initial ? interval : initialDelay);
    const previous = React.useRef({ interval, initialDelay });
    const reduced = useReducedMotion();
    const visible = useInView(root);
    const stopped =
      paused ||
      hidden ||
      !visible ||
      hover ||
      focus ||
      !events.length ||
      shown >= limit ||
      (!loop && shown >= events.length);
    const expanded = expandOnHover && (hover || focus);
    const top = position.startsWith("top");
    const cards = ids.flatMap((id) => events.find((item) => item.id === id) ?? []).slice(0, count);
    React.useEffect(() => {
      if (cards.length) return;
      setHover(false);
      setFocus(false);
    }, [cards.length]);
    const controls = React.useRef(new Map<string, HTMLButtonElement>());
    const reported = React.useRef(false);
    React.useEffect(() => {
      if (reported.current) return;
      reported.current = true;
      for (const item of events.slice(0, initial)) onShow?.(item);
    }, []);
    React.useImperativeHandle(ref, () => root.current!, []);
    React.useEffect(() => {
      const update = () => setHidden(document.hidden);
      update();
      document.addEventListener("visibilitychange", update);
      return () => document.removeEventListener("visibilitychange", update);
    }, []);
    const timed = events.some((e) => e.time !== undefined && typeof e.time !== "string");
    React.useEffect(() => {
      if (!timed || hidden || !visible) return;
      setNow(Date.now());
      const timer = setInterval(() => setNow(Date.now()), 60_000);
      return () => clearInterval(timer);
    }, [timed, hidden, visible]);
    const advance = React.useEffectEvent(() => {
      const item = events[shown % events.length];
      if (!item || stopped) return;
      setIds((old) => [item.id, ...old.filter((id) => id !== item.id)].slice(0, count));
      setShown((n) => n + 1);
      onShow?.(item);
    });
    React.useEffect(() => {
      if (
        previous.current.interval !== interval ||
        (!shown && previous.current.initialDelay !== initialDelay)
      ) {
        remaining.current = shown ? interval : initialDelay;
        previous.current = { interval, initialDelay };
      }
      if (stopped) return;
      const start = performance.now();
      let fired = false;
      const timer = setTimeout(
        () => {
          fired = true;
          remaining.current = Math.max(16, interval);
          advance();
        },
        Math.max(0, remaining.current),
      );
      return () => {
        clearTimeout(timer);
        if (!fired) remaining.current -= performance.now() - start;
      };
    }, [shown, stopped, interval, initialDelay]);
    function dismiss(item: SocialProofEvent) {
      const next = cards.find((other) => other.id !== item.id);
      if (root.current?.contains(document.activeElement)) {
        if (next && expandOnHover) controls.current.get(next.id)?.focus({ preventScroll: true });
        else {
          (document.activeElement as HTMLElement)?.blur();
          setFocus(false);
        }
      }
      if (!next) setHover(false);
      setNotice(`Dismissed ${item.name} ${item.action}`);
      setIds((old) => old.filter((id) => id !== item.id));
      onDismiss?.(item);
    }
    const size = 64 + (count - 1) * 10;
    return (
      <div
        ref={root}
        className={cx(styles.root, className)}
        role="region"
        aria-label={label}
        data-position={position}
        data-top={top}
        data-empty={!cards.length || undefined}
        data-expanded={expanded}
        style={{ height: size }}
        onPointerEnter={(e) => {
          if (cards.length && e.pointerType !== "touch") setHover(true);
        }}
        onPointerLeave={() => setHover(false)}
        onFocus={() => setFocus(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false);
        }}
        onKeyDown={(e) => {
          if (e.key !== "Escape" || !cards.length) return;
          e.preventDefault();
          const id = (e.target as HTMLElement).closest<HTMLElement>("[data-event]")?.dataset.event;
          dismiss(cards.find((c) => c.id === id) ?? cards[0]);
        }}
      >
        {cards.length > 0 && (
          <div className={styles.hit} style={{ height: expanded ? cards.length * 72 - 8 : size }} />
        )}
        <AnimatePresence initial={false}>
          {cards.map((item, i) => {
            const name = `${item.name} ${item.action}`;
            const y = (top ? 1 : -1) * i * (expanded ? 72 : 10);
            const content = <Content item={item} now={now} />;
            return (
              <motion.div
                key={item.id}
                className={styles.toast}
                data-event={item.id}
                data-covered={!expanded && i > 0}
                inert={!expandOnHover && i > 0}
                initial={{ opacity: 0, y: reduced ? y : top ? -16 : 16 }}
                animate={{ opacity: 1, y, scale: expanded ? 1 : Math.max(0.55, 1 - i * 0.05) }}
                exit={{
                  opacity: 0,
                  scale: reduced ? 1 : 0.96,
                  transition: { duration: motionTokens.duration.fast },
                }}
                transition={{
                  ...(reduced ? { duration: 0 } : motionTokens.spring.smooth),
                  opacity: { duration: motionTokens.duration.fast },
                }}
                style={{ zIndex: count - i, transformOrigin: top ? "center bottom" : "center top" }}
              >
                {onSelect ? (
                  <button type="button" className={styles.main} onClick={() => onSelect(item)}>
                    {content}
                  </button>
                ) : (
                  <div className={styles.main}>{content}</div>
                )}
                <button
                  type="button"
                  className={styles.dismiss}
                  aria-label={`Dismiss: ${name}`}
                  onClick={() => dismiss(item)}
                  ref={(node) => {
                    if (node) controls.current.set(item.id, node);
                    else controls.current.delete(item.id);
                  }}
                >
                  <X aria-hidden="true" size={15} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
        <span role="status" className={styles.hidden}>
          {notice}
        </span>
      </div>
    );
  },
);
