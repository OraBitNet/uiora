"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  Check,
  ChevronDown,
  CircleAlert,
  Globe,
  Link2,
  LoaderCircle,
  Lock,
  Undo2,
  X,
} from "lucide-react";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./share-access.module.css";

export type ShareRole = "owner" | "editor" | "commenter" | "viewer";
export type ShareGeneralAccess = "restricted" | "link";

export interface ShareAccessMember {
  id: string;
  email: string;
  /** Shown above the address when present. */
  name?: string;
  /** Avatar image. Initials are drawn when absent. */
  src?: string;
  role: ShareRole;
  /** An invited person who has not accepted yet. */
  pending?: boolean;
}

export interface ShareAccessContact {
  email: string;
  name?: string;
  src?: string;
}

const INVITE_ROLES: ShareRole[] = ["viewer", "commenter", "editor"];
const LINK_ROLES: ShareRole[] = ["viewer", "commenter", "editor"];

const ROLE_LABEL: Record<ShareRole, string> = {
  owner: "Owner",
  editor: "Can edit",
  commenter: "Can comment",
  viewer: "Can view",
};

const ROLE_HINT: Record<ShareRole, string> = {
  owner: "",
  editor: "Make any change",
  commenter: "Suggest and discuss",
  viewer: "Read only",
};

