"use client";

import {
  Bell,
  Building2,
  ChevronDown,
  ChevronsUpDown,
  FlaskConical,
  LogOut,
  Rows3,
  Handshake,
  ListChecks,
  PanelLeft,
  PanelRight,
  Plus,
  Snowflake,
  Star,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useCrm } from "./crm-context";
import { CrmCompaniesPage } from "./crm-companies-page";
import { CrmDealsPage } from "./crm-deals-page";
import { CrmPeoplePage } from "./crm-people-page";
import { CrmMenu, CrmPageHeader, CrmPersonAvatar, CrmBrandMark } from "./crm-primitives";
import { CrmRecordPanel } from "./crm-record-panel";
import { CrmTasksPage } from "./crm-tasks-page";
import styles from "./crm-contacts.module.css";
import { CopyButton } from "../../copy-button/copy-button";

function dayDiff(from: string, to: string): number {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  return Math.round((start - end) / 86_400_000);
}

function followDueLabel(today: string, due: string): string {
  const diff = dayDiff(today, due);
  if (diff > 0) return `${diff}d overdue`;
  if (diff === 0) return "Today";
  return "Tomorrow";
}

export function CrmShell() {
  const {
    title,
    page,
    setPage,
    view,
    setView,
    records,
    companies,
    deals,
    tasks,
    stages,
    currentUser,
    currentUserEmail,
    workspaceOptions,
    changeWorkspace,
    announce,
    isGoingCold,
    recordOpen,
    toggleRecord,
    startNewContact,
    selectContact,
    openRecord,
    searchInputRef,
    toast,
    today,
    workspace,
  } = useCrm();
  const [navOpen, setNavOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(true);
  const [followOpen, setFollowOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [compactRows, setCompactRows] = useState(false);

  const peopleCsv = useMemo(() => {
    const header = ["Person", "Company", "Status", "Owner", "Email"].join(",");
    const rows = records.map((contact) =>
      [contact.name, contact.company, contact.tag, contact.owner, contact.email]
        .map((value) => `"${value.replaceAll("\"", "\"\"")}"`)
        .join(","),
    );
    return [header, ...rows].join("\\n");
  }, [records]);

  const counts = useMemo(
    () => ({
      contacts: records.length,
      companies: companies.length,
      deals: deals.filter((deal) => deal.stage < stages.length - 1).length,
      tasks: tasks.filter((task) => !task.done).length,
      mine: records.filter((contact) => contact.owner === currentUser).length,
      starred: records.filter((contact) => contact.starred).length,
      cold: records.filter((contact) => isGoingCold(contact)).length,
    }),
    [companies.length, currentUser, deals, isGoingCold, records, stages.length, tasks],
  );

  const followUps = useMemo(() => {
    const tomorrowDate = new Date(
      Date.parse(`${today}T00:00:00Z`) + 86_400_000,
    )
      .toISOString()
      .slice(0, 10);
    return tasks
      .filter((task) => !task.done && task.due <= tomorrowDate)
      .sort((left, right) => left.due.localeCompare(right.due));
  }, [tasks, today]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (page !== "people") {
          setPage("people");
          window.setTimeout(() => searchInputRef.current?.focus(), 80);
        } else {
          searchInputRef.current?.focus();
        }
      }
      if (event.key === "Escape") {
        setNavOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [page, searchInputRef, setPage]);

  useEffect(() => {
    setNavOpen(false);
  }, [page]);

  const go = (next: typeof page) => {
    setPage(next);
    if (next === "people") setView("all");
    setNavOpen(false);
  };

  const openSaved = (next: "all" | "mine" | "starred" | "cold") => {
    setPage("people");
    setView(next);
    setNavOpen(false);
  };

  const openFollowUp = (contactId: string) => {
    setPage("people");
    selectContact(contactId);
  };

  const peopleActions = (
    <>
      <CopyButton
        value={peopleCsv}
        label="Copy CSV"
        className={`${styles.btnSecondary} ${styles.headerCopy}`}
      />
      <button
        type="button"
        className={`${styles.btnPrimary} ${styles.headerPrimary}`}
        onClick={startNewContact}
      >
        <Plus size={18} aria-hidden="true" />
        <span className={styles.btnLabel}>New contact</span>
      </button>
      <button
        type="button"
        className={styles.iconButton}
        onClick={toggleRecord}
        aria-pressed={recordOpen}
        aria-label={recordOpen ? "Hide record" : "Show record"}
      >
        <PanelRight size={16} aria-hidden="true" />
      </button>
    </>
  );

  const headerActions =
    page === "people" ? (
      peopleActions
    ) : page === "companies" ? (
      <button
        type="button"
        className={styles.iconButton}
        onClick={() => openRecord()}
        aria-pressed={recordOpen}
        aria-label={recordOpen ? "Hide record" : "Show record"}
      >
        <PanelRight size={16} aria-hidden="true" />
      </button>
    ) : page === "deals" ? (
      <>
        <button
          type="button"
          className={styles.btnSecondary}
          onClick={() => go("people")}
        >
          View people
        </button>
        <button
          type="button"
          className={styles.iconButton}
          onClick={() => openRecord()}
          aria-pressed={recordOpen}
          aria-label={recordOpen ? "Hide record" : "Show record"}
        >
          <PanelRight size={16} aria-hidden="true" />
        </button>
      </>
    ) : null;

  const headerTitle =
    page === "people"
      ? title
      : page === "companies"
        ? "Companies"
        : page === "deals"
          ? "Deals"
          : "Tasks";
  const headerMeta =
    page === "people"
      ? `${records.length} people`
      : page === "companies"
        ? `${companies.length} companies`
        : page === "deals"
          ? `${counts.deals} open`
          : `${tasks.filter((task) => !task.done && task.due <= today).length} due or overdue`;

  return (
    <div
      className={styles.root}
      data-nav={navOpen ? "true" : undefined}
      data-record={recordOpen ? "true" : undefined}
      data-collapsed={sidebarCollapsed ? "true" : undefined}
      data-compact={compactRows ? "true" : undefined}
    >
      <div className={styles.frame}>
        <aside
          className={styles.sidebar}
          aria-label={workspace}
        >
          <div className={styles.top}>
            {sidebarCollapsed ? (
              <button
                type="button"
                className={styles.workspace}
                aria-label="Expand sidebar"
                onClick={() => setSidebarCollapsed(false)}
              >
                <span className={styles.workspaceMark}>
                  <CrmBrandMark company="Vela" size={24} />
                </span>
                <PanelLeft size={16} className={styles.railExpand} aria-hidden="true" />
              </button>
            ) : (
              <>
                <CrmMenu
                  label="Switch workspace"
                  buttonClassName={styles.workspace}
                  menuWidth={256}
                  checkSide="end"
                  items={workspaceOptions.map((option, index) => ({
                    id: option,
                    label: option,
                    icon: <CrmBrandMark company={option} size={24} />,
                    description:
                      index === 0 ? currentUserEmail : "Shared workspace",
                    role: "menuitemradio" as const,
                    checked: option === workspace,
                    onSelect: () => changeWorkspace(option),
                  }))}
                >
                  <span className={styles.workspaceMark}>
                    <CrmBrandMark company="Vela" size={24} />
                  </span>
                  <span className={styles.workspaceName}>{workspace}</span>
                  <ChevronDown size={14} className={styles.workspaceChevron} aria-hidden="true" />
                </CrmMenu>
                <button
                  type="button"
                  className={styles.topToggle}
                  aria-label="Collapse sidebar"
                  onClick={() => setSidebarCollapsed(true)}
                >
                  <PanelLeft size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={styles.mobileClose}
                  aria-label="Close navigation"
                  onClick={() => setNavOpen(false)}
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          <div className={styles.sidebarScroll}>
            <nav className={styles.nav} aria-label="Primary">
              <button
                type="button"
                className={styles.item}
                aria-label="Contacts"
                aria-current={
                  page === "people" && view === "all" ? "page" : undefined
                }
                onClick={() => go("people")}
              >
                {page === "people" && view === "all" ? (
                  <span className={styles.itemActive} aria-hidden="true" />
                ) : null}
                <span className={styles.itemMarker}>
                  <UsersRound size={16} className={styles.itemIcon} aria-hidden="true" />
                </span>
                <span className={styles.itemLabel}>Contacts</span>
                <span className={styles.itemCount}>{counts.contacts}</span>
              </button>
              <button
                type="button"
                className={styles.item}
                aria-label="Companies"
                aria-current={page === "companies" ? "page" : undefined}
                onClick={() => go("companies")}
              >
                {page === "companies" ? (
                  <span className={styles.itemActive} aria-hidden="true" />
                ) : null}
                <span className={styles.itemMarker}>
                  <Building2 size={16} className={styles.itemIcon} aria-hidden="true" />
                </span>
                <span className={styles.itemLabel}>Companies</span>
                <span className={styles.itemCount}>{counts.companies}</span>
              </button>
              <button
                type="button"
                className={styles.item}
                aria-label="Deals"
                aria-current={page === "deals" ? "page" : undefined}
                onClick={() => go("deals")}
              >
                {page === "deals" ? (
                  <span className={styles.itemActive} aria-hidden="true" />
                ) : null}
                <span className={styles.itemMarker}>
                  <Handshake size={16} className={styles.itemIcon} aria-hidden="true" />
                </span>
                <span className={styles.itemLabel}>Deals</span>
                <span className={styles.itemCount}>{counts.deals}</span>
              </button>
              <button
                type="button"
                className={styles.item}
                aria-label="Tasks"
                aria-current={page === "tasks" ? "page" : undefined}
                onClick={() => go("tasks")}
              >
                {page === "tasks" ? (
                  <span className={styles.itemActive} aria-hidden="true" />
                ) : null}
                <span className={styles.itemMarker}>
                  <ListChecks size={16} className={styles.itemIcon} aria-hidden="true" />
                </span>
                <span className={styles.itemLabel}>Tasks</span>
                <span className={styles.itemCount}>{counts.tasks}</span>
              </button>
            </nav>

            <div className={styles.section} data-section="saved">
              <div className={styles.sectionHead}>
                <button
                  type="button"
                  className={styles.sectionToggle}
                  aria-label="Saved lists"
                  aria-expanded={savedOpen}
                  onClick={() => setSavedOpen((open) => !open)}
                >
                  <span className={styles.sectionText}>Saved lists</span>
                  <ChevronDown
                    size={12}
                    className={styles.sectionChevron}
                    data-open={savedOpen ? "true" : undefined}
                    aria-hidden="true"
                  />
                </button>
              </div>
              {savedOpen ? (
                <div className={styles.sectionBody} role="group" aria-label="Saved lists">
                  <button
                    type="button"
                    className={styles.item}
                    aria-label="My contacts"
                    aria-current={
                      page === "people" && view === "mine" ? "page" : undefined
                    }
                    onClick={() => openSaved("mine")}
                  >
                    {page === "people" && view === "mine" ? (
                      <span className={styles.itemActive} aria-hidden="true" />
                    ) : null}
                    <span className={styles.itemMarker}>
                      <UserRound size={16} className={styles.itemIcon} aria-hidden="true" />
                    </span>
                    <span className={styles.itemLabel}>My contacts</span>
                    <span className={styles.itemCount}>{counts.mine}</span>
                  </button>
                  <button
                    type="button"
                    className={styles.item}
                    aria-label="Favorites"
                    aria-current={
                      page === "people" && view === "starred" ? "page" : undefined
                    }
                    onClick={() => openSaved("starred")}
                  >
                    {page === "people" && view === "starred" ? (
                      <span className={styles.itemActive} aria-hidden="true" />
                    ) : null}
                    <span className={styles.itemMarker}>
                      <Star size={16} className={styles.itemIcon} aria-hidden="true" />
                    </span>
                    <span className={styles.itemLabel}>Favorites</span>
                    <span className={styles.itemCount}>{counts.starred}</span>
                  </button>
                  <button
                    type="button"
                    className={styles.item}
                    aria-label="Going cold"
                    aria-current={
                      page === "people" && view === "cold" ? "page" : undefined
                    }
                    onClick={() => openSaved("cold")}
                  >
                    {page === "people" && view === "cold" ? (
                      <span className={styles.itemActive} aria-hidden="true" />
                    ) : null}
                    <span className={styles.itemMarker}>
                      <Snowflake size={16} className={styles.itemIcon} aria-hidden="true" />
                    </span>
                    <span className={styles.itemLabel}>Going cold</span>
                    <span className={styles.itemCount}>{counts.cold}</span>
                  </button>
                </div>
              ) : null}
            </div>

            <div className={styles.section}>
              <div className={styles.sectionHead}>
                <button
                  type="button"
                  className={styles.sectionToggle}
                  aria-label={
                    sidebarCollapsed ? "Follow ups, expand sidebar" : "Follow ups"
                  }
                  aria-expanded={followOpen}
                  onClick={() => {
                    if (sidebarCollapsed) {
                      setSidebarCollapsed(false);
                      setFollowOpen(true);
                      return;
                    }
                    setFollowOpen((open) => !open);
                  }}
                >
                  <Bell
                    size={14}
                    className={styles.sectionIcon}
                    aria-hidden="true"
                  />
                  <span className={styles.sectionText}>Follow ups</span>
                  <ChevronDown
                    size={12}
                    className={styles.sectionChevron}
                    data-open={followOpen ? "true" : undefined}
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  className={styles.sectionAction}
                  aria-label="All tasks"
                  title="All tasks"
                  onClick={() => go("tasks")}
                >
                  <ListChecks size={14} aria-hidden="true" />
                </button>
              </div>
              {followOpen ? (
                <div className={styles.sectionBody} role="group" aria-label="Follow ups">
                  {followUps.length > 0 ? (
                    <ul className={styles.follow}>
                      {followUps.map((task) => {
                        const contact = records.find(
                          (entry) => entry.id === task.contactId,
                        );
                        if (!contact) return null;
                        const late = task.due < today;
                        const due = followDueLabel(today, task.due);
                        return (
                          <li key={task.id}>
                            <button
                              type="button"
                              className={styles.followRow}
                              title={task.title}
                              aria-label={`${task.title}, ${contact.name}, ${late ? `overdue since ${due.replace(" overdue", "")}` : `due ${due.toLowerCase()}`}`}
                              onClick={() => openFollowUp(contact.id)}
                            >
                              <CrmPersonAvatar
                                name={contact.name}
                                src={contact.avatar}
                                size={20}
                              />
                              <span className={styles.followText}>
                                <span className={styles.followTitle}>{contact.name}</span>
                                <span className={styles.followMeta}>
                                  {contact.name.split(/\s+/)[0]}
                                  <span
                                    className={styles.followDue}
                                    data-late={late ? "true" : undefined}
                                  >
                                    {due}
                                  </span>
                                </span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className={styles.followEmpty}>No follow ups due.</p>
                  )}
                </div>
              ) : null}
            </div>
          </div>

          <div className={styles.bottom}>
            <CrmMenu
              label="Switch user"
              buttonClassName={styles.account}
              side="top"
              menuWidth={288}
              menuHeader={
                <span className={styles.menuUser}>
                  <CrmPersonAvatar
                    name={currentUser}
                    src={
                      currentUser === "Ryan Sullivan"
                        ? "/media/people/ryan-sullivan.svg"
                        : undefined
                    }
                    size={32}
                  />
                  <span className={styles.menuUserName}>
                    <span className={styles.menuUserTitle}>{currentUser}</span>
                    <span className={styles.menuUserDetail}>{currentUserEmail}</span>
                  </span>
                </span>
              }
              items={[
                {
                  id: "compact",
                  label: "Compact rows",
                  role: "menuitemcheckbox" as const,
                  checked: compactRows,
                  keepOpen: true,
                  icon: <Rows3 size={16} />,
                  trailing: (
                    <span
                      className={styles.menuSwitch}
                      aria-hidden="true"
                    />
                  ),
                  onSelect: () => setCompactRows((value) => !value),
                },
                {
                  id: "sandbox",
                  label: "Open the sandbox",
                  icon: <FlaskConical size={16} />,
                  onSelect: () => announce("Sandbox opened"),
                },
                {
                  id: "signout",
                  label: "Sign out",
                  danger: true,
                  icon: <LogOut size={16} />,
                  onSelect: () => announce("Signed out"),
                },
              ]}
            >
              <CrmPersonAvatar
                name={currentUser}
                src={
                  currentUser === "Ryan Sullivan"
                    ? "/media/people/ryan-sullivan.svg"
                    : undefined
                }
                size={26}
              />
              <span className={styles.accountText}>
                <span className={styles.accountName}>{currentUser}</span>
                <span className={styles.accountDetail}>{currentUserEmail}</span>
              </span>
              <ChevronsUpDown size={14} className={styles.accountChevron} aria-hidden="true" />
            </CrmMenu>
          </div>
        </aside>

        <div className={styles.body}>
          <div className={styles.content} data-page={page}>
            <CrmPageHeader
              title={headerTitle}
              meta={headerMeta}
              actions={
                page === "tasks" ? (
                  <button
                    type="button"
                    className={styles.iconButton}
                    onClick={toggleRecord}
                    aria-pressed={recordOpen}
                    aria-label={recordOpen ? "Hide record" : "Show record"}
                  >
                    <PanelRight size={16} aria-hidden="true" />
                  </button>
                ) : (
                  headerActions
                )
              }
              onOpenNav={() => {
                setSidebarCollapsed(false);
                setNavOpen(true);
              }}
            />
            <div className={styles.stage}>
              <div className={styles.static}>
                <div className={styles.main} data-page={page}>
                  {page === "people" ? <CrmPeoplePage /> : null}
                  {page === "companies" ? <CrmCompaniesPage /> : null}
                  {page === "deals" ? <CrmDealsPage /> : null}
                  {page === "tasks" ? <CrmTasksPage /> : null}
                </div>
              </div>
            </div>
          </div>
          {recordOpen ? <CrmRecordPanel /> : null}
        </div>
      </div>

      <button
        type="button"
        className={styles.scrim}
        data-for="sidebar"
        data-on={navOpen ? "true" : undefined}
        aria-label="Close navigation"
        onClick={() => setNavOpen(false)}
      />
      <button
        type="button"
        className={styles.scrim}
        data-for="panel"
        data-on={recordOpen ? "true" : undefined}
        aria-label="Close record panel"
        onClick={toggleRecord}
      />
      {toast && !toast.undo ? (
        <div className={styles.toast} role="status">
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
