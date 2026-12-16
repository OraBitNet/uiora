"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, type Variants } from "motion/react";
import { Check, ChevronDown, Eye, EyeOff, Loader2 } from "lucide-react";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./login-split.module.css";

export interface LoginSplitAccount {
  name: string;
  email: string;
  photo?: string;
}

export type LoginSplitMethod = "Password" | "Google" | "Apple" | "GitHub";

export interface LoginSplitProps {
  /** Fill the viewport when the screen is used as a page. */
  fullScreen?: boolean;
  /** Called once the simulated sign in finishes. */
  onSignIn?: (account: LoginSplitAccount, method: LoginSplitMethod) => void;
  /** The password the simulated account accepts. */
  demoPassword?: string;
  /** Real destinations for the small links. Without them each link announces a simulated action. */
  links?: Partial<Record<"signUp" | "terms" | "privacy", string>>;
  /** Background photo for the right column. */
  photoSrc?: string;
  className?: string;
}

type Step = "email" | "password" | "done";
type Provider = "Google" | "Apple" | "GitHub";
type StepCustom = { direction: number; reduce: boolean };

const accounts: LoginSplitAccount[] = [
  { name: "Maya Chen", email: "maya@northwind.studio", photo: "/media/people/emma-collins.svg" },
  { name: "Emma Collins", email: "emma@northwind.studio", photo: "/media/people/emma-collins.svg" },
  { name: "Marcus Johnson", email: "marcus@northwind.studio", photo: "/media/people/marcus-johnson.svg" },
  { name: "Ava Mitchell", email: "ava@northwind.studio", photo: "/media/people/ava-mitchell.svg" },
];
const providers: Provider[] = ["Google", "Apple", "GitHub"];
const providerMarks: Record<Provider, string> = {
  Google:
    "M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z",
  Apple:
    "M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701",
  GitHub:
    "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
};

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

