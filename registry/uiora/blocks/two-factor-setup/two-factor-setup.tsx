"use client";

import { useCallback, useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import { Check, Copy, Download, ShieldCheck } from "lucide-react";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./two-factor-setup.module.css";

export type TwoFactorStep = "scan" | "verify" | "backup" | "enabled";

export interface TwoFactorSetupProps {
  /** Product name written into the otpauth URI and shown in the authenticator entry. */
  issuer?: string;
  /** Account label written into the otpauth URI, usually the email. */
  account?: string;
  /** Base32 TOTP secret from your server. */
  secret?: string;
  /** One-time recovery codes from your server. */
  backupCodes?: string[];
  /** Checks the six digit code on your server. */
  verifyCode?: (code: string, signal: AbortSignal) => Promise<boolean>;
  /** Called from Turn on after the person confirms they saved the codes. */
  onEnable?: (signal: AbortSignal) => Promise<void> | void;
  onCancel?: () => void;
  onDone?: () => void;
  onStepChange?: (step: TwoFactorStep) => void;
  /** Date label for the authenticator row on the enabled state. */
  addedLabel?: string;
  className?: string;
}

const defaultSecret = "QK7MR2XD5LVNA3WE";
const defaultCodes = ["h4k7-2pmx", "9wqe-7r3d", "t2vn-8kfa", "m6xc-4jhb", "3rpz-q9vle", "ky8d-5tam", "a7fs-2xvq", "e5nh-6wc8"];
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function base32Decode(input: string) {
  const clean = input.replace(/[\s-]/g, "").toUpperCase();
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const character of clean) {
    const index = ALPHABET.indexOf(character);
    if (index === -1) continue;
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(bytes);
}

async function totp(secret: string, time = Date.now()) {
  const key = base32Decode(secret);
  if (!key.length) return "";
  const counter = Math.floor(time / 1000 / 30);
  const buffer = new ArrayBuffer(8);
  const view = new DataView(buffer);
  view.setUint32(0, Math.floor(counter / 0x100000000));
  view.setUint32(4, counter >>> 0);
  const cryptoKey = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, buffer));
  const offset = signature[signature.length - 1]! & 0x0f;
  const binary = ((signature[offset]! & 0x7f) << 24) | ((signature[offset + 1]! & 0xff) << 16) | ((signature[offset + 2]! & 0xff) << 8) | (signature[offset + 3]! & 0xff);
  return String(binary % 1_000_000).padStart(6, "0");
}

function formatCode(code: string) {
  return code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;
}

/** Deterministic QR-like matrix: three finder patterns plus a seeded data field. */
function qrModules(secret: string, size = 25) {
  const cells = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const reserved = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  function finder(x: number, y: number) {
    for (let row = 0; row < 7; row += 1) {
      for (let column = 0; column < 7; column += 1) {
        const on = row === 0 || row === 6 || column === 0 || column === 6 || (row >= 2 && row <= 4 && column >= 2 && column <= 4);
        cells[y + row]![x + column] = on;
        reserved[y + row]![x + column] = true;
      }
    }
  }
  finder(0, 0);
  finder(size - 7, 0);
  finder(0, size - 7);
  let seed = 2166136261;
  for (const character of secret) seed = (seed ^ character.charCodeAt(0)) * 16777619 >>> 0;
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      if (reserved[row]![column]) continue;
      if ((row < 8 && column < 8) || (row < 8 && column > size - 9) || (row > size - 9 && column < 8)) continue;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      cells[row]![column] = (seed >>> 29) % 2 === 0;
    }
  }
  return cells;
}

function QrCode({ value, label }: { value: string; label: string }) {
  const size = 25;
  const cells = qrModules(value, size);
  const parts: string[] = [];
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      if (cells[row]![column]) parts.push(`M${column} ${row}h1v1h-1z`);
    }
  }
  return (
    <div className={styles.qr}>
      <svg className={styles.qrSvg} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
        <path d={parts.join("")} fill="currentColor" />
      </svg>
    </div>
  );
}

