"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Check,
  ChevronRight,
  Circle,
  Code2,
  Compass,
  FolderPlus,
  Landmark,
  Map as MapIcon,
  Megaphone,
  PenTool,
  Upload,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import { Button } from "../../button/button";
import { Kbd } from "../../kbd/kbd";
import { TextShimmer } from "../../text-shimmer/text-shimmer";
import { motionTokens } from "../../lib/motion-tokens";
import {
  onboardingSurveyGenericSteps,
  onboardingSurveySampleQuestions,
  type OnboardingSurveyIcon,
  type OnboardingSurveyQuestion,
} from "./onboarding-survey.data";
import styles from "./onboarding-survey.module.css";

export interface OnboardingSurveyProps {
  /** One question per step: id, title, description, label, and two to four options. */
  questions?: OnboardingSurveyQuestion[];
  /** Answers to start from, keyed by question id. Start over resets to these. */
  defaultAnswers?: Record<string, string>;
  /** Checklist labels for the personalization step. Defaults to steps derived from the sample answers. */
  setupSteps?: string[] | ((answers: Record<string, string>) => string[]);
  /** Your real setup work, started when the last question is answered. The signal aborts when the person goes back or the card unmounts. */
  personalize?: (answers: Record<string, string>, signal: AbortSignal) => Promise<void>;
  /** Fires on every pick. value is undefined when a question is skipped. */
  onAnswer?: (questionId: string, value: string | undefined, answers: Record<string, string>) => void;
  /** Runs when the finish button is pressed; the button shows a spinner while a returned promise is pending. */
  onComplete?: (answers: Record<string, string>) => void | Promise<void>;
  /** Plays a sample run and loops. Stops for good on the first pointer or key press and never runs with reduced motion. */
  autoPlay?: boolean;
  /** Title of the final step. */
  doneTitle?: string;
  /** Line under the final title. */
  doneDescription?: string;
  /** Label of the finish button. */
  finishLabel?: string;
  /** Accessible name of the card. */
  "aria-label"?: string;
  /** Extra class on the card. */
  className?: string;
}

type CheckState = "pending" | "active" | "done" | "error";

const iconMap: Record<OnboardingSurveyIcon, ReactNode> = {
  code: <Code2 size={16} strokeWidth={1.75} />,
  pen: <PenTool size={16} strokeWidth={1.75} />,
  map: <MapIcon size={16} strokeWidth={1.75} />,
  megaphone: <Megaphone size={16} strokeWidth={1.75} />,
  user: <User size={16} strokeWidth={1.75} />,
  users: <Users size={16} strokeWidth={1.75} />,
  building: <Building2 size={16} strokeWidth={1.75} />,
  landmark: <Landmark size={16} strokeWidth={1.75} />,
  folder: <FolderPlus size={16} strokeWidth={1.75} />,
  "user-plus": <UserPlus size={16} strokeWidth={1.75} />,
  upload: <Upload size={16} strokeWidth={1.75} />,
  compass: <Compass size={16} strokeWidth={1.75} />,
};

const enterEase = [...motionTokens.ease.enter] as [number, number, number, number];

function defaultStepsFor(answers: Record<string, string>) {
  if (answers.role === "engineering") return ["Creating your first view", "Wiring up your code workflow", "Preparing your workspace"];
  if (answers.role === "design") return ["Setting up a review view", "Adding your design files", "Preparing your workspace"];
  if (answers.role === "product") return ["Building your roadmap view", "Saving your planning defaults", "Preparing your workspace"];
  if (answers.role === "marketing") return ["Setting up a launch view", "Saving your campaign defaults", "Preparing your workspace"];
  return onboardingSurveyGenericSteps;
}

