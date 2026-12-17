"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  BellRing,
  Check,
  CheckCircle2,
  LoaderCircle,
  Mail,
  Siren,
} from "lucide-react";
import { Button } from "../../button/button";
import { Switch } from "../../switch/switch";
import {
  spendAlertChannels,
  spendAlertDefaults,
  spendAlertFixture,
  spendAlertPeriod,
  type SpendAlertPeriod,
  type SpendAlertSettings,
  type SpendChannelId,
} from "./spend-alert.data";
import styles from "./spend-alert.module.css";

export interface SpendAlertProps {
  /** Card title. */
  title?: string;
  /** Project or workspace the budget applies to, used in the subtitle and the Slack message. */
  project?: string;
  /** What is being metered, shown in the subtitle. */
  scope?: string;
  /** Spend so far this period, drawn as the solid fill on the bar. */
  spend?: number;
  /** Projected spend at period end, drawn as the lighter fill. Defaults to a linear projection from spend and period. */
  forecast?: number;
  /** Billing period used for the forecast, the crossing date, and the reset copy. */
  period?: SpendAlertPeriod;
  /** ISO 4217 currency code for formatting. */
  currency?: string;
  /** Initial settings. Missing fields fall back to the demo defaults. */
  defaultValue?: Partial<SpendAlertSettings>;
  /** Threshold markers on the bar. The thumb snaps to them within 2% while dragging, and PageUp or PageDown jumps between them. */
  markers?: number[];
  /** Where each channel delivers. PagerDuty pages only at 100%. */
  destinations?: Partial<Record<SpendChannelId, string>>;
  /** Sender name in the Slack preview. */
  appName?: string;
  /** Footer copy while nothing has changed. */
  lastSaved?: string;
  /** Called on every edit. */
  onChange?: (settings: SpendAlertSettings) => void;
  /** Persist the settings. Without it the save is simulated. Reject to show the error state. */
  onSave?: (settings: SpendAlertSettings, signal: AbortSignal) => Promise<void>;
  /** Send a test alert to the enabled channels. Without it the send is simulated. */
  onSendTest?: (settings: SpendAlertSettings, signal: AbortSignal) => Promise<void>;
  /** Extra class on the card. */
  className?: string;
}

function mergeSettings(defaultValue?: Partial<SpendAlertSettings>): SpendAlertSettings {
  return {
    ...spendAlertDefaults,
    ...defaultValue,
    channels: { ...spendAlertDefaults.channels, ...defaultValue?.channels },
  };
}

function currencyOf(currency: string) {
  return currency.toUpperCase() === "EUR" ? "EUR" : currency.toUpperCase() === "GBP" ? "GBP" : "USD";
}

