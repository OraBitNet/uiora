"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bell,
  Check,
  CreditCard,
  ImageUp,
  Laptop,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Avatar } from "../../avatar/avatar";
import { Button } from "../../button/button";
import { Input } from "../../input/input";
import { SegmentedControl } from "../../segmented-control/segmented-control";
import { Select } from "../../select/select";
import { Switch } from "../../switch/switch";
import { motionTokens } from "../../lib/motion-tokens";
import {
  settingsBillingDefaults,
  settingsNotificationDefaults,
  settingsPanes,
  settingsProfile,
  settingsRetentionOptions,
  settingsSecurityDefaults,
  settingsSessionOptions,
  settingsTimezones,
  type SettingsPaneId,
} from "./settings-page.data";
import styles from "./settings-page.module.css";

type Value = string | boolean;

const initialValues: Record<string, Value> = {
  "profile.name": settingsProfile.name,
  "profile.title": settingsProfile.title,
  "profile.email": settingsProfile.email,
  "profile.timezone": "lisbon",
  "notifications.mentions": settingsNotificationDefaults.mentions,
  "notifications.replies": settingsNotificationDefaults.replies,
  "notifications.assignments": settingsNotificationDefaults.assignments,
  "notifications.weeklyDigest": settingsNotificationDefaults.weeklyDigest,
  "notifications.productNews": settingsNotificationDefaults.productNews,
  "notifications.delivery": settingsNotificationDefaults.delivery,
  "security.twoStep": settingsSecurityDefaults.twoStep,
  "security.newDevice": settingsSecurityDefaults.newDevice,
  "security.passwordless": settingsSecurityDefaults.passwordless,
  "security.sessionLength": settingsSecurityDefaults.sessionLength,
  "security.auditRetention": settingsSecurityDefaults.auditRetention,
  "billing.billingEmail": settingsBillingDefaults.billingEmail,
  "billing.cycle": settingsBillingDefaults.cycle,
};

const paneIcons = {
  profile: UserRound,
  notifications: Bell,
  security: ShieldCheck,
  billing: CreditCard,
} as const;

const paneHeadings: Record<SettingsPaneId, { title: string; description: string }> = {
  profile: {
    title: "Profile",
    description: "How you appear to teammates across Northwind.",
  },
  notifications: {
    title: "Notifications",
    description: "Choose what reaches you and how often it arrives.",
  },
  security: {
    title: "Security",
    description: "Sign-in rules and session policy for your account.",
  },
  billing: {
    title: "Billing",
    description: "Your plan, payment method, and billing contacts.",
  },
};

const paneFields: Record<SettingsPaneId, string[]> = {
  profile: ["profile.name", "profile.title", "profile.email", "profile.timezone"],
  notifications: [
    "notifications.mentions",
    "notifications.replies",
    "notifications.assignments",
    "notifications.weeklyDigest",
    "notifications.productNews",
    "notifications.delivery",
  ],
  security: [
    "security.twoStep",
    "security.newDevice",
    "security.passwordless",
    "security.sessionLength",
    "security.auditRetention",
  ],
  billing: ["billing.billingEmail", "billing.cycle"],
};

function changedIds(draft: Record<string, Value>, saved: Record<string, Value>) {
  return Object.keys(draft).filter((key) => draft[key] !== saved[key]);
}

