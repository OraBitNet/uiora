"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, ChevronDown, Copy, ExternalLink, Link2, LoaderCircle, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { AnimatedCounter } from "../animated-counter/animated-counter";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import { useCopyFeedback } from "../lib/use-copy-feedback";
import styles from "./share-sheet.module.css";

export interface SharePerson {
  id: string;
  name: string;
  avatar?: string;
}
export interface ShareSheetAccess {
  value: string;
  label: string;
  description: string;
  icon?: React.ReactNode;
}
export type ShareAccess = ShareSheetAccess;
export interface ShareChannel {
  id: string;
  label: string;
  icon?: React.ReactNode;
  doneLabel?: string;
}
export interface ShareSubmission {
  people: SharePerson[];
  access: string;
}
export interface ShareSheetProps {
  title: string;
  link: string;
  people: SharePerson[];
  access: ShareSheetAccess[];
  channels?: ShareChannel[];
  defaultAccess?: string;
  onSend?: (submission: ShareSubmission) => void | Promise<unknown>;
  onChannel?: (channel: string) => void | Promise<unknown>;
  onCopy?: (access: string) => void;
  label?: string;
  align?: "start" | "center" | "end";
  sheetOnPhones?: boolean;
  className?: string;
}

function Channel({
  channel,
  onChannel,
  announce,
}: {
  channel: ShareChannel;
  onChannel: ShareSheetProps["onChannel"];
  announce: (message: string) => void;
}) {
  const [state, setState] = React.useState<"idle" | "pending" | "done" | "failed">("idle");
  const result =
    state === "failed" ? "Failed" : state === "done" ? (channel.doneLabel ?? "Sent") : channel.label;
  React.useEffect(() => {
    if (state === "idle" || state === "pending") return;
    announce(`${channel.label} ${result}`);
    const timer = setTimeout(() => setState("idle"), 1800);
    return () => clearTimeout(timer);
  }, [state, announce, result, channel.label]);
  async function run() {
    if (state === "pending") return;
    setState("pending");
    try {
      await onChannel?.(channel.id);
      setState("done");
    } catch {
      setState("failed");
    }
  }
  return (
    <button type="button" onClick={run} aria-busy={state === "pending"} aria-disabled={state === "pending"}>
      {state === "pending" ? (
        <LoaderCircle className={styles.spinner} />
      ) : state === "done" ? (
        <Check />
      ) : (
        channel.icon
      )}
      {result}
    </button>
  );
}
function Avatar({ person }: { person: SharePerson }) {
  return person.avatar ? (
    <img src={person.avatar} alt="" />
  ) : (
    <span aria-hidden="true">{person.name[0]}</span>
  );
}
const first = (person: SharePerson) => person.name.split(" ")[0];

