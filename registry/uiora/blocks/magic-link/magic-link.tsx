"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import { ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./magic-link.module.css";

export type MagicLinkProvider = "google" | "github";
export type MagicLinkMailApp = "gmail" | "outlook";

export interface MagicLinkProps {
  /** Your product's name, used in the title and the card's accessible name. */
  appName?: string;
  /** The address the link comes from, shown on the inbox step. */
  sender?: string;
  /** Prefills the email field. */
  defaultEmail?: string;
  /** Label above the email field. */
  emailLabel?: string;
  /** Social sign in buttons, in order. Pass [] to hide them. */
  providers?: MagicLinkProvider[];
  /** Inbox shortcuts on the Check your inbox step. Pass [] to hide them. */
  mailApps?: MagicLinkMailApp[];
  /** Seconds before the link can be sent again. */
  resendAfter?: number;
  /** How long the link stays valid, in minutes. Display only. */
  expiresInMinutes?: number;
  /** Sends the magic link. Throw to show an error state. */
  onSendLink?: (email: string, signal: AbortSignal) => Promise<void> | void;
  /** Starts a social sign in. Throw to show an inline error. */
  onProviderSignIn?: (provider: MagicLinkProvider, signal: AbortSignal) => Promise<void> | void;
  /** Handles the inbox shortcuts. */
  onOpenMail?: (app: MagicLinkMailApp, email: string) => void;
  /** Extra validation after the format check. Return an error message to show. */
  validateEmail?: (email: string) => string | null | undefined;
  termsHref?: string;
  privacyHref?: string;
  className?: string;
}

type Step = "email" | "sent";
type Message = { tone: "error" | "hint" | "info" | "suggestion"; text: string; fix?: string } | null;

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

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

function GmailMark() {
  return (
    <svg className={styles.appMark} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#EA4335" d="M3.5 6.5v11h3.2v-7l5.3 4 5.3-4v7h3.2v-11c0-1.1-1.2-1.8-2.1-1.2L12 9.5 5.6 5.3c-.9-.6-2.1.1-2.1 1.2z" />
      <path fill="#FBBC05" d="M3.5 6.5l3.2 2.4V6.9L4.6 5.3c-1-.7-2.1 0-2.1 1.2z" />
      <path fill="#34A853" d="M17.3 8.9l3.2-2.4c0-1.2-1.1-1.9-2.1-1.2l-2.1 1.6z" />
      <path fill="#4285F4" d="M6.7 8.9v8.6H3.5v-11z" opacity=".0" />
    </svg>
  );
}

function OutlookMark() {
  return (
    <svg className={styles.appMark} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="5" width="13" height="14" rx="2" fill="#0F6CBD" />
      <path d="M15 8h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-6z" fill="#28A8EA" />
      <ellipse cx="8.5" cy="12" rx="3.2" ry="3.8" fill="var(--surface)" />
      <ellipse cx="8.5" cy="12" rx="1.6" ry="2.2" fill="#0F6CBD" />
    </svg>
  );
}

function Envelope({ reduce }: { reduce: boolean }) {
  const flap: Transition = reduce ? { duration: 0 } : { duration: motionTokens.duration.considered, ease: [...motionTokens.ease.enter] };
  return (
    <svg className={styles.envelope} viewBox="0 0 76 62" fill="none" aria-hidden="true">
      <motion.rect x="4" y="10" width="68" height="48" rx="5" className={styles.envBack} initial={reduce ? false : { y: 4, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }} />
      <motion.path d="M4 16l34 24 34-24" className={styles.envFlapOpen} initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: motionTokens.duration.considered, ease: [...motionTokens.ease.inOut] }} />
      <motion.rect x="18" y="22" width="40" height="30" rx="3" className={styles.envLetter} initial={reduce ? false : { y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...flap, delay: reduce ? 0 : 0.12 }} />
      <motion.path d="M24 32h28M24 38h20" className={styles.envLine} initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: motionTokens.duration.standard, delay: reduce ? 0 : 0.18 }} />
      <motion.path d="M4 58V16l34 24 34-24v42" className={styles.envPocket} initial={reduce ? false : { y: 14 }} animate={{ y: 0 }} transition={flap} />
      <motion.path d="M4 58V16l34 24 34-24v42" className={styles.envStroke} />
      <motion.circle cx="66" cy="52" r="9" className={styles.envBadge} initial={reduce ? false : { scale: 0 }} animate={{ scale: 1 }} transition={{ ...motionTokens.spring.snappy, delay: reduce ? 0 : 0.4 }} />
      <motion.path d="M62 52l3 3 5-6" className={styles.envCheck} initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: motionTokens.duration.standard, delay: reduce ? 0 : 0.5 }} />
    </svg>
  );
}

