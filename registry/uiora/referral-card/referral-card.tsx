"use client";

import * as React from "react";
import { Check, CircleAlert, Copy, Gift, Mail, UserRoundCheck, X } from "lucide-react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { AnimatedCounter } from "../animated-counter/animated-counter";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import { useCopyFeedback } from "../lib/use-copy-feedback";
import styles from "./referral-card.module.css";

export interface Referral {
  id: string;
  email: string;
  name?: string;
  avatar?: string;
  stage: "invited" | "signed-up" | "earned";
  invitedAt: string;
}
export interface ReferralMilestone {
  goal: number;
  reward: string;
  detail?: string;
}
export type ReferralChannel = "x" | "linkedin" | "email";
export interface ReferralCardProps {
  link?: string;
  reward?: number;
  currency?: string;
  title?: string;
  description?: string;
  referrals?: Referral[];
  milestone?: ReferralMilestone;
  shareMessage?: string;
  maxInvites?: number;
  simulate?: boolean;
  onCopy?: (link: string) => void;
  onShare?: (channel: ReferralChannel, url: string) => void;
  onInvite?: (emails: string[], options: { signal: AbortSignal }) => void | Promise<unknown>;
  onMilestone?: (milestone: ReferralMilestone) => void;
  className?: string;
}

export function referralShareUrl(channel: ReferralChannel, link: string, message: string) {
  const url = encodeURIComponent(link);
  const text = encodeURIComponent(message);
  if (channel === "x") return `https://twitter.com/intent/tweet?text=${text}&url=${url}`;
  if (channel === "linkedin") return `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
  return `mailto:?subject=${text}&body=${text}%0A${url}`;
}
const channels = { x: "Post on X", linkedin: "Share on LinkedIn", email: "Share by email" };
const program = { goal: 5, reward: "3 months free", detail: "Applied to your next invoice" };
const sample: Referral[] = [
  {
    id: "ryan",
    name: "Ryan Sullivan",
    email: "ryan@ledgerly.com",
    stage: "invited",
    invitedAt: "2026-10-26",
  },
  {
    id: "chloe",
    name: "Chloe Nguyen",
    email: "chloe@parcel.so",
    stage: "signed-up",
    invitedAt: "2026-10-23",
  },
  { id: "priya", name: "Priya Shah", email: "priya@hexwork.io", stage: "invited", invitedAt: "2026-10-21" },
  {
    id: "daniel",
    name: "Daniel Kim",
    email: "daniel@fieldnote.studio",
    stage: "earned",
    invitedAt: "2026-10-17",
  },
  {
    id: "jasmine",
    name: "Jasmine Brooks",
    email: "jasmine@lumen.dev",
    stage: "earned",
    invitedAt: "2026-10-12",
  },
  {
    id: "marcus",
    name: "Marcus Johnson",
    email: "marcus@tidewater.co",
    stage: "earned",
    invitedAt: "2026-10-06",
  },
];
const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const normalize = (value: string) => value.trim().toLowerCase();
const addresses = (value: string) =>
  value
    .split(/[,;\s]+/)
    .map(normalize)
    .filter(Boolean);

export const ReferralCard = React.forwardRef<HTMLDivElement, ReferralCardProps>(function ReferralCard(
  {
    link = "https://northwind.app/r/emma20",
    reward = 20,
    currency = "USD",
    title,
    description,
    referrals,
    milestone = program,
    shareMessage,
    maxInvites = 10,
    simulate = referrals === undefined,
    onCopy,
    onShare,
    onInvite,
    onMilestone,
    className,
  },
  ref,
) {
  const uid = React.useId();
  const copy = useCopyFeedback();
  const reduced = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!, []);
  const inView = useInView(root, { once: true, amount: 0.4 });
  const [pending, setPending] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const [error, setError] = React.useState("");
  const [chips, setChips] = React.useState<string[]>([]);
  const [draft, setDraft] = React.useState("");
  const [added, setAdded] = React.useState<Referral[]>([]);
  const [stages, setStages] = React.useState<Record<string, Referral["stage"]>>({});
  const request = React.useRef<AbortController | null>(null);
  const timers = React.useRef(new Set<number>());
  const input = React.useRef<HTMLInputElement>(null);
  const list = React.useRef<HTMLUListElement>(null);
  const data = referrals ?? sample;
  const invited = new Set(data.map((item) => normalize(item.email)));
  React.useEffect(() => {
    if (!referrals || !added.some((item) => invited.has(item.email))) return;
    setAdded((previous) => previous.filter((item) => !invited.has(item.email)));
  }, [referrals, added]);
  const people = [...added.filter((item) => !invited.has(item.email)), ...data].map((person) => ({
    ...person,
    stage: simulate ? (stages[person.id] ?? person.stage) : person.stage,
  }));
  const signed = people.filter((p) => p.stage !== "invited").length;
  const paid = people.filter((p) => p.stage === "earned").length;
  const goal = Math.max(1, Math.floor(milestone.goal));
  const bars = Math.min(12, goal);
  const unlocked = paid >= goal;
  const reached = React.useRef(unlocked);
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 });
  const credit = money.format(reward);
  const prefix = money.formatToParts(0).find((p) => p.type === "currency")?.value;
  const headline = title ?? `Give ${credit}, get ${credit}`;
  const url = link.replace(/^https?:\/\//, "");
  const split = url.lastIndexOf("/") + 1;
  const spring = reduced ? { duration: 0 } : motionTokens.spring.smooth;

  React.useEffect(() => {
    if (unlocked && !reached.current) {
      reached.current = true;
      onMilestone?.(milestone);
    }
  }, [unlocked, milestone, onMilestone]);
  React.useEffect(
    () => () => {
      request.current?.abort();
      for (const id of timers.current) window.clearTimeout(id);
    },
    [],
  );
  function advance(id: string, stage: Referral["stage"], delay: number) {
    const timer = window.setTimeout(
      () => {
        timers.current.delete(timer);
        setStages((old) => ({ ...old, [id]: stage }));
      },
      reduced ? delay / 2 : delay,
    );
    timers.current.add(timer);
    return timer;
  }
  React.useEffect(() => {
    if (!simulate || !inView) return;
    const signedUp = data.find((p) => p.stage === "signed-up");
    const invited = data.find((p) => p.stage === "invited");
    const tasks: number[] = [];
    if (signedUp) tasks.push(advance(signedUp.id, "earned", 2000));
    if (invited) tasks.push(advance(invited.id, "signed-up", 3900), advance(invited.id, "earned", 6200));
    return () => {
      for (const timer of tasks) {
        window.clearTimeout(timer);
        timers.current.delete(timer);
      }
    };
  }, [simulate, inView]);

  React.useLayoutEffect(() => {
    const field = input.current?.parentElement;
    if (field) field.scrollLeft = field.scrollWidth;
  }, [chips]);
  function collect(value: string) {
    const next = [...chips];
    let issue = "";
    const rejected: string[] = [];
    for (const email of addresses(value)) {
      if (next.includes(email)) continue;
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) issue = `${email} is not a full email address`;
      else if (people.some((p) => normalize(p.email) === email)) issue = `${email} was already invited`;
      else if (next.length >= maxInvites) issue = `Send up to ${maxInvites} invites at once`;
      else {
        next.push(email);
        continue;
      }
      rejected.push(email);
    }
    setDraft(rejected.join(", "));
    setChips(next);
    setError(issue);
    setMessage("");
    return issue ? [] : next;
  }
  function remove(email: string) {
    if (pending) return;
    setChips(chips.filter((chip) => chip !== email));
    setError("");
    input.current?.focus();
  }
  async function send() {
    if (request.current) return;
    const emails = collect(draft);
    if (!emails.length) {
      input.current?.focus();
      return;
    }
    const duplicate = emails.find((email) => people.some((p) => normalize(p.email) === email));
    if (duplicate) {
      setError(`${duplicate} was already invited`);
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    try {
      if (onInvite) await onInvite(emails, { signal: controller.signal });
      else
        await new Promise<void>((resolve) => {
          const timer = window.setTimeout(resolve, 600);
          controller.signal.addEventListener("abort", () => {
            window.clearTimeout(timer);
            resolve();
          });
        });
      if (controller.signal.aborted) return;
      const invitedAt = new Date().toISOString();
      const rows = emails.map(
        (email): Referral => ({ id: invitedAt + email, email, invitedAt, stage: "invited" }),
      );
      setAdded((old) => [...rows, ...old]);
      if (simulate) {
        advance(rows[0].id, "signed-up", 2400);
        advance(rows[0].id, "earned", 5100);
      }
      setChips([]);
      setMessage(onInvite ? "Invites sent" : "Simulated, no email was sent");
      if (list.current) list.current.scrollTop = 0;
    } catch (reason) {
      if (!controller.signal.aborted)
        setError(reason instanceof Error ? reason.message : "Couldn’t send. Try again.");
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }
  return (
    <div ref={root} className={cx(styles.card, className)}>
      <h3>{headline}</h3>
      <p>{description ?? `You both earn ${credit} when a friend subscribes.`}</p>
      <div className={styles.links}>
        <div className={styles.link}>
          <span title={link}>
            {url.slice(0, split)}
            <b>{url.slice(split)}</b>
          </span>
          <button
            type="button"
            onClick={async () => {
              if (await copy.copy(link)) onCopy?.(link);
            }}
            aria-live="polite"
          >
            {copy.state === "copied" ? <Check /> : <Copy />}
            {copy.state === "copied" ? "Copied" : copy.state === "error" ? "Failed" : "Copy"}
          </button>
        </div>
        {(Object.keys(channels) as ReferralChannel[]).map((channel) => (
          <button
            type="button"
            key={channel}
            title={channels[channel]}
            aria-label={channels[channel]}
            onClick={() => {
              if (onShare) onShare(channel, referralShareUrl(channel, link, shareMessage ?? headline));
              else setMessage("Simulated, nothing was posted");
            }}
          >
            {channel === "email" ? (
              <Mail />
            ) : channel === "x" ? (
              <span aria-hidden="true">𝕏</span>
            ) : (
              <span className={styles.brand} aria-hidden="true">
                in
              </span>
            )}
          </button>
        ))}
      </div>
      <div className={styles.invite}>
        <div className={styles.field}>
          {chips.map((email) => (
            <button
              type="button"
              key={email}
              aria-label={`Remove ${email}`}
              aria-disabled={pending}
              onClick={() => remove(email)}
            >
              <span>{email}</span>
              <X />
            </button>
          ))}
          <input
            type="text"
            inputMode="email"
            autoComplete="off"
            aria-label="Invite by email"
            aria-invalid={!!error}
            aria-describedby={uid}
            value={draft}
            ref={input}
            readOnly={pending}
            placeholder={chips.length ? "" : "Invite by email"}
            onChange={(e) => {
              setDraft(e.target.value);
              setError("");
              setMessage("");
            }}
            onPaste={(e) => {
              const value = e.clipboardData.getData("text");
              if (!pending && /[,;\s]/.test(value)) {
                e.preventDefault();
                collect(`${draft} ${value}`);
              }
            }}
            onKeyDown={(e) => {
              if (pending || e.nativeEvent.isComposing) return;
              if (!draft && e.key === "Backspace" && chips.length) remove(chips[chips.length - 1]);
              if (!["Tab", "Enter", ",", " ", ";"].includes(e.key)) return;
              if (e.key !== "Tab") e.preventDefault();
              if (draft.trim()) collect(draft);
              else if (e.key === "Enter") send();
            }}
          />
        </div>
        <button
          type="button"
          aria-disabled={pending || (!draft.trim() && !chips.length)}
          aria-busy={pending}
          onClick={send}
        >
          {pending ? "Sending" : "Send"}
        </button>
      </div>
      <div className={styles.hint} id={uid} role="status" data-error={!!error}>
        {error && <CircleAlert />}
        {error || message || "Enter adds an address"}
      </div>
      <dl>
        {["Invited", "Signed up", "Earned"].map((name, i) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              <AnimatedCounter
                value={[people.length, signed, paid * reward][i]}
                prefix={i === 2 ? prefix : undefined}
              />
            </dd>
          </div>
        ))}
      </dl>
      <div data-unlocked={unlocked} className={styles.milestone}>
        <div aria-live="polite" title={unlocked ? milestone.detail : undefined}>
          {unlocked ? <Check /> : <Gift />}
          <span key={paid}>
            {unlocked ? `${milestone.reward} unlocked` : `${goal - paid} more for ${milestone.reward}`}
          </span>
          <span>
            {Math.min(paid, goal)} of {goal}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label={milestone.reward}
          aria-valuemin={0}
          aria-valuemax={goal}
          aria-valuenow={Math.min(paid, goal)}
          aria-valuetext={`${paid} of ${goal} paid referrals`}
        >
          {Array.from({ length: bars }, (_, i) => (
            <i key={i}>
              <span style={{ transform: `scaleX(${Math.min(1, Math.max(0, (paid / goal) * bars - i))})` }} />
            </i>
          ))}
        </div>
      </div>
      <ul aria-label="Referrals" ref={list}>
        <AnimatePresence initial={false}>
          {people.map((person) => {
            const paid = person.stage === "earned";
            const Icon = paid ? Check : person.stage === "signed-up" ? UserRoundCheck : Mail;
            return (
              <motion.li
                key={person.id}
                initial={{ height: reduced ? "auto" : 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                transition={spring}
              >
                {person.avatar ? (
                  <img src={person.avatar} alt="" />
                ) : (
                  <span className={styles.avatar}>{(person.name ?? person.email)[0]}</span>
                )}
                <div>
                  <b>{person.name ?? person.email.split("@")[0]}</b>
                  <small>
                    <span title={person.email}>{person.email}</span>
                    {Number.isFinite(Date.parse(person.invitedAt)) &&
                      ` · ${date.format(Date.parse(person.invitedAt))}`}
                  </small>
                </div>
                <span key={person.stage} className={styles.stage} data-paid={paid}>
                  <Icon />
                  {paid ? `Earned ${credit}` : person.stage === "signed-up" ? "Signed up" : "Invited"}
                </span>
              </motion.li>
            );
          })}
        </AnimatePresence>
        {!people.length && <li>Invite a friend to get started.</li>}
      </ul>
    </div>
  );
});
