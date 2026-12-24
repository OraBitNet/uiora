"use client";

import {
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronDown,
  CircleDollarSign,
  CreditCard,
  Mail,
  MapPin,
  Phone,
  Plus,
  StickyNote,
  X,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import type { CrmActivity, CrmContact, CrmTag } from "./crm-contacts";
import { firstName, useCrm } from "./crm-context";
import {
  CrmBrandMark,
  CrmEmptyState,
  CrmMenu,
  CrmPersonAvatar,
  CrmSegmented,
  CrmStarButton,
  CrmStatusTag,
} from "./crm-primitives";
import styles from "./crm-contacts.module.css";
import { CopyButton } from "../../copy-button/copy-button";

const TAGS: CrmTag[] = ["Customer", "Lead", "Partner", "At risk"];
const PANEL_MIN = 320;
const PANEL_MAX = 520;
const PANEL_DEFAULT = 380;

function activityIcon(kind: string): ReactNode {
  switch (kind) {
    case "call":
      return <Phone size={13} />;
    case "email":
      return <Mail size={13} />;
    case "meeting":
      return <CalendarDays size={13} />;
    case "note":
      return <StickyNote size={13} />;
    case "payment":
      return <CircleDollarSign size={13} />;
    case "deal":
      return <CircleDollarSign size={13} />;
    default:
      return <BriefcaseBusiness size={13} />;
  }
}

function activityGroups(
  activity: CrmActivity[],
  today: string,
  formatMonth: (iso: string) => string,
): Array<{ label: string; items: CrmActivity[] }> {
  const groups: Array<{ label: string; items: CrmActivity[] }> = [];
  const start = Date.parse(`${today}T00:00:00Z`);
  for (const item of activity) {
    const day = item.date ?? item.at;
    const parsed = Number.isNaN(Date.parse(`${day}T00:00:00Z`))
      ? undefined
      : Date.parse(`${day}T00:00:00Z`);
    let label = "Earlier";
    if (day === today) {
      label = "Today";
    } else if (parsed !== undefined && !Number.isNaN(start)) {
      const diff = Math.round((start - parsed) / 86_400_000);
      if (diff >= 0 && diff <= 7) label = "This week";
      else if (diff > 7) label = formatMonth(day);
    }
    const group = groups.find((entry) => entry.label === label);
    if (group) group.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}

function Timeline({ items }: { items: CrmActivity[] }) {
  const { today, formatMonth } = useCrm();
  const groups = activityGroups(items, today, formatMonth);

  if (items.length === 0) {
    return (
      <CrmEmptyState
        title="No activity yet"
        description="Calls, notes and meetings will appear here."
      />
    );
  }

  return (
    <div className={styles.timeline}>
      {groups.map((group) => (
        <section
          key={group.label}
          className={styles.timelineGroup}
          aria-label={group.label}
        >
          <h3>{group.label}</h3>
          <ol>
            {group.items.map((item) => {
              const displayKind =
                item.kind === "payment" ? "deal" : item.kind;
              return (
                <li key={item.id} className={styles.event}>
                  <div className={styles.eventInner}>
                    <span
                      className={styles.eventIcon}
                      data-kind={displayKind}
                      aria-hidden="true"
                    >
                      {activityIcon(item.kind)}
                    </span>
                    <div className={styles.eventBody}>
                      <p className={styles.eventTitle}>{item.title}</p>
                      {item.body ? (
                        <p className={styles.eventText}>{item.body}</p>
                      ) : null}
                      <p className={styles.eventMeta}>
                        {item.author ? (
                          <span className={styles.eventAuthor}>
                            <CrmPersonAvatar
                              name={item.author}
                              src={
                                item.author === "Ryan Sullivan"
                                  ? "/media/people/ryan-sullivan.svg"
                                  : item.author === "Tyler Reed"
                                    ? "/media/people/tyler-hayes.svg"
                                    : item.author === "Ava Patel"
                                      ? "/media/people/ava-mitchell.svg"
                                      : undefined
                              }
                              size={14}
                            />
                            {item.author}
                          </span>
                        ) : null}
                        <span>{item.at}</span>
                        {item.via ? (
                          <span className={styles.eventVia}>
                            {item.via === "Phone" ? (
                              <Phone size={12} aria-hidden="true" />
                            ) : item.via === "Stripe" ? (
                              <CreditCard size={12} aria-hidden="true" />
                            ) : (
                              <CalendarDays size={12} aria-hidden="true" />
                            )}
                            {item.via}
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}

function RecordFields({ contact }: { contact: CrmContact }) {
  const { owners, currentUser, updateTag, updateOwner, relativeDay } = useCrm();

  return (
    <dl className={styles.props}>
      <div>
        <dt>Email</dt>
        <dd>
          <a className={styles.truncate} href={`mailto:${contact.email}`}>
            {contact.email}
          </a>
        </dd>
      </div>
      <div>
        <dt>Phone</dt>
        <dd className={styles.tabular}>{contact.phone || "—"}</dd>
      </div>
      <div>
        <dt>Company</dt>
        <dd>
          <span className={styles.inlineCompany}>
            <CrmBrandMark
              company={contact.company}
              brand={contact.brand}
              size={16}
            />
            {contact.company || "—"}
          </span>
          {contact.domain ? (
            <span className={styles.subtle}>{contact.domain}</span>
          ) : null}
        </dd>
      </div>
      <div>
        <dt>Status</dt>
        <dd>
          <CrmMenu
            label={`Status, ${contact.tag}`}
            buttonClassName={styles.propButton}
            checkSide="end"
            menuWidth={236}
            items={TAGS.map((tag) => ({
              id: tag,
              label: tag,
              content: <CrmStatusTag tag={tag} showIcon />,
              role: "menuitemradio" as const,
              checked: contact.tag === tag,
              onSelect: () => updateTag(contact.id, tag),
            }))}
          >
            <CrmStatusTag tag={contact.tag} showIcon />
            <ChevronDown size={12} className={styles.propChevron} aria-hidden="true" />
          </CrmMenu>
        </dd>
      </div>
      <div>
        <dt>Owner</dt>
        <dd>
          <CrmMenu
            label={`Owner, ${contact.owner}`}
            buttonClassName={styles.propButton}
            checkSide="end"
            menuWidth={260}
            items={owners.map((owner) => ({
              id: owner.name,
              label:
                owner.name === currentUser
                  ? `${owner.name} (you)`
                  : owner.name,
              icon: (
                <CrmPersonAvatar
                  name={owner.name}
                  src={owner.avatar}
                  size={24}
                />
              ),
              role: "menuitemradio" as const,
              checked: contact.owner === owner.name,
              onSelect: () => updateOwner(contact.id, owner.name),
            }))}
          >
            <span className={styles.owner}>
              <CrmPersonAvatar
                name={contact.owner}
                src={
                  contact.owner === "Ryan Sullivan"
                    ? "/media/people/ryan-sullivan.svg"
                    : contact.owner === "Tyler Reed"
                      ? "/media/people/tyler-hayes.svg"
                      : "/media/people/ava-mitchell.svg"
                }
                size={18}
              />
              <span>{contact.owner}</span>
            </span>
            <ChevronDown size={12} className={styles.propChevron} aria-hidden="true" />
          </CrmMenu>
        </dd>
      </div>
      <div>
        <dt>Location</dt>
        <dd>
          <span className={styles.recordInline}>
            <MapPin size={13} aria-hidden="true" />
            {contact.location || "—"}
          </span>
        </dd>
      </div>
      <div>
        <dt>Source</dt>
        <dd>
          <span className={styles.inlineCompany}>{contact.source || "—"}</span>
        </dd>
      </div>
      <div>
        <dt>Last touch</dt>
        <dd>
          {contact.lastContactAt
            ? relativeDay(contact.lastContactAt)
            : contact.lastContact}
        </dd>
      </div>
    </dl>
  );
}

function DealsTab({ contact }: { contact: CrmContact }) {
  const {
    stages,
    formatMoney,
    formatDate,
    stageName,
    updateDealStage,
    openPipelineFor,
    wonFor,
  } = useCrm();
  const open = openPipelineFor(contact);
  const won = wonFor(contact);

  if (contact.deals.length === 0) {
    return (
      <CrmEmptyState
        title="No deals yet"
        description="Add a deal to start tracking this relationship."
      />
    );
  }

  return (
    <div className={styles.deals}>
      <div className={styles.dealTotals}>
        <div>
          <span>Open pipeline</span>
          <strong className={styles.tabular}>{formatMoney(open)}</strong>
        </div>
        <div>
          <span>Won</span>
          <strong className={styles.tabular}>{formatMoney(won)}</strong>
        </div>
      </div>
      <ul className={styles.dealList}>
        {contact.deals.map((deal) => {
          const done = deal.stage === stages.length - 1;
          return (
            <li
              key={deal.id}
              className={styles.deal}
              data-won={done ? "true" : undefined}
            >
              <div className={styles.dealTop}>
                <span className={styles.dealName}>{deal.name}</span>
                <span className={styles.tabular}>{formatMoney(deal.amount)}</span>
              </div>
              <span
                className={styles.track}
                data-won={done ? "true" : undefined}
                role="img"
                aria-label={`Stage ${deal.stage + 1} of ${stages.length}: ${stageName(deal)}`}
              >
                {stages.map((stage, index) => (
                  <span className={styles.segment} key={stage}>
                    <span
                      className={styles.segmentFill}
                      style={{
                        transform:
                          index <= deal.stage ? "none" : "scaleX(0)",
                      }}
                    />
                  </span>
                ))}
              </span>
              <div className={styles.dealFoot}>
                <span className={styles.subtle}>
                  {stageName(deal)}
                  {deal.closeDate ? ` · closes ${formatDate(deal.closeDate)}` : ""}
                </span>
                {!done && stages[deal.stage + 1] ? (
                  <button
                    type="button"
                    className={styles.btnGhost}
                    onClick={() =>
                      updateDealStage(
                        contact.id,
                        deal.id,
                        Math.min(deal.stage + 1, stages.length - 1),
                      )
                    }
                  >
                    Move to {stages[deal.stage + 1]}
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function NotesTab({
  contact,
  textareaRef,
}: {
  contact: CrmContact;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
}) {
  const { addNote } = useCrm();
  const [draft, setDraft] = useState("");
  const notes = contact.activity.filter((item) => item.kind === "note");

  const save = () => {
    if (!draft.trim()) return;
    addNote(contact.id, draft);
    setDraft("");
  };

  return (
    <div className={styles.notes}>
      <form
        className={styles.composer}
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <div className={styles.field}>
          <label className={styles.fieldLabel} htmlFor={`crm-note-${contact.id}`}>
            New note
          </label>
          <textarea
            ref={textareaRef}
            id={`crm-note-${contact.id}`}
            className={styles.textarea}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={`Write a note about ${firstName(contact.name)}`}
            rows={3}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                event.preventDefault();
                save();
              }
            }}
          />
        </div>
        <div className={styles.composerFoot}>
          <span className={styles.composerHint}>
            <kbd className={styles.kbd}>Ctrl Enter</kbd> to save
          </span>
          <button
            type="submit"
            className={styles.btnPrimary}
            disabled={!draft.trim()}
          >
            Save note
          </button>
        </div>
      </form>
      <Timeline items={notes} />
    </div>
  );
}

function NewContactForm() {
  const { owners, currentUser, createContact, cancelNewContact } = useCrm();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [tag, setTag] = useState<CrmTag>("Lead");
  const [owner, setOwner] = useState(currentUser);
  const nameRef = useRef<HTMLInputElement>(null);
  const valid = Boolean(name.trim() && email.trim() && company.trim());

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  return (
    <form
      className={styles.create}
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid) return;
        createContact({ name, email, company, tag, owner });
      }}
    >
      <h2>New contact</h2>
      <div className={styles.field}>
        <label className={styles.fieldLabel} htmlFor="crm-new-name">
          Name
        </label>
        <input
          ref={nameRef}
          id="crm-new-name"
          className={styles.input}
          placeholder="Full name"
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <div className={styles.field}>
        <label className={styles.fieldLabel} htmlFor="crm-new-email">
          Email
        </label>
        <input
          id="crm-new-email"
          className={styles.input}
          type="email"
          placeholder="name@company.com"
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <div className={styles.field}>
        <label className={styles.fieldLabel} htmlFor="crm-new-company">
          Company
        </label>
        <input
          id="crm-new-company"
          className={styles.input}
          placeholder="Company name"
          autoComplete="off"
          value={company}
          onChange={(event) => setCompany(event.target.value)}
        />
      </div>
      <div className={styles.fieldset}>
        <span className={styles.fieldLabel}>Status</span>
        <CrmSegmented
          label="Status"
          value={tag}
          options={TAGS.map((value) => ({ value, label: value }))}
          onChange={setTag}
        />
      </div>
      <div className={styles.fieldset}>
        <span className={styles.fieldLabel}>Owner</span>
        <CrmSegmented
          label="Owner"
          value={owner}
          options={owners.map((entry) => ({
            value: entry.name,
            label: firstName(entry.name),
          }))}
          onChange={setOwner}
        />
      </div>
      <div className={styles.createFoot}>
        <button type="button" className={styles.btnGhost} onClick={cancelNewContact}>
          Cancel
        </button>
        <button type="submit" className={styles.btnPrimary} disabled={!valid}>
          <Plus size={14} aria-hidden="true" />
          Create contact
        </button>
      </div>
    </form>
  );
}

function LogCallButton({ onLog }: { onLog: () => void }) {
  const [logged, setLogged] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    },
    [],
  );

  return (
    <button
      type="button"
      className={styles.btnSecondary}
      data-state={logged ? "success" : undefined}
      onClick={() => {
        if (resetTimer.current) clearTimeout(resetTimer.current);
        onLog();
        setLogged(true);
        resetTimer.current = setTimeout(() => setLogged(false), 1800);
      }}
    >
      {logged ? (
        <Check size={14} aria-hidden="true" />
      ) : (
        <Phone size={14} aria-hidden="true" />
      )}
      <span className={styles.actionLabel}>
        <span className={styles.actionSizer} aria-hidden="true">
          Log call
        </span>
        <span className={styles.actionSizer} aria-hidden="true">
          Logged
        </span>
        <span className={styles.actionText}>
          {logged ? "Logged" : "Log call"}
        </span>
      </span>
      <span className={styles.srOnly} role="status">
        {logged ? "Call logged" : ""}
      </span>
    </button>
  );
}

export function CrmRecordPanel() {
  const {
    selectedContact,
    recordMode,
    toggleStar,
    logCall,
    closeRecord,
  } = useCrm();
  const [tab, setTab] = useState<"activity" | "deals" | "notes">("activity");
  const [width, setWidth] = useState(PANEL_DEFAULT);
  const notesRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setTab("activity");
  }, [selectedContact?.id]);

  const resize = (next: number) =>
    setWidth(Math.min(PANEL_MAX, Math.max(PANEL_MIN, Math.round(next))));

  const onResizePointerDown = (event: ReactPointerEvent<HTMLSpanElement>) => {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = width;
    const move = (moveEvent: PointerEvent) => {
      resize(startWidth - (moveEvent.clientX - startX));
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  };

  const style = { "--panel-width": `${width}px` } as CSSProperties;
  const noteCount = selectedContact
    ? selectedContact.activity.filter((item) => item.kind === "note").length
    : 0;

  return (
    <aside
      className={styles.panel}
      style={style}
      aria-label="Record"
      data-sheet="true"
    >
      <span
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize record panel"
        aria-valuemin={PANEL_MIN}
        aria-valuemax={PANEL_MAX}
        aria-valuenow={width}
        tabIndex={0}
        className={styles.handle}
        onPointerDown={onResizePointerDown}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            resize(width + 16);
          } else if (event.key === "ArrowRight") {
            event.preventDefault();
            resize(width - 16);
          } else if (event.key === "Home") {
            event.preventDefault();
            resize(PANEL_MIN);
          } else if (event.key === "End") {
            event.preventDefault();
            resize(PANEL_MAX);
          }
        }}
      />
      <div className={styles.panelInner}>
        {recordMode === "new" ? (
          <div className={styles.record}>
            <div className={styles.recordInner}>
              <NewContactForm />
            </div>
          </div>
        ) : selectedContact ? (
          <div className={styles.record}>
            <div className={styles.recordInner}>
              <header className={styles.recordHead}>
                <CrmPersonAvatar
                  name={selectedContact.name}
                  src={selectedContact.avatar}
                  size={44}
                />
                <div className={styles.recordTitle}>
                  <h2>{selectedContact.name}</h2>
                  <p>
                    {selectedContact.role} at{" "}
                    <span className={styles.inlineCompany}>
                      <CrmBrandMark
                        company={selectedContact.company}
                        brand={selectedContact.brand}
                        size={14}
                      />
                      {selectedContact.company}
                    </span>
                  </p>
                </div>
                <CrmStarButton
                  starred={Boolean(selectedContact.starred)}
                  name={selectedContact.name}
                  onToggle={() => toggleStar(selectedContact.id)}
                />
                <button
                  type="button"
                  className={styles.recordClose}
                  aria-label="Close record"
                  onClick={closeRecord}
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </header>

              <div className={styles.recordActions}>
                <CopyButton
                  value={selectedContact.email}
                  label="Copy email"
                  className={styles.btnSecondary}
                />
                <LogCallButton onLog={() => logCall(selectedContact.id)} />
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => {
                    setTab("notes");
                    window.requestAnimationFrame(() => notesRef.current?.focus());
                  }}
                >
                  <StickyNote size={14} aria-hidden="true" />
                  Add note
                </button>
              </div>

              <RecordFields contact={selectedContact} />

              <CrmSegmented
                label="Record sections"
                value={tab}
                options={[
                  {
                    value: "activity",
                    label: (
                      <>
                        Activity
                        <span className={styles.tabCount}>
                          {selectedContact.activity.length}
                        </span>
                      </>
                    ),
                  },
                  {
                    value: "deals",
                    label: (
                      <>
                        Deals
                        <span className={styles.tabCount}>
                          {selectedContact.deals.length}
                        </span>
                      </>
                    ),
                  },
                  {
                    value: "notes",
                    label: (
                      <>
                        Notes
                        <span className={styles.tabCount}>{noteCount}</span>
                      </>
                    ),
                  },
                ]}
                onChange={setTab}
              />

              <div
                key={tab}
                role="region"
                aria-label={
                  tab === "activity"
                    ? "Activity"
                    : tab === "deals"
                      ? "Deals"
                      : "Notes"
                }
                className={styles.tabPanel}
              >
                {tab === "activity" ? (
                  <Timeline items={selectedContact.activity} />
                ) : null}
                {tab === "deals" ? (
                  <DealsTab contact={selectedContact} />
                ) : null}
                {tab === "notes" ? (
                  <NotesTab contact={selectedContact} textareaRef={notesRef} />
                ) : null}
              </div>
            </div>
          </div>
        ) : (
          <div className={styles.record}>
            <div className={styles.recordInner}>
              <CrmEmptyState
                title="No contact selected"
                description="Select a person from the table to open their record."
              />
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