export function MagicLink({
  appName = "Uiora",
  sender = "login@uiora.app",
  defaultEmail = "",
  emailLabel = "Work email",
  providers = ["google", "github"],
  mailApps = ["gmail", "outlook"],
  resendAfter = 30,
  expiresInMinutes = 15,
  onSendLink,
  onProviderSignIn,
  onOpenMail,
  validateEmail,
  termsHref = "#",
  privacyHref = "#",
  className,
}: MagicLinkProps) {
  const reduce = !!useReducedMotion();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState(defaultEmail);
  const [message, setMessage] = useState<Message>(null);
  const [busy, setBusy] = useState<null | "send" | MagicLinkProvider>(null);
  const [status, setStatus] = useState("");
  const [resendIn, setResendIn] = useState(resendAfter);
  const [sentTo, setSentTo] = useState(defaultEmail);
  const [sentCount, setSentCount] = useState(0);
  const emailRef = useRef<HTMLInputElement>(null);
  const sentRef = useRef<HTMLHeadingElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (step !== "sent" || resendIn <= 0) return;
    const timer = window.setTimeout(() => setResendIn((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [step, resendIn]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  async function send(target: string, isResend = false) {
    if (busy) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy("send");
    setStatus(isResend ? "Resending the link" : "Sending the link");
    try {
      await Promise.all([
        onSendLink?.(target, controller.signal),
        new Promise((resolve) => window.setTimeout(resolve, onSendLink ? 0 : 650)),
      ]);
      if (controller.signal.aborted) return;
      setBusy(null);
      if (!onSendLink) setStatus("Simulated, nothing was sent");
      else setStatus(isResend ? "Link sent again" : "Link sent");
      setSentTo(target);
      setSentCount((count) => count + 1);
      setResendIn(resendAfter);
      setMessage(null);
      if (step !== "sent") {
        setStep("sent");
        window.setTimeout(() => sentRef.current?.focus(), 120);
      }
    } catch {
      if (controller.signal.aborted) return;
      setBusy(null);
      setMessage({ tone: "error", text: isResend ? "We couldn't resend the link. Try again." : "We couldn't send the link. Try again." });
      setStatus("Send failed");
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const value = email.trim();
    if (!isEmail(value)) {
      setMessage({ tone: "error", text: value ? "Enter a full address, like name@example.com." : "Enter your work email." });
      emailRef.current?.focus();
      return;
    }
    const custom = validateEmail?.(value);
    if (custom) {
      setMessage({ tone: "error", text: custom });
      emailRef.current?.focus();
      return;
    }
    const suggestion = suggestionFor(value);
    if (suggestion) {
      setMessage({ tone: "suggestion", text: `Did you mean ${suggestion}?`, fix: suggestion });
      return;
    }
    void send(value);
  }

  function applyFix(fix: string) {
    setEmail(fix);
    setMessage(null);
    emailRef.current?.focus();
  }

  async function providerSignIn(provider: MagicLinkProvider) {
    if (busy) return;
    const controller = new AbortController();
    setBusy(provider);
    setStatus(`Opening ${provider === "google" ? "Google" : "GitHub"}`);
    try {
      await onProviderSignIn?.(provider, controller.signal);
      if (!onProviderSignIn) {
        await new Promise((resolve) => window.setTimeout(resolve, 800));
        setStatus("Simulated, nothing was sent");
      }
    } catch {
      setMessage({ tone: "error", text: `We couldn't continue with ${provider === "google" ? "Google" : "GitHub"}. Try again.` });
      setStatus("Provider sign in failed");
    } finally {
      setBusy(null);
    }
  }

  function openMail(app: MagicLinkMailApp) {
    setStatus("Opening your inbox");
    if (onOpenMail) {
      onOpenMail(app, sentTo);
      return;
    }
    if (app === "gmail") {
      window.open(`https://mail.google.com/mail/u/0/#search/from%3A${encodeURIComponent(sender)}`, "_blank", "noopener,noreferrer");
    } else {
      const personal = /@(gmail|yahoo|outlook|hotmail|live|icloud)\./i.test(sentTo);
      window.open(personal ? "https://outlook.live.com" : "https://outlook.office.com", "_blank", "noopener,noreferrer");
    }
  }

  function openLegal(name: "terms" | "privacy") {
    const href = name === "terms" ? termsHref : privacyHref;
    if (href && href !== "#") {
      window.location.href = href;
      return;
    }
    setStatus(name === "terms" ? "Terms open in your app" : "Privacy policy opens in your app");
  }

  function editEmail() {
    abortRef.current?.abort();
    setStep("email");
    setMessage(null);
    setStatus("Edit your email");
    window.setTimeout(() => {
      emailRef.current?.focus();
      emailRef.current?.select();
    }, 80);
  }

  function resend() {
    if (resendIn > 0 || busy) return;
    void send(sentTo, true);
  }

  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")}>
      <section className={styles.card} aria-label={`Sign in to ${appName}`}>
        <div className={styles.stack}>
          <div className={styles.view} data-step="email" inert={step !== "email" ? true : undefined} aria-hidden={step !== "email" ? true : undefined}>
            <div className={styles.body}>
              <header className={styles.header}>
                <h2 className={styles.title}>Sign in to {appName}</h2>
                <p className={styles.subtitle}>Welcome back. No password needed.</p>
              </header>
              {providers.length ? (
                <div className={`${styles.pair}${providers.length === 1 ? ` ${styles.single}` : ""}`}>
                  {providers.map((provider) => (
                    <button key={provider} type="button" className={styles.providerButton} aria-label={`Continue with ${provider === "google" ? "Google" : "GitHub"}`} onClick={() => void providerSignIn(provider)}>
                      {busy === provider ? <Loader2 className={styles.spinner} size={16} aria-hidden="true" /> : provider === "google" ? <GoogleMark /> : <GitHubMark />}
                      {provider === "google" ? "Google" : "GitHub"}
                    </button>
                  ))}
                </div>
              ) : null}
              {providers.length ? <div className={styles.divider}>or</div> : null}
              <form className={styles.form} onSubmit={submit} noValidate>
                <label className={styles.label} htmlFor="magic-link-email">
                  {emailLabel}
                </label>
                <input
                  ref={emailRef}
                  id="magic-link-email"
                  className={styles.input}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="you@company.com"
                  value={email}
                  readOnly={busy === "send"}
                  aria-invalid={message?.tone === "error" ? true : undefined}
                  aria-describedby={message ? "magic-link-message" : undefined}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (message?.tone === "error") setMessage(null);
                  }}
                />
                <div className={styles.message} id="magic-link-message" role={message?.tone === "error" ? "alert" : undefined}>
                  <AnimatePresence initial={false} mode="popLayout">
                    {message ? (
                      <motion.div key={`${message.tone}:${message.text}`} className={`${styles.messageRow} ${styles[message.tone]}`} initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, transition: { duration: motionTokens.duration.fast } }} transition={{ duration: reduce ? 0 : motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }}>
                        {message.tone === "suggestion" ? (
                          <span className={styles.suggestion}>
                            Did you mean{" "}
                            <button type="button" className={styles.fix} onClick={() => message.fix && applyFix(message.fix)}>
                              {message.fix}
                            </button>
                            ?
                          </span>
                        ) : message.tone === "error" ? (
                          <>
                            <Mail className={styles.messageIcon} aria-hidden="true" />
                            <span className={styles.messageText}>{message.text}</span>
                          </>
                        ) : message.tone === "info" ? (
                          <>
                            <CheckCircle2 className={styles.messageIcon} aria-hidden="true" />
                            <span className={styles.messageText}>{message.text}</span>
                          </>
                        ) : (
                          <span className={styles.messageText}>{message.text}</span>
                        )}
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
                <button className={styles.primary} type="submit" aria-busy={busy === "send" || undefined} aria-disabled={busy === "send" || undefined}>
                  {busy === "send" ? <Loader2 className={styles.spinner} size={16} aria-hidden="true" /> : null}
                  Send magic link
                </button>
              </form>
            </div>
            <footer className={styles.footer}>
              <p className={styles.terms}>
                By continuing, you agree to the{" "}
                <a
                  href={termsHref}
                  onClick={(event) => {
                    if (!termsHref || termsHref === "#") {
                      event.preventDefault();
                      openLegal("terms");
                    }
                  }}
                >
                  Terms
                </a>{" "}
                and{" "}
                <a
                  href={privacyHref}
                  onClick={(event) => {
                    if (!privacyHref || privacyHref === "#") {
                      event.preventDefault();
                      openLegal("privacy");
                    }
                  }}
                >
                  Privacy Policy
                </a>
                .
              </p>
            </footer>
          </div>

          <div className={styles.view} data-step="sent" inert={step !== "sent" ? true : undefined} aria-hidden={step !== "sent" ? true : undefined}>
            <div className={`${styles.body} ${styles.sentBody}`}>
              <Envelope key={sentCount} reduce={reduce} />
              <header className={styles.header}>
                <h2 className={styles.title} ref={sentRef} tabIndex={-1}>
                  Check your inbox
                </h2>
                <p className={styles.subtitle}>We sent a sign in link to</p>
                <p className={styles.email}>{sentTo}</p>
                <p className={styles.meta}>From {sender} · expires in {expiresInMinutes} minutes</p>
              </header>
              {mailApps.length ? (
                <div className={styles.apps}>
                  <div className={`${styles.pair}${mailApps.length === 1 ? ` ${styles.single}` : ""}`}>
                    {mailApps.map((app) => (
                      <button key={app} type="button" className={styles.providerButton} onClick={() => openMail(app)}>
                        {app === "gmail" ? <GmailMark /> : <OutlookMark />}
                        Open {app === "gmail" ? "Gmail" : "Outlook"}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
            <footer className={`${styles.footer} ${styles.sentFooter}`}>
              <button type="button" className={styles.textButton} onClick={editEmail}>
                <ArrowLeft className={styles.textIcon} aria-hidden="true" />
                Use a different email
              </button>
              <div className={styles.resend}>
                <span className={`${styles.resendLabel} ${styles.ghost}`} aria-hidden="true">
                  Resend in 0:00
                </span>
                <button type="button" className={`${styles.resendLabel} ${resendIn > 0 ? styles.waiting : ""}`} aria-disabled={resendIn > 0 || undefined} onClick={resend}>
                  {resendIn > 0 ? (
                    <>
                      Resend in <span className={styles.count}>{Math.floor(resendIn / 60)}:{String(resendIn % 60).padStart(2, "0")}</span>
                    </>
                  ) : (
                    "Resend link"
                  )}
                </button>
              </div>
            </footer>
          </div>
        </div>
        <p className={styles.srOnly} role="status" aria-live="polite">
          {status}
        </p>
      </section>
    </div>
  );
}