function Row({
  label,
  description,
  children,
  htmlFor,
}: {
  label: string;
  description: string;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className={styles.row}>
      <div className={styles.rowText}>
        {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <span>{label}</span>}
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
}

/**
 * Settings block with profile, notifications, security, and billing panes.
 * The section navigation uses roving tabindex (arrows, Home, End); Ctrl+S or
 * Cmd+S saves when there are unsaved changes, and the result is announced
 * through a polite live region.
 */
export function SettingsPage() {
  const baseId = useId();
  const reduceMotion = useReducedMotion() ?? false;
  const [active, setActive] = useState<SettingsPaneId>("profile");
  const [values, setValues] = useState<Record<string, Value>>(initialValues);
  const [saved, setSaved] = useState<Record<string, Value>>(initialValues);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [photo, setPhoto] = useState<string | undefined>();
  const fileRef = useRef<HTMLInputElement>(null);
  const navRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dirty = changedIds(values, saved);
  const heading = paneHeadings[active];

  useEffect(
    () => () => {
      if (savedTimer.current) clearTimeout(savedTimer.current);
      if (saveTimer.current) clearTimeout(saveTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!photo) return;
    return () => URL.revokeObjectURL(photo);
  }, [photo]);

  const update = useCallback((key: string, value: Value) => {
    setValues((current) => ({ ...current, [key]: value }));
    setJustSaved(false);
  }, []);

  const selectPane = useCallback((id: SettingsPaneId) => {
    setActive(id);
    setJustSaved(false);
  }, []);

  function handleNavKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % settingsPanes.length;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (index - 1 + settingsPanes.length) % settingsPanes.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = settingsPanes.length - 1;
    else return;
    event.preventDefault();
    const pane = settingsPanes[next];
    if (!pane) return;
    selectPane(pane.id);
    navRefs.current[pane.id]?.focus();
  }

  function save() {
    if (!dirty.length || saving) return;
    setSaving(true);
    setJustSaved(false);
    saveTimer.current = setTimeout(() => {
      setSaving(false);
      setSaved(values);
      setJustSaved(true);
      savedTimer.current = setTimeout(() => setJustSaved(false), 2400);
    }, 420);
  }

  function discard() {
    if (saving) return;
    setValues(saved);
    setJustSaved(false);
  }

  function onRootKeyDown(event: KeyboardEvent<HTMLElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      save();
    }
  }

  const transition = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, visualDuration: 0.32, bounce: 0.12 };

  return (
    <section
      className={styles.root}
      aria-labelledby={`${baseId}-title`}
      onKeyDown={onRootKeyDown}
    >
      <div className={styles.settings}>
        <aside className={styles.sidebar}>
          <div className={styles.sidebarHead}>
            <h2 id={`${baseId}-title`}>Settings</h2>
            <span className={styles.headAvatar}>
              <Avatar name={settingsProfile.name} src={photo} size="sm" />
            </span>
          </div>
          <nav aria-label="Settings sections">
            <ul className={styles.navList}>
              {settingsPanes.map((pane, index) => {
                const Icon = paneIcons[pane.id];
                const isActive = pane.id === active;
                const paneDirty = paneFields[pane.id].some((key) => dirty.includes(key));
                return (
                  <li key={pane.id}>
                    <button
                      ref={(node) => {
                        navRefs.current[pane.id] = node;
                      }}
                      type="button"
                      className={styles.navItem}
                      aria-current={isActive ? "page" : undefined}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => selectPane(pane.id)}
                      onKeyDown={(event) => handleNavKey(event, index)}
                    >
                      {isActive ? (
                        <motion.span
                          className={styles.highlight}
                          layoutId={`${baseId}-highlight`}
                          aria-hidden="true"
                          transition={transition}
                        />
                      ) : null}
                      <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                      <span className={styles.navLabel}>{pane.label}</span>
                      {paneDirty ? <span className={styles.navDot} aria-hidden="true" /> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className={styles.account}>
            <Avatar name={settingsProfile.name} src={photo} size="md" />
            <span>
              <strong>{settingsProfile.name}</strong>
              <small>{settingsProfile.plan}</small>
            </span>
          </div>
        </aside>

        <div className={styles.main}>
          <div className={styles.scroller} role="region" aria-labelledby={`${baseId}-heading`}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active}
                className={styles.pane}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4, filter: "blur(2px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -3, filter: "blur(2px)" }}
                transition={{ duration: reduceMotion ? 0 : motionTokens.duration.fast }}
              >
                <header className={styles.paneHead}>
                  <h3 id={`${baseId}-heading`} tabIndex={-1}>
                    {heading.title}
                  </h3>
                  <p>{heading.description}</p>
                </header>

                {active === "profile" ? (
                  <>
                    <div className={styles.identity}>
                      <div className={styles.photo}>
                        <span className={styles.photoFrame}>
                          <Avatar name={settingsProfile.name} src={photo} size="xl" />
                        </span>
                      </div>
                      <div className={styles.identityText}>
                        <strong>{settingsProfile.name}</strong>
                        <span>{settingsProfile.role}</span>
                        <div className={styles.photoActions}>
                          <Button
                            id={`${baseId}-change-photo`}
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => fileRef.current?.click()}
                          >
                            <ImageUp size={15} strokeWidth={1.8} aria-hidden="true" />
                            Change photo
                          </Button>
                          <Button type="button" variant="ghost" size="sm" onClick={() => setPhoto(undefined)}>
                            Remove
                          </Button>
                          <input
                            ref={fileRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            hidden
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (file) setPhoto(URL.createObjectURL(file));
                              event.target.value = "";
                            }}
                          />
                        </div>
                      </div>
                    </div>
                    <div className={styles.fields}>
                      <Input
                        label="Full name"
                        autoComplete="name"
                        value={String(values["profile.name"])}
                        onChange={(event) => update("profile.name", event.target.value)}
                      />
                      <Input
                        label="Job title"
                        autoComplete="organization-title"
                        value={String(values["profile.title"])}
                        onChange={(event) => update("profile.title", event.target.value)}
                      />
                      <Input
                        label="Email"
                        type="email"
                        autoComplete="email"
                        spellCheck={false}
                        description="Used for sign-in and notifications."
                        value={String(values["profile.email"])}
                        onChange={(event) => update("profile.email", event.target.value)}
                      />
                      <Select
                        label="Time zone"
                        options={[...settingsTimezones]}
                        value={String(values["profile.timezone"])}
                        onValueChange={(value) => update("profile.timezone", value)}
                      />
                    </div>
                  </>
                ) : null}

                {active === "notifications" ? (
                  <div className={styles.groups}>
                    <section className={styles.group} aria-labelledby={`${baseId}-activity`}>
                      <h4 id={`${baseId}-activity`}>Activity</h4>
                      <div className={styles.rows}>
                        <Row label="Mentions" description="When someone mentions you or your team.">
                          <Switch
                            checked={Boolean(values["notifications.mentions"])}
                            onCheckedChange={(checked) => update("notifications.mentions", checked)}
                            aria-label="Mentions"
                          />
                        </Row>
                        <Row label="Replies" description="When someone replies to your comments.">
                          <Switch
                            checked={Boolean(values["notifications.replies"])}
                            onCheckedChange={(checked) => update("notifications.replies", checked)}
                            aria-label="Replies"
                          />
                        </Row>
                        <Row label="Assigned to me" description="Issues and reviews that land on you.">
                          <Switch
                            checked={Boolean(values["notifications.assignments"])}
                            onCheckedChange={(checked) => update("notifications.assignments", checked)}
                            aria-label="Assigned to me"
                          />
                        </Row>
                      </div>
                    </section>
                    <section className={styles.group} aria-labelledby={`${baseId}-email`}>
                      <h4 id={`${baseId}-email`}>Email</h4>
                      <div className={styles.rows}>
                        <Row label="Weekly digest" description="A Monday summary of what shipped.">
                          <Switch
                            checked={Boolean(values["notifications.weeklyDigest"])}
                            onCheckedChange={(checked) => update("notifications.weeklyDigest", checked)}
                            aria-label="Weekly digest"
                          />
                        </Row>
                        <Row label="Product news" description="Occasional updates about new features.">
                          <Switch
                            checked={Boolean(values["notifications.productNews"])}
                            onCheckedChange={(checked) => update("notifications.productNews", checked)}
                            aria-label="Product news"
                          />
                        </Row>
                        <Row label="Delivery" description="Batch emails to cut down on noise.">
                          <SegmentedControl
                            label="Email delivery"
                            options={[
                              { value: "instant", label: "Instant" },
                              { value: "hourly", label: "Hourly" },
                              { value: "daily", label: "Daily" },
                            ]}
                            value={String(values["notifications.delivery"])}
                            onValueChange={(value) => update("notifications.delivery", value)}
                          />
                        </Row>
                      </div>
                    </section>
                  </div>
                ) : null}

                {active === "security" ? (
                  <div className={styles.groups}>
                    <section className={styles.group} aria-labelledby={`${baseId}-signin`}>
                      <h4 id={`${baseId}-signin`}>Sign in</h4>
                      <div className={styles.rows}>
                        <Row label="Two-step sign in" description="Ask for a code on unfamiliar devices.">
                          <Switch
                            checked={Boolean(values["security.twoStep"])}
                            onCheckedChange={(checked) => update("security.twoStep", checked)}
                            aria-label="Two-step sign in"
                          />
                        </Row>
                        <Row label="New device alerts" description="Email when a new device signs in.">
                          <Switch
                            checked={Boolean(values["security.newDevice"])}
                            onCheckedChange={(checked) => update("security.newDevice", checked)}
                            aria-label="New device alerts"
                          />
                        </Row>
                        <Row label="Passwordless sign in" description="Use a passkey instead of your password.">
                          <Switch
                            checked={Boolean(values["security.passwordless"])}
                            onCheckedChange={(checked) => update("security.passwordless", checked)}
                            aria-label="Passwordless sign in"
                          />
                        </Row>
                      </div>
                    </section>
                    <section className={styles.group} aria-labelledby={`${baseId}-sessions`}>
                      <h4 id={`${baseId}-sessions`}>Sessions</h4>
                      <div className={styles.rows}>
                        <Row label="Session length" description="Idle people are signed out after this.">
                          <Select
                            label="Session length"
                            options={[...settingsSessionOptions]}
                            value={String(values["security.sessionLength"])}
                            onValueChange={(value) => update("security.sessionLength", value)}
                          />
                        </Row>
                        <Row label="Audit log retention" description="How long sign-ins and changes are kept.">
                          <Select
                            label="Audit log retention"
                            options={[...settingsRetentionOptions]}
                            value={String(values["security.auditRetention"])}
                            onValueChange={(value) => update("security.auditRetention", value)}
                          />
                        </Row>
                      </div>
                    </section>
                  </div>
                ) : null}

                {active === "billing" ? (
                  <div className={styles.groups}>
                    <div className={styles.plan}>
                      <div className={styles.planText}>
                        <strong>Team plan</strong>
                        <span>$12 per member · 8 members</span>
                      </div>
                      <div className={styles.price}>
                        <span className={styles.priceValue}>$96</span>
                        <span className={styles.priceUnit}>/ month</span>
                      </div>
                    </div>
                    <div className={styles.cycle}>
                      <SegmentedControl
                        label="Billing cycle"
                        options={[
                          { value: "monthly", label: "Monthly" },
                          { value: "yearly", label: "Yearly" },
                        ]}
                        value={String(values["billing.cycle"])}
                        onValueChange={(value) => update("billing.cycle", value)}
                      />
                      <span className={styles.cycleNote}>
                        {values["billing.cycle"] === "yearly"
                          ? "Save 20% with a yearly plan."
                          : "Renews Nov 14. Cancel any time."}
                      </span>
                    </div>
                    <div className={styles.payment}>
                      <CreditCard size={18} strokeWidth={1.75} aria-hidden="true" />
                      <span>
                        <strong>{settingsBillingDefaults.payment}</strong>
                        <span>Expires 04/28 · Updated Sep 2</span>
                      </span>
                    </div>
                    <div className={styles.fields}>
                      <Input
                        label="Billing email"
                        type="email"
                        autoComplete="email"
                        spellCheck={false}
                        description="Receipts and payment alerts go here."
                        value={String(values["billing.billingEmail"])}
                        onChange={(event) => update("billing.billingEmail", event.target.value)}
                      />
                    </div>
                    <section className={styles.group} aria-labelledby={`${baseId}-billing-security`}>
                      <h4 id={`${baseId}-billing-security`}>Billing security</h4>
                      <ul className={styles.sessions}>
                        <li className={styles.session}>
                          <div className={styles.sessionInner}>
                            <Laptop size={16} strokeWidth={1.75} aria-hidden="true" />
                            <div className={styles.sessionText}>
                              <strong>Payment approval</strong>
                              <span>Admins approve charges over $500.</span>
                            </div>
                            <BadgeLike>Admins</BadgeLike>
                          </div>
                        </li>
                        <li className={styles.session}>
                          <div className={styles.sessionInner}>
                            <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
                            <div className={styles.sessionText}>
                              <strong>Receipt delivery</strong>
                              <span>Sent to the billing email after every payment.</span>
                            </div>
                            <BadgeLike>Automatic</BadgeLike>
                          </div>
                        </li>
                      </ul>
                    </section>
                  </div>
                ) : null}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className={styles.dock}>
            <AnimatePresence initial={false}>
              {dirty.length > 0 || justSaved ? (
                <motion.div
                  key="dock"
                  className={styles.bar}
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
                  transition={transition}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {justSaved && dirty.length === 0 ? (
                      <motion.div
                        key="saved"
                        className={styles.barSaved}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: reduceMotion ? 0 : motionTokens.duration.fast }}
                      >
                        <Check size={16} strokeWidth={2} aria-hidden="true" />
                        Settings saved <small>Just now</small>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="edit"
                        className={styles.barEdit}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: reduceMotion ? 0 : motionTokens.duration.fast }}
                      >
                        <span className={styles.barCount}>
                          {dirty.length} unsaved {dirty.length === 1 ? "change" : "changes"}
                        </span>
                        <Button type="button" variant="ghost" size="sm" onClick={discard} disabled={saving}>
                          Discard
                        </Button>
                        <Button type="button" size="sm" loading={saving} onClick={save}>
                          Save changes
                        </Button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
          <p className={styles.srOnly} role="status" aria-live="polite">
            {saving
              ? "Saving changes"
              : justSaved
                ? "Settings saved"
                : dirty.length > 0
                  ? `${dirty.length} unsaved changes`
                  : ""}
          </p>
        </div>
      </div>
    </section>
  );
}

/** Small non-interactive value chip used in billing rows. */
function BadgeLike({ children }: { children: ReactNode }) {
  return <span className={styles.valueChip}>{children}</span>;
}
