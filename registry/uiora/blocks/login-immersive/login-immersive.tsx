"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, type MotionStyle, type Transition, type Variants } from "motion/react";import { Mail } from "lucide-react";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./login-immersive.module.css";

export type LoginImmersiveMethod = "Magic link" | "Google" | "Apple" | "GitHub";

export interface LoginImmersiveProps {
  /** Fill the viewport with square corners when the block is the whole page. */
  fullScreen?: boolean;
  /** Called once the simulated sign in succeeds. */
  onSignIn?: (email: string, method: LoginImmersiveMethod) => void;
  /** Seconds before another link can be sent. */
  resendSeconds?: number;
  /** Terms link. Without it the preview explains where the link would go. */
  termsHref?: string;
  /** Privacy link. Without it the preview explains where the link would go. */
  privacyHref?: string;
  /** How long the link stays valid, in minutes. Display only. */
  expiresInMinutes?: number;
  /** Background photo for the screen. */
  photoSrc?: string;
  className?: string;
}

type Step = "email" | "sent";
type Provider = "Google" | "Apple" | "GitHub";
type StepCustom = { direction: number; reduce: boolean };

const providers: Provider[] = ["Google", "Apple", "GitHub"];
const providerMarks: Record<Provider, string> = {
  Google:
    "M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z",
  Apple:
    "M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701",
  GitHub:
    "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
};
const domainFixes: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmail.co": "gmail.com",
  "hotmial.com": "hotmail.com",
  "outlok.com": "outlook.com",
  "outlook.co": "outlook.com",
  "iclod.com": "icloud.com",
  "icoud.com": "icloud.com",
  "yaho.com": "yahoo.com",
};
const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

function suggestionFor(value: string) {
  const [local, domain, extra] = value.trim().toLowerCase().split("@");
  return local && domain && extra === undefined && domainFixes[domain] ? `${local}@${domainFixes[domain]}` : "";
}

const stepMotion: Variants = {
  enter: ({ direction, reduce }: StepCustom) =>
    reduce ? { opacity: 0 } : { opacity: 0, y: direction * 12, filter: `blur(${motionTokens.blur.soft}px)` },
  center: ({ reduce }: StepCustom) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: reduce
      ? { duration: motionTokens.duration.instant }
      : {
          y: motionTokens.spring.smooth,
          opacity: { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter], delay: 0.04 },
          filter: { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] },
        },
  }),
  exit: ({ direction, reduce }: StepCustom) =>
    reduce
      ? { opacity: 0, transition: { duration: 0 } }
      : { opacity: 0, y: direction * -8, filter: `blur(${motionTokens.blur.soft}px)`, transition: { duration: motionTokens.duration.exit, ease: [...motionTokens.ease.standard] } },
};

function GoogleLogo() {
  return (
    <svg className={styles.providerMark} width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function ProviderMark({ provider }: { provider: Provider }) {
  return provider === "Google" ? (
    <GoogleLogo />
  ) : (
    <svg className={styles.providerMark} width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={providerMarks[provider]} />
    </svg>
  );
}

function RollingTime({ seconds, reduce }: { seconds: number; reduce: boolean }) {
  const [shown, setShown] = useState({ seconds, direction: 1 });
  if (shown.seconds !== seconds) setShown({ seconds, direction: seconds < shown.seconds ? 1 : -1 });
  const text = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const transition: Transition = reduce
    ? { duration: 0 }
    : { y: motionTokens.spring.snappy, opacity: { duration: motionTokens.duration.fast } };
  return (
    <span className={styles.time}>
      {text.split("").map((character, index) => (
        <span key={index} className={styles.timeColumn}>
          <AnimatePresence initial={false} mode="popLayout" custom={shown.direction}>
            <motion.span
              key={character}
              custom={shown.direction}
              initial={{ opacity: 0, y: `${-0.7 * shown.direction}em` }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: `${0.7 * shown.direction}em` }}
              transition={transition}
            >
              {character}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

function Envelope({ reduce }: { reduce: boolean }) {
  return (
    <svg className={styles.envelope} viewBox="0 0 96 80" fill="none" aria-hidden="true">
      <motion.path d="M8 22h80v50H8z" className={styles.paper} initial={reduce ? false : { y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }} />
      <motion.path d="M8 72V22l40 28 40-28v50" className={styles.ink} initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: motionTokens.duration.considered, ease: [...motionTokens.ease.inOut] }} />
      <motion.path d="M8 22l40 28 40-28" className={styles.flap} initial={reduce ? false : { rotateX: 180 }} animate={{ rotateX: 0 }} transition={{ duration: motionTokens.duration.considered, ease: [...motionTokens.ease.enter] }} style={{ transformOrigin: "48px 22px" }} />
      <motion.circle cx="78" cy="68" r="9" className={styles.badge} initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ ...motionTokens.spring.snappy, delay: reduce ? 0 : 0.35 }} />
      <motion.path d="M74 68l3 3 6-7" className={styles.check} initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter], delay: reduce ? 0 : 0.45 }} />
    </svg>
  );
}