function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export function OnboardingSurvey({
  questions = onboardingSurveySampleQuestions,
  defaultAnswers = {},
  setupSteps,
  personalize,
  onAnswer,
  onComplete,
  autoPlay,
  doneTitle = "You're all set",
  doneDescription = "Your workspace is ready. Change any answer below.",
  finishLabel = "Open workspace",
  "aria-label": ariaLabel = "Onboarding survey",
  className,
}: OnboardingSurveyProps) {
  const baseId = useId();
  const reduceMotion = useReducedMotion() ?? false;
  const [stage, setStage] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>(defaultAnswers);
  const [checkStates, setCheckStates] = useState<CheckState[]>([]);
  const [setupError, setSetupError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [lastKey, setLastKey] = useState("");
  const [status, setStatus] = useState("");
  const [finishing, setFinishing] = useState(false);
  const [interacted, setInteracted] = useState(false);
  const [inView, setInView] = useState(true);
  const rootRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const optionRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const personalizeController = useRef<AbortController | null>(null);
  const autoPlayEnabled = (autoPlay ?? questions === onboardingSurveySampleQuestions) && !reduceMotion;
  const question = stage < questions.length ? questions[stage] : null;
  const setupStage = stage === questions.length;
  const doneStage = stage === questions.length + 1;
  const progress = Math.min(100, ((stage + 1) / (questions.length + 1)) * 100);
  const steps = useMemo(() => {
    if (typeof setupSteps === "function") return setupSteps(answers);
    if (setupSteps?.length) return setupSteps;
    return defaultStepsFor(answers);
  }, [answers, setupSteps]);

  useEffect(() => {
    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]) setInView(entries[0].isIntersecting);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!autoPlayEnabled || interacted || !inView || doneStage) return;
    const timer = setTimeout(() => {
      if (question) {
        const current = answers[question.id];
        if (!current) {
          const first = question.options[0];
          if (first) pickAnswer(question, first.value, false);
        } else {
          advance(false);
        }
      }
    }, question ? (answers[question.id] ? 620 : 850) : 0);
    return () => clearTimeout(timer);
  }, [answers, autoPlayEnabled, doneStage, inView, interacted, question, stage]);

  useEffect(() => {
    if (!doneStage || !autoPlayEnabled || interacted) return;
    const timer = setTimeout(() => {
      setStage(0);
      setAnswers(defaultAnswers);
      setSetupError("");
    }, 2800);
    return () => clearTimeout(timer);
  }, [autoPlayEnabled, defaultAnswers, doneStage, interacted]);

  useEffect(() => {
    if (stage !== questions.length) return;
    let cancelled = false;
    const run = attempt;
    setSetupError("");
    setCheckStates(steps.map((_, index) => (index === 0 ? "active" : "pending")));
    setStatus("Setting up your workspace.");
    const timerIds: Array<ReturnType<typeof setTimeout>> = [];

    async function runChecklist() {
      for (let index = 0; index < steps.length - 1; index += 1) {
        await delay(520);
        if (cancelled || run !== attempt) return;
        setCheckStates((current) => current.map((state, at) => (at === index ? "done" : at === index + 1 ? "active" : state)));
      }
      const last = steps.length - 1;
      if (last < 0) return;
      setCheckStates((current) => current.map((state, index) => (index === last ? "active" : state)));
      if (personalize) {
        const controller = new AbortController();
        personalizeController.current = controller;
        try {
          await personalize(answers, controller.signal);
          if (cancelled || controller.signal.aborted) return;
          setCheckStates((current) => current.map((state, index) => (index === last ? "done" : state)));
          setStatus("Personalization complete.");
        } catch (error) {
          if (cancelled || controller.signal.aborted) return;
          const message = error instanceof Error && error.message ? error.message : "Couldn't finish setting up your workspace.";
          setCheckStates((current) => current.map((state, index) => (index === last ? "error" : state)));
          setSetupError(message);
          setStatus(message);
          return;
        }
      } else {
        await delay(900);
        if (cancelled || run !== attempt) return;
        setCheckStates((current) => current.map((state, index) => (index === last ? "done" : state)));
      }
      const doneTimer = setTimeout(() => {
        if (cancelled || run !== attempt) return;
        setStatus("Everything is ready.");
        setStage(questions.length + 1);
        requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
      }, 620);
      timerIds.push(doneTimer);
    }

    void runChecklist();
    return () => {
      cancelled = true;
      for (const timer of timerIds) clearTimeout(timer);
      personalizeController.current?.abort();
    };
  }, [answers, attempt, personalize, questions.length, stage, steps]);

  useEffect(() => {
    if (!question) return;
    const id = requestAnimationFrame(() => {
      const selected = answers[question.id];
      const target = selected ? optionRefs.current[`${question.id}:${selected}`] : optionRefs.current[`${question.id}:${question.options[0]?.value}`];
      if (document.activeElement === document.body || rootRef.current?.contains(document.activeElement) === false) {
        target?.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(id);
  }, [answers, question]);

  function stopAuto() {
    setInteracted(true);
  }

  function pickAnswer(targetQuestion: OnboardingSurveyQuestion, value: string, user = true) {
    if (user) stopAuto();
    const next = { ...answers, [targetQuestion.id]: value };
    setAnswers(next);
    setLastKey(String(targetQuestion.options.findIndex((option) => option.value === value) + 1));
    setStatus(`${targetQuestion.options.find((option) => option.value === value)?.label ?? ""} selected.`);
    onAnswer?.(targetQuestion.id, value, next);
    window.setTimeout(() => setLastKey(""), 240);
  }

  function advance(user = true) {
    if (user) stopAuto();
    if (stage >= questions.length) return;
    if (!question) return;
    if (!answers[question.id]) return;
    const nextStage = stage + 1;
    setStage(nextStage);
    if (nextStage < questions.length) setStatus(`Question ${nextStage + 1} of ${questions.length}.`);
    else setStatus("Setting things up.");
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
  }

  function skip() {
    stopAuto();
    if (!question) return;
    const next = { ...answers };
    delete next[question.id];
    setAnswers(next);
    onAnswer?.(question.id, undefined, next);
    const nextStage = stage + 1;
    setStage(nextStage);
    setStatus(nextStage < questions.length ? `Question skipped. Question ${nextStage + 1} of ${questions.length}.` : "Question skipped. Setting things up.");
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
  }

  function goBack() {
    stopAuto();
    if (stage === 0) return;
    const nextStage = Math.min(questions.length, stage - 1);
    setStage(nextStage);
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
  }

  function goToQuestion(index: number) {
    stopAuto();
    setStage(index);
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
  }

  function handleOptionKey(event: KeyboardEvent<HTMLButtonElement>, optionIndex: number) {
    if (!question) return;
    let next = optionIndex;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (optionIndex + 1) % question.options.length;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (optionIndex - 1 + question.options.length) % question.options.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = question.options.length - 1;
    else if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      const option = question.options[optionIndex];
      if (option) pickAnswer(question, option.value);
      return;
    } else return;
    event.preventDefault();
    const option = question.options[next];
    if (!option) return;
    pickAnswer(question, option.value);
    optionRefs.current[`${question.id}:${option.value}`]?.focus();
  }

  function handleRootKey(event: KeyboardEvent<HTMLElement>) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (question) {
      const number = Number(event.key);
      if (Number.isInteger(number) && number >= 1 && number <= question.options.length) {
        event.preventDefault();
        const option = question.options[number - 1];
        if (option) {
          pickAnswer(question, option.value);
          optionRefs.current[`${question.id}:${option.value}`]?.focus();
        }
        return;
      }
      if (event.key === "Enter" && answers[question.id]) {
        event.preventDefault();
        advance();
      }
    } else if (doneStage && event.key === "Enter" && !finishing) {
      event.preventDefault();
      void finish();
    }
  }

  async function finish() {
    if (finishing) return;
    stopAuto();
    setFinishing(true);
    try {
      if (onComplete) await onComplete(answers);
      else await delay(650);
      setStatus(onComplete ? "Workspace opened." : "Simulated, nothing was saved.");
    } finally {
      setFinishing(false);
    }
  }

  function retrySetup() {
    setAttempt((current) => current + 1);
    setStatus("Trying setup again.");
  }

  const titleId = `${baseId}-title`;

  return (
    <section
      ref={rootRef}
      className={[styles.root, className].filter(Boolean).join(" ")}
      aria-label={ariaLabel}
      onPointerDown={stopAuto}
      onKeyDownCapture={stopAuto}
      onKeyDown={handleRootKey}
    >
      <div className={styles.progress} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
        <motion.div className={styles.progressFill} initial={false} animate={{ scaleX: progress / 100 }} transition={reduceMotion ? { duration: 0 } : motionTokens.spring.smooth} />
      </div>
      <div className={styles.meta}>
        <span className={styles.metaText}>
          {question ? `Question ${stage + 1} of ${questions.length}` : setupStage ? "Personalizing" : "Ready"}
        </span>
        <button
          type="button"
          className={`${styles.skip} ${question && stage < questions.length - 1 ? "" : styles.hidden}`}
          onClick={skip}
          aria-hidden={question && stage < questions.length - 1 ? undefined : true}
          tabIndex={question && stage < questions.length - 1 ? 0 : -1}
        >
          Skip
        </button>
      </div>

      <motion.div className={styles.stageClip} layout transition={reduceMotion ? { duration: 0 } : motionTokens.spring.smooth}>
        <AnimatePresence mode="wait" initial={false}>
          {question ? (
            <motion.div
              key={`question-${question.id}`}
              className={styles.step}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={reduceMotion ? { duration: motionTokens.duration.instant } : { duration: motionTokens.duration.standard, ease: enterEase }}
            >
              <header className={styles.head}>
                <h2 ref={headingRef} id={titleId} className={styles.title} tabIndex={-1}>{question.title}</h2>
                {question.description ? <p className={styles.description}>{question.description}</p> : null}
              </header>
              <div className={styles.options} role="radiogroup" aria-labelledby={titleId}>
                {question.options.map((option, index) => {
                  const selected = answers[question.id] === option.value;
                  return (
                    <button
                      key={option.value}
                      ref={(node) => {
                        optionRefs.current[`${question.id}:${option.value}`] = node;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-keyshortcuts={String(index + 1)}
                      tabIndex={selected ? 0 : answers[question.id] ? -1 : index === 0 ? 0 : -1}
                      className={styles.option}
                      onClick={() => pickAnswer(question, option.value)}
                      onKeyDown={(event) => handleOptionKey(event, index)}
                    >
                      <span className={styles.optionIcon}>{option.icon ? iconMap[option.icon] : null}</span>
                      <span className={styles.optionKey}>
                        <AnimatePresence initial={false} mode="wait">
                          {selected ? (
                            <motion.span key="check" className={styles.check} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={reduceMotion ? { duration: 0 } : motionTokens.spring.snappy}>
                              <Check size={11} strokeWidth={2.5} aria-hidden="true" />
                            </motion.span>
                          ) : (
                            <motion.span key="key" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: motionTokens.duration.instant }}>
                              <Kbd size="sm" pressed={lastKey === String(index + 1)}>{String(index + 1)}</Kbd>
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </span>
                      <span className={styles.optionLabel}>{option.label}</span>
                      {option.description ? <span className={styles.optionDescription}>{option.description}</span> : null}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          ) : setupStage ? (
            <motion.div key="setup" className={styles.step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: motionTokens.duration.standard }}>
              <header className={styles.head}>
                <h2 ref={headingRef} className={styles.title} tabIndex={-1}>Setting things up</h2>
                <p className={styles.description}>A few small steps to make your workspace fit the way you work.</p>
              </header>
              <ul className={styles.list}>
                {steps.map((label, index) => {
                  const state = checkStates[index] ?? "pending";
                  return (
                    <li key={`${label}-${index}`} className={styles.row} data-state={state}>
                      <span className={styles.stepIcon}>
                        {state === "active" ? <span className={styles.spinner} aria-hidden="true" /> : state === "done" ? <Check size={14} strokeWidth={2.25} aria-hidden="true" /> : state === "error" ? <AlertCircle size={14} strokeWidth={2} aria-hidden="true" /> : <Circle size={14} strokeWidth={1.5} aria-hidden="true" />}
                      </span>
                      <span className={styles.rowLabel}>{state === "active" ? <TextShimmer active>{label}</TextShimmer> : label}</span>
                      {state === "error" ? (
                        <button type="button" className={styles.retry} onClick={retrySetup}>Try again</button>
                      ) : (
                        <span className={styles.rowStatus}>{state === "done" ? "Done" : ""}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
              {setupError ? <p className={styles.setupError} role="alert">{setupError}</p> : null}
            </motion.div>
          ) : (
            <motion.div key="done" className={styles.step} initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 2 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={reduceMotion ? { duration: motionTokens.duration.instant } : { duration: motionTokens.duration.standard, ease: enterEase }}>
              <header className={styles.head}>
                <h2 ref={headingRef} className={styles.title} tabIndex={-1}>
                  <span className={styles.doneMark}><Check size={16} strokeWidth={2.25} aria-hidden="true" /></span>
                  {doneTitle}
                </h2>
                <p className={styles.description}>{doneDescription}</p>
              </header>
              <ul className={styles.list}>
                {questions.map((item, index) => {
                  const value = answers[item.id];
                  const option = item.options.find((entry) => entry.value === value);
                  return (
                    <li key={item.id}>
                      <button type="button" className={styles.summary} onClick={() => goToQuestion(index)}>
                        <span className={styles.summaryName}>{item.label ?? item.title}</span>
                        <span className={`${styles.summaryValue} ${value ? "" : styles.skipped}`}>
                          {option?.icon ? <span className={styles.summaryIcon}>{iconMap[option.icon]}</span> : null}
                          <span className={styles.summaryText}>{option?.label ?? "Skipped"}</span>
                        </span>
                        <ChevronRight className={styles.chevron} size={15} strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <footer className={styles.footer}>
        <Button type="button" variant="ghost" size="md" className={`${styles.back} ${stage === 0 || doneStage ? styles.hidden : ""}`} onClick={goBack} aria-hidden={stage === 0 || doneStage ? true : undefined} tabIndex={stage === 0 || doneStage ? -1 : 0}>
          <ArrowLeft size={15} strokeWidth={1.75} aria-hidden="true" />
          Back
        </Button>
        {doneStage ? (
          <Button type="button" size="md" className={`${styles.cta} ${styles.ctaDone}`} onClick={finish} disabled={finishing}>
            {finishing ? "Opening…" : finishLabel}
            <Kbd size="sm" className={styles.enter}><span aria-hidden="true">↵</span></Kbd>
          </Button>
        ) : question ? (
          <Button type="button" size="md" className={styles.cta} onClick={() => advance()} disabled={!answers[question.id]}>
            Continue
            <Kbd size="sm" className={styles.enter}><span aria-hidden="true">↵</span></Kbd>
          </Button>
        ) : (
          <span className={styles.ctaPlaceholder} aria-hidden="true" />
        )}
      </footer>
      <p className={styles.srOnly} role="status" aria-live="polite">{status}</p>
    </section>
  );
}
