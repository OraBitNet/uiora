"use client";

import * as React from "react";
import * as DropdownPrimitive from "@radix-ui/react-dropdown-menu";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import {
  AlarmClock,
  Check,
  CircleDot,
  Hash,
  Layers,
  LoaderCircle,
  LockKeyhole,
  UsersRound,
  X,
} from "lucide-react";
import { cx } from "../lib/cx";
import styles from "./trial-banner.module.css";

type AsyncResult = void | Promise<unknown>;
type TrialTone = "active" | "warning" | "expired" | "upgraded";

export interface TrialFeature {
  id: string;
  label: React.ReactNode;
  detail?: React.ReactNode;
  icon?: React.ReactNode;
}

export interface TrialSnooze {
  until: Date;
  option: "tomorrow" | "three-days" | "warning";
}

export interface TrialBannerProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** Banner for the top of an app, card for a sidebar, or a compact header pill. */
  variant?: "banner" | "card" | "pill";
  /** Trial plan name used in the status copy and upgrade action. */
  plan?: string;
  /** Whole days remaining; zero or less enters the expired state. */
  daysLeft?: number;
  /** Total trial length used by the ring progress. */
  trialDays?: number;
  /** Trial end date used for billing and urgency copy. */
  endsAt?: Date | number | string;
  /** The final number of days that switch the surface to the warning tone. */
  warnAt?: number;
  /** Workspace name used in the expired card copy. */
  workspace?: string;
  /** Trial benefits shown as rows in the card. */
  features?: TrialFeature[];
  /** One short phrase naming what the trial unlocks. */
  lossSummary?: string;
  /** Opens checkout and resolves after a payment method is on file. */
  onAddPayment?: (signal: AbortSignal) => AsyncResult;
  /** Opens the plans page from the current state. */
  onComparePlans?: () => void;
  /** Opens billing settings from the upgraded state. */
  onManageBilling?: () => void;
  /** Called when the trial notice is dismissed. */
  onDismiss?: () => void;
  /** Called with the chosen reminder time and option. */
  onSnooze?: (snooze: TrialSnooze) => void;
  /** Collapse to a reopenable pill or remove the notice. */
  collapseTo?: "pill" | "none";
  /** Whether the dismiss action is available. */
  dismissible?: boolean;
  /** Whether the reminder menu is available. */
  snoozable?: boolean;
  className?: string;
}

const DAY = 24 * 60 * 60 * 1000;
const SAMPLE_END = Date.UTC(2026, 9, 27, 12);

const sampleFeatures: TrialFeature[] = [
  {
    id: "sso",
    label: "Single sign-on with Okta",
    icon: (
      <span data-tone="sky">
        <CircleDot size={14} strokeWidth={1.8} />
      </span>
    ),
  },
  {
    id: "alerts",
    label: "Slack alerts",
    detail: "4 channels",
    icon: (
      <span data-tone="rose">
        <Hash size={14} strokeWidth={1.8} />
      </span>
    ),
  },
  {
    id: "linear",
    label: "Linear issue sync",
    detail: "148 issues",
    icon: (
      <span data-tone="violet">
        <Layers size={14} strokeWidth={1.8} />
      </span>
    ),
  },
  {
    id: "seats",
    label: "Team seats",
    detail: "12 in use",
    icon: (
      <span data-tone="muted">
        <UsersRound size={14} strokeWidth={1.7} />
      </span>
    ),
  },
];

function resolveEndDate(value: Date | number | string | undefined, days: number) {
  const fallback = new Date(SAMPLE_END + days * DAY);
  if (value === undefined) return fallback;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : fallback;
}

function dateLabel(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function shortDateLabel(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function weekdayLabel(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: "UTC",
  }).format(date);
}

function Ring({
  days,
  total,
  tone,
  size = 28,
}: {
  days: number;
  total: number;
  tone: TrialTone;
  size?: number;
}) {
  const strokeWidth = size >= 40 ? 3 : size >= 24 ? 2.5 : 2;
  const radius = size / 2 - strokeWidth / 2 - (size >= 40 ? 0.5 : 0.25);
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(1, Math.max(0, days / Math.max(1, total)));
  const statusIcon =
    tone === "upgraded" ? (
      <Check size={size >= 40 ? 14 : 9} strokeWidth={2} />
    ) : tone === "expired" ? (
      <LockKeyhole size={size >= 40 ? 13 : 9} strokeWidth={1.8} />
    ) : null;

  return (
    <span
      className={styles.ring}
      data-tone={tone}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        className={styles.ringSvg}
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
        focusable="false"
      >
        <circle
          className={styles.ringTrack}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {tone !== "expired" ? (
          <circle
            className={styles.ringValue}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - (tone === "upgraded" ? 1 : progress))}
            strokeLinecap="round"
          />
        ) : null}
      </svg>
      {statusIcon ?? (size >= 24 ? <span className={styles.ringDays}>{days}</span> : null)}
    </span>
  );
}