const ROLE_VERB: Record<ShareRole, string> = {
  owner: "own",
  editor: "edit",
  commenter: "comment",
  viewer: "view",
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function initials(source: string) {
  const parts = source.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function labelFor(contact: { name?: string; email: string }) {
  return contact.name?.trim() || contact.email;
}

function Avatar({ src, name, email, size = 28 }: { src?: string; name?: string; email: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const style = { width: size, height: size } as CSSProperties;
  if (src && !failed) {
    return (
      <img
        className={styles.avatar}
        style={style}
        src={src}
        alt=""
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span className={styles.avatar} style={style} aria-hidden="true">
      {initials(name || email)}
    </span>
  );
}

function RoleMenu({
  value,
  onChange,
  roles,
  label,
  disabled,
  onRemove,
}: {
  value: ShareRole;
  onChange: (role: ShareRole) => void;
  roles: ShareRole[];
  label: string;
  disabled?: boolean;
  onRemove?: () => void;
}) {
  // Radix returns focus to the trigger when the menu closes. After a pointer-driven pick
  // Chromium still marks that focus as :focus-visible, so the global focus outline flashed
  // as a ring "shadow" around the pill. Track pointer use inside the menu and, only for
  // pointer, skip the auto-focus so mouse/tap selections stay ring-free; keyboard keeps it.
  const reduced = !!useReducedMotion();
  const pointerRef = useRef(false);
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild disabled={disabled}>
        <button type="button" className={styles.roleTrigger} aria-label={`${label}: ${ROLE_LABEL[value]}`}>
          <span className={styles.roleLabel}>
            {/* The pill sizes to the current label (Arc auto-fits), so the chevron always sits
                close to the text. popLayout detaches the exiting label from the flow, keeping
                the width on the incoming label while the two roll vertically. */}
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={value}
                className={styles.roleText}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: "100%" }}
                animate={{ opacity: 1, y: "0%" }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: "-100%" }}
                transition={reduced ? { duration: motionTokens.duration.instant } : motionTokens.spring.snappy}
              >
                {ROLE_LABEL[value]}
              </motion.span>
            </AnimatePresence>
          </span>
          <ChevronDown className={styles.chevron} size={14} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className={styles.menu}
          sideOffset={6}
          align="end"
          collisionPadding={12}
          onPointerDown={() => {
            pointerRef.current = true;
          }}
          onCloseAutoFocus={(event) => {
            if (!pointerRef.current) return;
            pointerRef.current = false;
            event.preventDefault();
          }}
        >
          <DropdownMenu.RadioGroup value={value} onValueChange={(next) => onChange(next as ShareRole)}>
            {roles.map((role) => (
              <DropdownMenu.RadioItem key={role} value={role} className={styles.menuItem}>
                <span className={styles.menuText}>
                  <span className={styles.menuTitle}>{ROLE_LABEL[role]}</span>
                  {ROLE_HINT[role] ? <span className={styles.menuHint}>{ROLE_HINT[role]}</span> : null}
                </span>
                <span className={styles.menuCheck} aria-hidden="true">
                  <DropdownMenu.ItemIndicator>
                    <Check size={16} strokeWidth={2} />
                  </DropdownMenu.ItemIndicator>
                </span>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
          {onRemove ? (
            <>
              <DropdownMenu.Separator className={styles.menuSeparator} />
              <DropdownMenu.Item className={`${styles.menuItem} ${styles.menuDanger}`} onSelect={onRemove}>
                <span className={styles.menuText}>
                  <span className={styles.menuTitle}>Remove access</span>
                </span>
              </DropdownMenu.Item>
            </>
          ) : null}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export interface ShareAccessProps {
  /** Name of what is being shared. The heading reads Share “title”, and the panel takes the same accessible name. */
  title?: string;
  members?: ShareAccessMember[];
  defaultMembers?: ShareAccessMember[];
  onMembersChange?: (members: ShareAccessMember[]) => void;
  access?: ShareGeneralAccess;
  defaultAccess?: ShareGeneralAccess;
  onAccessChange?: (access: ShareGeneralAccess) => void;
  /** The role granted through the link once general access is open. */
  linkRole?: ShareRole;
  defaultLinkRole?: ShareRole;
  onLinkRoleChange?: (role: ShareRole) => void;
  /** People the field suggests as the user types. */
  directory?: ShareAccessContact[];
  /** The address the Copy link button puts on the clipboard. */
  link?: string;
  /** The id of the signed-in member, marked as "you" and never removable. */
  selfId?: string;
  /** The role pre-selected for new invitations. */
  defaultInviteRole?: ShareRole;
  onInvite?: (contacts: ShareAccessContact[], role: ShareRole) => void | Promise<unknown>;
  onCopyLink?: () => void | Promise<unknown>;
  /** When provided, a Done button closes the panel. */
  onDone?: () => void;
  className?: string;
  style?: CSSProperties;
}

export function ShareAccess({
  title = "Q3 launch plan",
  members: membersProp,
  defaultMembers = [],
  onMembersChange,
  access: accessProp,
  defaultAccess = "restricted",
  onAccessChange,
  linkRole: linkRoleProp,
  defaultLinkRole = "viewer",
  onLinkRoleChange,
  directory = [],
  link,
  selfId,
  defaultInviteRole = "editor",
  onInvite,
  onCopyLink,
  onDone,
  className,
  style,
}: ShareAccessProps) {
  const reduced = !!useReducedMotion();
  const uid = useId();
  const listId = `${uid}-list`;
  const optionBase = `${uid}-option`;
  const helpId = `${uid}-help`;

  const [innerMembers, setInnerMembers] = useState<ShareAccessMember[]>(defaultMembers);
  const members = membersProp ?? innerMembers;
  const [innerAccess, setInnerAccess] = useState<ShareGeneralAccess>(defaultAccess);
  const access = accessProp ?? innerAccess;
  const [innerLinkRole, setInnerLinkRole] = useState<ShareRole>(defaultLinkRole);
  const linkRole = linkRoleProp ?? innerLinkRole;

  const [query, setQuery] = useState("");
  const [chips, setChips] = useState<ShareAccessContact[]>([]);
  const [highlighted, setHighlighted] = useState(0);
  const [marked, setMarked] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState("");
  const [inviteRole, setInviteRole] = useState<ShareRole>(defaultInviteRole);
  const [sending, setSending] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [removed, setRemoved] = useState<{ member: ShareAccessMember; index: number } | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const [announcement, setAnnouncement] = useState("");

  const fieldRef = useRef<HTMLInputElement>(null);
  const copyTimer = useRef<number | null>(null);
  const undoTimer = useRef<number | null>(null);
  // Same pointer-aware close as the per-member role menu: after a mouse pick, Chromium still
  // marks the returned focus as :focus-visible, which drew the focus outline as a big box on
  // the General access trigger. Pointer picks skip the auto-focus; keyboard keeps it.
  const accessPointerRef = useRef(false);

  useEffect(() => () => {
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    if (undoTimer.current) window.clearTimeout(undoTimer.current);
  }, []);

  const writeMembers = (next: ShareAccessMember[]) => {
    if (membersProp === undefined) setInnerMembers(next);
    onMembersChange?.(next);
  };

  const changeAccess = (next: ShareGeneralAccess) => {
    if (next === access) return;
    if (accessProp === undefined) setInnerAccess(next);
    onAccessChange?.(next);
    setAnnouncement(next === "link" ? "Anyone with the link can open" : "Only people with access can open");
  };

  const changeLinkRole = (next: ShareRole) => {
    if (next === linkRole) return;
    if (linkRoleProp === undefined) setInnerLinkRole(next);
    onLinkRoleChange?.(next);
  };

  // Suggestions skip people already invited and chips already in the field.
  const suggestions = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    const taken = new Set([
      ...members.map((member) => member.email.toLowerCase()),
      ...chips.map((chip) => chip.email.toLowerCase()),
    ]);
    return directory
      .filter((contact) => !taken.has(contact.email.toLowerCase()))
      .filter((contact) => {
        const name = contact.name?.toLowerCase() ?? "";
        return contact.email.toLowerCase().includes(needle) || name.includes(needle);
      })
      .slice(0, 6);
  }, [chips, directory, members, query]);

  const exactMatch = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return null;
    return (
      directory.find((contact) => contact.email.toLowerCase() === needle) ??
      directory.find((contact) => contact.name?.toLowerCase() === needle) ??
      null
    );
  }, [directory, query]);

  const addContacts = (contacts: ShareAccessContact[]) => {
    const taken = new Set([
      ...members.map((member) => member.email.toLowerCase()),
      ...chips.map((chip) => chip.email.toLowerCase()),
    ]);
    const fresh = contacts.filter((contact) => {
      const email = contact.email.trim().toLowerCase();
      if (!EMAIL.test(email) || taken.has(email)) return false;
      taken.add(email);
      return true;
    });
    if (fresh.length === 0) return;
    setChips((current) => [...current, ...fresh]);
    setQuery("");
    setFieldError("");
    setMarked(null);
    setHighlighted(0);
    setAnnouncement(`${fresh.map((contact) => labelFor(contact)).join(", ")} added`);
    fieldRef.current?.focus({ preventScroll: true });
  };

  const commitQuery = (): boolean => {
    const trimmed = query.trim().replace(/[,;]+$/, "").trim();
    if (!trimmed) return false;
    if (exactMatch) {
      addContacts([exactMatch]);
      return true;
    }
    if (EMAIL.test(trimmed)) {
      addContacts([{ email: trimmed }]);
      return true;
    }
    setFieldError("Enter an email address or pick someone below.");
    return false;
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    const open = suggestions.length > 0;
    if (event.key === "ArrowDown" && open) {
      event.preventDefault();
      setHighlighted((current) => (current + 1) % suggestions.length);
      return;
    }
    if (event.key === "ArrowUp" && open) {
      event.preventDefault();
      setHighlighted((current) => (current - 1 + suggestions.length) % suggestions.length);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (open && suggestions[highlighted]) {
        addContacts([suggestions[highlighted]]);
        return;
      }
      if (!commitQuery() && chips.length > 0 && !query.trim()) {
        void invite();
      }
      return;
    }
    if (event.key === "," || event.key === ";") {
      event.preventDefault();
      commitQuery();
      return;
    }
    if (event.key === "Tab" && query.trim()) {
      event.preventDefault();
      commitQuery();
      return;
    }
    if (event.key === " " && query.includes("@")) {
      event.preventDefault();
      commitQuery();
      return;
    }
    if (event.key === "Backspace" && query === "" && chips.length > 0) {
      event.preventDefault();
      const last = chips[chips.length - 1];
      if (marked === last.email) {
        setChips((current) => current.slice(0, -1));
        setMarked(null);
        setAnnouncement(`${labelFor(last)} removed`);
      } else {
        setMarked(last.email);
      }
      return;
    }
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setQuery("");
      setHighlighted(0);
    }
  };

  const removeChip = (email: string) => {
    const found = chips.find((chip) => chip.email === email);
    setChips((current) => current.filter((chip) => chip.email !== email));
    setMarked(null);
    if (found) setAnnouncement(`${labelFor(found)} removed`);
    fieldRef.current?.focus({ preventScroll: true });
  };

  const invite = async () => {
    if (sending || chips.length === 0) return;
    const contacts = chips.map((chip) => ({ ...chip }));
    setInviteError("");
    setSending(true);
    setAnnouncement("Sending invitations");
    try {
      const result = onInvite?.(contacts, inviteRole);
      if (result && typeof (result as Promise<unknown>).then === "function") {
        await result;
      }
      const joined: ShareAccessMember[] = contacts.map((contact) => ({
        id: contact.email.toLowerCase(),
        email: contact.email,
        name: contact.name,
        src: contact.src,
        role: inviteRole,
        pending: true,
      }));
      writeMembers([...members, ...joined]);
      setChips([]);
      setQuery("");
      setAnnouncement(contacts.length === 1 ? `${labelFor(contacts[0])} invited` : `${contacts.length} people invited`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "The invitations could not be sent.";
      setInviteError(message);
      setAnnouncement(message);
    } finally {
      setSending(false);
    }
  };

  const removeMember = (member: ShareAccessMember) => {
    const index = members.findIndex((entry) => entry.id === member.id);
    if (index < 0) return;
    writeMembers(members.filter((entry) => entry.id !== member.id));
    if (undoTimer.current) window.clearTimeout(undoTimer.current);
    setRemoved({ member, index });
    setAnnouncement(`${labelFor(member)} removed`);
    undoTimer.current = window.setTimeout(() => setRemoved(null), 5000);
  };

  const undoRemove = () => {
    if (!removed) return;
    const next = [...members];
    next.splice(Math.min(removed.index, next.length), 0, removed.member);
    writeMembers(next);
    setAnnouncement(`${labelFor(removed.member)} restored`);
    setRemoved(null);
    if (undoTimer.current) window.clearTimeout(undoTimer.current);
  };

  const copyLink = async () => {
    const value = link ?? (typeof window === "undefined" ? "" : window.location.href);
    // Flip the label on the press itself: the clipboard write is async and waiting for it leaves the button dead
    // under the cursor for a beat. If the write rejects we fall back to the error label right away.
    setCopyState("copied");
    setAnnouncement("Link copied");
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopyState("idle"), 1800);
    try {
      if (onCopyLink) {
        const result = onCopyLink();
        if (result && typeof (result as Promise<unknown>).then === "function") await result;
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        const area = document.createElement("textarea");
        area.value = value;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      }
    } catch {
      setCopyState("failed");
      setAnnouncement("The link could not be copied");
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopyState("idle"), 1800);
    }
  };

  // Crossfade the three labels instead of hard-swapping them: the fade carries the old label out while the spring
  // lifts the new one into place, which is what keeps the press feeling continuous rather than a cut.
  const copyLineMotion = (active: boolean) => {
    if (reduced) {
      return { animate: { opacity: active ? 1 : 0 }, transition: { duration: 0 } };
    }
    return {
      animate: { opacity: active ? 1 : 0, y: active ? 0 : 6, scale: active ? 1 : 0.96 },
      transition: {
        // The outgoing line leaves quickly so the two labels never sit on top of each other as a double image,
        // while the incoming line arrives on a longer fade.
        opacity: active
          ? { duration: motionTokens.duration.considered, ease: [...motionTokens.ease.enter] }
          : { duration: motionTokens.duration.exit, ease: [...motionTokens.ease.standard] },
        y: motionTokens.spring.gentle,
        scale: motionTokens.spring.gentle,
      },
    };
  };

  const activeOption = suggestions.length > 0 ? suggestions[Math.min(highlighted, suggestions.length - 1)] : null;

  return (
    <section className={[styles.panel, className].filter(Boolean).join(" ")} style={style} aria-label={`Share “${title}”`}>
      <header className={styles.head}>
        <h2 className={styles.title}>Share “{title}”</h2>
      </header>

      <div className={styles.invite}>
        <div className={styles.field} data-invalid={fieldError || undefined}>
          <div className={styles.chips}>
            <AnimatePresence initial={false}>
              {chips.map((chip) => (
                <motion.span
                  key={chip.email}
                  className={styles.chip}
                  data-marked={marked === chip.email || undefined}
                  layout={!reduced}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
                  transition={{ duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] }}
                >
                  <Avatar src={chip.src} name={chip.name} email={chip.email} size={20} />
                  <span className={styles.chipLabel}>{labelFor(chip)}</span>
                  <button
                    type="button"
                    className={styles.chipRemove}
                    aria-label={`Remove ${labelFor(chip)}`}
                    onClick={() => removeChip(chip.email)}
                  >
                    <X size={12} strokeWidth={2} aria-hidden="true" />
                  </button>
                </motion.span>
              ))}
            </AnimatePresence>
            <input
              ref={fieldRef}
              className={styles.input}
              value={query}
              placeholder={chips.length === 0 ? "Add people by name or email" : ""}
              role="combobox"
              aria-expanded={suggestions.length > 0}
              aria-controls={suggestions.length > 0 ? listId : undefined}
              aria-autocomplete="list"
              aria-activedescendant={activeOption ? `${optionBase}-${suggestions.indexOf(activeOption)}` : undefined}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? helpId : undefined}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => {
                setQuery(event.target.value);
                setFieldError("");
                setMarked(null);
                setHighlighted(0);
              }}
              onKeyDown={onKeyDown}
              onBlur={() => {
                if (query.trim() && !sending) commitQuery();
              }}
            />
          </div>

          <AnimatePresence>
            {suggestions.length > 0 ? (
              <motion.div
                key="list"
                id={listId}
                role="listbox"
                className={styles.list}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] }}
              >
                {suggestions.map((contact, index) => (
                  <div
                    key={contact.email}
                    id={`${optionBase}-${index}`}
                    role="option"
                    aria-selected={index === highlighted}
                    className={styles.option}
                    data-active={index === highlighted || undefined}
                    onPointerDown={(event) => {
                      event.preventDefault();
                      addContacts([contact]);
                    }}
                    onPointerEnter={() => setHighlighted(index)}
                  >
                    <Avatar src={contact.src} name={contact.name} email={contact.email} />
                    <span className={styles.optionText}>
                      <span className={styles.optionName}>{labelFor(contact)}</span>
                      {contact.name ? <span className={styles.optionMail}>{contact.email}</span> : null}
                    </span>
                  </div>
                ))}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {chips.length > 0 || sending ? (
          <div className={styles.inviteActions}>
            <RoleMenu value={inviteRole} onChange={setInviteRole} roles={INVITE_ROLES} label="Invite as" disabled={sending} />
            <button
              type="button"
              className={styles.inviteButton}
              disabled={chips.length === 0 || sending}
              aria-busy={sending || undefined}
              onClick={() => void invite()}
            >
              {sending ? <LoaderCircle className={styles.spinner} size={14} strokeWidth={1.9} aria-hidden="true" /> : null}
              {sending ? "Sending" : "Invite"}
            </button>
          </div>
        ) : null}

        {fieldError ? <p id={helpId} className={styles.fieldError} role="alert">{fieldError}</p> : null}
        {inviteError ? (
          <p className={styles.fieldError} role="alert">
            <CircleAlert size={13} strokeWidth={1.9} aria-hidden="true" /> {inviteError}
          </p>
        ) : null}
      </div>

      <div className={styles.people}>
        <h3 className={styles.sectionLabel}>People with access <span className={styles.count}>{members.length}</span></h3>
        <ul className={styles.members}>
          <AnimatePresence initial={false}>
            {members.map((member) => {
              const isSelf = selfId !== undefined && member.id === selfId;
              const fixed = member.role === "owner";
              return (
                <motion.li
                  key={member.id}
                  className={styles.member}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                  animate={reduced ? { opacity: 1 } : { opacity: 1, height: "auto" }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                  transition={{ duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] }}
                >
                  <Avatar src={member.src} name={member.name} email={member.email} size={36} />
                  <span className={styles.memberText}>
                    <span className={styles.memberName}>
                      {labelFor(member)}
                      {isSelf ? <span className={styles.you}> (you)</span> : null}
                    </span>
                    {member.name ? <span className={styles.memberMail}>{member.email}</span> : null}
                    {member.pending ? <span className={styles.pending}>Invited</span> : null}
                  </span>
                  {fixed ? (
                    <span className={styles.ownerRole}>{ROLE_LABEL.owner}</span>
                  ) : (
                    <>
                      <RoleMenu
                        value={member.role}
                        roles={INVITE_ROLES}
                        label={`Role for ${labelFor(member)}`}
                        disabled={sending}
                        onChange={(role) => {
                          writeMembers(members.map((entry) => (entry.id === member.id ? { ...entry, role } : entry)));
                          setAnnouncement(`${labelFor(member)} can now ${ROLE_LABEL[role].toLowerCase().replace("can ", "")}`);
                        }}
                        onRemove={() => removeMember(member)}
                      />
                    </>
                  )}
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>

        <AnimatePresence>
          {removed ? (
            <motion.div
              key="undo"
              className={styles.undo}
              initial={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
              animate={reduced ? { opacity: 1 } : { opacity: 1, height: "auto" }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] }}
            >
              <span className={styles.undoText}>{labelFor(removed.member)} removed</span>
              <button type="button" className={styles.undoButton} onClick={undoRemove}>
                <Undo2 size={14} strokeWidth={1.9} aria-hidden="true" />
                Undo
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <div className={styles.general}>
        <h3 className={styles.sectionLabel}>General access</h3>
        <div className={styles.generalRow}>
          <span className={styles.generalIcon} aria-hidden="true">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={access}
                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7, rotate: -12 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7, rotate: 12 }}
                transition={{ duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] }}
              >
                {access === "link" ? <Globe size={18} strokeWidth={1.7} /> : <Lock size={18} strokeWidth={1.7} />}
              </motion.span>
            </AnimatePresence>
          </span>
          <span className={styles.generalText}>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  type="button"
                  className={`${styles.roleTrigger} ${styles.accessTrigger}`}
                  aria-label={`General access: ${access === "link" ? "Anyone with the link" : "Restricted"}`}
                >
                  <span className={styles.accessLabel}>
                    <AnimatePresence initial={false} mode="popLayout">
                      <motion.span
                        key={access}
                        className={styles.accessText}
                        initial={reduced ? { opacity: 0 } : { opacity: 0, y: "100%" }}
                        animate={{ opacity: 1, y: "0%" }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: "-100%" }}
                        transition={reduced ? { duration: motionTokens.duration.instant } : motionTokens.spring.snappy}
                      >
                        {access === "link" ? "Anyone with the link" : "Restricted"}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                  <ChevronDown className={styles.chevron} size={14} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  className={styles.menu}
                  sideOffset={6}
                  align="start"
                  collisionPadding={12}
                  onPointerDown={() => {
                    accessPointerRef.current = true;
                  }}
                  onCloseAutoFocus={(event) => {
                    if (!accessPointerRef.current) return;
                    accessPointerRef.current = false;
                    event.preventDefault();
                  }}
                >
                  <DropdownMenu.RadioGroup value={access} onValueChange={(next) => changeAccess(next as ShareGeneralAccess)}>
                    <DropdownMenu.RadioItem value="restricted" className={styles.menuItem}>
                      <span className={styles.menuText}>
                        <span className={styles.menuTitle}>Restricted</span>
                        <span className={styles.menuHint}>Only people with access can open</span>
                      </span>
                      <span className={styles.menuCheck} aria-hidden="true">
                        <DropdownMenu.ItemIndicator><Check size={16} strokeWidth={2} /></DropdownMenu.ItemIndicator>
                      </span>
                    </DropdownMenu.RadioItem>
                    <DropdownMenu.RadioItem value="link" className={styles.menuItem}>
                      <span className={styles.menuText}>
                        <span className={styles.menuTitle}>Anyone with the link</span>
                        <span className={styles.menuHint}>No sign in needed</span>
                      </span>
                      <span className={styles.menuCheck} aria-hidden="true">
                        <DropdownMenu.ItemIndicator><Check size={16} strokeWidth={2} /></DropdownMenu.ItemIndicator>
                      </span>
                    </DropdownMenu.RadioItem>
                  </DropdownMenu.RadioGroup>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
            <span className={styles.generalHint}>
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  key={`${access}-${linkRole}`}
                  className={styles.hintText}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: motionTokens.duration.fast }}
                >
                  {access === "link" ? `Anyone who has the link can ${ROLE_VERB[linkRole]}` : "Only people with access can open"}
                </motion.span>
              </AnimatePresence>
            </span>
          </span>
          <AnimatePresence initial={false}>
            {access === "link" ? (
              <motion.div
                key="linkRole"
                className={styles.generalRole}
                initial={{ opacity: 0, x: reduced ? 0 : 6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: reduced ? 0 : 6 }}
                transition={{ duration: motionTokens.duration.fast }}
              >
                <RoleMenu value={linkRole} onChange={changeLinkRole} roles={LINK_ROLES} label="Link role" />
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      <div className={styles.footer}>
        <button type="button" className={styles.footerCopy} data-state={copyState} onClick={() => void copyLink()}>
          <span className={styles.copyStack}>
            <motion.span
              className={styles.copyLine}
              initial={false}
              {...copyLineMotion(copyState === "idle")}
              data-active={copyState === "idle" || undefined}
              aria-hidden={copyState !== "idle"}
            >
              <Link2 size={16} strokeWidth={1.75} aria-hidden="true" />
              Copy link
            </motion.span>
            <motion.span
              className={styles.copyLine}
              initial={false}
              {...copyLineMotion(copyState === "copied")}
              data-active={copyState === "copied" || undefined}
              aria-hidden={copyState !== "copied"}
            >
              <Check size={16} strokeWidth={1.75} aria-hidden="true" />
              Link copied
            </motion.span>
            <motion.span
              className={styles.copyLine}
              initial={false}
              {...copyLineMotion(copyState === "failed")}
              data-active={copyState === "failed" || undefined}
              aria-hidden={copyState !== "failed"}
            >
              <CircleAlert size={16} strokeWidth={1.75} aria-hidden="true" />
              Couldn’t copy
            </motion.span>
          </span>
        </button>
        {onDone ? (
          <button type="button" className={styles.footerDone} onClick={onDone}>
            Done
          </button>
        ) : null}
      </div>

      <span className={styles.srOnly} role="status" aria-live="polite">{announcement}</span>
    </section>
  );
}