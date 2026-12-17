"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  CircleHelp,
  MessageSquare,
  Minus,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { AnimatedCounter } from "../../animated-counter/animated-counter";
import { Avatar } from "../../avatar/avatar";
import { Badge } from "../../badge/badge";
import { Button } from "../../button/button";
import { HoldToConfirm } from "../../hold-to-confirm/hold-to-confirm";
import { Textarea } from "../../textarea/textarea";
import { motionTokens } from "../../lib/motion-tokens";
import {
  cancelFigures,
  cancelImpacts,
  cancelOfferPeople,
  cancelPlan,
  cancelReasons,
  cancelTimeline,
  type CancelReasonId,
} from "./cancel-flow.data";
import styles from "./cancel-flow.module.css";

type Step = "reason" | "offer" | "confirm";
type ReceiptKind = "offer" | "cancel";

const stepOrder: Step[] = ["reason", "offer", "confirm"];
const stepLabels = ["Reason", "Offer", "Confirm"];
const enterEase = [...motionTokens.ease.enter] as [number, number, number, number];

function formatMoney(value: number) {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export function CancelFlow() {
  const baseId = useId();
  const reduceMotion = useReducedMotion() ?? false;
  const [step, setStep] = useState<Step>("reason");
  const [selected, setSelected] = useState<CancelReasonId | null>(null);
  const [pauseMonths, setPauseMonths] = useState(1);
  const [note, setNote] = useState("");
  const [receipt, setReceipt] = useState<ReceiptKind | null>(null);
  const [holding, setHolding] = useState(false);
  const [status, setStatus] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const reasonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const chosenReason = cancelReasons.find((reason) => reason.id === selected) ?? null;
  const person = chosenReason ? cancelOfferPeople[chosenReason.offer] : null;
  const stepIndex = stepOrder.indexOf(step);

  const slide = reduceMotion
    ? { duration: motionTokens.duration.instant }
    : { duration: motionTokens.duration.standard, ease: enterEase };

  function goTo(next: Step) {
    setStep(next);
    setStatus(
      next === "offer"
        ? "Offer step. Choose an offer or continue cancelling."
        : next === "confirm"
          ? "Confirm step. Review what changes before cancelling."
          : "Reason step.",
    );
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
  }

  function chooseReason(id: CancelReasonId) {
    setSelected(id);
    setStatus(`${cancelReasons.find((reason) => reason.id === id)?.label ?? ""} selected.`);
  }

  function handleReasonKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % cancelReasons.length;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (index - 1 + cancelReasons.length) % cancelReasons.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = cancelReasons.length - 1;
    else if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      const reason = cancelReasons[index];
      if (reason) chooseReason(reason.id);
      return;
    } else return;
    event.preventDefault();
    const reason = cancelReasons[next];
    if (!reason) return;
    chooseReason(reason.id);
    reasonRefs.current[reason.id]?.focus();
  }

  function changePause(delta: number) {
    setPauseMonths((current) => Math.min(cancelFigures.pause.maxMonths, Math.max(1, current + delta)));
  }

  function handlePauseKey(event: KeyboardEvent<HTMLDivElement>) {
    let next = pauseMonths;
    if (event.key === "ArrowUp" || event.key === "ArrowRight") next = Math.min(cancelFigures.pause.maxMonths, pauseMonths + 1);
    else if (event.key === "ArrowDown" || event.key === "ArrowLeft") next = Math.max(1, pauseMonths - 1);
    else if (event.key === "Home") next = 1;
    else if (event.key === "End") next = cancelFigures.pause.maxMonths;
    else return;
    event.preventDefault();
    setPauseMonths(next);
  }

  function acceptOffer() {
    setReceipt("offer");
    setStatus("Offer accepted. Your plan stays active.");
  }

  function cancelSubscription() {
    setReceipt("cancel");
    setStatus("Subscription cancelled.");
  }

  const progressState = (index: number) => {
    if (receipt) return "complete";
    if (index < stepIndex) return "complete";
    if (index === stepIndex) return "current";
    return "upcoming";
  };

  return (
    <section className={styles.root} aria-label="Cancel subscription">
      <div className={styles.card}>
        <div className={styles.top}>
          <div className={styles.plan}>
            <p className={styles.planName}>{cancelPlan.name}</p>
            <p className={styles.planMeta}>
              {cancelPlan.workspace} · {cancelPlan.seats} seats · {formatMoney(cancelPlan.price)} a month
            </p>
          </div>
          <Badge tone="neutral" size="sm">
            {cancelPlan.renews}
          </Badge>
        </div>

        <ol className={styles.progress} aria-label="Cancellation steps">
          {stepLabels.map((label, index) => (
            <li key={label} className={styles.step} data-status={progressState(index)} aria-current={!receipt && index === stepIndex ? "step" : undefined}>
              <span className={styles.bar} aria-hidden="true">
                <motion.span
                  className={styles.barFill}
                  initial={false}
                  animate={{ scaleX: progressState(index) === "upcoming" ? 0 : 1 }}
                  transition={reduceMotion ? { duration: 0 } : motionTokens.spring.smooth}
                />
              </span>
              <span className={styles.stepLabel}>{label}</span>
            </li>
          ))}
        </ol>

        <div className={styles.region}>
          <div className={styles.regionInner}>
            <AnimatePresence mode="wait" initial={false}>
              {receipt ? (
                <motion.div key={`receipt-${receipt}`} className={styles.view} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={slide}>
                  <div className={styles.receipt}>
                    <span className={styles.mark} aria-hidden="true">
                      <CheckCircle2 size={26} strokeWidth={1.75} />
                    </span>
                    <header className={styles.head}>
                      <h2 ref={headingRef} className={styles.title} tabIndex={-1}>
                        {receipt === "offer" ? "Your plan stays put" : "Your subscription is cancelled"}
                      </h2>
                      <p className={styles.lead}>
                        {receipt === "offer"
                          ? "The offer is active right now. You can change your plan any time from billing."
                          : `Access continues until Oct 14. A confirmation was sent to ${cancelPlan.email}.`}
                      </p>
                    </header>
                    <dl className={styles.rows}>
                      {receipt === "offer" && chosenReason ? (
                        chosenReason.offer === "discount" ? (
                          <>
                            <div className={styles.row}><dt>Plan</dt><dd>{cancelPlan.name}</dd></div>
                            <div className={styles.row}><dt>New price</dt><dd>{formatMoney(cancelFigures.discount.price)} a month</dd></div>
                            <div className={styles.row}><dt>Discount ends</dt><dd>Jan 14, 2027</dd></div>
                            <div className={styles.row}><dt>You save</dt><dd>{formatMoney(cancelFigures.discount.saved)}</dd></div>
                          </>
                        ) : chosenReason.offer === "pause" ? (
                          <>
                            <div className={styles.row}><dt>Status</dt><dd>Paused for {pauseMonths} month{pauseMonths === 1 ? "" : "s"}</dd></div>
                            <div className={styles.row}><dt>Resume date</dt><dd>{cancelFigures.pause.resumeLabels[pauseMonths - 1]}</dd></div>
                            <div className={styles.row}><dt>Billing</dt><dd>No charges while paused</dd></div>
                          </>
                        ) : chosenReason.offer === "downgrade" ? (
                          <>
                            <div className={styles.row}><dt>New plan</dt><dd>{cancelFigures.downgrade.plan}</dd></div>
                            <div className={styles.row}><dt>Price</dt><dd>{formatMoney(cancelFigures.downgrade.price)} a month</dd></div>
                            <div className={styles.row}><dt>Effective</dt><dd>Nov 14</dd></div>
                          </>
                        ) : (
                          <>
                            <div className={styles.row}><dt>Feedback</dt><dd>Shared with the team</dd></div>
                            <div className={styles.row}><dt>Plan</dt><dd>{cancelPlan.name} stays active</dd></div>
                          </>
                        )
                      ) : (
                        <>
                          <div className={styles.row}><dt>Plan</dt><dd>{cancelPlan.name}</dd></div>
                          <div className={styles.row}><dt>Access until</dt><dd>Oct 14</dd></div>
                          <div className={styles.row}><dt>Data export until</dt><dd>Nov 14</dd></div>
                          <div className={styles.row}><dt>Confirmation</dt><dd>{cancelPlan.email}</dd></div>
                        </>
                      )}
                    </dl>
                    <p className={styles.footnote}>
                      {receipt === "offer"
                        ? "Simulated offer — connect this action to your billing provider."
                        : "Simulated cancellation — nothing was charged or removed."}
                    </p>
                  </div>
                </motion.div>
              ) : step === "reason" ? (
                <motion.div key="reason" className={styles.view} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={slide}>
                  <header className={styles.head}>
                    <h2 ref={headingRef} id={`${baseId}-reason`} className={styles.title} tabIndex={-1}>
                      Why are you cancelling?
                    </h2>
                    <p className={styles.lead}>Your answer shapes what we suggest next. Nothing changes until you confirm on the last step.</p>
                  </header>
                  <div className={styles.reasons} role="radiogroup" aria-labelledby={`${baseId}-reason`}>
                    {cancelReasons.map((reason, index) => (
                      <button
                        key={reason.id}
                        ref={(node) => {
                          reasonRefs.current[reason.id] = node;
                        }}
                        type="button"
                        role="radio"
                        aria-checked={selected === reason.id}
                        tabIndex={selected ? (selected === reason.id ? 0 : -1) : index === 0 ? 0 : -1}
                        className={styles.reason}
                        onClick={() => chooseReason(reason.id)}
                        onKeyDown={(event) => handleReasonKey(event, index)}
                      >
                        {selected === reason.id && (
                          <motion.span
                            className={styles.highlight}
                            layoutId={`${baseId}-reason-highlight`}
                            transition={reduceMotion ? { duration: 0 } : motionTokens.spring.morph}
                            aria-hidden="true"
                          />
                        )}
                        <span className={styles.reasonHead}>
                          <span className={styles.reasonLabel}>{reason.label}</span>
                          <span className={styles.radio} aria-hidden="true" />
                        </span>
                        <span className={styles.reasonDetail}>{reason.detail}</span>
                      </button>
                    ))}
                  </div>
                  <div className={styles.actions}>
                    <span />
                    <div className={styles.actionsEnd}>
                      <Button type="button" size="md" disabled={!selected} onClick={() => goTo("offer")}>
                        Continue
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ) : step === "offer" && chosenReason && person ? (
                <motion.div key="offer" className={styles.view} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={slide}>
                  <header className={styles.head}>
                    <h2 ref={headingRef} className={styles.title} tabIndex={-1}>
                      {chosenReason.offer === "discount"
                        ? "Stay for 30% less"
                        : chosenReason.offer === "pause"
                          ? "Pause instead of cancelling"
                          : chosenReason.offer === "downgrade"
                            ? "Move down a plan, not out"
                            : "Tell us what's missing"}
                    </h2>
                    <p className={styles.lead}>
                      {chosenReason.offer === "discount"
                        ? "Keep the same plan and seats. We'll take 30% off the next three months."
                        : chosenReason.offer === "pause"
                          ? "Take a break for up to three months and keep everything exactly where it is."
                          : chosenReason.offer === "downgrade"
                            ? "Starter keeps the essentials at a lower monthly price, with room to grow back."
                            : "A quick note helps us understand what to build next. Your plan stays active either way."}
                    </p>
                  </header>

                  <div className={styles.panel}>
                    <div className={styles.offerBody}>
                      {chosenReason.offer === "discount" ? (
                        <div className={styles.figureRow}>
                          <p className={styles.figure}>
                            <span className={styles.figureNum}>
                              <AnimatedCounter value={cancelFigures.discount.price} prefix="$" decimals={2} />
                            </span>
                            <span className={styles.figureUnit}>a month</span>
                          </p>
                          <p className={styles.was}>
                            <s>{formatMoney(cancelPlan.price)}</s> a month
                          </p>
                        </div>
                      ) : chosenReason.offer === "pause" ? (
                        <div className={styles.figureRow}>
                          <div className={styles.figure} role="spinbutton" tabIndex={0} aria-label="Pause length" aria-valuemin={1} aria-valuemax={cancelFigures.pause.maxMonths} aria-valuenow={pauseMonths} aria-valuetext={`${pauseMonths} month${pauseMonths === 1 ? "" : "s"}, resumes ${cancelFigures.pause.resumeLabels[pauseMonths - 1]}`} onKeyDown={handlePauseKey}>
                            <span className={styles.figureNum}>{pauseMonths}</span>
                            <span className={styles.figureUnit}>month{pauseMonths === 1 ? "" : "s"}</span>
                          </div>
                          <div className={styles.monthControls}>
                            <Button type="button" variant="secondary" size="sm" aria-label="One month shorter" aria-disabled={pauseMonths === 1} disabled={pauseMonths === 1} onClick={() => changePause(-1)}>
                              <Minus size={14} strokeWidth={1.75} aria-hidden="true" />
                            </Button>
                            <Button type="button" variant="secondary" size="sm" aria-label="One month longer" aria-disabled={pauseMonths === cancelFigures.pause.maxMonths} disabled={pauseMonths === cancelFigures.pause.maxMonths} onClick={() => changePause(1)}>
                              <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                            </Button>
                          </div>
                        </div>
                      ) : chosenReason.offer === "downgrade" ? (
                        <div className={styles.figureRow}>
                          <p className={styles.figure}>
                            <span className={styles.figureNum}>
                              <AnimatedCounter value={cancelFigures.downgrade.price} prefix="$" />
                            </span>
                            <span className={styles.figureUnit}>a month</span>
                          </p>
                          <Badge tone="neutral" size="sm">
                            {cancelFigures.downgrade.plan}
                          </Badge>
                        </div>
                      ) : (
                        <div className={styles.figureRow}>
                          <p className={styles.figure}>
                            <MessageSquare size={28} strokeWidth={1.5} aria-hidden="true" />
                            <span className={styles.figureUnit}>A note goes straight to the team</span>
                          </p>
                        </div>
                      )}

                      <div className={styles.person}>
                        <Avatar name={person.name} size="sm" />
                        <div>
                          <p className={styles.personName}>
                            {person.name} <span>· {person.role}</span>
                          </p>
                          <p className={styles.quote}>“{person.quote}”</p>
                        </div>
                      </div>

                      {chosenReason.offer === "pause" ? (
                        <ul className={styles.facts}>
                          <li><Check size={14} strokeWidth={2} aria-hidden="true" /><span>Billing stops while paused. Resume any time.</span></li>
                          <li><Check size={14} strokeWidth={2} aria-hidden="true" /><span>Files, seats and settings are kept as they are.</span></li>
                          <li><CalendarDays size={14} strokeWidth={1.75} aria-hidden="true" /><span>Your plan would resume on {cancelFigures.pause.resumeLabels[pauseMonths - 1]}.</span></li>
                        </ul>
                      ) : chosenReason.offer === "downgrade" ? (
                        <ul className={styles.facts}>
                          {cancelFigures.downgrade.facts.map((fact) => (
                            <li key={fact}><Check size={14} strokeWidth={2} aria-hidden="true" /><span>{fact}</span></li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </div>

                  <div className={styles.actions}>
                    <Button type="button" variant="ghost" size="md" className={styles.back} onClick={() => goTo("reason")}>
                      <ArrowLeft size={15} strokeWidth={1.75} aria-hidden="true" />
                      Back
                    </Button>
                    <div className={styles.actionsEnd}>
                      <Button type="button" variant="secondary" size="md" onClick={() => goTo("confirm")}>
                        Continue cancelling
                      </Button>
                      <Button type="button" size="md" onClick={acceptOffer}>
                        {chosenReason.offer === "discount"
                          ? "Claim 30% off"
                          : chosenReason.offer === "pause"
                            ? `Pause for ${pauseMonths} month${pauseMonths === 1 ? "" : "s"}`
                            : chosenReason.offer === "downgrade"
                              ? "Switch to Starter"
                              : "Send feedback"}
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div key="confirm" className={styles.view} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={slide}>
                  <header className={styles.head}>
                    <h2 ref={headingRef} className={styles.title} tabIndex={-1}>
                      Confirm cancellation
                    </h2>
                    <p className={styles.lead}>
                      The Team plan ends on Oct 14. You can export your data until Nov 14, and nothing is deleted before then.
                    </p>
                  </header>

                  <ul className={styles.impacts}>
                    {cancelImpacts.map((impact, index) => (
                      <li key={impact.title} className={styles.impact} data-danger={index === 0 || undefined}>
                        {index === 0 ? <CircleHelp size={15} strokeWidth={1.75} aria-hidden="true" /> : <ShieldCheck size={15} strokeWidth={1.75} aria-hidden="true" />}
                        <div>
                          <p className={styles.impactTitle}>{impact.title}</p>
                          <p className={styles.impactDetail}>{impact.detail}</p>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <h3 className={styles.subhead}>What happens next</h3>
                  <ol className={styles.timeline}>
                    {cancelTimeline.map((event) => (
                      <li key={event.date} className={styles.event} data-done={event.done || undefined}>
                        <span className={styles.eventDate}>{event.date}</span>
                        <span className={styles.eventDot} aria-hidden="true">{event.done ? <Check size={10} strokeWidth={2.5} /> : null}</span>
                        <span>
                          <span className={styles.eventTitle}>{event.title}</span>
                          <span className={styles.eventDetail}>{event.detail}</span>
                        </span>
                      </li>
                    ))}
                  </ol>

                  <div className={styles.noteSlot}>
                    <Textarea
                      label="Anything else we should know?"
                      description="Optional. This goes to the team, not your account."
                      rows={2}
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                    />
                  </div>

                  <div className={styles.actions}>
                    <Button type="button" variant="ghost" size="md" className={styles.back} onClick={() => goTo("offer")}>
                      <ArrowLeft size={15} strokeWidth={1.75} aria-hidden="true" />
                      Back
                    </Button>
                    <div className={styles.actionsEnd}>
                      <Button type="button" variant="secondary" size="md" onClick={() => goTo("offer")}>
                        Back to offer
                      </Button>
                      <HoldToConfirm
                        label="Hold to cancel subscription"
                        confirmedLabel="Subscription cancelled"
                        duration={1400}
                        tone="danger"
                        onHoldChange={(active) => {
                          setHolding(active);
                          if (active) setStatus("Keep holding to cancel.");
                        }}
                        onConfirm={cancelSubscription}
                      />
                    </div>
                  </div>
                  <p className={styles.hint}>{holding ? "Keep holding…" : "Press and hold for 1.4 seconds."}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <p className={styles.srOnly} role="status" aria-live="polite">
          {status}
        </p>
      </div>
    </section>
  );
}