export const TrialBanner = React.forwardRef<HTMLDivElement, TrialBannerProps>(
  function TrialBanner(
    {
      variant = "banner",
      plan = "Pro",
      daysLeft = 9,
      trialDays = 14,
      endsAt,
      warnAt = 3,
      workspace = "Northwind",
      features,
      lossSummary = "Okta SSO and 12 seats",
      onAddPayment,
      onComparePlans,
      onManageBilling,
      onDismiss,
      onSnooze,
      collapseTo = "pill",
      dismissible = true,
      snoozable = true,
      className,
      ...props
    },
    ref,
  ) {
    const id = React.useId();
    const titleId = `${id}-title`;
    const descriptionId = `${id}-description`;
    const abortRef = React.useRef<AbortController | null>(null);
    const noticeTimerRef = React.useRef<number | null>(null);
    const primaryRef = React.useRef<HTMLButtonElement>(null);
    const pillRef = React.useRef<HTMLButtonElement>(null);
    const [pending, setPending] = React.useState(false);
    const [upgraded, setUpgraded] = React.useState(false);
    const [folded, setFolded] = React.useState(false);
    const [hidden, setHidden] = React.useState(false);
    const [pillOpen, setPillOpen] = React.useState(false);
    const [snoozeOpen, setSnoozeOpen] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [notice, setNotice] = React.useState<string | null>(null);
    const [announcement, setAnnouncement] = React.useState("");

    const numericDays = Number.isFinite(daysLeft) ? Math.max(0, Math.floor(daysLeft)) : 9;
    const numericTrialDays = Number.isFinite(trialDays) ? Math.max(1, Math.floor(trialDays)) : 14;
    const warnDays = Number.isFinite(warnAt) ? Math.max(0, Math.floor(warnAt)) : 3;
    const expired = numericDays <= 0;
    const warning = !expired && numericDays <= warnDays;
    const tone: TrialTone = upgraded ? "upgraded" : expired ? "expired" : warning ? "warning" : "active";
    const endDate = resolveEndDate(endsAt, numericDays);
    const end = dateLabel(endDate);
    const shortEnd = shortDateLabel(endDate);
    const endDay = weekdayLabel(endDate);
    const currentFeatures = features ?? sampleFeatures;
    const dayWord = numericDays === 1 ? "day" : "days";
    const busy = pending;
    const pillMode = folded || variant === "pill";
    const showSurface = !folded && !hidden && variant !== "pill";

    const title = upgraded
      ? `You're all set on ${plan}`
      : expired
        ? `Your ${plan} trial has ended`
        : warning
          ? `Your ${plan} trial ends in ${numericDays} ${dayWord}`
          : `${plan} trial · ${numericDays} ${dayWord} left`;

    const description = upgraded
      ? `Payment method added. Billing starts ${end}.`
      : expired
        ? `${lossSummary} are paused on Free.`
        : warning
          ? `On ${endDay} you lose ${lossSummary}.`
          : `Keep ${lossSummary} after ${end}.`;

    const cardMeta = upgraded
      ? `Billing starts ${shortEnd}`
      : expired
        ? `Ended ${shortEnd}`
        : warning
          ? `Ends ${shortEnd}`
          : `Trial ends ${shortEnd}`;

    const featureLabel = upgraded
      ? `Staying on ${plan}`
      : expired
        ? `Paused while ${workspace} is on Free`
        : warning
          ? `You lose these on ${endDay}`
          : "Add a card to keep";

    const primaryLabel = upgraded ? "Done" : expired ? `Upgrade to ${plan}` : "Add card";
    const secondaryLabel = upgraded ? "Manage billing" : "Compare plans";
    const pillLabel = upgraded ? `${plan} active` : expired ? "Trial ended" : `${numericDays} ${dayWord} left`;
    const visibleDescription = notice ?? description;
    const visibleCardMeta = notice ?? cardMeta;

    function clearNoticeTimer() {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = null;
      }
    }

    function showNotice(message: string) {
      clearNoticeTimer();
      setNotice(message);
      setAnnouncement(message);
      noticeTimerRef.current = window.setTimeout(() => {
        setNotice(null);
        noticeTimerRef.current = null;
      }, 2600);
    }

    function collapse(message: string) {
      setSnoozeOpen(false);
      setPillOpen(false);
      setAnnouncement(message);
      if (collapseTo === "pill") setFolded(true);
      else setHidden(true);
    }

    function dismiss() {
      onDismiss?.();
      collapse(collapseTo === "pill" ? "Trial notice dismissed. It is available from the trial pill." : "Trial notice dismissed.");
    }

    function snooze(option: TrialSnooze["option"]) {
      const now = Date.now();
      const until =
        option === "tomorrow"
          ? new Date(now + DAY)
          : option === "three-days"
            ? new Date(now + 3 * DAY)
            : new Date(endDate.getTime() - warnDays * DAY);
      onSnooze?.({ until, option });
      const message =
        option === "tomorrow"
          ? "Reminder set for tomorrow. The trial notice is in the trial pill."
          : option === "three-days"
            ? "Reminder set for three days from now. The trial notice is in the trial pill."
            : `Reminder set for ${warnDays} days before the trial ends. The trial notice is in the trial pill.`;
      collapse(message);
    }

    async function addPayment() {
      if (busy) return;
      const controller = new AbortController();
      abortRef.current?.abort();
      abortRef.current = controller;
      setPending(true);
      setError(null);
      setNotice(null);
      setAnnouncement("Opening secure checkout.");
      try {
        if (onAddPayment) {
          await onAddPayment(controller.signal);
        } else {
          await new Promise<void>((resolve, reject) => {
            const timer = window.setTimeout(resolve, 900);
            controller.signal.addEventListener(
              "abort",
              () => {
                window.clearTimeout(timer);
                reject(new DOMException("Aborted", "AbortError"));
              },
              { once: true },
            );
          });
        }
        if (controller.signal.aborted) return;
        setUpgraded(true);
        setAnnouncement(
          onAddPayment
            ? `Payment method added. You stay on ${plan}.`
            : `Payment method added. You stay on ${plan}. Simulated, no card was charged.`,
        );
      } catch (reason) {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : "Could not add a payment method. Try again.");
        }
      } finally {
        if (!controller.signal.aborted) setPending(false);
      }
    }

    function comparePlans() {
      if (onComparePlans) {
        onComparePlans();
        return;
      }
      showNotice("Plans would open here. Simulated.");
    }

    function manageBilling() {
      if (onManageBilling) {
        onManageBilling();
        return;
      }
      showNotice("Billing settings would open here. Simulated.");
    }

    function primaryAction() {
      if (upgraded) {
        if (pillMode) setPillOpen(false);
        collapse("Trial banner closed. You stay on Pro.");
        return;
      }
      void addPayment();
    }

    function secondaryAction() {
      if (upgraded) manageBilling();
      else comparePlans();
    }

    React.useEffect(() => {
      if (folded) {
        window.requestAnimationFrame(() => pillRef.current?.focus({ preventScroll: true }));
      }
    }, [folded]);

    React.useEffect(
      () => () => {
        abortRef.current?.abort();
        clearNoticeTimer();
      },
      [],
    );

    const snoozeOptions = [
      { option: "tomorrow" as const, label: "Remind me tomorrow" },
      ...(!expired && numericDays > 2
        ? [{ option: "three-days" as const, label: "Remind me in 3 days" }]
        : []),
      ...(!expired && numericDays > warnDays
        ? [{ option: "warning" as const, label: `When ${warnDays} days are left` }]
        : []),
    ];

    function actionButtons(secondaryFirst = false) {
      const primary = (
        <button
          ref={primaryRef}
          type="button"
          className={styles.primary}
          aria-busy={busy || undefined}
          aria-disabled={busy || undefined}
          onClick={(event) => {
            if (busy) {
              event.preventDefault();
              return;
            }
            primaryAction();
          }}
        >
          {busy ? (
            <>
              <LoaderCircle className={styles.spinner} size={16} strokeWidth={1.8} aria-hidden="true" />
              <span className={styles.srOnly}>Adding payment method</span>
            </>
          ) : (
            primaryLabel
          )}
        </button>
      );
      const secondary = (
        <button type="button" className={styles.secondary} onClick={secondaryAction}>
          {secondaryLabel}
        </button>
      );
      return secondaryFirst ? (
        <>
          {secondary}
          {primary}
        </>
      ) : (
        <>
          {primary}
          {secondary}
        </>
      );
    }

    const iconActions =
      snoozable || dismissible ? (
        <span className={styles.icons}>
          {snoozable ? (
            <DropdownPrimitive.Root open={snoozeOpen} onOpenChange={setSnoozeOpen}>
              <DropdownPrimitive.Trigger asChild>
                <button type="button" className={styles.iconButton} aria-label="Snooze">
                  <AlarmClock size={16} strokeWidth={1.6} aria-hidden="true" />
                </button>
              </DropdownPrimitive.Trigger>
              <DropdownPrimitive.Portal>
                <DropdownPrimitive.Content
                  className={styles.snoozeMenu}
                  sideOffset={6}
                  align="end"
                  collisionPadding={12}
                >
                  {snoozeOptions.map((option) => (
                    <DropdownPrimitive.Item
                      key={option.option}
                      className={styles.snoozeItem}
                      onSelect={() => snooze(option.option)}
                    >
                      <AlarmClock size={14} strokeWidth={1.7} aria-hidden="true" />
                      {option.label}
                    </DropdownPrimitive.Item>
                  ))}
                </DropdownPrimitive.Content>
              </DropdownPrimitive.Portal>
            </DropdownPrimitive.Root>
          ) : null}
          {dismissible ? (
            <button type="button" className={styles.iconButton} aria-label="Dismiss" onClick={dismiss}>
              <X size={16} strokeWidth={1.6} aria-hidden="true" />
            </button>
          ) : null}
        </span>
      ) : null;

    const errorMessage = error ? (
      <p className={styles.error} role="alert">
        {error}
        <button type="button" onClick={() => void addPayment()}>
          Try again
        </button>
      </p>
    ) : null;

    const banner = (
      <section className={styles.banner} data-tone={tone} aria-label={`${plan} trial`}>
        <div className={styles.bannerRow}>
          <span className={styles.bannerRing}>
            <Ring days={numericDays} total={numericTrialDays} tone={tone} />
          </span>
          <span className={styles.copy}>
            <strong id={titleId}>{title}</strong>
            <span id={descriptionId}>{visibleDescription}</span>
          </span>
          <div className={styles.bannerActions}>{actionButtons(true)}</div>
          {iconActions}
        </div>
        {errorMessage}
      </section>
    );

    const card = (
      <section className={styles.card} data-tone={tone} aria-label={`${plan} trial`}>
        <div className={styles.cardHead}>
          <Ring days={numericDays} total={numericTrialDays} tone={tone} size={40} />
          {iconActions ? <span className={styles.cardIcons}>{iconActions}</span> : null}
        </div>
        <strong id={titleId} className={styles.cardTitle}>
          {title}
        </strong>
        <span id={descriptionId} className={styles.cardMeta}>
          {visibleCardMeta}
        </span>
        <div className={styles.featureSection}>
          <span className={styles.featureLabel}>{featureLabel}</span>
          <ul className={styles.featureList}>
            {currentFeatures.map((feature) => (
              <li key={feature.id} className={styles.featureRow}>
                <span className={styles.featureIcon} aria-hidden="true">
                  {feature.icon ?? <Check size={14} strokeWidth={1.8} />}
                </span>
                <span className={styles.featureName}>{feature.label}</span>
                {feature.detail ? <span className={styles.featureDetail}>{feature.detail}</span> : null}
                {tone === "expired" || tone === "upgraded" ? (
                  <span className={styles.featureState} data-tone={tone} aria-hidden="true">
                    {tone === "upgraded" ? (
                      <Check size={14} strokeWidth={2} />
                    ) : (
                      <LockKeyhole size={14} strokeWidth={1.7} />
                    )}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.cardActions}>{actionButtons()}</div>
        {errorMessage}
      </section>
    );

    const pill = (
      <PopoverPrimitive.Root open={pillOpen} onOpenChange={setPillOpen}>
        <PopoverPrimitive.Trigger asChild>
          <button
            ref={pillRef}
            type="button"
            className={styles.pill}
            data-tone={tone}
            aria-label={`${plan} trial: ${pillLabel}`}
            aria-haspopup="dialog"
          >
            <Ring days={numericDays} total={numericTrialDays} tone={tone} size={16} />
            <span>{pillLabel}</span>
          </button>
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            className={styles.popover}
            side="bottom"
            align="start"
            sideOffset={6}
            collisionPadding={12}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              window.requestAnimationFrame(() => primaryRef.current?.focus({ preventScroll: true }));
            }}
          >
            {card}
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    );

    if (hidden) return null;

    return (
      <div
        {...props}
        ref={(node) => {
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        className={cx(styles.root, className)}
        data-variant={pillMode ? "pill" : variant}
        data-state={tone}
      >
        {pillMode ? pill : null}
        {showSurface ? (variant === "card" ? card : banner) : null}
        <span className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </span>
      </div>
    );
  },
);

export default TrialBanner;