function groupSecret(secret: string) {
  const clean = secret.toUpperCase().replace(/[^A-Z2-7]/g, "");
  return clean.match(/.{1,4}/g)?.join(" ") ?? clean;
}

function CodeSlots({
  value,
  onChange,
  disabled,
  invalid,
  onComplete,
  reduce,
}: {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  onComplete?: (code: string) => void;
  reduce: boolean;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  // A compact controlled value cannot represent gaps left by editing a middle slot.
  const [draft, setDraft] = useState<string[] | null>(null);
  const matches = draft && draft.length === 6 && draft.join("") === value;
  if (draft && !matches) setDraft(null);
  const digits = matches ? draft : Array.from({ length: 6 }, (_, index) => value[index] ?? "");
  const focusAt = (index: number) => refs.current[Math.max(0, Math.min(5, index))]?.focus();
  const sanitize = (text: string) => text.replace(/\D/g, "");
  useEffect(() => {
    if (!disabled) refs.current[0]?.focus();
  }, [disabled]);

  function edit(index: number, text: string) {
    const next = digits.slice();
    const chunk = text.slice(0, 6 - index);
    if (!chunk) next[index] = "";
    else next.splice(index, chunk.length, ...chunk.split(""));
    const joined = next.join("");
    setDraft(next.slice(0, joined.length).includes("") ? next : null);
    onChange(joined);
    if (chunk) focusAt(index + chunk.length);
    if (joined.length === 6 && chunk) onComplete?.(joined);
  }

  function paste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pasted = sanitize(event.clipboardData.getData("text"));
    if (pasted) edit(index, pasted);
  }

  function keyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      focusAt(index + (event.key === "ArrowLeft" ? -1 : 1));
    } else if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      const target = event.key === "Backspace" && !digits[index] && index > 0 ? index - 1 : index;
      edit(target, "");
      focusAt(target);
    } else if (event.key.length === 1) {
      event.preventDefault();
      if (sanitize(event.key)) edit(index, event.key);
    }
  }

  return (
    <div className={styles.otp} data-error={invalid ? "" : undefined}>
      {digits.map((digit, index) => (
        <div key={index} className={styles.slotGroup}>
          {index === 3 ? <span className={styles.dash} aria-hidden="true" /> : null}
          <div className={styles.slot}>
            <input
              ref={(node) => {
                refs.current[index] = node;
              }}
              className={styles.slotInput}
              value={digit}
              maxLength={1}
              inputMode="numeric"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              aria-label={`Verification code, digit ${index + 1} of 6`}
              aria-invalid={invalid ? true : undefined}
              disabled={disabled}
              onFocus={(event) => event.currentTarget.select()}
              onClick={(event) => event.currentTarget.select()}
              onChange={(event) => {
                const raw = event.currentTarget.value;
                const clean = sanitize(raw);
                if (!raw || clean) edit(index, clean);
              }}
              onPaste={(event) => paste(index, event)}
              onKeyDown={(event) => keyDown(index, event)}
            />
            <span className={styles.glyph} aria-hidden="true">
              <AnimatePresence initial={false} mode="popLayout">
                {digit ? (
                  <motion.span key={digit} className={styles.glyphInner} initial={reduce ? { opacity: 0 } : { opacity: 0, y: 2 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, y: -2, transition: { duration: motionTokens.duration.instant } }}>
                    {digit}
                  </motion.span>
                ) : value.length === index ? (
                  <span key="caret" className={styles.caret} />
                ) : null}
              </AnimatePresence>
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TwoFactorSetup({
  issuer = "Northwind",
  account = "maya@northwind.io",
  secret = defaultSecret,
  backupCodes = defaultCodes,
  verifyCode,
  onEnable,
  onCancel,
  onDone,
  onStepChange,
  addedLabel = "Added Oct 27, 2026",
  className,
}: TwoFactorSetupProps) {
  const reduce = !!useReducedMotion();
  const [step, setStep] = useState<TwoFactorStep>("scan");
  const [direction, setDirection] = useState(1);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [doneMessage, setDoneMessage] = useState("");
  const [busy, setBusy] = useState<null | "verify" | "enable">(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const copied = copyState === "copied";
  const copyRequest = useRef(0);
  const copyTimer = useRef<number | undefined>(undefined);
  const [saved, setSaved] = useState(false);
  const [liveCode, setLiveCode] = useState("");
  const [seconds, setSeconds] = useState(30);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const go = useCallback(
    (next: TwoFactorStep, towards: number) => {
      copyRequest.current += 1;
      setCopyState("idle");
      setDirection(towards);
      setStep(next);
      setError("");
      onStepChange?.(next);
      if (next !== "verify") window.setTimeout(() => titleRef.current?.focus(), 80);
    },
    [onStepChange],
  );

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      const now = Date.now();
      setSeconds(30 - (Math.floor(now / 1000) % 30));
      if (step !== "scan" && step !== "verify") return;
      const next = await totp(secret, now);
      if (alive) setLiveCode(next);
    };
    void tick();
    const timer = window.setInterval(() => void tick(), 1000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [secret, step]);

  useEffect(() => () => {
    abortRef.current?.abort();
    copyRequest.current += 1;
    window.clearTimeout(copyTimer.current);
  }, []);

  async function verify(value?: string) {
    if (busy) return;
    const candidate = value ?? code;
    if (candidate.length !== 6) {
      setError("Enter all 6 digits.");
      return;
    }
    setBusy("verify");
    setError("");
    if (verifyCode) {
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const ok = await verifyCode(candidate, controller.signal);
        if (!ok) throw new Error("mismatch");
        setBusy(null);
        setDoneMessage("Two-factor is on");
        go("backup", 1);
      } catch {
        setBusy(null);
        setCode("");
        setError("That code didn't match. Check the app and try again.");
      }
      return;
    }
    window.setTimeout(async () => {
      const expected = await totp(secret);
      setBusy(null);
      if (candidate === expected) {
        go("backup", 1);
      } else {
        setCode("");
        setError("That code didn't match. Check the app and try again.");
      }
    }, 650);
  }

  async function enable() {
    if (busy || !saved) return;
    setBusy("enable");
    setError("");
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await onEnable?.(controller.signal);
      setBusy(null);
      setDoneMessage("Two-factor is on");
      go("enabled", 1);
    } catch {
      setBusy(null);
      setError("We couldn't turn on two-factor. Try again.");
    }
  }

  async function copy(text: string) {
    const request = ++copyRequest.current;
    window.clearTimeout(copyTimer.current);
    setCopyState("idle");
    try {
      await navigator.clipboard.writeText(text);
      if (request !== copyRequest.current) return;
      setCopyState("copied");
      copyTimer.current = window.setTimeout(() => setCopyState("idle"), 1600);
    } catch {
      if (request === copyRequest.current) setCopyState("failed");
    }
  }

  function downloadCodes() {
    const blob = new Blob([`${issuer} backup codes\n\n${backupCodes.join("\n")}\n`], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${issuer.toLowerCase().replace(/\s+/g, "-")}-backup-codes.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const stepIndex = step === "scan" ? 1 : step === "verify" ? 2 : 3;
  const label = step === "enabled" ? "Enabled" : `Step ${stepIndex} of 3`;
  const swap: Transition = reduce ? { duration: 0 } : { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] };
  const panels: Record<TwoFactorStep, ReactNode> = {
    scan: (
      <div className={`${styles.panel} ${styles.stack}`}>
        <div className={styles.scan}>
          <QrCode value={`otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`} label={`QR code for ${issuer}, ${account}`} />
          <div className={styles.scanText}>
            <h3 className={styles.stepTitle}>Scan the QR code</h3>
            <p className={styles.muted}>
              Open your authenticator app and scan this code to add {issuer}.
            </p>
          </div>
          <div className={styles.works}>
            <span className={styles.worksItem}>
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M12 7v10M7 12h10" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              Google Authenticator
            </span>
            <span className={styles.worksItem}>
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="10" fill="currentColor" />
                <path d="M12 7v10" stroke="var(--surface)" strokeWidth="2" />
              </svg>
              1Password
            </span>
          </div>
          <div className={styles.keyBlock}>
            <span className={styles.meta}>Can't scan it? Enter this key</span>
            <div className={styles.keyField}>
              <span className={styles.key}>{groupSecret(secret)}</span>
              <button type="button" className={styles.iconButton} onClick={() => void copy(secret)} aria-label={copied ? "Copied" : "Copy setup key"}>
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              </button>
            </div>
          </div>
        </div>
        {copyState === "failed" ? <p className={styles.errorText} role="alert">Couldn't copy the key. Select it and copy manually.</p> : null}
        <p className={styles.srOnly} role="status" aria-live="polite">
          {copied ? "Copied" : ""}
        </p>
      </div>
    ),
    verify: (
      <div className={`${styles.panel} ${styles.stack}`}>
        <div>
          <h3 className={styles.stepTitle}>Enter the 6-digit code</h3>
          <p className={styles.muted}>Type the code your app shows for {issuer}. It changes every 30 seconds.</p>
        </div>
        {!verifyCode ? (
          <button
            type="button"
            className={`${styles.entry} ${styles.entryButton}`}
            disabled={busy === "verify"}
            onClick={() => {
              setCode(liveCode);
              setError("");
            }}
          >
            <span className={styles.entryWho}>
              <span className={styles.entryLogo} aria-hidden="true">
                <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                  <path d="M14 3L24 9v10l-10 6L4 19V9z" fill="var(--foreground)" />
                  <path d="M14 10l4 2.5v5L14 20l-4-2.5v-5z" fill="var(--surface)" />
                </svg>
              </span>
              <span className={styles.entryText}>
                <span className={styles.entryName}>{issuer}</span>
                <span className={styles.meta}>{account}</span>
              </span>
            </span>
            <span className={styles.entryCode}>{formatCode(liveCode)}</span>
            <span className={styles.entryTimer}>
              <svg className={styles.ring} width="14" height="14" viewBox="0 0 14 14" data-low={seconds <= 5 ? "" : undefined} aria-hidden="true">
                <circle className={styles.ringTrack} cx="7" cy="7" r="5.5" />
                <circle className={styles.ringFill} cx="7" cy="7" r="5.5" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - seconds / 30} />
              </svg>
              <span className={styles.seconds}>{seconds}s</span>
            </span>
          </button>
        ) : null}
        <CodeSlots disabled={busy === "verify"} value={code} onChange={(next) => { setCode(next); if (error) setError(""); }} invalid={!!error} reduce={reduce} onComplete={(next) => void verify(next)} />
        <div className={styles.message}>
          {error ? (
            <span className={styles.errorText} role="alert">{error}</span>
          ) : (
            <span className={styles.hintText}>{verifyCode ? "Enter the code from your authenticator app." : "Simulated app. Click the code above to fill it in."}</span>
          )}
        </div>
      </div>
    ),
    backup: (
      <div className={`${styles.panel} ${styles.stack}`}>
        <div>
          <h3 className={styles.stepTitle}>Save your backup codes</h3>
          <p className={styles.muted}>Each code works once. Use one to sign in if you lose your phone.</p>
        </div>
        <ul className={styles.codes}>
          {backupCodes.map((item) => (
            <li key={item} className={styles.code}>
              {item}
            </li>
          ))}
        </ul>
        <div className={styles.backupFoot}>
          <label className={styles.check}>
            <input type="checkbox" checked={saved} onChange={(event) => setSaved(event.target.checked)} />
            <span>I saved my backup codes</span>
          </label>
          <div className={styles.actions}>
            <button type="button" className={styles.ghostButton} onClick={downloadCodes}>
              <Download size={14} aria-hidden="true" />
              Download
            </button>
            <button type="button" className={styles.ghostButton} onClick={() => void copy(backupCodes.join("\n"))}>
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
        {copyState === "failed" ? <p className={styles.errorText} role="alert">Couldn't copy the codes. Try again or use Download.</p> : null}
        {error ? <p className={styles.errorText} role="alert">{error}</p> : null}
      </div>
    ),
    enabled: (
      <div className={`${styles.panel} ${styles.stack}`}>
        <div className={styles.doneHead}>
          <ShieldCheck className={styles.doneMark} size={40} strokeWidth={1.5} aria-hidden="true" />
          <div>
            <h3 className={styles.stepTitle}>Two-factor is on</h3>
            <p className={styles.muted}>Your account is now protected with an authenticator app.</p>
          </div>
        </div>
        <ul className={styles.summary}>
          <li className={styles.summaryRow}>
            <ShieldCheck size={16} aria-hidden="true" />
            <span className={styles.summaryName}>Authenticator app</span>
            <span className={styles.meta}>{addedLabel}</span>
          </li>
          <li className={styles.summaryRow}>
            <Copy size={16} aria-hidden="true" />
            <span className={styles.summaryName}>Backup codes</span>
            <span className={styles.meta}>{backupCodes.length} remaining</span>
          </li>
        </ul>
        {doneMessage ? <p className={styles.hintText} role="status">{doneMessage}</p> : null}
      </div>
    ),
  };

  return (
    <section className={[styles.root, className].filter(Boolean).join(" ")} aria-labelledby="two-factor-title" data-step={step}>
      <header className={styles.header}>
        <div className={styles.headerRow}>
          <h2 id="two-factor-title" className={styles.title} ref={titleRef} tabIndex={-1}>
            Two-factor authentication
          </h2>
          <span className={styles.stepLabel}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={label} initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, transition: { duration: motionTokens.duration.fast } }} transition={swap}>
                {step === "enabled" ? <span className={styles.onLabel}><Check size={12} aria-hidden="true" />{label}</span> : label}
              </motion.span>
            </AnimatePresence>
          </span>
        </div>
        <div className={styles.progress} aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <span key={index} className={styles.segment}>
              <span className={styles.segmentFill} data-on={(step === "scan" ? index < 1 : step === "verify" ? index < 2 : true) ? "" : undefined} data-done={step === "enabled" ? "" : undefined} />
            </span>
          ))}
        </div>
      </header>
      <div className={styles.stage}>
        <AnimatePresence mode="popLayout" initial={false} custom={{ direction, reduce }}>
          <motion.div
            key={step}
            className={styles.panel}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: direction * 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, x: direction * -12, transition: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.standard] } }}
            transition={reduce ? { duration: 0 } : { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }}
          >
            {panels[step]}
          </motion.div>
        </AnimatePresence>
      </div>
      <footer className={styles.footer}>
        <div className={styles.footLeft}>
          {step === "scan" && onCancel ? (
            <button type="button" className={styles.textButton} onClick={onCancel}>
              Cancel
            </button>
          ) : step === "verify" || step === "backup" ? (
            <button type="button" className={styles.textButton} disabled={busy === "verify"} onClick={() => go(step === "verify" ? "scan" : "verify", -1)}>
              Back
            </button>
          ) : null}
        </div>
        {step === "scan" ? (
          <button type="button" className={styles.primary} onClick={() => go("verify", 1)}>
            Continue
          </button>
        ) : step === "verify" ? (
          <button type="button" className={styles.primary} onClick={() => void verify()} aria-busy={busy === "verify" || undefined} aria-disabled={code.length !== 6 || busy === "verify" || undefined}>
            {busy === "verify" ? <span className={styles.spinner} aria-hidden="true" /> : null}
            Verify
          </button>
        ) : step === "backup" ? (
          <button type="button" className={styles.primary} onClick={() => void enable()} aria-busy={busy === "enable" || undefined} aria-disabled={!saved || busy === "enable" || undefined}>
            {busy === "enable" ? <span className={styles.spinner} aria-hidden="true" /> : null}
            Turn on
          </button>
        ) : (
          <button type="button" className={styles.primary} onClick={() => onDone?.()}>
            Done
          </button>
        )}
      </footer>
    </section>
  );
}
