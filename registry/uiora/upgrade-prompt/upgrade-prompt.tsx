"use client";

import * as React from "react";
import { Check, CircleAlert, Clock3, LoaderCircle } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "motion/react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./upgrade-prompt.module.css";

export interface UpgradeFeature {
  id: string;
  label: React.ReactNode;
}

export interface UpgradeLimit {
  label: React.ReactNode;
  value: React.ReactNode;
}

export interface UpgradePlan {
  name: string;
  price: { monthly: number; yearly: number };
  currency?: string;
  limit: number;
  features: UpgradeFeature[];
  limits: UpgradeLimit[];
}

export interface UpgradeSelection {
  plan: string;
  interval: "monthly" | "yearly";
  amount: number;
  currency: string;
}

export interface UpgradePromptProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  /** How much of the allowance is used. */
  used?: number;
  /** The current plan's allowance. At or above it, the card reads Limit reached. */
  limit?: number;
  /** What is counted, always plural, such as exports, seats or projects. */
  unit?: string;
  /** When the current allowance resets. */
  resetsOn?: string;
  /** The one next plan offered by the prompt. */
  plan?: UpgradePlan;
  /** Controlled billing interval. */
  interval?: "monthly" | "yearly";
  /** Billing interval on mount when interval is left uncontrolled. */
  defaultInterval?: "monthly" | "yearly";
  onIntervalChange?: (interval: "monthly" | "yearly") => void;
  /** Starts the upgrade. Rejecting shows the error under the price. */
  onUpgrade?: (
    selection: UpgradeSelection,
    signal: AbortSignal,
  ) => Promise<void>;
  /** Called after the success state becomes visible. */
  onUpgraded?: (selection: UpgradeSelection) => void;
  /** Called by Maybe later. */
  onDismiss?: () => void;
  /** Called by Continue after an upgrade. */
  onContinue?: () => void;
  /** Replaces the default limit title. */
  title?: React.ReactNode;
  /** Replaces the default line under the title. */
  description?: React.ReactNode;
  className?: string;
}

type Phase = "offer" | "success" | "reminder";
type PricePart =
  | { key: string; digit: number; order: number }
  | { key: string; text: string };

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const INTEGER_FORMAT = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
  numberingSystem: "latn",
});

const defaultPlan: UpgradePlan = {
  name: "Pro",
  price: { monthly: 20, yearly: 16 },
  currency: "USD",
  limit: 2000,
  features: [
    { id: "exports", label: "2,000 exports a month" },
    { id: "domains", label: "Custom domains with SSL" },
    { id: "support", label: "Priority support from the team" },
  ],
  limits: [
    { label: "Exports", value: "2,000 a month" },
    { label: "Domains", value: "Unlimited" },
    { label: "Support", value: "Priority" },
  ],
};

const wheelPresence = {
  initial: { width: 0, opacity: 0 },
  animate: { width: "auto", opacity: 1 },
  exit: { width: 0, opacity: 0 },
};

function formatNumber(value: number) {
  return INTEGER_FORMAT.format(value);
}

