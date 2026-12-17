"use client";

import {
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Check,
  Download,
  Laptop,
  Monitor,
  LogOut,
  ShieldCheck,
  Smartphone,
  Tablet,
} from "lucide-react";
import { Badge } from "../../badge/badge";
import { Button } from "../../button/button";
import { Checkbox } from "../../checkbox/checkbox";
import { CopyButton } from "../../copy-button/copy-button";
import { HoldToConfirm } from "../../hold-to-confirm/hold-to-confirm";
import { PasswordField } from "../../password-field/password-field";
import { PasswordStrength } from "../../password-strength/password-strength";
import { OtpInput } from "../otp-input/otp-input";
import { motionTokens } from "../../lib/motion-tokens";
import { securityAccount, securitySessions, type SecuritySession } from "./security-settings.data";
import styles from "./security-settings.module.css";

type TwoFactorStep = "off" | "scan" | "verify" | "backup" | "on";

const sessionIcons = {
  laptop: Laptop,
  phone: Smartphone,
  desktop: Monitor,
  tablet: Tablet,
} as const;

function qrModules(secret: string, size = 25) {
  const cells = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const reserved = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  function finder(x: number, y: number) {
    for (let row = 0; row < 7; row += 1) {
      for (let column = 0; column < 7; column += 1) {
        cells[y + row]![x + column] =
          row === 0 || row === 6 || column === 0 || column === 6 || (row >= 2 && row <= 4 && column >= 2 && column <= 4);
        reserved[y + row]![x + column] = true;
      }
    }
  }
  finder(0, 0);
  finder(size - 7, 0);
  finder(0, size - 7);
  let seed = 2166136261;
  for (const character of secret) seed = ((seed ^ character.charCodeAt(0)) * 16777619) >>> 0;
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

function QrCode({ value }: { value: string }) {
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
      <svg className={styles.qrSvg} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Authenticator setup QR code" shapeRendering="crispEdges">
        <path d={parts.join("")} fill="currentColor" />
      </svg>
    </div>
  );
}

function Section({
  title,
  description,
  accessory,
  children,
  labelledBy,
}: {
  title: ReactNode;
  description: string;
  accessory?: ReactNode;
  children: ReactNode;
  labelledBy: string;
}) {
  return (
    <section className={styles.section} aria-labelledby={labelledBy}>
      <header className={styles.sectionHead}>
        <div className={styles.sectionText}>
          <h3 id={labelledBy}>{title}</h3>
          <p>{description}</p>
        </div>
        {accessory}
      </header>
      {children}
    </section>
  );
}

