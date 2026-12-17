"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CreditCard,
  Download,
  LoaderCircle,
  Mail,
  Plus,
  X,
} from "lucide-react";
import { AnimatedCounter } from "../../animated-counter/animated-counter";
import { Button } from "../../button/button";
import { TextMorph } from "../../text-morph/text-morph";
import { motionTokens } from "../../lib/motion-tokens";
import {
  usageBillingAlerts,
  usageBillingDaily,
  usageBillingInvoices,
  usageBillingMeters,
  usageBillingPayment,
  usageBillingPeriod,
  usageBillingPlans,
  type BillingPeriod,
  type Invoice,
  type Meter,
  type PaymentMethod,
  type Plan,
  type SpendAlert,
} from "./usage-billing.data";
import styles from "./usage-billing.module.css";

export interface UsageBillingProps {
  /** The current billing period and which day it is. */
  period?: BillingPeriod;
  /** Usage charges per day so far. Its length is the number of days elapsed. */
  daily?: number[];
  /** Monthly budget drawn on the chart. */
  budget?: number;
  /** Metered resources: id, name, unit, used, limit, and an overage price label. */
  meters?: Meter[];
  /** The current plan: name, monthly price, limits keyed by meter id, and perks. */
  plan?: Plan;
  /** The plan offered in the upgrade card. Pass null to hide the offer. */
  upgrade?: Plan | null;
  /** Initial alerts: amount, email, and slack. */
  defaultAlerts?: SpendAlert[];
  /** Called whenever alerts are added, edited, or removed. */
  onAlertsChange?: (alerts: SpendAlert[]) => void;
  /** Past invoices with number, period, issue date, amount, and status. */
  invoices?: Invoice[];
  /** Card shown on the plan card, the invoices header, and the confirm sheet. */
  payment?: PaymentMethod;
  /** Runs the upgrade. Resolve to switch plans, reject to show a declined message. Without it the upgrade is simulated. */
  onUpgrade?: (plan: Plan) => void | Promise<void>;
  /** Fetches an invoice PDF. Without it the download is simulated. */
  onDownloadInvoice?: (invoice: Invoice) => void | Promise<void>;
  /** ISO currency code for every amount. */
  currency?: string;
  /** Class on the root. */
  className?: string;
}

type DownloadState = "idle" | "loading" | "done" | "error";
type SheetState = "idle" | "processing" | "done" | "error";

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

function formatCompact(value: number) {
  return value.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 2 });
}

function formatMeterValue(meter: Meter, value: number) {
  if (meter.kind === "requests") return formatCompact(value);
  if (meter.kind === "storage") {
    return value >= 1024 ? `${(value / 1024).toLocaleString("en-US", { maximumFractionDigits: 2 })} TB` : `${value.toLocaleString("en-US")} GB`;
  }
  if (meter.kind === "minutes") return `${Math.round(value).toLocaleString("en-US")} min`;
  return `${Math.round(value).toLocaleString("en-US")} seats`;
}

function meterTone(meter: Meter, limit: number, projected: number) {
  if (limit <= 0) return undefined;
  if (projected / limit >= 1.1 || meter.used / limit >= 0.9) return "critical";
  if (projected > limit) return "warning";
  return undefined;
}