function formatMoney(value: number, currency: string, decimals = 2) {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: currencyOf(currency),
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function SlackMark({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 122.8 122.8" aria-hidden="true">
      <path fill="#e01e5a" d="M25.8 77.6c0 7.1-5.8 12.9-12.9 12.9S0 84.7 0 77.6s5.8-12.9 12.9-12.9h12.9v12.9zm6.5 0c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9v32.3c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V77.6z" />
      <path fill="#36c5f0" d="M45.2 25.8c-7.1 0-12.9-5.8-12.9-12.9S38.1 0 45.2 0s12.9 5.8 12.9 12.9v12.9H45.2zm0 6.5c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H12.9C5.8 58.1 0 52.3 0 45.2s5.8-12.9 12.9-12.9h32.3z" />
      <path fill="#2eb67d" d="M97 45.2c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9-5.8 12.9-12.9 12.9H97V45.2zm-6.5 0c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V12.9C64.7 5.8 70.5 0 77.6 0s12.9 5.8 12.9 12.9v32.3z" />
      <path fill="#ecb22e" d="M77.6 97c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9-12.9-5.8-12.9-12.9V97h12.9zm0-6.5c-7.1 0-12.9-5.8-12.9-12.9s5.8-12.9 12.9-12.9h32.3c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H77.6z" />
    </svg>
  );
}

export function SpendAlert({
  title = spendAlertFixture.title,
  project = spendAlertFixture.project,
  scope = spendAlertFixture.scope,
  spend = spendAlertFixture.spend,
  forecast,
  period = spendAlertPeriod,
  currency = "USD",
  defaultValue,
  markers = [50, 80, 100],
  destinations,
  appName = spendAlertFixture.appName,
  lastSaved = spendAlertFixture.lastSaved,
  onChange,
  onSave,
  onSendTest,
  className,
}: SpendAlertProps) {
  const baseId = useId();
  const reduceMotion = useReducedMotion() ?? false;
  const [settings, setSettings] = useState<SpendAlertSettings>(() => mergeSettings(defaultValue));
  const [saved, setSaved] = useState<SpendAlertSettings>(() => mergeSettings(defaultValue));
  const [budgetDraft, setBudgetDraft] = useState(() => String(mergeSettings(defaultValue).budget));
  const [budgetFocused, setBudgetFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [revealed, setRevealed] = useState(reduceMotion);
  const [busy, setBusy] = useState<"save" | "test" | null>(null);
  const [phase, setPhase] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");
  const [testStatus, setTestStatus] = useState("");
  const [lastSavedLabel, setLastSavedLabel] = useState(lastSaved);
  const [flash, setFlash] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const saveController = useRef<AbortController | null>(null);
  const testController = useRef<AbortController | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const resolvedDestinations = {
    email: destinations?.email ?? spendAlertFixture.destinations.email,
    slack: destinations?.slack ?? spendAlertFixture.destinations.slack,
    pagerduty: destinations?.pagerduty ?? spendAlertFixture.destinations.pagerduty,
  };
  const projected = forecast ?? (spend / period.day) * period.days;
  const budget = Number.isFinite(settings.budget) ? Math.max(0, settings.budget) : 0;
  const spendPct = budget > 0 ? (spend / budget) * 100 : 100;
  const forecastPct = budget > 0 ? (projected / budget) * 100 : 100;
  const thresholdPct = Math.min(100, Math.max(0, settings.threshold));
  const dirty = JSON.stringify(settings) !== JSON.stringify(saved);
  const budgetNumber = Number(budgetDraft.replace(/[^0-9.]/g, ""));
  const budgetError =
    !Number.isFinite(budgetNumber) || budgetNumber <= 0
      ? "Enter a budget above zero."
      : budgetNumber < spend
        ? `Budget can't be lower than the ${formatMoney(spend, currency)} already spent.`
        : "";
  const statusTone =
    forecastPct >= 100 ? "danger" : forecastPct >= thresholdPct ? "warning" : "success";
  const statusLabel =
    statusTone === "danger" ? "Will exceed budget" : statusTone === "warning" ? "Approaching threshold" : "On track";

  useEffect(
    () => () => {
      saveController.current?.abort();
      testController.current?.abort();
      for (const timer of timers.current) clearTimeout(timer);
    },
    [],
  );

  useEffect(() => {
    const node = rootRef.current;
    if (!node || revealed) return;
    if (typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [revealed]);

  function emit(next: SpendAlertSettings) {
    setSettings(next);
    setPhase("idle");
    setError("");
    onChange?.(next);
  }

  function update(patch: Partial<SpendAlertSettings>) {
    const next = { ...settings, ...patch, channels: { ...settings.channels, ...patch.channels } };
    emit(next);
  }

  function toggleChannel(id: SpendChannelId, checked: boolean) {
    update({ channels: { ...settings.channels, [id]: checked } });
    setTestStatus("");
  }

  function setThreshold(next: number) {
    const clamped = Math.min(100, Math.max(10, Math.round(next)));
    if (clamped === settings.threshold) return;
    update({ threshold: clamped });
  }

  function thresholdAt(clientX: number) {
    const rail = railRef.current;
    if (!rail) return;
    const rect = rail.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    const snapped = markers.find((marker) => Math.abs(marker - pct) <= 2);
    setThreshold(snapped ?? pct);
  }

  function onRailPointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    thresholdAt(event.clientX);
  }

  function onRailPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    thresholdAt(event.clientX);
  }

  function onRailPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragging(false);
  }

  function onThresholdKey(event: KeyboardEvent<HTMLDivElement>) {
    let next = settings.threshold;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = settings.threshold - (event.shiftKey ? 10 : 1);
    else if (event.key === "ArrowRight" || event.key === "ArrowUp") next = settings.threshold + (event.shiftKey ? 10 : 1);
    else if (event.key === "PageUp") {
      next = markers.find((marker) => marker > settings.threshold) ?? markers[markers.length - 1] ?? settings.threshold;
    } else if (event.key === "PageDown") {
      next = [...markers].reverse().find((marker) => marker < settings.threshold) ?? markers[0] ?? settings.threshold;
    } else if (event.key === "Home") next = 10;
    else if (event.key === "End") next = 100;
    else return;
    event.preventDefault();
    setThreshold(next);
  }

  function commitBudget() {
    if (budgetError) {
      setBudgetDraft(String(settings.budget));
      return;
    }
    const next = Math.round(budgetNumber);
    setBudgetDraft(String(next));
    if (next !== settings.budget) update({ budget: next });
  }

  function onBudgetKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const step = event.shiftKey ? 1000 : 100;
    const current = Number(budgetDraft.replace(/[^0-9.]/g, "")) || settings.budget;
    const next = Math.max(0, current + (event.key === "ArrowUp" ? step : -step));
    setBudgetDraft(String(next));
    update({ budget: next });
  }

  async function save() {
    if (busy || budgetError) return;
    saveController.current?.abort();
    const controller = new AbortController();
    saveController.current = controller;
    setBusy("save");
    setPhase("saving");
    setError("");
    try {
      if (onSave) {
        await onSave(settings, controller.signal);
      } else {
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(resolve, 800);
          timers.current.push(timer);
          controller.signal.addEventListener("abort", () => {
            clearTimeout(timer);
            reject(new DOMException("Aborted", "AbortError"));
          });
        });
      }
      if (controller.signal.aborted) return;
      setSaved(settings);
      setPhase("saved");
      setLastSavedLabel("Saved just now");
      const timer = setTimeout(() => setPhase("idle"), 2200);
      timers.current.push(timer);
    } catch (caught) {
      if ((caught as Error)?.name === "AbortError") return;
      setPhase("error");
      setError("Couldn't save. Check your connection and try again.");
    } finally {
      if (!controller.signal.aborted) setBusy(null);
    }
  }

  async function sendTest() {
    if (busy) return;
    testController.current?.abort();
    const controller = new AbortController();
    testController.current = controller;
    setBusy("test");
    setTestStatus("");
    setFlash((current) => current + 1);
    try {
      if (onSendTest) {
        await onSendTest(settings, controller.signal);
        const targets = spendAlertChannels.filter((channel) => settings.channels[channel.id]).map((channel) => channel.label);
        setTestStatus(`Test alert sent to ${targets.length ? targets.join(", ") : "no channels"}.`);
      } else {
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(resolve, 650);
          timers.current.push(timer);
          controller.signal.addEventListener("abort", () => {
            clearTimeout(timer);
            reject(new DOMException("Aborted", "AbortError"));
          });
        });
        setTestStatus("Simulated, nothing was sent.");
      }
    } catch (caught) {
      if ((caught as Error)?.name !== "AbortError") setTestStatus("Couldn't send the test alert. Try again.");
    } finally {
      if (!controller.signal.aborted) setBusy(null);
    }
  }

  const showBudgetError = Boolean(budgetError) && (budgetFocused || phase === "error");
  const statusLine =
    phase === "error"
      ? error
      : testStatus ||
        (dirty ? "Unsaved changes" : phase === "saved" ? "All changes saved" : lastSavedLabel);

  return (
    <div ref={rootRef} className={[styles.root, className].filter(Boolean).join(" ")} data-revealed={revealed || undefined}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <h2 className={styles.title}>{title}</h2>
          <p className={styles.meta}>
            <span className={styles.ellipsis}>{project}</span>
            <span className={styles.dot} aria-hidden="true">·</span>
            <span className={styles.ellipsis}>{scope} in {period.label}</span>
          </p>
        </div>
        <span className={styles.status} data-tone={statusTone}>
          {statusTone === "success" ? <CheckCircle2 size={14} strokeWidth={1.75} aria-hidden="true" /> : <AlertTriangle size={14} strokeWidth={1.75} aria-hidden="true" />}
          {statusLabel}
        </span>
      </header>

      <section className={`${styles.section} ${styles.budgetRow}`}>
        <div className={styles.rowText}>
          <label htmlFor={`${baseId}-budget`} className={styles.label}>Monthly budget</label>
          <span className={styles.metaLine} data-error={showBudgetError || undefined}>
            {showBudgetError ? budgetError : `Resets ${period.resetsOn}, in ${period.days - period.day + 1} days`}
          </span>
        </div>
          <label className={styles.field} data-invalid={showBudgetError || undefined}>
            <span className={styles.affix}>{currencyOf(currency) === "EUR" ? "€" : currencyOf(currency) === "GBP" ? "£" : "$"}</span>
            <input
              id={`${baseId}-budget`}
              className={styles.input}
              inputMode="numeric"
              aria-invalid={showBudgetError || undefined}
              aria-describedby={`${baseId}-budget-help`}
              value={budgetFocused ? budgetDraft : Number.isFinite(budgetNumber) ? budgetNumber.toLocaleString("en-US") : budgetDraft}
              onFocus={() => {
                setBudgetFocused(true);
                setBudgetDraft(String(settings.budget));
              }}
              onChange={(event) => setBudgetDraft(event.target.value)}
              onBlur={() => {
                setBudgetFocused(false);
                commitBudget();
              }}
              onKeyDown={onBudgetKey}
            />
            <span className={styles.affix}>{currencyOf(currency)}</span>
          </label>
          <span id={`${baseId}-budget-help`} className={styles.srOnly}>{budgetError || "Monthly budget for usage alerts."}</span>
      </section>

      <section className={styles.section} aria-labelledby={`${baseId}-threshold`}>
        <div className={styles.rowHead}>
          <span id={`${baseId}-threshold`} className={styles.label}>Alert at</span>
          <span className={styles.value}>
            <strong className={styles.percent}>{Math.round(settings.threshold)}%</strong>
            <span className={styles.dot} aria-hidden="true">·</span>
            {formatMoney((settings.threshold / 100) * budget, currency, 0)}
          </span>
        </div>
        <div className={styles.bar} data-dragging={dragging || undefined} data-intro={!revealed || undefined}>
          <div
            ref={railRef}
            className={styles.rail}
            onPointerDown={onRailPointerDown}
            onPointerMove={onRailPointerMove}
            onPointerUp={onRailPointerUp}
            onPointerCancel={onRailPointerUp}
          >
            <div className={styles.track}>
              <span
                className={styles.forecastFill}
                style={{ clipPath: `inset(0 ${100 - (revealed ? Math.min(100, forecastPct) : 0)}% 0 0 round 999px)` }}
              />
              <span
                className={styles.spendFill}
                data-over={spendPct > 100 || undefined}
                style={{ clipPath: `inset(0 ${100 - (revealed ? Math.min(100, spendPct) : 0)}% 0 0 round 999px)` }}
              />
              {spendPct > thresholdPct && (
                <span
                  className={styles.overFill}
                  style={{
                    clipPath: `inset(0 ${100 - Math.min(100, spendPct)}% 0 ${thresholdPct}% round 999px)`,
                  }}
                />
              )}
              {markers.map((marker) => (
                <span key={marker} className={styles.notch} style={{ left: `${marker}%` }} aria-hidden="true" />
              ))}
            </div>
            <div
              className={styles.thumb}
              role="slider"
              tabIndex={0}
              aria-label="Alert at"
              aria-valuemin={10}
              aria-valuemax={100}
              aria-valuenow={Math.round(settings.threshold)}
              aria-valuetext={`${Math.round(settings.threshold)} percent of budget, ${formatMoney((settings.threshold / 100) * budget, currency, 0)}`}
              aria-disabled={busy === "save" || undefined}
              style={{ left: `${thresholdPct}%` }}
              data-pressed={dragging || undefined}
              onKeyDown={onThresholdKey}
              onPointerDown={(event) => {
                event.preventDefault();
                const rail = railRef.current;
                if (!rail) return;
                rail.setPointerCapture(event.pointerId);
                setDragging(true);
              }}
              onPointerMove={(event) => {
                if (dragging) thresholdAt(event.clientX);
              }}
              onPointerUp={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
                setDragging(false);
              }}
            />
          </div>
          <div className={styles.markers}>
            {markers.map((marker) => (
              <button
                key={marker}
                type="button"
                className={styles.marker}
                data-active={Math.round(settings.threshold) === marker || undefined}
                data-edge={marker === 100 || undefined}
                style={{ left: `${marker}%` }}
                onClick={() => setThreshold(marker)}
              >
                {marker}%
              </button>
            ))}
          </div>
        </div>
        <div className={styles.legend}>
          <span className={styles.legendItem}><span className={styles.swatch} data-kind="spend" />Spent {formatMoney(spend, currency)}</span>
          <span className={styles.legendItem}><span className={styles.swatch} data-kind="forecast" />Forecast {formatMoney(projected, currency, 0)} by {period.short} {period.days}</span>
          <span className={styles.legendPct}>{Math.round(spendPct)}% used</span>
        </div>
      </section>

      <section className={styles.section} aria-labelledby={`${baseId}-channels`}>
        <span id={`${baseId}-channels`} className={styles.label}>Notify</span>
        <ul className={styles.channels}>
          {spendAlertChannels.map((channel) => (
            <li key={channel.id} className={styles.channel}>
              <span className={styles.channelIcon} data-channel={channel.id}>
                {channel.id === "email" ? <Mail size={16} strokeWidth={1.75} aria-hidden="true" /> : channel.id === "slack" ? <SlackMark /> : <Siren size={16} strokeWidth={1.75} aria-hidden="true" />}
              </span>
              <div className={styles.channelText}>
                <span className={styles.channelName}>{channel.label}</span>
                <span className={styles.destination}>
                  {resolvedDestinations[channel.id]}
                  {channel.hint ? <span className={styles.channelHint}> {channel.hint}</span> : null}
                </span>
              </div>
              <Switch checked={settings.channels[channel.id]} onCheckedChange={(checked) => toggleChannel(channel.id, checked)} aria-label={`${channel.label} alerts`} />
            </li>
          ))}
        </ul>
        <div className={styles.stopRow}>
          <div className={styles.channelText}>
            <span className={styles.channelName}>Hard stop at 100%</span>
            <span className={styles.destination}>
              {settings.hardStop ? "Stop new requests at 100% of budget" : "Keep serving past the budget"}
            </span>
          </div>
          <Switch checked={settings.hardStop} onCheckedChange={(checked) => update({ hardStop: checked })} aria-label="Hard stop at 100 percent" />
        </div>
      </section>

      <section className={styles.section} aria-labelledby={`${baseId}-preview`}>
        <div className={styles.rowHead}>
          <span id={`${baseId}-preview`} className={styles.label}>Slack preview</span>
          <span className={styles.previewWhere}><SlackMark size={12} /> {resolvedDestinations.slack}</span>
        </div>
        <div className={styles.preview} data-off={!settings.channels.slack || undefined}>
          <div className={styles.message}>
            <span className={styles.avatar} aria-hidden="true">{appName.slice(0, 1)}</span>
            <div className={styles.messageBody}>
              <div className={styles.sender}>
                <span className={styles.senderName}>{appName}</span>
                <span className={styles.badge}>App</span>
                <span className={styles.time}>9:41 AM</span>
              </div>
              <p className={styles.headline}>
                <AlertTriangle size={14} strokeWidth={2} aria-hidden="true" />
                {project} passed {Math.round(settings.threshold)}% of budget
              </p>
              <div className={styles.attachment} data-tone={settings.threshold >= 100 ? "danger" : "warning"}>
                <span className={styles.field2}>
                  <span className={styles.fieldLabel}>Used</span>
                  <span className={styles.num}>{formatMoney((settings.threshold / 100) * budget, currency, 0)} of {formatMoney(budget, currency, 0)}</span>
                </span>
                <span className={styles.field2}>
                  <span className={styles.fieldLabel}>Forecast</span>
                  <span className={styles.num}>{formatMoney(projected, currency, 0)} by {period.short} {period.days}</span>
                </span>
              </div>
              <p className={styles.context}>
                {settings.channels.email ? `Also emailed ${resolvedDestinations.email}.` : "Only posted to Slack."}
                {settings.hardStop ? " New requests stop at 100%." : ""}
              </p>
            </div>
          </div>
          <span className={styles.previewOff}>
            <BellRing size={15} strokeWidth={1.75} aria-hidden="true" />
            Turn on Slack to preview this alert
          </span>
          {flash > 0 && <span key={flash} className={styles.flash} aria-hidden="true" />}
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.footerStatus}>
          <span className={styles.statusIcon} data-tone={phase === "error" ? "danger" : dirty ? "muted" : "success"} aria-hidden="true">
            {phase === "error" ? <AlertTriangle size={13} strokeWidth={1.75} /> : dirty ? <Check size={13} strokeWidth={2} /> : <CheckCircle2 size={13} strokeWidth={1.75} />}
          </span>
          <span className={styles.statusText}>{statusLine}</span>
        </div>
        <div className={styles.actions}>
          <Button type="button" variant="secondary" size="sm" onClick={sendTest} disabled={busy !== null}>
            {busy === "test" ? <LoaderCircle className={styles.spinner} size={15} strokeWidth={1.75} aria-hidden="true" /> : null}
            {busy === "test" ? "Sending…" : "Send test"}
          </Button>
          <Button type="button" size="sm" onClick={save} disabled={busy !== null || (!dirty && phase !== "error")}>
            {busy === "save" ? <LoaderCircle className={styles.spinner} size={15} strokeWidth={1.75} aria-hidden="true" /> : null}
            {busy === "save" ? "Saving…" : "Save"}
          </Button>
        </div>
      </footer>
      <p className={styles.srOnly} role="status" aria-live="polite">
        {testStatus || (phase === "saved" ? "Settings saved." : phase === "error" ? error : "")}
      </p>
    </div>
  );
}
