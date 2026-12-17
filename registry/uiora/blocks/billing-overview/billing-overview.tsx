"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertTriangle, Check, Download, LoaderCircle } from "lucide-react";
import { AnimatedCounter } from "../../animated-counter/animated-counter";
import { Avatar } from "../../avatar/avatar";
import { Badge } from "../../badge/badge";
import { Button } from "../../button/button";
import { Input } from "../../input/input";
import { SegmentedControl } from "../../segmented-control/segmented-control";
import {
  billingAccount,
  billingInvoices,
  billingMeters,
  billingPayment,
  billingPlans,
  type BillingInvoice,
} from "./billing-overview.data";
import styles from "./billing-overview.module.css";

type BillingPeriod = "monthly" | "yearly";
type DownloadState = "idle" | "loading" | "done";

function formatMoney(value: number) {
  return value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
}

function formatMeter(value: number, decimals: number) {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function BillingOverview() {
  const baseId = useId();
  const reduceMotion = useReducedMotion() ?? false;
  const [planId, setPlanId] = useState("growth");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickedPlan, setPickedPlan] = useState("growth");
  const [period, setPeriod] = useState<BillingPeriod>("monthly");
  const [notice, setNotice] = useState("");
  const [status, setStatus] = useState("");
  const [cardEditing, setCardEditing] = useState(false);
  const [cardHolder, setCardHolder] = useState(billingPayment.holder);
  const [cardNumber, setCardNumber] = useState(`4242 4242 4242 ${billingPayment.last4}`);
  const [cardExpiry, setCardExpiry] = useState(billingPayment.expires);
  const [cardLast4, setCardLast4] = useState(billingPayment.last4);
  const [cardError, setCardError] = useState("");
  const [invoices, setInvoices] = useState(billingInvoices);
  const [downloads, setDownloads] = useState<Record<string, DownloadState>>({});
  const [revealed, setRevealed] = useState(reduceMotion);
  const upgradeRef = useRef<HTMLButtonElement>(null);
  const planRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const metersRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const currentPlan = billingPlans.find((plan) => plan.id === planId) ?? billingPlans[1]!;
  const nextPlan = billingPlans.find((plan) => plan.id === pickedPlan) ?? currentPlan;
  const monthlyPrice = nextPlan.monthly;
  const displayPrice = period === "yearly" ? Math.round(monthlyPrice * 10) : monthlyPrice;
  const billedNote = period === "yearly" ? "billed yearly · 2 months free" : "billed monthly";
  const difference = nextPlan.monthly - currentPlan.monthly;
  const prorated = Math.round((difference * 18) / 30);
  const quote = period === "yearly" ? Math.round(nextPlan.monthly * 10 - (currentPlan.monthly * 18) / 30) : prorated;

  useEffect(() => {
    const node = metersRef.current;
    if (!node || revealed) return;
    if (typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [revealed]);

  useEffect(
    () => () => {
      for (const timer of timers.current) clearTimeout(timer);
    },
    [],
  );

  function announce(message: string) {
    setStatus("");
    requestAnimationFrame(() => setStatus(message));
  }

  function openPicker() {
    setPickedPlan(planId);
    setPeriod("monthly");
    setNotice("");
    setPickerOpen(true);
    requestAnimationFrame(() => planRefs.current[planId]?.focus());
  }

  function closePicker() {
    setPickerOpen(false);
    requestAnimationFrame(() => upgradeRef.current?.focus());
  }

  function changePlan() {
    setPlanId(pickedPlan);
    setPickerOpen(false);
    setNotice(
      difference > 0
        ? `Plan changed to ${nextPlan.name}. A ${formatMoney(Math.max(0, prorated))} prorated charge is due today.`
        : `Plan changed to ${nextPlan.name}. Unused time is credited on the next invoice.`,
    );
    announce(`Plan changed to ${nextPlan.name}.`);
    requestAnimationFrame(() => upgradeRef.current?.focus());
  }

  function handlePlanKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % billingPlans.length;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (index - 1 + billingPlans.length) % billingPlans.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = billingPlans.length - 1;
    else return;
    event.preventDefault();
    const plan = billingPlans[next];
    if (!plan) return;
    setPickedPlan(plan.id);
    planRefs.current[plan.id]?.focus();
  }

  function saveCard() {
    const digits = cardNumber.replace(/\D/g, "");
    if (digits.length < 12) {
      setCardError("Enter a complete card number.");
      return;
    }
    if (!cardHolder.trim()) {
      setCardError("Enter the name on the card.");
      return;
    }
    setCardLast4(digits.slice(-4));
    setCardEditing(false);
    setCardError("");
    announce("Payment method updated.");
  }

  function downloadInvoice(invoice: BillingInvoice) {
    setDownloads((current) => ({ ...current, [invoice.id]: "loading" }));
    const timer = setTimeout(() => {
      setDownloads((current) => ({ ...current, [invoice.id]: "done" }));
      announce(`${invoice.title} invoice downloaded.`);
      const reset = setTimeout(
        () => setDownloads((current) => ({ ...current, [invoice.id]: "idle" })),
        1800,
      );
      timers.current.push(reset);
    }, 900);
    timers.current.push(timer);
  }

  function payNow(invoice: BillingInvoice) {
    setInvoices((current) =>
      current.map((entry) => (entry.id === invoice.id ? { ...entry, status: "paid", detail: "Paid just now" } : entry)),
    );
    announce(`${invoice.title} paid.`);
  }

  const spring = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, visualDuration: 0.38, bounce: 0.08 };

  return (
    <section className={styles.billing} aria-labelledby={`${baseId}-title`}>
      <header className={styles.header}>
        <h2 id={`${baseId}-title`}>Billing</h2>
        <p>{billingAccount.workspace}</p>
      </header>

      <div className={styles.top}>
        <section className={styles.panel} aria-labelledby={`${baseId}-plan`}>
          <div className={styles.panelHead}>
            <h3 id={`${baseId}-plan`}>{pickerOpen ? "Change plan" : "Current plan"}</h3>
            <span className={styles.panelNote}>
              {pickerOpen ? "Switch or update your plan" : `Billed ${period === "yearly" ? "yearly" : "monthly"}`}
            </span>
          </div>

          <div className={styles.planLine}>
            <span className={styles.planName}>{pickerOpen ? nextPlan.name : currentPlan.name}</span>
            <span className={styles.planPrice}>
              <AnimatedCounter value={pickerOpen ? displayPrice : currentPlan.monthly} prefix="$" />
              <span className={styles.per}>{pickerOpen && period === "yearly" ? "/ year" : "/ month"}</span>
            </span>
          </div>

          <div className={styles.region}>
            <AnimatePresence mode="wait" initial={false}>
              {!pickerOpen ? (
                <motion.div
                  key="summary"
                  className={styles.planSummary}
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={spring}
                >
                  <div className={styles.planFacts}>
                    <p>Renews {billingAccount.renews}</p>
                    <span>{billingAccount.facts}</span>
                  </div>
                  <Button ref={upgradeRef} type="button" size="sm" onClick={openPicker}>
                    Upgrade
                  </Button>
                  {notice ? (
                    <p className={styles.notice} role="status">
                      <Check size={14} strokeWidth={2} aria-hidden="true" />
                      {notice}
                    </p>
                  ) : null}
                </motion.div>
              ) : (
                <motion.div
                  key="picker"
                  className={styles.picker}
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={spring}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      event.preventDefault();
                      closePicker();
                    }
                  }}
                >
                  <div className={styles.pickerHead}>
                    <div>
                      <h4>Choose a plan</h4>
                      <p>Changes apply today and are prorated.</p>
                    </div>
                    <SegmentedControl
                      label="Billing period"
                      options={[
                        { value: "monthly", label: "Monthly" },
                        { value: "yearly", label: "Yearly" },
                      ]}
                      value={period}
                      onValueChange={(value) => setPeriod(value as BillingPeriod)}
                    />
                  </div>
                  <div className={styles.options} role="radiogroup" aria-label="Plans">
                    {billingPlans.map((plan, index) => {
                      const selected = pickedPlan === plan.id;
                      return (
                        <button
                          key={plan.id}
                          ref={(node) => {
                            planRefs.current[plan.id] = node;
                          }}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          tabIndex={selected ? 0 : -1}
                          className={styles.option}
                          onClick={() => setPickedPlan(plan.id)}
                          onKeyDown={(event) => handlePlanKey(event, index)}
                        >
                          {selected ? (
                            <motion.span
                              className={styles.optionHighlight}
                              layoutId={`${baseId}-plan-highlight`}
                              aria-hidden="true"
                              transition={
                                reduceMotion
                                  ? { duration: 0 }
                                  : { type: "spring", visualDuration: 0.28, bounce: 0.1 }
                              }
                            />
                          ) : null}
                          <span className={styles.radio} aria-hidden="true" />
                          <span className={styles.optionName}>
                            {plan.name}
                            {plan.id === planId ? <span className={styles.optionCurrent}>Current</span> : null}
                          </span>
                          <span className={styles.optionMeta}>{plan.description}</span>
                          <span className={styles.optionAmount}>
                            ${period === "yearly" ? plan.monthly * 10 : plan.monthly}
                            <span className={styles.per}>{period === "yearly" ? "/ yr" : "/ mo"}</span>
                          </span>
                          <span className={styles.optionBilled}>{plan.seats}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className={styles.quote}>
                    <div className={styles.quoteText}>
                      <span className={styles.quoteLabel}>
                        {pickedPlan === planId ? "Current selection" : "Due today, prorated"}
                      </span>
                      <span className={styles.quoteAmount} aria-live="polite">
                        {pickedPlan === planId ? formatMoney(0) : formatMoney(Math.max(0, quote))}
                      </span>
                      <span className={styles.quoteDetail}>
                        {billedNote} · {nextPlan.seats} · {nextPlan.apiCalls}
                      </span>
                    </div>
                    <div className={styles.quoteActions}>
                      <Button type="button" variant="ghost" size="sm" onClick={closePicker}>
                        Cancel
                      </Button>
                      <Button type="button" size="sm" onClick={changePlan} disabled={pickedPlan === planId}>
                        {pickedPlan === planId ? "Stay on this plan" : `Switch to ${nextPlan.name}`}
                      </Button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        <section className={styles.panel} aria-labelledby={`${baseId}-payment`}>
          <div className={styles.panelHead}>
            <h3 id={`${baseId}-payment`}>Payment method</h3>
            <span className={styles.panelNote}>{billingPayment.kind}</span>
          </div>
          {!cardEditing ? (
            <div className={styles.cardRow}>
              <div className={styles.cardFace} aria-hidden="true">
                <div className={styles.cardTop}>
                  <span>Business</span>
                  <span className={styles.chip} />
                </div>
                <div className={styles.cardBottom}>
                  <span className={styles.cardHolder}>{cardHolder}</span>
                  <span className={styles.cardNumber}>•••• {cardLast4}</span>
                  <span className={styles.cardExpiry}>{cardExpiry}</span>
                </div>
              </div>
              <div className={styles.cardDetails}>
                <span className={styles.cardTitle}>Card ending {cardLast4}</span>
                <span className={styles.cardMeta}>Expires {cardExpiry}</span>
                <Button type="button" variant="secondary" size="sm" onClick={() => setCardEditing(true)}>
                  Update
                </Button>
              </div>
            </div>
          ) : (
            <div
              className={styles.cardForm}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  setCardEditing(false);
                  setCardError("");
                }
              }}
            >
              <Input
                label="Name on card"
                autoComplete="cc-name"
                value={cardHolder}
                onChange={(event) => {
                  setCardHolder(event.target.value);
                  setCardError("");
                }}
              />
              <Input
                label="Card number"
                autoComplete="cc-number"
                inputMode="numeric"
                value={cardNumber}
                error={cardError || undefined}
                onChange={(event) => {
                  setCardNumber(event.target.value);
                  setCardError("");
                }}
              />
              <div className={styles.formRow}>
                <Input
                  label="Expiry"
                  autoComplete="cc-exp"
                  placeholder="MM/YY"
                  value={cardExpiry}
                  onChange={(event) => setCardExpiry(event.target.value)}
                />
                <Input label="Security code" autoComplete="cc-csc" inputMode="numeric" placeholder="CVC" />
              </div>
              <div className={styles.formFoot}>
                <p>Your card is stored securely by our payment provider.</p>
                <div className={styles.formActions}>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setCardEditing(false);
                      setCardError("");
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="button" size="sm" onClick={saveCard}>
                    Save card
                  </Button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      <section className={styles.panel} aria-labelledby={`${baseId}-usage`}>
        <div className={styles.panelHead}>
          <h3 id={`${baseId}-usage`}>Usage this period</h3>
          <span className={styles.panelNote}>{billingAccount.periodLabel}</span>
        </div>
        <div ref={metersRef} className={styles.meters}>
          {billingMeters.map((meter) => {
            const percent = Math.min(100, Math.round((meter.used / meter.limit) * 100));
            const decimals = meter.format === "decimal" ? 1 : 0;
            return (
              <div key={meter.id} className={styles.meter} data-near={meter.near || undefined}>
                <div className={styles.meterHead}>
                  <span>{meter.label}</span>
                  {meter.near ? (
                    <Badge tone="warning" size="sm" icon={<AlertTriangle size={11} strokeWidth={2} />}>
                      Near limit
                    </Badge>
                  ) : null}
                </div>
                <p className={styles.meterValue}>
                  {meter.id === "api" ? (
                    <AnimatedCounter value={meter.used} />
                  ) : (
                    formatMeter(meter.used, decimals)
                  )}
                  {meter.unit ? <span className={styles.meterUnit}>{meter.unit}</span> : null}
                  <span className={styles.meterOf}>
                    of{" "}
                    {meter.id === "api" ? "1M" : `${formatMeter(meter.limit, decimals)}${meter.unit ? ` ${meter.unit}` : ""}`}
                  </span>
                </p>
                <div
                  className={styles.track}
                  role="meter"
                  aria-label={meter.label}
                  aria-valuemin={0}
                  aria-valuemax={meter.limit}
                  aria-valuenow={meter.used}
                  aria-valuetext={`${percent}% used · ${meter.remaining}`}
                >
                  <motion.span
                    className={styles.fill}
                    initial={false}
                    animate={{ scaleX: revealed ? Math.max(0.01, percent / 100) : 0.01 }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { duration: 0.7, ease: [0.22, 0.8, 0.24, 1], delay: billingMeters.indexOf(meter) * 0.08 }
                    }
                  />
                </div>
                <span className={styles.meterCaption}>
                  {percent}% used · {meter.remaining}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className={styles.panel} aria-labelledby={`${baseId}-invoices`}>
        <div className={styles.panelHead}>
          <h3 id={`${baseId}-invoices`}>Invoices</h3>
          <span className={styles.recipient}>
            <Avatar name={billingAccount.recipient} size="sm" /> Sent to {billingAccount.recipient}
          </span>
        </div>
        <ul className={styles.invoices}>
          <AnimatePresence initial={false}>
            {invoices.map((invoice) => {
              const download = downloads[invoice.id] ?? "idle";
              return (
                <motion.li
                  key={invoice.id}
                  className={styles.invoice}
                  initial={false}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                >
                  <div className={styles.invoiceRow}>
                    <span className={styles.invoiceText}>
                      <span className={styles.invoiceTitle}>{invoice.title}</span>
                      <span className={styles.invoiceDetail}>{invoice.detail}</span>
                    </span>
                    <span className={styles.invoiceAmount}>{formatMoney(invoice.amount)}</span>
                    <span className={styles.invoiceMeta}>
                      <span className={styles.invoiceDate}>{invoice.date}</span>
                      <span className={styles.invoiceStatus}>
                        <Badge
                          size="sm"
                          tone={invoice.status === "paid" ? "success" : invoice.status === "failed" ? "danger" : "warning"}
                          dot
                        >
                          {invoice.status === "paid" ? "Paid" : invoice.status === "failed" ? "Failed" : "Due"}
                        </Badge>
                      </span>
                    </span>
                    <span className={styles.invoiceActions}>
                      {invoice.status === "failed" ? (
                        <Button type="button" size="sm" variant="secondary" onClick={() => payNow(invoice)}>
                          Pay now
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className={styles.iconButton}
                        aria-label={`Download ${invoice.title} invoice`}
                        onClick={() => downloadInvoice(invoice)}
                      >
                        {download === "loading" ? (
                          <LoaderCircle size={16} strokeWidth={1.75} className={styles.spin} aria-hidden="true" />
                        ) : download === "done" ? (
                          <Check size={16} strokeWidth={2} className={styles.done} aria-hidden="true" />
                        ) : (
                          <Download size={16} strokeWidth={1.75} aria-hidden="true" />
                        )}
                      </Button>
                    </span>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </section>
      <p className={styles.srOnly} role="status" aria-live="polite">
        {status}
      </p>
    </section>
  );
}