function smoothPath(points: Array<[number, number]>) {
  if (points.length < 2) return "";
  let path = `M${points[0]![0]},${points[0]![1]}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] ?? points[index]!;
    const p1 = points[index]!;
    const p2 = points[index + 1]!;
    const p3 = points[index + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    path += ` C${c1x},${c1y} ${c2x},${c2y} ${p2[0]},${p2[1]}`;
  }
  return path;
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

export function UsageBilling({
  period = usageBillingPeriod,
  daily = usageBillingDaily,
  budget = 2000,
  meters = usageBillingMeters,
  plan = usageBillingPlans[0]!,
  upgrade = usageBillingPlans[1]!,
  defaultAlerts = usageBillingAlerts,
  onAlertsChange,
  invoices = usageBillingInvoices,
  payment = usageBillingPayment,
  onUpgrade,
  onDownloadInvoice,
  currency = "EUR",
  className,
}: UsageBillingProps) {
  const baseId = useId();
  const reduceMotion = useReducedMotion() ?? false;
  const [activePlanId, setActivePlanId] = useState(plan.id);
  const [upgraded, setUpgraded] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetState, setSheetState] = useState<SheetState>("idle");
  const [sheetError, setSheetError] = useState("");
  const [alerts, setAlerts] = useState<SpendAlert[]>(defaultAlerts);
  const invoiceRows = invoices;
  const [downloads, setDownloads] = useState<Record<string, DownloadState>>({});
  const [chartWidth, setChartWidth] = useState(720);
  const [cursor, setCursor] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const chartRef = useRef<HTMLDivElement>(null);
  const planRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const sheetHeadingRef = useRef<HTMLHeadingElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const currentPlan = usageBillingPlans.find((item) => item.id === activePlanId) ?? plan;
  const offerPlan = !upgraded ? upgrade ?? null : null;
  const spend = daily.reduce((total, value) => total + value, 0);
  const projected = spend + (daily.slice(-7).reduce((total, value) => total + value, 0) / Math.max(1, Math.min(7, daily.length))) * (period.days - period.today);
  const maxY = Math.max(budget, projected, ...alerts.map((alert) => alert.amount), 1) * 1.08;
  const plot = useMemo(() => {
    const left = 46;
    const right = 12;
    const top = 12;
    const bottom = 24;
    const width = Math.max(280, chartWidth);
    const height = 190;
    const innerWidth = width - left - right;
    const innerHeight = height - top - bottom;
    const x = (dayIndex: number) => left + (dayIndex / Math.max(1, period.days - 1)) * innerWidth;
    const y = (value: number) => top + (1 - value / maxY) * innerHeight;
    return { width, height, left, right, top, bottom, innerWidth, innerHeight, x, y };
  }, [chartWidth, maxY, period.days]);
  const cumulativeDaily = daily.reduce<number[]>((totals, value) => {
    totals.push((totals[totals.length - 1] ?? 0) + value);
    return totals;
  }, []);
  const actualPoints = cumulativeDaily.map((value, index) => [plot.x(index), plot.y(value)] as [number, number]);
  const actualPath = smoothPath(actualPoints);
  const areaPath = actualPoints.length
    ? `${actualPath} L${actualPoints[actualPoints.length - 1]![0]},${plot.y(0)} L${actualPoints[0]![0]},${plot.y(0)} Z`
    : "";
  const projectionPath = actualPoints.length
    ? `M${actualPoints[actualPoints.length - 1]![0]},${actualPoints[actualPoints.length - 1]![1]} L${plot.x(period.days - 1)},${plot.y(projected)}`
    : "";
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({ value: maxY * ratio, y: plot.y(maxY * ratio) }));
  const cursorIndex = cursor ?? period.today - 1;
  const cursorValue = cumulativeDaily[Math.min(daily.length - 1, Math.max(0, cursorIndex))] ?? spend;
  const firstUpcomingAlert = [...alerts].sort((a, b) => a.amount - b.amount).find((alert) => alert.amount > spend);
  const paceTone = projected > budget ? "critical" : firstUpcomingAlert ? "warning" : "success";
  const paceText = projected > budget
    ? `Projected to reach ${formatMoney(budget, currency, 0)} before the period ends`
    : firstUpcomingAlert
      ? `On pace to reach your ${formatMoney(firstUpcomingAlert.amount, currency, 0)} alert around ${period.label.split(" to ")[1] ?? "the end of the period"}`
      : `Projected ${formatMoney(projected, currency, 0)} stays inside your ${formatMoney(budget, currency, 0)} budget`;

  useEffect(() => {
    const node = chartRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setChartWidth(Math.max(280, Math.round(entry.contentRect.width)));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(
    () => () => {
      for (const timer of timers.current) clearTimeout(timer);
    },
    [],
  );

  useEffect(() => {
    if (!sheetOpen) return;
    const node = sheetRef.current;
    if (!node) return;
    sheetHeadingRef.current?.focus({ preventScroll: true });
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        if (sheetState === "processing") return;
        event.preventDefault();
        closeSheet();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = node?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [sheetOpen, sheetState]);

  function closeSheet() {
    setSheetOpen(false);
    setSheetState("idle");
    setSheetError("");
    requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
  }

  function openSheet() {
    if (!offerPlan) return;
    setSheetOpen(true);
    setSheetState("idle");
    setSheetError("");
  }

  function updateAlerts(next: SpendAlert[], message?: string) {
    setAlerts(next);
    onAlertsChange?.(next);
    if (message) setStatus(message);
  }

  function changeAlertAmount(id: string, raw: string) {
    const amount = Number(raw.replace(/[^0-9.]/g, "")) || 0;
    updateAlerts(alerts.map((alert) => (alert.id === id ? { ...alert, amount } : alert)));
  }

  function shiftAlertAmount(id: string, delta: number) {
    updateAlerts(
      alerts.map((alert) =>
        alert.id === id ? { ...alert, amount: Math.max(0, alert.amount + delta) } : alert,
      ),
    );
  }

  function toggleAlertChannel(id: string, channel: "email" | "slack") {
    const next = alerts.map((alert) =>
      alert.id === id ? { ...alert, [channel]: !alert[channel] } : alert,
    );
    updateAlerts(next, `${channel === "email" ? "Email" : "Slack"} alerts updated.`);
  }

  function removeAlert(id: string) {
    updateAlerts(alerts.filter((alert) => alert.id !== id), "Alert removed.");
  }

  function addAlert() {
    if (alerts.length >= 4) return;
    const used = new Set(alerts.map((alert) => alert.amount));
    let amount = Math.ceil(Math.min(budget, spend + 500) / 100) * 100;
    while (used.has(amount)) amount += 100;
    updateAlerts(
      [...alerts, { id: `alert-${Date.now()}`, amount: Math.max(100, amount), email: true, slack: false }],
      "Alert added.",
    );
  }

  function commitAlertSort() {
    const sorted = [...alerts].sort((a, b) => a.amount - b.amount);
    setAlerts(sorted);
    onAlertsChange?.(sorted);
  }

  async function downloadInvoice(invoice: Invoice) {
    if (downloads[invoice.id] === "loading") return;
    setDownloads((current) => ({ ...current, [invoice.id]: "loading" }));
    try {
      if (onDownloadInvoice) await onDownloadInvoice(invoice);
      else {
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 700);
          timers.current.push(timer);
        });
      }
      setDownloads((current) => ({ ...current, [invoice.id]: "done" }));
      setStatus(`${invoice.number} downloaded.`);
      const timer = setTimeout(() => setDownloads((current) => ({ ...current, [invoice.id]: "idle" })), 1800);
      timers.current.push(timer);
    } catch {
      setDownloads((current) => ({ ...current, [invoice.id]: "error" }));
      setStatus(`Couldn't download ${invoice.number}.`);
    }
  }

  async function confirmUpgrade() {
    if (!offerPlan || sheetState === "processing") return;
    setSheetState("processing");
    setSheetError("");
    try {
      if (onUpgrade) await onUpgrade(offerPlan);
      else {
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 900);
          timers.current.push(timer);
        });
      }
      setActivePlanId(offerPlan.id);
      setUpgraded(true);
      setSheetState("done");
      setStatus(`Upgraded to ${offerPlan.name}.`);
    } catch {
      setSheetState("error");
      setSheetError("Your card was declined. Try another payment method.");
    }
  }

  function handleChartKey(event: KeyboardEvent<HTMLDivElement>) {
    const last = Math.max(0, daily.length - 1);
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      setCursor((current) => {
        const base = current ?? last;
        return Math.min(last, Math.max(0, base + (event.key === "ArrowRight" ? 1 : -1)));
      });
    } else if (event.key === "Home") {
      event.preventDefault();
      setCursor(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setCursor(last);
    } else if (event.key === "Escape") {
      setCursor(null);
    }
  }

  function handleChartPointer(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const ratio = (x - plot.left) / plot.innerWidth;
    setCursor(Math.min(daily.length - 1, Math.max(0, Math.round(ratio * (period.days - 1)))));
  }

  const sheetTotal = offerPlan ? Math.max(0, offerPlan.monthly - (currentPlan.monthly * 18) / 30) : 0;

  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")}>
      <header className={styles.header}>
        <div>
          <h2>Usage and billing</h2>
          <p>{period.label} · day {period.today} of {period.days}</p>
        </div>
      </header>

      <div className={styles.grid}>
        <section className={styles.panel} aria-labelledby={`${baseId}-spend`}>
          <div className={styles.spendHead}>
            <div className={styles.stat}>
              <h3 id={`${baseId}-spend`}>Spend so far</h3>
              <span className={styles.big}>
                <AnimatedCounter value={spend} prefix={currencyOf(currency) === "EUR" ? "€" : currencyOf(currency) === "GBP" ? "£" : "$"} decimals={2} />
              </span>
            </div>
            <dl className={styles.substats}>
              <div><dt>Projected</dt><dd>{formatMoney(projected, currency)}</dd></div>
              <div><dt>Budget</dt><dd>{formatMoney(budget, currency)}</dd></div>
            </dl>
          </div>
          <div
            ref={chartRef}
            className={styles.chart}
            tabIndex={0}
            role="img"
            aria-label={`Spend so far ${formatMoney(spend, currency)}, projected ${formatMoney(projected, currency)} by ${period.label.split(" to ")[1] ?? "period end"}, budget ${formatMoney(budget, currency)}.`}
            onKeyDown={handleChartKey}
            onPointerMove={handleChartPointer}
            onPointerLeave={() => setCursor(null)}
            onFocus={() => setCursor((current) => current ?? period.today - 1)}
            onBlur={() => setCursor(null)}
          >
            <svg viewBox={`0 0 ${plot.width} ${plot.height}`} width="100%" height="100%" aria-hidden="true">
              {gridLines.map((line) => (
                <g key={line.value}>
                  <line className={styles.gridLine} x1={plot.left} x2={plot.width - plot.right} y1={line.y} y2={line.y} />
                </g>
              ))}
              <line className={styles.axis} x1={plot.left} x2={plot.width - plot.right} y1={plot.y(0)} y2={plot.y(0)} />
              {alerts.map((alert) => (
                <g key={alert.id} className={styles.alertRule}>
                  <line x1={plot.left} x2={plot.width - plot.right} y1={plot.y(alert.amount)} y2={plot.y(alert.amount)} />
                  <circle cx={plot.left} cy={plot.y(alert.amount)} r={2.5} />
                  <text x={plot.width - plot.right} y={plot.y(alert.amount) - 5} textAnchor="end">{formatMoney(alert.amount, currency, 0)}</text>
                </g>
              ))}
              <g className={styles.budgetLine}>
                <line x1={plot.left} x2={plot.width - plot.right} y1={plot.y(budget)} y2={plot.y(budget)} />
                <text x={plot.width - plot.right} y={plot.y(budget) - 5} textAnchor="end">Budget {formatMoney(budget, currency, 0)}</text>
              </g>
              {!reduceMotion ? (
                <>
                  <motion.path className={styles.area} d={areaPath} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1], delay: 0.12 }} />
                  <motion.path className={styles.line} d={actualPath} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }} />
                  <motion.path className={styles.projection} d={projectionPath} initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: 0.55 }} />
                </>
              ) : (
                <>
                  <path className={styles.area} d={areaPath} />
                  <path className={styles.line} d={actualPath} />
                  <path className={styles.projection} d={projectionPath} />
                </>
              )}
              <circle className={styles.today} cx={plot.x(period.today - 1)} cy={plot.y(cumulativeDaily[period.today - 1] ?? 0)} r={3} />
              {cursor !== null && (
                <g className={styles.cursor}>
                  <line x1={plot.x(cursorIndex)} x2={plot.x(cursorIndex)} y1={plot.top} y2={plot.y(0)} />
                  <circle cx={plot.x(cursorIndex)} cy={plot.y(cumulativeDaily[cursorIndex] ?? 0)} r={3.5} />
                </g>
              )}
              <text className={styles.tick} x={plot.left} y={plot.height - 5}>{period.start}</text>
              <text className={styles.tick} x={plot.width - plot.right} y={plot.height - 5} textAnchor="end">{period.label.split(" to ")[1] ?? `Day ${period.days}`}</text>
            </svg>
            {cursor !== null && (
              <span className={styles.tip} style={{ left: `${(plot.x(cursorIndex) / plot.width) * 100}%` }}>
                <small>Day {cursorIndex + 1}</small>
                <strong>{formatMoney(cursorValue, currency)}</strong>
              </span>
            )}
          </div>
          <p className={styles.pace} data-tone={paceTone}>
            {paceTone === "success" ? <Check size={14} strokeWidth={2} aria-hidden="true" /> : <AlertTriangle size={14} strokeWidth={1.75} aria-hidden="true" />}
            <span className={styles.paceText}><span>{paceText}</span></span>
          </p>
        </section>

        <section ref={planRef} className={`${styles.panel} ${styles.plan}`} aria-labelledby={`${baseId}-plan`}>
          <div className={styles.planNow}>
            <h3 id={`${baseId}-plan`}>Plan</h3>
            <p className={styles.planName}>
              <TextMorph>{currentPlan.name}</TextMorph>
              <span className={styles.planPrice}>{formatMoney(currentPlan.monthly, currency, 0)} a month</span>
            </p>
            <p className={styles.muted}>Renews Oct 1 · {payment.brand} ending {payment.last4}</p>
          </div>
          {offerPlan ? (
            <div className={styles.offer}>
              <p className={styles.offerLead}>{offerPlan.name} gives you room on api requests and bandwidth.</p>
              <ul className={styles.perks}>
                {offerPlan.perks.map((perk) => (
                  <li key={perk}><Check size={14} strokeWidth={2} aria-hidden="true" />{perk}</li>
                ))}
              </ul>
              <Button ref={triggerRef} type="button" size="sm" className={styles.offerButton} onClick={openSheet}>
                Upgrade to {offerPlan.name}
              </Button>
            </div>
          ) : (
            <p className={styles.muted}>Your plan includes every limit shown below.</p>
          )}

          <AnimatePresence>
            {sheetOpen && offerPlan && (
              <>
                <motion.div className={styles.scrim} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduceMotion ? 0 : motionTokens.duration.instant }} onClick={() => { if (sheetState !== "processing") closeSheet(); }} aria-hidden="true" />
                <motion.div
                  ref={sheetRef}
                  className={styles.sheet}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby={`${baseId}-sheet`}
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 10 }}
                  animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6 }}
                  transition={reduceMotion ? { duration: motionTokens.duration.instant } : motionTokens.spring.smooth}
                >
                  <div className={styles.sheetContent}>
                    {sheetState === "done" ? (
                      <div className={styles.sheetDone}>
                        <Check size={26} strokeWidth={1.75} aria-hidden="true" />
                        <h3 id={`${baseId}-sheet`} tabIndex={-1}>You're on {offerPlan.name}</h3>
                        <p>New limits are live. Your next invoice is {formatMoney(offerPlan.monthly, currency, 0)} on Oct 1.</p>
                        <Button type="button" size="sm" onClick={closeSheet} className={styles.doneButton}>Done</Button>
                      </div>
                    ) : (
                      <>
                        <div className={styles.sheetHead}>
                          <h3 id={`${baseId}-sheet`} ref={sheetHeadingRef} tabIndex={-1}>Upgrade to {offerPlan.name}</h3>
                          <button type="button" className={styles.iconButton} onClick={closeSheet} disabled={sheetState === "processing"} aria-label="Close upgrade sheet">
                            <X size={15} strokeWidth={1.75} aria-hidden="true" />
                          </button>
                        </div>
                        <table className={styles.limits}>
                          <tbody>
                            {meters.map((meter) => {
                              const oldLimit = currentPlan.limits[meter.id] ?? meter.limit;
                              const newLimit = offerPlan.limits[meter.id] ?? oldLimit;
                              return (
                                <tr key={meter.id}>
                                  <th scope="row">{meter.name}</th>
                                  <td>{formatMeterValue(meter, oldLimit)}</td>
                                  <td><Check size={12} strokeWidth={2} aria-hidden="true" /></td>
                                  <td><strong>{formatMeterValue(meter, newLimit)}</strong></td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                        <div className={styles.charges}>
                          <div><span>{offerPlan.name} plan · monthly</span><dd>{formatMoney(offerPlan.monthly, currency)}</dd></div>
                          <div><span>Prorated credit for {currentPlan.name}</span><dd>−{formatMoney((currentPlan.monthly * 18) / 30, currency)}</dd></div>
                          <div className={styles.due}><span>Due today</span><dd>{formatMoney(sheetTotal, currency)}</dd></div>
                        </div>
                        <p className={styles.sheetNote}>This is a preview. No payment will be taken.</p>
                        {sheetError ? <p className={styles.sheetError}>{sheetError}</p> : null}
                        <div className={styles.sheetActions}>
                          <Button type="button" variant="ghost" size="sm" onClick={closeSheet} disabled={sheetState === "processing"}>Cancel</Button>
                          <Button type="button" size="sm" onClick={confirmUpgrade} disabled={sheetState === "processing"}>
                            {sheetState === "processing" ? <LoaderCircle className={styles.spinner} size={14} strokeWidth={1.75} aria-hidden="true" /> : null}
                            {sheetState === "processing" ? "Upgrading…" : `Confirm upgrade`}
                          </Button>
                        </div>
                        <p className={styles.simulated}>{onUpgrade ? "Your checkout runs in the handler." : "Simulated upgrade — no payment is taken."}</p>
                      </>
                    )}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </section>

        <section className={styles.panel} aria-labelledby={`${baseId}-meters`}>
          <div className={styles.panelHead}>
            <h3 id={`${baseId}-meters`}>Usage</h3>
            <span className={styles.muted}>Resets Oct 1</span>
          </div>
          <ul className={styles.meterList}>
            {meters.map((meter) => {
              const limit = currentPlan.limits[meter.id] ?? meter.limit;
              const projectedMeter = (meter.used / period.today) * period.days;
              const tone = meterTone(meter, limit, projectedMeter);
              const ratio = limit > 0 ? meter.used / limit : 0;
              const ahead = limit > 0 ? Math.min(1, projectedMeter / limit) : 0;
              const note =
                projectedMeter > limit
                  ? `Projected ${formatMeterValue(meter, projectedMeter)}, ${Math.round((projectedMeter / limit - 1) * 100)}% over`
                  : ratio >= 0.9
                    ? `Near limit. ${formatMeterValue(meter, limit - meter.used)} left`
                    : `Projected ${formatMeterValue(meter, projectedMeter)}`;
              return (
                <li key={meter.id} className={styles.meter} data-tone={tone}>
                  <div className={styles.meterHead}>
                    <span className={styles.meterName}>
                      {tone ? <AlertTriangle size={14} strokeWidth={1.75} aria-hidden="true" /> : null}
                      {meter.name}
                    </span>
                    <span className={styles.meterValue}><strong>{formatMeterValue(meter, meter.used)}</strong> of {formatMeterValue(meter, limit)}</span>
                  </div>
                  <div
                    className={styles.track}
                    role="meter"
                    aria-label={meter.name}
                    aria-valuemin={0}
                    aria-valuemax={limit}
                    aria-valuenow={meter.used}
                    aria-valuetext={`${formatMeterValue(meter, meter.used)} of ${formatMeterValue(meter, limit)}, ${projectedMeter > limit ? "projected over" : ratio >= 0.9 ? "near the limit" : "on track"}`}
                  >
                    <span className={styles.ahead} style={{ transform: `scaleX(${ahead})` }} />
                    <span className={styles.used} style={{ transform: `scaleX(${Math.min(1, ratio)})` }} />
                  </div>
                  <div className={styles.meterFoot}>
                    <span className={styles.meterNote}>{note}</span>
                    <span>{formatMoney(meter.overage, currency, meter.overage % 1 === 0 ? 0 : 2)} per extra {meter.overageUnit}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className={styles.panel} aria-labelledby={`${baseId}-alerts`}>
          <div className={styles.panelHead}>
            <h3 id={`${baseId}-alerts`}>Spend alerts</h3>
            <span className={styles.legend} aria-hidden="true"><Mail size={12} strokeWidth={1.75} /> Email <SlackMark size={11} /> Slack</span>
          </div>
          <ul className={styles.alertList}>
            <AnimatePresence initial={false}>
              {alerts.map((alert) => (
                <motion.li key={alert.id} className={styles.alert} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={reduceMotion ? { duration: 0 } : motionTokens.spring.smooth}>
                  <div className={styles.alertInner}>
                    <label className={styles.amount}>
                      <span className={styles.srOnly}>Alert amount in {currencyOf(currency) === "EUR" ? "euros" : "dollars"}</span>
                      <span aria-hidden="true">{currencyOf(currency) === "EUR" ? "€" : currencyOf(currency) === "GBP" ? "£" : "$"}</span>
                      <input
                        inputMode="numeric"
                        value={alert.amount}
                        onChange={(event) => changeAlertAmount(alert.id, event.target.value)}
                        onBlur={commitAlertSort}
                        onKeyDown={(event) => {
                          if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                            event.preventDefault();
                            shiftAlertAmount(alert.id, event.key === "ArrowUp" ? 100 : -100);
                          }
                        }}
                      />
                    </label>
                    <span className={styles.alertMeta} title={alert.sent ? `Sent ${alert.sent}` : `${Math.round((alert.amount / Math.max(1, budget)) * 100)}% of budget`}>
                      {alert.sent ? <><Check size={12} strokeWidth={2} aria-hidden="true" /><span className={styles.srOnly}>Sent </span>{alert.sent}</> : `${Math.round((alert.amount / Math.max(1, budget)) * 100)}% of budget`}
                    </span>
                    <span className={styles.channels}>
                      <button type="button" className={styles.channel} aria-pressed={alert.email} aria-label={`Email at ${formatMoney(alert.amount, currency)}`} onClick={() => toggleAlertChannel(alert.id, "email")}>
                        <Mail size={14} strokeWidth={1.75} aria-hidden="true" />
                      </button>
                      <button type="button" className={styles.channel} aria-pressed={alert.slack} aria-label={`Slack at ${formatMoney(alert.amount, currency)}`} onClick={() => toggleAlertChannel(alert.id, "slack")}>
                        <SlackMark />
                      </button>
                      <button type="button" className={styles.remove} aria-label={`Remove the ${formatMoney(alert.amount, currency)} alert`} onClick={() => removeAlert(alert.id)}>
                        <X size={14} strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </span>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <div className={styles.alertFoot}>
            <button type="button" className={styles.add} onClick={addAlert} disabled={alerts.length >= 4}>
              <Plus size={14} strokeWidth={1.75} aria-hidden="true" /> Add alert
            </button>
          </div>
        </section>

        <section className={`${styles.panel} ${styles.invoices}`} aria-labelledby={`${baseId}-invoices`}>
          <div className={styles.panelHead}>
            <h3 id={`${baseId}-invoices`}>Invoices</h3>
            <span className={styles.muted}><CreditCard size={13} strokeWidth={1.75} aria-hidden="true" /> {payment.brand} ending {payment.last4}</span>
          </div>
          <table className={styles.table}>
            <thead>
              <tr><th scope="col">Invoice</th><th scope="col" className={styles.issued}>Issued</th><th scope="col" className={styles.num}>Amount</th><th scope="col" className={styles.statusCol}>Status</th><th scope="col"><span className={styles.srOnly}>Download</span></th></tr>
            </thead>
            <tbody>
              {invoiceRows.map((invoice) => (
                <tr key={invoice.id}>
                  <td><span className={styles.invoiceName}>{invoice.name}</span><span className={styles.invoiceNumber}>{invoice.number}</span></td>
                  <td className={styles.issued}>{invoice.issued}</td>
                  <td className={styles.num}>{formatMoney(invoice.amount, currency)}<span className={`${styles.status} ${styles.statusInline}`} data-status={invoice.status} aria-hidden="true">{invoice.status === "paid" ? "Paid" : invoice.status === "refunded" ? "Refunded" : "Failed"}</span></td>
                  <td className={styles.statusCol}><span className={styles.status} data-status={invoice.status}>{invoice.status === "paid" ? "Paid" : invoice.status === "refunded" ? "Refunded" : "Failed"}</span></td>
                  <td className={styles.action}>
                    <button type="button" className={styles.download} data-state={downloads[invoice.id] ?? "idle"} aria-label={`Download ${invoice.number} as PDF`} onClick={() => downloadInvoice(invoice)}>
                      <span className={styles.downloadIcon} aria-hidden="true">
                        {downloads[invoice.id] === "loading" ? <LoaderCircle className={styles.spinner} size={15} strokeWidth={1.75} /> : downloads[invoice.id] === "done" ? <Check size={15} strokeWidth={2} /> : downloads[invoice.id] === "error" ? <AlertCircle size={15} strokeWidth={1.75} /> : <Download size={15} strokeWidth={1.75} />}
                      </span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
      <p className={styles.srOnly} role="status" aria-live="polite">{status}</p>
    </div>
  );
}
