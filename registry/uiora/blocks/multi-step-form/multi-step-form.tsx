"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, type Variants } from "motion/react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./multi-step-form.module.css";

export interface FormStep {
  id: string;
  title: string;
  description?: string;
  content: ReactNode;
}

export interface MultiStepFormProps {
  /** Steps in order. Renders nothing when empty. */
  steps: FormStep[];
  /** Called when the last step is submitted. */
  onComplete?: () => void;
  /** Submit label on every step except the last. */
  nextLabel?: string;
  /** Submit label on the last step. */
  completeLabel?: string;
  /** Zero-based starting step, clamped to the range. */
  initialStep?: number;
  className?: string;
}

type StepCustom = { direction: number; reduce: boolean };

const stepMotion: Variants = {
  enter: ({ direction, reduce }: StepCustom) =>
    reduce ? { opacity: 0 } : { opacity: 0, x: direction * 20, filter: `blur(${motionTokens.blur.soft}px)` },
  center: ({ reduce }: StepCustom) => ({
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
    transition: reduce
      ? { duration: motionTokens.duration.instant }
      : {
          x: motionTokens.spring.smooth,
          opacity: { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter], delay: 0.04 },
          filter: { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] },
        },
  }),
  exit: ({ direction, reduce }: StepCustom) =>
    reduce
      ? { opacity: 0, transition: { duration: 0 } }
      : { opacity: 0, x: direction * -16, filter: `blur(${motionTokens.blur.soft}px)`, transition: { duration: motionTokens.duration.exit, ease: [...motionTokens.ease.standard] } },
};

function useShellHeight(reduce: boolean) {
  const track = useRef<HTMLDivElement>(null);
  const height = useMotionValue<number | "auto">("auto");
  const measured = useRef(0);
  const gliding = useRef(false);
  const glide = useCallback(
    (to: number) => {
      gliding.current = true;
      animate(height, to, {
        ...motionTokens.spring.smooth,
        onComplete: () => {
          gliding.current = false;
          height.jump("auto");
        },
      });
    },
    [height],
  );
  useEffect(() => {
    const node = track.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      measured.current = entry?.borderBoxSize?.[0]?.blockSize ?? node.offsetHeight;
      if (gliding.current) glide(measured.current);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [glide]);
  useLayoutEffect(() => {
    const current = height.get();
    const from = typeof current === "number" ? current : measured.current;
    const to = track.current?.offsetHeight ?? 0;
    if (reduce || !from || !to) {
      gliding.current = false;
      height.jump("auto");
      return;
    }
    if (current === "auto") height.jump(from);
    glide(to);
  }, [height, reduce, glide]);
  return { track, height };
}

export function MultiStepForm({
  steps,
  onComplete,
  nextLabel = "Continue",
  completeLabel = "Finish",
  initialStep = 0,
  className,
}: MultiStepFormProps) {
  if (steps.length === 0) return null;
  return (
    <MultiStepFormInner
      steps={steps}
      onComplete={onComplete}
      nextLabel={nextLabel}
      completeLabel={completeLabel}
      initialStep={initialStep}
      className={className}
    />
  );
}

function MultiStepFormInner({
  steps,
  onComplete,
  nextLabel,
  completeLabel,
  initialStep,
  className,
}: Required<Pick<MultiStepFormProps, "steps" | "nextLabel" | "completeLabel" | "initialStep">> & Pick<MultiStepFormProps, "onComplete" | "className">) {
  const reduce = !!useReducedMotion();
  const [step, setStep] = useState(Math.min(Math.max(initialStep, 0), steps.length - 1));
  const [direction, setDirection] = useState(1);
  const [done, setDone] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLLegendElement>(null);
  const successRef = useRef<HTMLHeadingElement>(null);
  const { track, height } = useShellHeight(reduce);
  const current = steps[step] ?? { id: "empty", title: "", content: null };
  const last = step === steps.length - 1;

  useEffect(() => {
    if (done) successRef.current?.focus();
  }, [done]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!formRef.current?.reportValidity()) return;
    if (!last) {
      setDirection(1);
      setStep((value) => value + 1);
      return;
    }
    setDone(true);
    onComplete?.();
  }

  function back() {
    if (step === 0) return;
    setDirection(-1);
    setStep((value) => value - 1);
    window.setTimeout(() => headingRef.current?.focus(), 60);
  }

  const custom: StepCustom = { direction, reduce };

  return (
    <form ref={formRef} className={[styles.form, className].filter(Boolean).join(" ")} aria-label="Multi-step form" onSubmit={submit} noValidate>
      <nav className={styles.progress} aria-label={`Progress: step ${done ? steps.length : step + 1} of ${steps.length}`}>
        <ol className={styles.progressList}>
          {steps.map((item, index) => {
            const complete = done || index < step;
            const currentStep = !done && index === step;
            return (
              <li key={item.id} className={[styles.progressItem, currentStep ? styles.current : "", complete ? styles.complete : ""].filter(Boolean).join(" ")} aria-current={currentStep ? "step" : undefined}>
                <span className={styles.progressMarker} aria-hidden="true">
                  <span className={styles.markerGlyph}>
                    {complete ? <Check size={11} strokeWidth={2.25} /> : index + 1}
                  </span>
                </span>
                <span className={styles.progressLabel} data-label={item.title}>
                  {item.title}
                </span>
              </li>
            );
          })}
        </ol>
        <span className={styles.progressCount} aria-hidden="true">
          Step {done ? steps.length : step + 1} of {steps.length}
        </span>
      </nav>

      <span className={styles.srOnly} role="status" aria-live="polite">
        {done ? "All steps complete" : `Step ${step + 1} of ${steps.length}`}
      </span>

      <div className={styles.viewport}>
        <motion.div className={styles.track} style={{ height }}>
          <div ref={track}>
            <AnimatePresence mode="popLayout" initial={false} custom={custom}>
              {done ? (
                <motion.div key="success" className={styles.success} custom={custom} variants={stepMotion} initial="enter" animate="center" exit="exit" role="status">
                  <span className={styles.successIcon} aria-hidden="true">
                    <Check size={22} strokeWidth={2} />
                  </span>
                  <h2 ref={successRef} tabIndex={-1}>
                    All set
                  </h2>
                  <p className={styles.successNote}>Your response has been saved.</p>
                </motion.div>
              ) : (
                <motion.div key={current.id} className={styles.step} custom={custom} variants={stepMotion} initial="enter" animate="center" exit="exit">
                  <fieldset className={styles.fieldset}>
                    <legend ref={headingRef} tabIndex={-1}>
                      {current.title}
                    </legend>
                    {current.description ? <p className={styles.description}>{current.description}</p> : null}
                    <div className={styles.content}>{current.content}</div>
                  </fieldset>
                  <div className={styles.actions}>
                    <button type="button" className={styles.back} onClick={back} disabled={step === 0}>
                      <ArrowLeft size={14} aria-hidden="true" />
                      Back
                    </button>
                    <button type="submit" className={styles.next}>
                      <span className={styles.morph}>
                        <span className={styles.morphBox}>
                          <AnimatePresence mode="popLayout" initial={false}>
                            <motion.span key={last ? completeLabel : nextLabel} initial={reduce ? { opacity: 0 } : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, y: -5, transition: { duration: motionTokens.duration.fast } }} transition={{ duration: reduce ? 0 : motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }}>
                              {last ? completeLabel : nextLabel}
                            </motion.span>
                          </AnimatePresence>
                        </span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
      {done ? <p className={styles.completeNote}>Project setup complete</p> : null}
    </form>
  );
}