export const ShareSheet = React.forwardRef<HTMLDivElement, ShareSheetProps>(function ShareSheet(
  {
    title,
    link,
    people,
    access,
    channels = [],
    defaultAccess,
    onSend,
    onChannel,
    onCopy,
    label = "Share",
    align = "end",
    sheetOnPhones = true,
    className,
  },
  ref,
) {
  const flight = React.useRef<Animation | null>(null);
  const fromAvatar = React.useRef<DOMRect | null>(null);
  const previous = React.useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  const reduced = useReducedMotion();
  const spring = reduced ? { duration: 0 } : motionTokens.spring.morph;
  const [open, setOpen] = React.useState(false);
  const [mobile, setMobile] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  const [level, setLevel] = React.useState(defaultAccess);
  const [selected, setSelected] = React.useState<string[]>([]);
  const [phase, setPhase] = React.useState<"form" | "pending" | "sent" | "failed">("form");
  const [hint, setHint] = React.useState(false);
  const [message, announce] = React.useState("");
  const trigger = React.useRef<HTMLButtonElement>(null);
  const [panel, setPanel] = React.useState<HTMLDivElement | null>(null);
  const copyButton = React.useRef<HTMLButtonElement>(null);
  const accessButton = React.useRef<HTMLButtonElement>(null);
  const done = React.useRef<HTMLButtonElement>(null);
  const chips = React.useRef<HTMLDivElement>(null);
  const session = React.useRef(0);
  const copy = useCopyFeedback();
  const pending = phase === "pending";
  const sent = phase === "sent";
  const current = access.find((option) => option.value === level) ?? access[0];
  const recipients = selected.flatMap((id) => people.filter((person) => person.id === id));
  const names = new Intl.ListFormat("en").format(recipients.map(first));
  React.useEffect(() => {
    const query = matchMedia("(max-width: 520px)");
    const sync = () => setMobile(sheetOnPhones && query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, [sheetOnPhones]);
  React.useLayoutEffect(() => {
    const el = panel;
    const button = trigger.current;
    if (!open || !el || !button) return;
    if (sent) done.current?.focus({ preventScroll: true });
    else copyButton.current?.focus({ preventScroll: true });
    if (mobile) {
      el.style.removeProperty("left");
      el.style.removeProperty("top");
      return;
    }
    function place() {
      if (!button || !el) return;
      const r = button.getBoundingClientRect();
      const customWidth = getComputedStyle(button).getPropertyValue("--share-sheet-width");
      if (customWidth) el.style.setProperty("--share-sheet-width", customWidth);
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const x = align === "center" ? r.x + (r.width - w) / 2 : align === "start" ? r.x : r.right - w;
      const y = align === "center" ? r.y + (r.height - h) / 2 : r.y;
      const left = Math.max(12, Math.min(x, innerWidth - w - 12));
      const top = Math.max(12, Math.min(y, innerHeight - h - 12));
      el.style.left = `${left}px`;
      el.style.top = `${top}px`;
      const before = previous.current ?? r;
      if (!reduced && w && h && (before.width !== w || before.height !== h)) {
        const dx = before.x - left + (before.width - w) / 2;
        const dy = before.y - top + (before.height - h) / 2;
        flight.current?.cancel();
        flight.current = el.animate?.(
          [
            {
              transform: `translate(${dx}px,${dy}px) scale(${before.width / w},${before.height / h})`,
              borderRadius: "var(--radius-control)",
            },
            { transform: "none", borderRadius: "var(--radius-surface)" },
          ],
          { duration: motionTokens.duration.considered * 1000, easing: "cubic-bezier(.2,.85,.28,1)" },
        );
      }
      previous.current = { x: left, y: top, width: w, height: h };
    }
    place();
    const observer = new ResizeObserver(place);
    observer.observe(el);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, align, sent, mobile, panel, reduced]);
  React.useLayoutEffect(() => {
    if (expanded) panel?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
  }, [expanded]);
  React.useLayoutEffect(() => {
    if (!chips.current) return;
    chips.current.scrollLeft = chips.current.scrollWidth;
    const target = chips.current.lastElementChild?.firstElementChild;
    const from = fromAvatar.current;
    fromAvatar.current = null;
    if (!panel || !target?.animate || !from || reduced) return;
    const to = target.getBoundingClientRect();
    const box = panel.getBoundingClientRect();
    // A temporary, non-interactive copy can travel outside the scrolling chip row.
    const avatar = target.cloneNode(true) as HTMLElement;
    avatar.className = styles.flying;
    avatar.setAttribute("aria-hidden", "true");
    avatar.style.left = `${to.left - box.left}px`;
    avatar.style.top = `${to.top - box.top + panel.scrollTop}px`;
    panel.append(avatar);
    const animation = avatar.animate(
      [
        { transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(1.6)` },
        { transform: "none" },
      ],
      { duration: motionTokens.duration.considered * 1000, easing: "ease-out" },
    );
    animation.onfinish = () => avatar.remove();
    return () => {
      animation.cancel();
      avatar.remove();
    };
  }, [selected]);
  const outside = React.useRef(false);
  React.useLayoutEffect(() => {
    if (!open && !outside.current && session.current > 0) trigger.current?.focus({ preventScroll: true });
    outside.current = false;
  }, [open]);
  function change(next: boolean) {
    session.current++;
    if (!next && panel && trigger.current && !mobile && !reduced) {
      const start = panel.getBoundingClientRect();
      const end = trigger.current.getBoundingClientRect();
      if (start.width && start.height) {
        const dx = end.x - start.x + (end.width - start.width) / 2;
        const dy = end.y - start.y + (end.height - start.height) / 2;
        panel.style.setProperty(
          "--return",
          `translate(${dx}px,${dy}px) scale(${end.width / start.width},${end.height / start.height})`,
        );
      }
    }
    previous.current = null;
    setOpen(next);
    if (!next) return;
    setExpanded(false);
    setPhase("form");
    setHint(false);
    setSelected([]);
    announce("");
    copy.reset();
  }
  function toggle(person: SharePerson) {
    if (pending) return;
    setExpanded(false);
    const removing = selected.includes(person.id);
    setSelected(removing ? selected.filter((id) => id !== person.id) : [...selected, person.id]);
    setHint(false);
    setPhase("form");
    announce(person.name + (removing ? " removed" : " added"));
  }
  async function send() {
    if (pending) return;
    if (!recipients.length) {
      setHint(true);
      announce("Pick someone to share with");
      return;
    }
    setExpanded(false);
    const request = session.current;
    setPhase("pending");
    try {
      await onSend?.({ people: recipients, access: current?.value ?? "" });
      if (session.current !== request) return;
      setPhase("sent");
      announce(`Sent to ${names}`);
    } catch {
      if (session.current === request) setPhase("failed");
    }
  }
  function collapse() {
    setExpanded(false);
    accessButton.current?.focus();
  }
  function move(e: React.KeyboardEvent<HTMLDivElement>) {
    const options = Array.from(e.currentTarget.querySelectorAll("button"));
    const from = options.indexOf(e.target as HTMLButtonElement);
    const step = ["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 1;
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    const target = options[(from + step + options.length) % options.length];
    options.forEach((b) => {
      b.tabIndex = b === target ? 0 : -1;
    });
    target.focus();
  }
  const startY = React.useRef(0);
  return (
    <div ref={ref} className={cx(styles.root, className)}>
      <Dialog.Root open={open} onOpenChange={change} modal={mobile}>
        <Dialog.Trigger asChild>
          <button
            type="button"
            ref={trigger}
            className={styles.trigger}
            style={{ visibility: open ? "hidden" : "visible" }}
          >
            <ExternalLink size={15} />
            {label}
          </button>
        </Dialog.Trigger>
        <Dialog.Portal>
          {mobile && (
            <Dialog.Overlay asChild>
              <motion.div
                className={styles.overlay}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
            </Dialog.Overlay>
          )}
          <Dialog.Content
            asChild
            aria-describedby={undefined}
            onInteractOutside={() => {
              outside.current = !mobile;
            }}
            onOpenAutoFocus={(e) => {
              e.preventDefault();
              copyButton.current?.focus({ preventScroll: true });
            }}
            onEscapeKeyDown={(e) => {
              if (expanded) {
                e.preventDefault();
                collapse();
              }
            }}
          >
            <motion.div
              ref={setPanel}
              className={styles.panel}
              transition={spring}
              data-mobile={mobile || undefined}
              data-sent={sent || undefined}
              initial={{ opacity: 0, y: mobile && !reduced ? "100%" : 0 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: mobile && !reduced ? "100%" : 0 }}
            >
              {mobile && (
                <div
                  className={styles.grab}
                  onPointerDown={(e) => {
                    startY.current = e.clientY;
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId) && !reduced && panel)
                      panel.style.translate = `0 ${Math.max(0, e.clientY - startY.current)}px`;
                  }}
                  onPointerCancel={() => {
                    if (panel) panel.style.translate = "";
                  }}
                  onPointerUp={(e) => {
                    if (e.clientY - startY.current > 72) change(false);
                    else if (panel) panel.style.translate = "";
                  }}
                />
              )}
              {sent ? (
                <div className={styles.success}>
                  <div className={styles.faces}>
                    {recipients.slice(0, 5).map((p) => (
                      <Avatar key={p.id} person={p} />
                    ))}
                    <Check />
                  </div>
                  <Dialog.Title>Sent to {names}</Dialog.Title>
                  {current && (
                    <p>
                      {current.label} · {current.description.toLowerCase()}
                    </p>
                  )}
                  <div className={styles.actions}>
                    <button
                      type="button"
                      onClick={() => {
                        setPhase("form");
                        announce("Back to sharing");
                      }}
                    >
                      Undo
                    </button>
                    <Dialog.Close ref={done} className={styles.primary}>
                      Done
                    </Dialog.Close>
                  </div>
                </div>
              ) : (
                <>
                  <div className={styles.head}>
                    <Dialog.Title>Share “{title}”</Dialog.Title>
                    <Dialog.Close aria-label="Close">
                      <X />
                    </Dialog.Close>
                  </div>
                  <div className={styles.linkBox}>
                    <div className={styles.link}>
                      <Link2 />
                      <span title={link}>{link.replace(/^https?:\/\//, "")}</span>
                      <button
                        type="button"
                        aria-label="Copy link"
                        ref={copyButton}
                        onClick={async () => {
                          const ok = await copy.copy(link);
                          if (ok) onCopy?.(current?.value ?? "");
                          announce(ok ? "Copied" : "Copy failed");
                        }}
                      >
                        {copy.state === "copied" ? <Check /> : <Copy />}
                        {copy.state === "copied" ? "Copied" : copy.state === "error" ? "Failed" : "Copy"}
                      </button>
                    </div>
                    {current && (
                      <button
                        type="button"
                        className={styles.access}
                        ref={accessButton}
                        aria-haspopup="listbox"
                        aria-expanded={expanded}
                        aria-disabled={pending}
                        onClick={() => {
                          if (!pending) setExpanded(!expanded);
                        }}
                      >
                        {current.icon}
                        <span>
                          {current.label}
                          <small>{current.description}</small>
                        </span>
                        <ChevronDown />
                      </button>
                    )}
                    {expanded && (
                      <div role="listbox" aria-label="Link access" onKeyDown={move}>
                        {access.map((a) => (
                          <button
                            type="button"
                            key={a.value}
                            role="option"
                            className={styles.access}
                            tabIndex={current === a ? 0 : -1}
                            aria-selected={current === a}
                            onClick={() => {
                              setLevel(a.value);
                              collapse();
                            }}
                          >
                            {a.icon}
                            <span>
                              {a.label}
                              <small>{a.description}</small>
                            </span>
                            {a === current && <Check />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {channels.length > 0 && (
                    <div className={styles.channels}>
                      {channels.map((c) => (
                        <Channel key={c.id} channel={c} onChannel={onChannel} announce={announce} />
                      ))}
                    </div>
                  )}
                  <div className={styles.sendTo}>Send to</div>
                  <motion.div
                    ref={chips}
                    className={styles.chips}
                    animate={{ x: hint && !reduced ? [0, -4, 4, -3, 0] : 0 }}
                  >
                    {!recipients.length && (hint ? "Pick someone to share with" : "Pick people below")}
                    {recipients.map((person) => (
                      <button
                        type="button"
                        key={person.id}
                        aria-label={`Remove ${person.name}`}
                        aria-disabled={pending}
                        onClick={() => toggle(person)}
                      >
                        <span>
                          <Avatar person={person} />
                        </span>
                        {first(person)}
                        <X />
                      </button>
                    ))}
                  </motion.div>
                  <div className={styles.people}>
                    {people.map((person) => {
                      const picked = selected.includes(person.id);
                      return (
                        <button
                          type="button"
                          key={person.id}
                          aria-label={person.name}
                          aria-pressed={picked}
                          aria-disabled={pending}
                          onClick={(e) => {
                            if (pending) return;
                            if (!picked)
                              fromAvatar.current =
                                e.currentTarget.firstElementChild?.getBoundingClientRect() ?? null;
                            toggle(person);
                          }}
                        >
                          <span>
                            <Avatar person={person} />
                            {picked && <Check />}
                          </span>
                          <small>{first(person)}</small>
                        </button>
                      );
                    })}
                  </div>
                  {phase === "failed" && (
                    <p className={styles.error} role="alert">
                      Couldn’t send. Try again.
                    </p>
                  )}
                  <button
                    type="button"
                    className={styles.primary}
                    aria-busy={pending}
                    aria-disabled={pending}
                    onClick={send}
                  >
                    {pending ? (
                      <>
                        <LoaderCircle className={styles.spinner} />
                        Sending
                      </>
                    ) : recipients.length ? (
                      <>
                        Send to <AnimatedCounter value={recipients.length} />
                        {recipients.length === 1 ? "person" : "people"}
                      </>
                    ) : (
                      "Send"
                    )}
                  </button>
                </>
              )}
              <span className={styles.hidden} role="status">
                {message}
              </span>
            </motion.div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
});