const stepMotion: Variants = {
  enter: ({ direction, reduce }: StepCustom) =>
    reduce ? { opacity: 0 } : { opacity: 0, y: direction * 14, filter: `blur(${motionTokens.blur.soft}px)` },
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
      : { opacity: 0, y: direction * -10, filter: `blur(${motionTokens.blur.soft}px)`, transition: { duration: motionTokens.duration.exit, ease: [...motionTokens.ease.standard] } },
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

function Avatar({ account }: { account: LoginSplitAccount }) {
  const initials = account.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  return (
    <span className={styles.avatar} role="img" aria-label={account.name}>
      {account.photo ? <img src={account.photo} alt="" loading="lazy" decoding="async" /> : <span aria-hidden="true">{initials}</span>}
    </span>
  );
}

export function LoginSplit({
  fullScreen = false,
  onSignIn,
  demoPassword = "uiora-demo",
  links,
  photoSrc = "/media/photos/terracotta-waves.jpg",
  className,
}: LoginSplitProps) {
  const reduce = !!useReducedMotion();
  const [step, setStep] = useState<Step>("email");
  const [direction, setDirection] = useState(1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState<null | "email" | "password" | Provider>(null);
  const [account, setAccount] = useState<LoginSplitAccount>(accounts[0] ?? { name: "Maya Chen", email: "maya@northwind.studio" });
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [method, setMethod] = useState<LoginSplitMethod>("Password");
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  const { track, height } = useStepHeight(step, reduce);
  const emailError = attempted && !isEmail(email) ? (email.trim() ? "Enter a full address, like name@example.com." : "Enter your email address.") : "";
  const custom: StepCustom = { direction, reduce };

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(window.clearTimeout);
  }, []);

  function later(run: () => void, ms: number) {
    timers.current.push(window.setTimeout(run, ms));
  }
  function go(next: Step, towards: number) {
    setDirection(towards);
    setStep(next);
  }
  function complete(next: LoginSplitAccount, how: LoginSplitMethod) {
    setBusy(null);
    setAccount(next);
    setMethod(how);
    setError("");
    go("done", 1);
    setStatus(`Signed in with ${how === "Password" ? "your password" : how}`);
    onSignIn?.(next, how);
  }
  function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setAttempted(true);
    if (!isEmail(email)) {
      emailRef.current?.focus();
      return;
    }
    setBusy("email");
    setStatus("Checking your account");
    later(() => {
      setBusy(null);
      const known = accounts.find((person) => person.email.toLowerCase() === email.trim().toLowerCase());
      setAccount(known ?? { name: (email.split("@")[0] ?? "").split(/[._+-]+/).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" "), email: email.trim() });
      setPassword("");
      setError("");
      go("password", 1);
      setStatus(`Enter the password for ${email.trim()}`);
      later(() => passwordRef.current?.focus(), 80);
    }, 700);
  }
  function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!password) {
      setError("Enter your password.");
      passwordRef.current?.focus();
      return;
    }
    setBusy("password");
    setStatus("Signing in");
    later(() => {
      if (password === demoPassword) {
        complete(account, "Password");
        return;
      }
      setBusy(null);
      setPassword("");
      setError("That password didn't match. Try again.");
      setStatus("Password didn't match");
      passwordRef.current?.focus();
    }, 650);
  }
  function signInWith(provider: Provider) {
    if (busy) return;
    setBusy(provider);
    setStatus(`Opening ${provider}`);
    later(() => complete(accounts[1] ?? { name: "Emma Collins", email: "emma@northwind.studio" }, provider), 800);
  }
  function backToEmail() {
    setAttempted(false);
    setPassword("");
    setError("");
    go("email", -1);
    setStatus("Edit your email");
  }
  function linkAction(name: "signUp" | "terms" | "privacy") {
    const href = links?.[name];
    if (href) {
      window.location.href = href;
      return;
    }
    setStatus(`${name === "signUp" ? "Sign up" : name === "terms" ? "Terms" : "Privacy"} opens in your app`);
  }

  return (
    <section className={[styles.root, fullScreen ? styles.fullScreen : "", className].filter(Boolean).join(" ")} data-full-screen={fullScreen ? "" : undefined} aria-label="Sign in to Uiora">
      <div className={styles.layout}>
        <div className={styles.formSide}>
          <header className={styles.topBar}>
            <span className={styles.brand}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M4 17a8 8 0 0 1 16 0" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />
                <circle cx="12" cy="17" r="2.25" fill="currentColor" />
              </svg>
              Uiora
            </span>
            <p className={styles.signUp}>
              No account?{" "}
              <button type="button" className={styles.textLink} onClick={() => linkAction("signUp")}>
                Sign up
              </button>
            </p>
          </header>
          <div className={styles.main}>
            <motion.div className={styles.viewport} style={{ height }}>
              <div ref={track} className={styles.track}>
                <AnimatePresence mode="popLayout" initial={false} custom={custom}>
                  {step === "email" ? (
                    <motion.div key="email" className={styles.step} custom={custom} variants={stepMotion} initial="enter" animate="center" exit="exit">
                      <div className={styles.heading}>
                        <h2>Welcome back</h2>
                        <p>Sign in to Uiora with your work email.</p>
                      </div>
                      <form className={styles.form} onSubmit={submitEmail} noValidate>
                        <div className={styles.fieldGroup}>
                          <label className={styles.label} htmlFor="login-split-email">
                            Email
                          </label>
                          <input
                            ref={emailRef}
                            id="login-split-email"
                            className={styles.input}
                            type="email"
                            inputMode="email"
                            autoComplete="username"
                            autoCapitalize="none"
                            spellCheck={false}
                            placeholder="name@example.com"
                            value={email}
                            readOnly={busy === "email"}
                            aria-invalid={emailError ? true : undefined}
                            aria-describedby={emailError ? "login-split-email-error" : undefined}
                            onChange={(event) => setEmail(event.target.value)}
                          />
                          {emailError ? (
                            <p className={styles.error} role="alert" id="login-split-email-error">
                              {emailError}
                            </p>
                          ) : null}
                        </div>
                        <button className={styles.primary} type="submit" aria-busy={busy === "email" || undefined}>
                          {busy === "email" ? <Loader2 className={styles.spinner} size={16} aria-hidden="true" /> : null}
                          Continue
                        </button>
                      </form>
                      <div className={styles.divider}>or</div>
                      <div className={styles.providers} role="group" aria-label="Single sign-on">
                        {providers.map((provider) => (
                          <button key={provider} type="button" className={styles.providerButton} aria-label={`Continue with ${provider}`} onClick={() => signInWith(provider)}>
                            <ProviderMark provider={provider} />
                            {provider}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  ) : null}
                  {step === "password" ? (
                    <motion.div key="password" className={styles.step} custom={custom} variants={stepMotion} initial="enter" animate="center" exit="exit">
                      <div className={styles.heading}>
                        <h2>Enter your password</h2>
                      </div>
                      <button type="button" className={styles.chip} onClick={backToEmail} aria-label={`Change email, currently ${account.email}`}>
                        <Avatar account={account} />
                        <span className={styles.chipEmail}>{account.email}</span>
                        <ChevronDown size={14} aria-hidden="true" />
                      </button>
                      <form className={styles.form} onSubmit={submitPassword} noValidate>
                        <div className={styles.fieldGroup}>
                          <div className={styles.labelRow}>
                            <label className={styles.label} htmlFor="login-split-password">
                              Password
                            </label>
                            <button type="button" className={styles.forgot} onClick={() => setStatus("Password reset opens in your app")}>
                              Forgot password?
                            </button>
                          </div>
                          <div className={styles.passwordShell}>
                            <input
                              ref={passwordRef}
                              id="login-split-password"
                              className={styles.input}
                              type={revealed ? "text" : "password"}
                              autoComplete="current-password"
                              value={password}
                              readOnly={busy === "password"}
                              aria-invalid={error ? true : undefined}
                              aria-describedby={error ? "login-split-password-error" : undefined}
                              onChange={(event) => setPassword(event.target.value)}
                            />
                            <button type="button" className={styles.reveal} onClick={() => setRevealed((current) => !current)} aria-label={revealed ? "Hide password" : "Show password"} aria-pressed={revealed}>
                              {revealed ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                            </button>
                          </div>
                          {error ? (
                            <p className={styles.error} role="alert" id="login-split-password-error">
                              {error}
                            </p>
                          ) : (
                            <p className={styles.hint}>For this demo, the password is {demoPassword}.</p>
                          )}
                        </div>
                        <button className={styles.primary} type="submit" aria-busy={busy === "password" || undefined}>
                          {busy === "password" ? <Loader2 className={styles.spinner} size={16} aria-hidden="true" /> : null}
                          Sign in
                        </button>
                      </form>
                    </motion.div>
                  ) : null}
                  {step === "done" ? (
                    <motion.div key="done" className={styles.step} custom={{ ...custom, direction: 1 }} variants={stepMotion} initial="enter" animate="center" exit="exit">
                      <span className={styles.doneMark} aria-hidden="true">
                        <Check size={22} strokeWidth={2} />
                      </span>
                      <div className={styles.heading}>
                        <h2>Welcome back, {account.name.split(" ")[0]}</h2>
                        <p>{account.email}</p>
                      </div>
                      <dl className={styles.details}>
                        <div>
                          <dt>Signed in with</dt>
                          <dd>{method}</dd>
                        </div>
                        <div>
                          <dt>This browser</dt>
                          <dd>Remembered for 30 days</dd>
                        </div>
                      </dl>
                      <button type="button" className={styles.secondary} onClick={backToEmail}>
                        Sign out
                      </button>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>
          <footer className={styles.footer}>
            <p className={styles.srOnly} role="status" aria-live="polite">
              {status}
            </p>
            <span className={styles.status} aria-hidden="true">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={status} initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, transition: { duration: motionTokens.duration.fast } }}>
                  {status}
                </motion.span>
              </AnimatePresence>
            </span>
            <nav className={styles.footerLinks} aria-label="Legal">
              <button type="button" className={styles.textLink} onClick={() => linkAction("terms")}>
                Terms
              </button>
              <button type="button" className={styles.textLink} onClick={() => linkAction("privacy")}>
                Privacy
              </button>
            </nav>
          </footer>
        </div>
        <div className={styles.photoSide} aria-hidden="true">
          <img className={styles.photo} alt="" src={photoSrc} loading="lazy" decoding="async" onError={(event) => { event.currentTarget.style.display = "none"; }} />
        </div>
      </div>
    </section>
  );
}