function useStepHeight(step: Step, reduce: boolean) {
  const track = useRef<HTMLDivElement>(null);
  const height = useMotionValue<number | "auto">("auto");
  const measured = useRef(0);
  const gliding = useRef(false);
  const lastStep = useRef(step);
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
      measured.current = entry.borderBoxSize?.[0]?.blockSize ?? node.offsetHeight;
      if (gliding.current) glide(measured.current);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [glide]);
  useLayoutEffect(() => {
    if (lastStep.current === step) return;
    lastStep.current = step;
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
  }, [step, reduce, height, glide]);
  return { track, height };
}

export function LoginImmersive({
  fullScreen = false,
  onSignIn,
  resendSeconds = 30,
  termsHref,
  privacyHref,
  expiresInMinutes = 15,
  photoSrc = "/media/photos/sea-at-dusk.jpg",
  className,
}: LoginImmersiveProps) {
  const reduce = !!useReducedMotion();
  const [step, setStep] = useState<Step>("email");
  const [direction, setDirection] = useState(1);
  const [email, setEmail] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState<null | "email" | Provider>(null);
  const [status, setStatus] = useState("");
  const [resendIn, setResendIn] = useState(resendSeconds);
  const emailRef = useRef<HTMLInputElement>(null);
  const sentRef = useRef<HTMLHeadingElement>(null);
  const timers = useRef<number[]>([]);
  const { track, height } = useStepHeight(step, reduce);
  const emailError = attempted && !isEmail(email) ? (email.trim() ? "Enter a full address, like name@example.com." : "Enter your email address.") : "";
  const suggestion = attempted ? suggestionFor(email) : "";
  const custom: StepCustom = { direction, reduce };

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(window.clearTimeout);
  }, []);
  useEffect(() => {
    if (step !== "sent" || resendIn <= 0) return;
    const timer = window.setTimeout(() => setResendIn((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [step, resendIn]);

  function later(run: () => void, ms: number) {
    timers.current.push(window.setTimeout(run, ms));
  }
  function send() {
    if (busy) return;
    setBusy("email");
    setStatus("Sending your link");
    later(() => {
      setBusy(null);
      setDirection(1);
      setStep("sent");
      setResendIn(resendSeconds);
      setStatus("Link sent");
      later(() => sentRef.current?.focus(), 120);
    }, 750);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttempted(true);
    if (!isEmail(email)) {
      emailRef.current?.focus();
      return;
    }
    send();
  }
  function applySuggestion() {
    setEmail(suggestion);
    setStatus(`Email changed to ${suggestion}`);
    emailRef.current?.focus();
  }
  function edit() {
    if (busy) return;
    setAttempted(false);
    setDirection(-1);
    setStep("email");
    setStatus("Edit your email");
    later(() => emailRef.current?.focus(), 80);
  }
  function resend() {
    if (busy || resendIn > 0) return;
    setResendIn(resendSeconds);
    setStatus("New link sent");
  }
  function providerSignIn(provider: Provider) {
    if (busy) return;
    setBusy(provider);
    setStatus(`Opening ${provider}`);
    later(() => {
      setBusy(null);
      setStatus(`Signed in with ${provider}`);
      onSignIn?.(email || "maya@northwind.studio", provider);
    }, 850);
  }
  function legal(name: "terms" | "privacy") {
    const href = name === "terms" ? termsHref : privacyHref;
    if (href) {
      window.location.href = href;
      return;
    }
    setStatus(`${name === "terms" ? "Terms" : "Privacy"} opens in your app`);
  }

  return (
    <section className={[styles.screen, fullScreen ? styles.fullScreen : "", className].filter(Boolean).join(" ")} aria-label="Sign in to Uiora">
      <div className={styles.photo}>
        <img src={photoSrc} alt="" loading="eager" decoding="async" onError={(event) => { event.currentTarget.style.display = "none"; }} />
      </div>
      <div className={styles.scrim} aria-hidden="true" />
      <header className={styles.topBar}>
        <span className={styles.brand}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 17a8 8 0 0 1 16 0" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />
            <circle cx="12" cy="17" r="2.25" fill="currentColor" />
          </svg>
          Uiora
        </span>
        <button type="button" className={styles.switch} onClick={() => setStatus("Sign up opens in your app")}>
          <span className={styles.switchLabel}>
            No account? <span className={styles.switchAction}>Sign up</span>
          </span>
        </button>
      </header>
      <div className={styles.stage}>
        <div className={styles.card}>
          <motion.div className={styles.viewport} style={{ height } as MotionStyle}>
            <div ref={track} className={styles.track}>
              <AnimatePresence mode="popLayout" initial={false} custom={custom}>
                {step === "email" ? (
                  <motion.div key="email" className={styles.step} custom={custom} variants={stepMotion} initial="enter" animate="center" exit="exit">
                    <div className={styles.heading}>
                      <h2>Sign in to Uiora</h2>
                      <p>We will email you a link that signs you in. No password needed.</p>
                    </div>
                    <form className={styles.form} onSubmit={submit} noValidate>
                      <div className={styles.fieldGroup}>
                        <label className={styles.label} htmlFor="login-immersive-email">
                          Email
                        </label>
                        <input
                          ref={emailRef}
                          id="login-immersive-email"
                          className={styles.input}
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          autoCapitalize="none"
                          spellCheck={false}
                          placeholder="name@example.com"
                          value={email}
                          readOnly={busy === "email"}
                          aria-invalid={emailError ? true : undefined}
                          aria-describedby={emailError ? "login-immersive-email-error" : undefined}
                          onChange={(event) => setEmail(event.target.value)}
                        />
                        {emailError ? (
                          <p className={styles.error} role="alert" id="login-immersive-email-error">
                            {emailError}
                          </p>
                        ) : null}
                        <AnimatePresence initial={false}>
                          {suggestion ? (
                            <motion.div key="suggestion" className={styles.suggestion} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={reduce ? { duration: 0 } : { height: motionTokens.spring.smooth, opacity: { duration: motionTokens.duration.fast } }}>
                              <p>
                                Did you mean{" "}
                                <button type="button" className={styles.textButton} onClick={applySuggestion} aria-label={`Use ${suggestion}`}>
                                  {suggestion}
                                </button>
                                ?
                              </p>
                            </motion.div>
                          ) : null}
                        </AnimatePresence>
                      </div>
                      <button className={styles.primary} type="submit" aria-busy={busy === "email" || undefined}>
                        {busy === "email" ? <span className={styles.spinner} aria-hidden="true" /> : null}
                        Email me a link
                      </button>
                    </form>
                    <div className={styles.divider}>or</div>
                    <div className={styles.sso} role="group" aria-label="Single sign-on">
                      {providers.map((provider) => (
                        <button key={provider} type="button" className={styles.ssoButton} aria-label={`Continue with ${provider}`} onClick={() => providerSignIn(provider)}>
                          <ProviderMark provider={provider} />
                          {provider}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="sent" className={styles.step} custom={custom} variants={stepMotion} initial="enter" animate="center" exit="exit">
                    <Envelope reduce={reduce} />
                    <div className={styles.heading}>
                      <h2 ref={sentRef} tabIndex={-1}>
                        Check your inbox
                      </h2>
                      <p>
                        The link signs you in on this browser. It expires in {expiresInMinutes} minutes.
                      </p>
                    </div>
                    <div className={styles.address}>
                      <Mail size={16} aria-hidden="true" />
                      <span className={styles.addressText}>{email.trim()}</span>
                      <button type="button" className={styles.textButton} onClick={edit}>
                        Edit
                      </button>
                    </div>
                    <button type="button" className={styles.primary} onClick={() => setStatus("Opening your mail app")}>
                      Open mail app
                    </button>
                    <div className={styles.resendRow}>
                      Didn't get it?{" "}
                      <button type="button" className={styles.resend} aria-disabled={resendIn > 0 || undefined} aria-label={resendIn > 0 ? `Resend link, available in ${resendIn} seconds` : "Resend link"} onClick={resend}>
                        {resendIn > 0 ? (
                          <span className={styles.resendLabel}>
                            Resend in <RollingTime seconds={resendIn} reduce={reduce} />
                          </span>
                        ) : (
                          "Resend link"
                        )}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </div>
      <footer className={styles.footer}>
        <p className={styles.srOnly} role="status" aria-live="polite">
          {status}
        </p>
        <p className={styles.note} aria-hidden="true">
          <span className={styles.noteSlot}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={status} initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, transition: { duration: motionTokens.duration.fast } }}>
                {status}
              </motion.span>
            </AnimatePresence>
          </span>
        </p>
        <nav className={styles.legal} aria-label="Legal">
          <button type="button" className={styles.legalLink} onClick={() => legal("terms")}>
            Terms
          </button>
          <button type="button" className={styles.legalLink} onClick={() => legal("privacy")}>
            Privacy
          </button>
        </nav>
      </footer>
    </section>
  );
}