export function SecuritySettings() {
  const baseId = useId();
  const reduceMotion = useReducedMotion() ?? false;
  const [twoFactor, setTwoFactor] = useState<TwoFactorStep>("off");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [codesSaved, setCodesSaved] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [sessions, setSessions] = useState<SecuritySession[]>(securitySessions);
  const [status, setStatus] = useState("");
  const sessionHeadingRef = useRef<HTMLHeadingElement>(null);
  const revokeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const nextStepTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const transition = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, visualDuration: 0.34, bounce: 0.1 };

  function announce(message: string) {
    setStatus("");
    requestAnimationFrame(() => setStatus(message));
  }

  function verifyCode() {
    if (code === securityAccount.demoCode) {
      setCodeError("");
      setTwoFactor("backup");
      announce("Code verified. Save your backup codes.");
    } else {
      setCodeError("That code does not match. Enter the six digits from your authenticator.");
    }
  }

  function enableTwoFactor() {
    setTwoFactor("on");
    setCodesSaved(false);
    setCode("");
    announce("Two-factor authentication turned on.");
  }

  function revoke(session: SecuritySession) {
    const index = sessions.findIndex((entry) => entry.id === session.id);
    const remaining = sessions.filter((entry) => entry.id !== session.id);
    setSessions(remaining);
    announce(`${session.device} signed out.`);
    requestAnimationFrame(() => {
      const neighbour = remaining[Math.min(index, remaining.length - 1)];
      if (neighbour) revokeRefs.current[neighbour.id]?.focus();
      else sessionHeadingRef.current?.focus();
    });
  }

  function updatePassword(event: FormEvent) {
    event.preventDefault();
    if (!currentPassword) {
      setPasswordError("Enter your current password.");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("Use at least 8 characters for the new password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("The confirmation does not match the new password.");
      return;
    }
    setPasswordError("");
    setPasswordSaved(true);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    announce("Password updated.");
    nextStepTimer.current = setTimeout(() => setPasswordSaved(false), 3200);
  }

  return (
    <section className={styles.root} aria-labelledby={`${baseId}-title`}>
      <div className={styles.container}>
        <header className={styles.head}>
          <h2 id={`${baseId}-title`}>Security</h2>
          <p>
            Control how you sign in to {securityAccount.product} as <strong>{securityAccount.email}</strong>.
          </p>
        </header>

        <Section
          labelledBy={`${baseId}-two-factor`}
          title="Two-factor authentication"
          description="Ask for a code from your authenticator app when you sign in on a new device."
          accessory={
            <div className={styles.sectionAction}>
              <Badge tone={twoFactor === "on" ? "success" : "neutral"} dot>
                {twoFactor === "on" ? "On" : "Off"}
              </Badge>
              {twoFactor === "off" ? (
                <Button type="button" size="sm" onClick={() => setTwoFactor("scan")}>
                  Enable
                </Button>
              ) : null}
            </div>
          }
        >
          {twoFactor === "scan" || twoFactor === "verify" || twoFactor === "backup" ? (
            <div className={styles.flow}>
              <div className={styles.rail} role="list" aria-label="Two-factor setup progress">
                {[
                  { id: "scan", label: "Scan" },
                  { id: "verify", label: "Verify" },
                  { id: "backup", label: "Backup codes" },
                ].map((step, index) => {
                  const stepIndex = ["scan", "verify", "backup"].indexOf(twoFactor);
                  const state = index < stepIndex ? "done" : index === stepIndex ? "current" : "next";
                  return (
                    <div key={step.id} className={styles.railStep} data-state={state} role="listitem">
                      <span className={styles.railDot} aria-hidden="true">
                        {state === "done" ? <Check size={12} strokeWidth={2.2} /> : index + 1}
                      </span>
                      <span>{step.label}</span>
                      {index < 2 ? <span className={styles.railLine} aria-hidden="true" /> : null}
                    </div>
                  );
                })}
              </div>

              <AnimatePresence mode="wait" initial={false}>
                {twoFactor === "scan" ? (
                  <motion.div
                    key="scan"
                    className={styles.step}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={transition}
                  >
                    <div className={styles.scanGrid}>
                      <QrCode value={`otpauth://totp/${securityAccount.product}:${securityAccount.email}?secret=${securityAccount.setupKey.replace(/\s/g, "")}`} />
                      <div className={styles.scanCopy}>
                        <h3>Scan with your authenticator app</h3>
                        <p>Open the app, scan this code, then enter the six-digit code it shows.</p>
                        <div className={styles.setupKey}>
                          <span>Can’t scan?</span>
                          <code>{securityAccount.setupKey}</code>
                          <CopyButton value={securityAccount.setupKey.replace(/\s/g, "")} label="Copy key" variant="plain" />
                        </div>
                      </div>
                    </div>
                    <div className={styles.actions}>
                      <Button type="button" variant="ghost" onClick={() => setTwoFactor("off")}>
                        Cancel
                      </Button>
                      <Button type="button" onClick={() => setTwoFactor("verify")}>
                        Continue
                      </Button>
                    </div>
                  </motion.div>
                ) : null}

                {twoFactor === "verify" ? (
                  <motion.div
                    key="verify"
                    className={styles.step}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={transition}
                  >
                    <h3>Enter the six-digit code</h3>
                    <p className={styles.stepCopy}>The code changes every 30 seconds. Demo code: {securityAccount.demoCode}.</p>
                    <div className={styles.otp}>
                      <OtpInput
                        label="Verification code"
                        value={code}
                        onChange={(value) => {
                          setCode(value);
                          setCodeError("");
                        }}
                        error={codeError}
                        autoFocus
                      />
                    </div>
                    <div className={styles.actions}>
                      <Button type="button" variant="ghost" onClick={() => setTwoFactor("scan")}>
                        Back
                      </Button>
                      <Button type="button" onClick={verifyCode} disabled={code.length < 6}>
                        Verify
                      </Button>
                    </div>
                  </motion.div>
                ) : null}

                {twoFactor === "backup" ? (
                  <motion.div
                    key="backup"
                    className={styles.step}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={transition}
                  >
                    <h3>Save your backup codes</h3>
                    <p className={styles.stepCopy}>
                      Each code works once if you lose your authenticator. Keep them somewhere safe.
                    </p>
                    <ul className={styles.backupCodes} aria-label="Backup codes">
                      {securityAccount.backupCodes.map((backupCode) => (
                        <li key={backupCode}>
                          <code>{backupCode}</code>
                        </li>
                      ))}
                    </ul>
                    <div className={styles.backupActions}>
                      <CopyButton value={securityAccount.backupCodes.join("\n")} label="Copy codes" />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const blob = new Blob([securityAccount.backupCodes.join("\n")], { type: "text/plain" });
                          const url = URL.createObjectURL(blob);
                          const anchor = document.createElement("a");
                          anchor.href = url;
                          anchor.download = "fieldnote-backup-codes.txt";
                          anchor.click();
                          URL.revokeObjectURL(url);
                        }}
                      >
                        <Download size={15} strokeWidth={1.8} aria-hidden="true" /> Download
                      </Button>
                    </div>
                    <div className={styles.savedCheck}>
                      <Checkbox
                        label="I’ve saved these backup codes somewhere safe"
                        checked={codesSaved}
                        onCheckedChange={(checked) => setCodesSaved(checked === true)}
                      />
                    </div>
                    <div className={styles.actions}>
                      <Button type="button" variant="ghost" onClick={() => setTwoFactor("verify")}>
                        Back
                      </Button>
                      <Button type="button" onClick={enableTwoFactor} disabled={!codesSaved}>
                        Turn on
                      </Button>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          ) : null}

          {twoFactor === "on" ? (
            <div className={styles.enabled}>
              <span className={styles.enabledIcon}>
                <ShieldCheck size={18} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className={styles.enabledText}>
                <strong>Authenticator app</strong>
                <span>{securityAccount.addedLabel} · 8 backup codes remaining</span>
              </span>
              <Button type="button" variant="ghost" size="sm" onClick={() => setTwoFactor("off")}>
                Turn off
              </Button>
            </div>
          ) : null}
        </Section>

        <Section
          labelledBy={`${baseId}-password`}
          title="Password"
          description="Last changed March 4, 2026"
          accessory={
            !passwordOpen ? (
              <Button type="button" variant="secondary" size="sm" onClick={() => setPasswordOpen(true)}>
                Change password
              </Button>
            ) : null
          }
        >
          {passwordOpen ? (
            <form className={styles.passwordForm} onSubmit={updatePassword} noValidate>
              <PasswordField
                label="Current password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => {
                  setCurrentPassword(event.target.value);
                  setPasswordError("");
                }}
              />
              <PasswordStrength
                label="New password"
                autoComplete="new-password"
                value={newPassword}
                onValueChange={(value) => {
                  setNewPassword(value);
                  setPasswordError("");
                  setPasswordSaved(false);
                }}
              />
              <PasswordField
                label="Confirm new password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  setPasswordError("");
                }}
                aria-invalid={passwordError ? true : undefined}
                aria-describedby={passwordError ? `${baseId}-password-error` : undefined}
              />
              {passwordError ? (
                <p className={styles.formError} id={`${baseId}-password-error`} role="alert">
                  {passwordError}
                </p>
              ) : null}
              {passwordSaved ? (
                <p className={styles.formSuccess} role="status">
                  <Check size={15} strokeWidth={2} aria-hidden="true" /> Password updated
                </p>
              ) : null}
              <div className={styles.actions}>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setPasswordOpen(false);
                    setPasswordError("");
                    setPasswordSaved(false);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">Update password</Button>
              </div>
            </form>
          ) : null}
        </Section>

        <Section
          labelledBy={`${baseId}-sessions`}
          title={
            <>
              Active sessions
              <span className={styles.sessionCount} aria-hidden="true">
                {sessions.length}
              </span>
            </>
          }
          description="Devices signed in to your account in the last 30 days."
        >
          <h2 className={styles.srOnly} ref={sessionHeadingRef} tabIndex={-1}>
            Active sessions
          </h2>
          <ul className={styles.sessions}>
            <AnimatePresence initial={false}>
              {sessions.map((session) => {
                const Icon = sessionIcons[session.icon];
                return (
                  <motion.li
                    key={session.id}
                    className={styles.session}
                    initial={false}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0, marginTop: 0 }}
                    transition={reduceMotion ? { duration: 0 } : { duration: motionTokens.duration.fast }}
                  >
                    <div className={styles.sessionInner}>
                      <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                      <div className={styles.sessionText}>
                        <span className={styles.sessionTitle}>
                          <strong>{session.device}</strong>
                          {session.current ? <Badge size="sm">This device</Badge> : null}
                          {session.newLocation ? (
                            <Badge size="sm" tone="warning" dot>
                              New location
                            </Badge>
                          ) : null}
                        </span>
                        <span>
                          {session.client} · {session.location} · {session.lastActive}
                        </span>
                      </div>
                      {!session.current ? (
                        <Button
                          ref={(node) => {
                            revokeRefs.current[session.id] = node;
                          }}
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => revoke(session)}
                        >
                          Revoke
                        </Button>
                      ) : null}
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
          <div className={styles.sessionFooter}>
            <p>You stay signed in on this device</p>
            <HoldToConfirm
              label="Sign out of other sessions"
              confirmedLabel="Signed out"
              tone="accent"
              icon={<LogOut size={16} strokeWidth={1.75} />}
              onConfirm={() => {
                setSessions((current) => current.filter((session) => session.current));
                announce("Signed out of all other sessions.");
              }}
            />
          </div>
        </Section>
      </div>
      <p className={styles.srOnly} role="status" aria-live="polite">
        {status}
      </p>
    </section>
  );
}