function formatMoney(value: number, currency = "USD") {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${value}`;
  }
}

function currencySymbol(currency = "USD") {
  try {
    return (
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        currencyDisplay: "narrowSymbol",
        maximumFractionDigits: 0,
      })
        .formatToParts(0)
        .find((part) => part.type === "currency")?.value ?? currency
    );
  } catch {
    return currency;
  }
}

function pricePartsFor(value: number): PricePart[] {
  const parts = INTEGER_FORMAT.formatToParts(value);
  let place = parts.reduce(
    (count, part) => count + (part.type === "integer" ? part.value.length : 0),
    0,
  );
  let order = 0;

  return parts.flatMap((part): PricePart[] => {
    if (part.type === "integer") {
      return [...part.value].map((digit) => ({
        key: `i${--place}`,
        digit: Number(digit),
        order: order++,
      }));
    }
    if (part.type === "group") {
      return [{ key: `g${place}`, text: part.value }];
    }
    return [];
  });
}

function Glyph({
  position,
  digit,
}: {
  position: MotionValue<number>;
  digit: number;
}) {
  const offset = useTransform(
    position,
    (current) => ((((digit - current) % 10) + 15) % 10) - 5,
  );
  const y = useTransform(offset, (current) => `${current}em`);
  const opacity = useTransform(offset, (current) =>
    Math.max(0, 1 - Math.abs(current)),
  );
  const visibility = useTransform(offset, (current) =>
    Math.abs(current) >= 1 ? "hidden" : "visible",
  );
  const filter = useTransform(offset, (current) =>
    Math.abs(current) < 0.02 || Math.abs(current) >= 1
      ? "none"
      : `blur(${(Math.abs(current) * motionTokens.blur.subtle).toFixed(2)}px)`,
  );

  return (
    <motion.span
      className={styles.wheelGlyph}
      style={{ y, opacity, filter, visibility }}
    >
      {digit}
    </motion.span>
  );
}

function Wheel({
  digit,
  direction,
  delay,
  reduced,
}: {
  digit: number;
  direction: number;
  delay: number;
  reduced: boolean;
}) {
  const position = useMotionValue(digit);
  const wheel = React.useRef({
    digit,
    target: digit,
    revealed: false,
  });

  React.useEffect(() => {
    const state = wheel.current;
    if (state.digit === digit) {
      state.revealed = true;
      return;
    }
    state.target +=
      direction < 0 && state.revealed
        ? -((state.digit - digit + 10) % 10)
        : (digit - state.digit + 10) % 10;
    state.digit = digit;
    if (reduced) position.jump(state.target);
    else {
      animate(
        position,
        state.target,
        state.revealed
          ? motionTokens.spring.roll
          : { ...motionTokens.spring.roll, delay },
      );
    }
    state.revealed = true;
  }, [delay, digit, direction, position, reduced]);

  return (
    <motion.span
      className={styles.wheel}
      {...wheelPresence}
      transition={reduced ? { duration: 0 } : motionTokens.spring.morph}
    >
      <span className={styles.wheelSizer} aria-hidden="true">
        0
      </span>
      {DIGITS.map((item) => (
        <Glyph key={item} position={position} digit={item} />
      ))}
    </motion.span>
  );
}

function RollingAmount({
  value,
  currency,
  reduced,
}: {
  value: number;
  currency: string;
  reduced: boolean;
}) {
  const [previous, setPrevious] = React.useState(value);
  const [direction, setDirection] = React.useState(1);

  if (value !== previous) {
    setPrevious(value);
    setDirection(value > previous ? 1 : -1);
  }

  const parts = pricePartsFor(Math.max(0, Math.round(value)));

  return (
    <span className={styles.amount}>
      <span className={styles.srOnly}>{formatMoney(value, currency)}</span>
      <span className={styles.currency} aria-hidden="true">
        {currencySymbol(currency)}
      </span>
      <span className={styles.wheels} aria-hidden="true">
        <AnimatePresence initial={false}>
          {parts.map((part) =>
            "digit" in part ? (
              <Wheel
                key={part.key}
                digit={part.digit}
                direction={direction}
                delay={Math.min(
                  part.order * motionTokens.stagger.item,
                  motionTokens.duration.fast,
                )}
                reduced={reduced}
              />
            ) : (
              <motion.span
                key={part.key}
                className={styles.wheelSymbol}
                {...wheelPresence}
                transition={
                  reduced ? { duration: 0 } : motionTokens.spring.morph
                }
              >
                {part.text}
              </motion.span>
            ),
          )}
        </AnimatePresence>
      </span>
    </span>
  );
}

function SwapItem({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <span
      className={styles.swapItem}
      data-active={active || undefined}
      aria-hidden={active ? undefined : true}
    >
      {children}
    </span>
  );
}

export const UpgradePrompt = React.forwardRef<
  HTMLElement,
  UpgradePromptProps
>(function UpgradePrompt(
  {
    used = 50,
    limit = 50,
    unit = "exports",
    resetsOn = "Nov 1",
    plan,
    interval: intervalProp,
    defaultInterval = "yearly",
    onIntervalChange,
    onUpgrade,
    onUpgraded,
    onDismiss,
    onContinue,
    title,
    description,
    className,
    ...props
  },
  ref,
) {
  const reduced = !!useReducedMotion();
  const [internalInterval, setInternalInterval] =
    React.useState(defaultInterval);
  const [phase, setPhase] = React.useState<Phase>("offer");
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [completed, setCompleted] = React.useState<UpgradeSelection | null>(
    null,
  );
  const [announcement, setAnnouncement] = React.useState("");
  const [meterVisible, setMeterVisible] = React.useState(false);
  const controllerRef = React.useRef<AbortController | null>(null);
  const meterRef = React.useRef<HTMLDivElement>(null);
  const upgradeRef = React.useRef<HTMLButtonElement>(null);
  const continueRef = React.useRef<HTMLButtonElement>(null);
  const againRef = React.useRef<HTMLButtonElement>(null);
  const intervalGroupRef = React.useRef<HTMLDivElement>(null);
  const previousPhaseRef = React.useRef<Phase>(phase);
  const id = React.useId();
  const announcementId = `${id}-announcement`;
  const interval = intervalProp ?? internalInterval;
  const displayPlan = plan ?? defaultPlan;
  const currency = displayPlan.currency ?? "USD";
  const intervalAmount = displayPlan.price[interval];
  const yearlyCharge = displayPlan.price.yearly * 12;
  const saving =
    displayPlan.price.monthly > displayPlan.price.yearly
      ? Math.round(
          (1 - displayPlan.price.yearly / displayPlan.price.monthly) * 100,
        )
      : 0;
  const reached = used >= limit;
  const remaining = Math.max(0, limit - used);
  const upgradedRemaining = Math.max(0, displayPlan.limit - used);
  const activeLimit = phase === "success" ? displayPlan.limit : limit;
  const activeRatio = Math.min(
    1,
    Math.max(0, used / Math.max(1, activeLimit)),
  );
  const progress = meterVisible ? activeRatio : 0;
  const offerTitle =
    title ??
    (reached
      ? `You've used all ${formatNumber(limit)} ${unit}`
      : `You've used ${formatNumber(used)} of ${formatNumber(limit)} ${unit}`);
  const offerDescription =
    description ?? `Free ${unit} reset ${resetsOn}.`;
  const reminderBody = `Your ${unit} come back then, and everything you made stays put. ${
    displayPlan.name
  } is here whenever you need more.`;
  const billedAmount = completed?.amount ?? intervalAmount;
  const simulation = !onUpgrade;

  function setOpenPhase(next: Phase) {
    setError(null);
    setPhase(next);
  }

  function changeInterval(next: "monthly" | "yearly") {
    if (pending) return;
    setError(null);
    if (intervalProp === undefined) setInternalInterval(next);
    onIntervalChange?.(next);
  }

  function handleIntervalKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
  ) {
    if (
      event.key !== "ArrowLeft" &&
      event.key !== "ArrowRight" &&
      event.key !== "Home" &&
      event.key !== "End"
    ) {
      return;
    }
    event.preventDefault();
    if (pending) return;

    const next =
      event.key === "Home"
        ? "monthly"
        : event.key === "End"
          ? "yearly"
          : interval === "monthly"
            ? "yearly"
            : "monthly";
    changeInterval(next);
    window.requestAnimationFrame(() => {
      intervalGroupRef.current
        ?.querySelector<HTMLButtonElement>(`[data-value="${next}"]`)
        ?.focus({ preventScroll: true });
    });
  }

  async function upgrade() {
    if (pending) return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setPending(true);
    setError(null);
    setAnnouncement(`Upgrading to ${displayPlan.name}.`);

    const selection: UpgradeSelection = {
      plan: displayPlan.name,
      interval,
      amount: interval === "yearly" ? yearlyCharge : intervalAmount,
      currency,
    };

    try {
      if (onUpgrade) {
        await onUpgrade(selection, controller.signal);
      } else {
        await new Promise<void>((resolve, reject) => {
          const timer = window.setTimeout(resolve, 1100);
          controller.signal.addEventListener(
            "abort",
            () => {
              window.clearTimeout(timer);
              reject(new DOMException("Upgrade cancelled.", "AbortError"));
            },
            { once: true },
          );
        });
      }
      if (controller.signal.aborted) return;

      setCompleted(selection);
      setPhase("success");
      setAnnouncement(
        `${displayPlan.name} is now active. ${formatNumber(
          displayPlan.limit,
        )} ${unit} a month are available.${
          simulation ? " Simulated, nothing was charged." : ""
        }`,
      );
      onUpgraded?.(selection);
    } catch (reason) {
      if (!controller.signal.aborted) {
        setError(
          reason instanceof Error
            ? reason.message
            : "Could not start the upgrade. Try again.",
        );
      }
    } finally {
      if (!controller.signal.aborted) setPending(false);
    }
  }

  React.useEffect(() => {
    const node = meterRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setMeterVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setMeterVisible(true);
        observer.disconnect();
      },
      { threshold: 0.6 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    if (previousPhaseRef.current === phase) return;
    const target =
      phase === "success"
        ? continueRef.current
        : phase === "reminder"
          ? againRef.current
          : upgradeRef.current;
    const frame = window.requestAnimationFrame(() =>
      target?.focus({ preventScroll: true }),
    );
    previousPhaseRef.current = phase;
    return () => window.cancelAnimationFrame(frame);
  }, [phase]);

  React.useEffect(
    () => () => {
      controllerRef.current?.abort();
    },
    [],
  );

  return (
    <section
      {...props}
      ref={ref}
      className={cx(styles.panel, className)}
      aria-label={`Upgrade to ${displayPlan.name}`}
      aria-describedby={announcementId}
      aria-busy={pending || undefined}
      data-phase={phase}
    >
      <header className={styles.header}>
        <h3 className={styles.title}>
          <span className={styles.swap}>
            <SwapItem active={phase !== "success"}>{offerTitle}</SwapItem>
            <SwapItem active={phase === "success"}>
              You're on {displayPlan.name}
            </SwapItem>
          </span>
        </h3>
        <p className={styles.description}>
          <span className={styles.swap}>
            <SwapItem active={phase !== "success"}>
              {offerDescription}
            </SwapItem>
            <SwapItem active={phase === "success"}>
              Your new limits are active.
            </SwapItem>
          </span>
        </p>
      </header>

      <div className={styles.meter}>
        <div className={styles.meterRow}>
          <span className={cx(styles.swap, styles.state)}>
            <SwapItem active={phase !== "success"}>
              <span
                className={styles.stateLabel}
                data-tone={reached ? "warning" : "neutral"}
              >
                <CircleAlert
                  size={14}
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
                {reached
                  ? "Limit reached"
                  : `${formatNumber(remaining)} ${unit} left`}
              </span>
            </SwapItem>
            <SwapItem active={phase === "success"}>
              <span className={styles.stateLabel} data-tone="success">
                <Check size={14} strokeWidth={1.6} aria-hidden="true" />
                {formatNumber(upgradedRemaining)} {unit} left
              </span>
            </SwapItem>
          </span>
          <span className={cx(styles.swap, styles.count)}>
            <SwapItem active={phase !== "success"}>
              {formatNumber(used)} of {formatNumber(limit)}
            </SwapItem>
            <SwapItem active={phase === "success"}>
              {formatNumber(used)} of {formatNumber(displayPlan.limit)}
            </SwapItem>
          </span>
        </div>
        <div
          ref={meterRef}
          className={styles.track}
          role="meter"
          aria-label={unit}
          aria-valuemin={0}
          aria-valuemax={activeLimit}
          aria-valuenow={Math.min(used, activeLimit)}
          aria-valuetext={`${formatNumber(used)} of ${formatNumber(
            activeLimit,
          )} ${unit} used`}
        >
          <span
            className={styles.fill}
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </div>

      <div className={styles.stage}>
        <div className={styles.panels}>
          <div
            className={styles.stagePanel}
            data-active={phase === "offer" || undefined}
            aria-hidden={phase !== "offer"}
            inert={phase !== "offer" ? true : undefined}
          >
            <div className={styles.priceRow}>
              <div className={styles.priceBlock}>
                <div className={styles.priceLine}>
                  <RollingAmount
                    value={intervalAmount}
                    currency={currency}
                    reduced={reduced}
                  />
                  <span className={styles.period} aria-hidden="true">
                    / month
                  </span>
                </div>
                {error ? (
                  <p className={styles.priceError} role="alert" title={error}>
                    <CircleAlert
                      size={14}
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                    <span>{error}</span>
                  </p>
                ) : (
                  <p key={interval} className={styles.meta}>
                    {interval === "yearly"
                      ? `${formatMoney(yearlyCharge, currency)} billed yearly.`
                      : "Billed monthly. Cancel anytime."}
                  </p>
                )}
              </div>

              <div
                ref={intervalGroupRef}
                className={styles.toggle}
                role="group"
                aria-label="Billing interval"
              >
                <button
                  type="button"
                  data-value="monthly"
                  aria-pressed={interval === "monthly"}
                  aria-disabled={pending || undefined}
                  tabIndex={interval === "monthly" ? 0 : -1}
                  onClick={() => changeInterval("monthly")}
                  onKeyDown={handleIntervalKeyDown}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  data-value="yearly"
                  aria-pressed={interval === "yearly"}
                  aria-disabled={pending || undefined}
                  tabIndex={interval === "yearly" ? 0 : -1}
                  onClick={() => changeInterval("yearly")}
                  onKeyDown={handleIntervalKeyDown}
                >
                  Yearly
                  {saving > 0 ? (
                    <span className={styles.save}>−{saving}%</span>
                  ) : null}
                </button>
              </div>
            </div>

            <ul
              className={styles.features}
              aria-label={`${displayPlan.name} includes`}
            >
              {displayPlan.features.map((feature) => (
                <li key={feature.id}>
                  <Check size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span>{feature.label}</span>
                </li>
              ))}
            </ul>

            <div className={styles.actions}>
              <button
                type="button"
                className={styles.secondary}
                aria-disabled={pending || undefined}
                onClick={() => {
                  if (pending) return;
                  setPhase("reminder");
                  setError(null);
                  setAnnouncement(`We'll remind you ${resetsOn}.`);
                  onDismiss?.();
                }}
              >
                Maybe later
              </button>
              <button
                ref={upgradeRef}
                type="button"
                className={styles.primary}
                aria-busy={pending || undefined}
                aria-disabled={pending || undefined}
                onClick={(event) => {
                  if (pending) {
                    event.preventDefault();
                    return;
                  }
                  void upgrade();
                }}
              >
                {pending ? (
                  <>
                    <LoaderCircle
                      className={styles.spinner}
                      size={18}
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                    <span className={styles.srOnly}>Upgrading</span>
                  </>
                ) : (
                  error ? "Try again" : `Upgrade to ${displayPlan.name}`
                )}
              </button>
            </div>
          </div>

          <div
            className={styles.stagePanel}
            data-active={phase === "success" || undefined}
            aria-hidden={phase !== "success"}
            inert={phase !== "success" ? true : undefined}
          >
            <dl className={styles.limits}>
              {displayPlan.limits.map((item) => (
                <div key={String(item.label)} className={styles.limitRow}>
                  <dt>{item.label}</dt>
                  <dd>{item.value}</dd>
                </div>
              ))}
            </dl>
            <p className={cx(styles.meta, styles.successMeta)}>
              {formatMoney(billedAmount, completed?.currency ?? currency)} billed
              today.{simulation ? " Simulated, nothing was charged." : ""}
            </p>
            <div className={styles.actions} data-single="true">
              <button
                ref={continueRef}
                type="button"
                className={styles.primary}
                onClick={() => {
                  if (onContinue) {
                    onContinue();
                    return;
                  }
                  if (intervalProp === undefined) {
                    setInternalInterval(defaultInterval);
                  }
                  setCompleted(null);
                  setOpenPhase("offer");
                  setAnnouncement("Upgrade options restored.");
                }}
              >
                Continue
              </button>
            </div>
          </div>

          <div
            className={styles.stagePanel}
            data-active={phase === "reminder" || undefined}
            aria-hidden={phase !== "reminder"}
            inert={phase !== "reminder" ? true : undefined}
          >
            <div className={styles.later}>
              <Clock3
                className={styles.laterIcon}
                size={16}
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <div className={styles.laterText}>
                <p className={styles.laterTitle}>
                  We'll remind you {resetsOn}
                </p>
                <p className={styles.laterBody}>{reminderBody}</p>
              </div>
            </div>
            <div className={styles.actions} data-single="true">
              <button
                ref={againRef}
                type="button"
                className={styles.secondary}
                onClick={() => {
                  setOpenPhase("offer");
                  setAnnouncement(`Viewing ${displayPlan.name} again.`);
                }}
              >
                See {displayPlan.name} again
              </button>
            </div>
          </div>
        </div>
      </div>

      <p
        id={announcementId}
        className={styles.srOnly}
        role="status"
        aria-live="polite"
      >
        {announcement}
      </p>
    </section>
  );
});
