"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./onboarding-illustration.module.css";

export interface OnboardingIllustrationProps {
  /** Called when Get started is pressed on the final step. */
  onDone?: () => void;
  /** Called when Skip is pressed. */
  onSkip?: () => void;
  className?: string;
}

const steps = [
  {
    title: "Create your first workspace",
    description: "Each project gets one home. Start with Q3 vendor contracts and add files whenever you're ready.",
    label: "An open, empty folder with a plus sign above it",
    action: "Next",
  },
  {
    title: "Bring in the files you already have",
    description: "Drop PDFs, docs, and spreadsheets onto the workspace. Uiora files them by type and keeps every version.",
    label: "A folder with paper files and a note floating above it",
    action: "Next",
  },
  {
    title: "Review together in one copy",
    description: "Invite Maya and Theo to the same draft. Comments stay pinned to the exact line they're about.",
    label: "Three people around a shared document",
    action: "Next",
  },
  {
    title: "You're ready to go",
    description: "Q3 vendor contracts has 4 files and 2 teammates. You can change any of this later in settings.",
    label: "A ribbon badge with a check mark",
    action: "Get started",
  },
] as const;

function FolderScene() {
  return (
    <g>
      <rect x="-22" y="-11" width="44" height="22" rx="7" className={styles.shade} transform="translate(120 62)" />
      <rect x="-68" y="-44" width="136" height="88" rx="12" className={styles.shade} transform="translate(160 108)" />
      <path d="M120 86h80v44a10 10 0 0 1-10 10h-60a10 10 0 0 1-10-10z" className={styles.paper} />
      <path d="M160 30v24M148 42h24" className={`${styles.stroke} ${styles.accent}`} />
      <path d="M112 148h96" className={styles.stroke} />
    </g>
  );
}

function FilesScene() {
  return (
    <g>
      <path d="M92 92h136v50a10 10 0 0 1-10 10H102a10 10 0 0 1-10-10z" className={styles.shade} />
      <rect x="-24" y="-34" width="48" height="62" rx="5" className={styles.paper} transform="translate(118 92) rotate(-12)" />
      <rect x="-24" y="-34" width="48" height="62" rx="5" className={styles.paper} transform="translate(154 88)" />
      <rect x="-24" y="-34" width="48" height="62" rx="5" className={styles.paper} transform="translate(190 92) rotate(9)" />
      <rect x="-24" y="-30" width="52" height="64" rx="6" className={styles.paper} transform="translate(238 60) rotate(16)" />
      <path d="M224 54c-10-8-22-10-30-2" className={`${styles.stroke} ${styles.trail}`} />
      <path d="M132 100h40M132 110h28" className={styles.stroke} />
    </g>
  );
}

function TeamScene() {
  return (
    <g>
      <circle cx="160" cy="62" r="14" className={styles.paper} />
      <path d="M140 102c0-11 9-20 20-20s20 9 20 20" className={styles.paper} />
      <rect x="-30" y="-52" width="60" height="82" rx="6" className={styles.paper} transform="translate(160 106)" />
      <path d="M146 92h28M146 102h20" className={styles.stroke} />
      <circle cx="100" cy="96" r="13" className={styles.paper} />
      <path d="M82 136c0-10 8-18 18-18s18 8 18 18" className={styles.paper} />
      <circle cx="220" cy="96" r="13" className={styles.paper} />
      <path d="M202 136c0-10 8-18 18-18s18 8 18 18" className={styles.paper} />
      <path d="M210 78c8-6 16-9 24-10" className={`${styles.stroke} ${styles.trail}`} />
    </g>
  );
}

function BadgeScene() {
  return (
    <g>
      <circle cx="160" cy="86" r="42" className={styles.paper} />
      <circle cx="160" cy="86" r="30" className={styles.stroke} />
      <path d="M148 86l8 8 16-18" className={`${styles.stroke} ${styles.accent} ${styles.check}`} />
      <path d="M140 122l-6 34 26-14 26 14-6-34" className={styles.paper} />
      <path d="M104 50l-10-6M216 50l10-6M160 22v-12M108 86H92M228 86h16" className={`${styles.stroke} ${styles.accent}`} />
    </g>
  );
}

export function OnboardingIllustration({ onDone, onSkip, className }: OnboardingIllustrationProps) {
  const reduce = !!useReducedMotion();
  const [step, setStep] = useState(0);
  const rootRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLHeadingElement>(null);
  const current = steps[step] ?? steps[0];
  const final = step === steps.length - 1;

  useEffect(() => {
    copyRef.current?.focus();
  }, [step]);

  function go(next: number) {
    setStep(Math.max(0, Math.min(steps.length - 1, next)));
  }

  return (
    <section
      ref={rootRef}
      className={[styles.card, className].filter(Boolean).join(" ")}
      aria-label="Uiora onboarding"
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") go(step - 1);
        if (event.key === "ArrowRight") go(step + 1);
      }}
    >
      <div className={styles.stage}>
        <button type="button" className={styles.skip} onClick={() => onSkip?.()}>
          Skip
        </button>
        <svg className={styles.art} viewBox="0 0 320 200" role="img" aria-label={current.label}>
          <AnimatePresence initial={false} mode="wait">
            <motion.g
              key={step}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 1.02, transition: { duration: motionTokens.duration.fast } }}
              transition={{ duration: reduce ? 0 : motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }}
            >
              {step === 0 ? <FolderScene /> : step === 1 ? <FilesScene /> : step === 2 ? <TeamScene /> : <BadgeScene />}
            </motion.g>
          </AnimatePresence>
        </svg>
      </div>
      <div className={styles.body}>
        <div className={styles.copy}>
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              key={step}
              className={styles.copyItem}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -4, transition: { duration: motionTokens.duration.fast } }}
              transition={{ duration: reduce ? 0 : motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }}
            >
              <h2 ref={copyRef} tabIndex={-1}>
                {current.title}
              </h2>
              <p>{current.description}</p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className={styles.footer}>
          <div className={styles.dots} role="group" aria-label="步骤">
            {steps.map((item, index) => (
              <button key={item.title} type="button" className={styles.dot} aria-label={`第 ${index + 1} 步：${item.title}`} aria-current={index === step ? "step" : undefined} onClick={() => go(index)}>
                <span className={styles.dotMark} data-state={index < step ? "complete" : index === step ? "current" : "upcoming"} />
              </button>
            ))}
          </div>
          <div className={styles.actions}>
            <button type="button" className={styles.back} aria-disabled={step === 0 || undefined} onClick={() => go(step - 1)}>
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Back</span>
            </button>
            <button type="button" className={styles.primary} onClick={() => (final ? onDone?.() : go(step + 1))}>
              <span className={styles.primaryLabel}>
                {current.action}
                {final ? null : <ArrowRight size={14} aria-hidden="true" />}
              </span>
            </button>
          </div>
        </div>
      </div>
      <p className={styles.srOnly} role="status" aria-live="polite">
        {current.title}
      </p>
    </section>
  );
}
