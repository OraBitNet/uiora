"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronsUpDown, Plus, X } from "lucide-react";
import { cx } from "../../lib/cx";
import { motionTokens } from "../../lib/motion-tokens";
import {
  workspaceFavorites,
  workspaceOptions,
  workspaceProjects,
  workspaceStorage,
  workspaceUser,
  type WorkspaceFavorite,
  type WorkspaceOption,
} from "./sidebar.data";
import {
  InitialAvatar,
  RollingCount,
  SidebarIcon,
  SidebarTip,
} from "./sidebar-primitives";
import styles from "./sidebar.module.css";

const spring = { type: "spring" as const, stiffness: 420, damping: 38, mass: 0.8 };
const projectTones = ["blue", "green", "violet", "amber", "coral", "slate"] as const;
const compactQuery = "(max-width: 640px)";

function subscribeCompact(callback: () => void) {
  const query = window.matchMedia(compactQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function getCompactSnapshot() {
  return window.matchMedia(compactQuery).matches;
}

function WorkspaceMark({
  option,
  small = false,
}: {
  option: WorkspaceOption;
  small?: boolean;
}) {
  return (
    <span
      className={`${styles.wsMark} ${small ? styles.wsMarkSmall : ""}`}
      aria-hidden="true"
    >
      {option.mark === "photo" ? (
        <span className={styles.wsMarkFace} data-photo="">
          <img src={option.photo} alt="" loading="lazy" decoding="async" />
        </span>
      ) : (
        <span className={styles.wsMarkFace} data-logo="" style={{ background: option.color }}>
          {option.mark === "flow" ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 9h9.5a2.75 2.75 0 1 0-2.6-3.6" />
              <path d="M4 12.5h13a2.75 2.75 0 1 1-2.6 3.6" />
              <path d="M4 16h5" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M19.5 4.5C10.5 4.5 5 9 5 15.2c0 1.3.25 2.5.7 3.6 1.3-5 4.8-8.3 9.3-10.3-3.8 2.4-6.6 5.8-7.9 11 1.1.3 2.2.5 3.4.5 5.4 0 9-4.6 9-15.5z" />
            </svg>
          )}
        </span>
      )}
    </span>
  );
}

export interface WorkspaceNavigateTarget {
  workspace: string;
  id: string;
  name: string;
}

export interface WorkspaceSidebarProps {
  /** Extra class on the root element. */
  className?: string;
  /** Called when a favorite or project is opened. */
  onNavigate?: (target: WorkspaceNavigateTarget) => void;
  /** Start as the narrow icon rail. */
  defaultCollapsed?: boolean;
  /** Called when the sidebar collapses or expands. */
  onCollapsedChange?: (collapsed: boolean) => void;
}

type Project = (typeof workspaceProjects)[number];

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest(
      "input, textarea, select, [contenteditable='true'], [role='menu'], [role='dialog']",
    ),
  );
}

function highlightText(text: string, query: string) {
  const normalized = query.trim();
  if (!normalized) return text;
  const index = text.toLowerCase().indexOf(normalized.toLowerCase());
  if (index === -1) return text;
  return (
    <>
      {text.slice(0, index)}
      <mark>{text.slice(index, index + normalized.length)}</mark>
      {text.slice(index + normalized.length)}
    </>
  );
}

export function WorkspaceSidebar({
  className,
  onNavigate,
  defaultCollapsed = false,
  onCollapsedChange,
}: WorkspaceSidebarProps) {
  const reduce = useReducedMotion() ?? false;
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [workspaceId, setWorkspaceId] = useState(workspaceOptions[0].id);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState<WorkspaceFavorite[]>(workspaceFavorites);
  const [projects, setProjects] = useState<Project[]>(workspaceProjects);
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectError, setNewProjectError] = useState("");
  const [userAway, setUserAway] = useState(false);
  const [status, setStatus] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sheetShown, setSheetShown] = useState(false);
  const [currentPage, setCurrentPage] = useState("Checkout redesign");
  const compact = useSyncExternalStore(
    subscribeCompact,
    getCompactSnapshot,
    () => false,
  );
  const navId = useId();
  const projectHelpId = `${navId}-project-help`;
  const rootRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const newProjectRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const switcherRef = useRef<HTMLButtonElement>(null);

  const workspace =
    workspaceOptions.find((option) => option.id === workspaceId) ?? workspaceOptions[0];
  const normalizedQuery = query.trim().toLowerCase();
  const visibleFavorites = favorites.filter(
    (favorite) =>
      favorite.workspace === workspaceId &&
      (!normalizedQuery || favorite.name.toLowerCase().includes(normalizedQuery)),
  );
  const visibleProjects = projects.filter(
    (project) =>
      project.workspace === workspaceId &&
      (!normalizedQuery || project.name.toLowerCase().includes(normalizedQuery)),
  );
  const storagePercent = workspaceStorage.percent;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (isTypingTarget(event.target)) return;
      if (event.key === "[") {
        event.preventDefault();
        if (compact) {
          if (!drawerOpen) {
            setSheetShown(true);
            setDrawerOpen(true);
          }
        } else {
          updateCollapsed(!collapsed);
        }
      } else if (event.key === "Escape") {
        if (drawerOpen) {
          setDrawerOpen(false);
          openerRef.current?.focus();
        } else if (switcherOpen) {
          setSwitcherOpen(false);
          switcherRef.current?.focus();
        } else if (newProjectOpen) {
          closeProjectComposer();
        } else if (query) {
          setQuery("");
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [collapsed, compact, drawerOpen, newProjectOpen, query, switcherOpen]);

  useEffect(() => {
    if (!drawerOpen) return;
    const frame = window.requestAnimationFrame(() => drawerRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [drawerOpen]);

  useEffect(() => {
    if (!compact) {
      setDrawerOpen(false);
      setSheetShown(false);
    }
  }, [compact]);

  useEffect(() => {
    if (!newProjectOpen) return;
    const frame = window.requestAnimationFrame(() => newProjectRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [newProjectOpen]);

  useEffect(() => {
    if (!switcherOpen) return;
    const frame = window.requestAnimationFrame(() => {
      const items = menuRef.current?.querySelectorAll<HTMLElement>("[role='menuitemradio']");
      const selected = menuRef.current?.querySelector<HTMLElement>(
        "[role='menuitemradio'][aria-checked='true']",
      );
      (selected ?? items?.[0])?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [switcherOpen]);

  useEffect(() => {
    if (!switcherOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setSwitcherOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [switcherOpen]);

  function updateCollapsed(next: boolean) {
    setCollapsed(next);
    onCollapsedChange?.(next);
    setStatus(next ? "Sidebar collapsed" : "Sidebar expanded");
  }

  function openTarget(id: string, name: string) {
    onNavigate?.({ workspace: workspaceId, id, name });
    setCurrentPage(name);
    setStatus(`Opened ${name}`);
    if (compact) {
      setDrawerOpen(false);
      openerRef.current?.focus();
    }
  }

  function openDrawer() {
    setSheetShown(true);
    setDrawerOpen(true);
  }

  function closeDrawer() {
    setDrawerOpen(false);
    setSwitcherOpen(false);
    openerRef.current?.focus();
  }

  function onSheetKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeDrawer();
      return;
    }
    if (event.key !== "Tab") return;
    const items = [
      ...(drawerRef.current?.querySelectorAll<HTMLElement>(
        "button:not([disabled]), input:not([disabled]), [href], select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])",
      ) ?? []),
    ];
    if (items.length === 0) {
      event.preventDefault();
      drawerRef.current?.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === drawerRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function moveFavorite(id: string, targetId: string) {
    setFavorites((current) => {
      const sourceIndex = current.findIndex((favorite) => favorite.id === id);
      const targetIndex = current.findIndex((favorite) => favorite.id === targetId);
      if (sourceIndex === -1 || targetIndex === -1 || sourceIndex === targetIndex) {
        return current;
      }
      const next = [...current];
      const [moved] = next.splice(sourceIndex, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  }

  function reorderFavorite(favorite: WorkspaceFavorite, offset: number) {
    const index = visibleFavorites.findIndex((item) => item.id === favorite.id);
    const target = visibleFavorites[index + offset];
    if (!target) return;
    moveFavorite(favorite.id, target.id);
    setStatus(`${favorite.name} moved ${offset < 0 ? "up" : "down"}`);
  }

  function closeProjectComposer() {
    setNewProjectOpen(false);
    setNewProjectName("");
    setNewProjectError("");
  }

  function createProject() {
    const name = newProjectName.trim();
    if (!name) {
      setNewProjectError("Add a project name.");
      newProjectRef.current?.focus();
      return;
    }
    const tone = projectTones[projects.length % projectTones.length];
    const project: Project = {
      id: `project-${Date.now()}`,
      name,
      tone,
      workspace: workspaceId,
    };
    setProjects((current) => [...current, project]);
    closeProjectComposer();
    setStatus(`${name} created`);
  }

  function onMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const items = [...(menuRef.current?.querySelectorAll<HTMLElement>("[role='menuitemradio']") ?? [])];
    const index = items.indexOf(document.activeElement as HTMLElement);
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        items[(index + 1 + items.length) % items.length]?.focus();
        break;
      case "ArrowUp":
        event.preventDefault();
        items[(index - 1 + items.length) % items.length]?.focus();
        break;
      case "Home":
        event.preventDefault();
        items[0]?.focus();
        break;
      case "End":
        event.preventDefault();
        items.at(-1)?.focus();
        break;
      case "Escape":
        event.preventDefault();
        setSwitcherOpen(false);
        switcherRef.current?.focus();
        break;
      case "Tab":
        setSwitcherOpen(false);
        break;
    }
  }

  function renderSidebar(placement: "inline" | "drawer") {
    return (
      <motion.nav
        ref={rootRef}
        id={navId}
        className={cx(styles.wsSidebar, className)}
        aria-label="Workspace"
        data-rail={placement === "inline" && collapsed ? "" : undefined}
        data-placement={placement}
        style={placement === "inline" ? { ["--full" as string]: "272px" } : undefined}
        animate={placement === "inline" ? { width: collapsed ? 64 : 272 } : undefined}
        initial={false}
        transition={reduce ? { duration: 0 } : spring}
      >
      <div className={styles.wsInner}>
        <div className={styles.wsHeader}>
          <div className={styles.wsSwitcherWrap}>
            <button
              ref={switcherRef}
              type="button"
              className={styles.wsSwitcher}
              aria-haspopup="menu"
              aria-expanded={switcherOpen}
              aria-label={`${workspace.name}, ${workspace.plan} plan. Switch workspace`}
              onClick={() => setSwitcherOpen((open) => !open)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  setSwitcherOpen(true);
                }
              }}
            >
              <WorkspaceMark option={workspace} />
              <span className={styles.wsSwitcherText}>
                <span className={styles.wsWorkspaceName}>
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={workspace.id}
                      initial={reduce ? false : { y: 8, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={reduce ? { opacity: 0 } : { y: -8, opacity: 0 }}
                      transition={reduce ? { duration: 0 } : spring}
                    >
                      {workspace.name}
                    </motion.span>
                  </AnimatePresence>
                </span>
                <span className={styles.wsWorkspaceMeta}>
                  {workspace.plan} · {workspace.memberLabel}
                </span>
              </span>
              <ChevronsUpDown size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <AnimatePresence>
              {switcherOpen ? (
                <motion.div
                  ref={menuRef}
                  className={styles.wsMenu}
                  role="menu"
                  aria-label="Workspaces"
                  initial={reduce ? false : { opacity: 0, y: -6, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -3, scale: 0.97 }}
                  transition={reduce ? { duration: 0 } : spring}
                  onKeyDown={onMenuKeyDown}
                >
                  <div className={styles.wsMenuLabel}>Workspaces</div>
                  {workspaceOptions.map((option) => (
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={option.id === workspaceId}
                      className={styles.wsMenuItem}
                      key={option.id}
                      onClick={() => {
                        setWorkspaceId(option.id);
                        setSwitcherOpen(false);
                        setQuery("");
                        setStatus(`Switched to ${option.name}`);
                        switcherRef.current?.focus();
                      }}
                    >
                      <WorkspaceMark option={option} small />
                      <span className={styles.wsMenuText}>
                        <span>{option.name}</span>
                        <small>
                          {option.planLabel} · {option.memberLabel}
                        </small>
                      </span>
                      <span className={styles.wsMenuCheck}>
                        {option.id === workspaceId ? (
                          <Check size={14} aria-hidden="true" />
                        ) : null}
                      </span>
                    </button>
                  ))}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
          <div className={styles.wsSearchRow}>
            <div className={styles.wsSearchClip}>
              <label className={styles.wsSearch}>
                <span className={styles.srOnly}>Search favorites and projects</span>
                <span className={styles.wsSearchShell}>
                  <SidebarIcon name="search" size={16} strokeWidth={1.9} />
                  <input
                    type="search"
                    placeholder="Search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        event.preventDefault();
                        if (compact) {
                          closeDrawer();
                        } else {
                          setQuery("");
                        }
                      }
                    }}
                  />
                  {query ? (
                    <button
                      type="button"
                      className={styles.wsSearchClear}
                      aria-label="Clear search"
                      onClick={() => setQuery("")}
                    >
                      ×
                    </button>
                  ) : null}
                </span>
              </label>
            </div>
            {placement === "drawer" ? (
              <button
                type="button"
                className={styles.wsToggle}
                aria-label="Close sidebar"
                onClick={closeDrawer}
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className={styles.wsToggle}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                aria-expanded={!collapsed}
                aria-keyshortcuts="["
                onClick={() => updateCollapsed(!collapsed)}
              >
                <PanelIcon />
              </button>
            )}
          </div>
        </div>

        <div className={styles.wsScroll}>
          <div className={styles.wsStack}>
            <section className={styles.wsSection} aria-labelledby="ws-favorites">
              <h2 id="ws-favorites" className={styles.wsSectionTitle}>
                <span className={styles.wsSectionLabel}>Favorites</span>
                <span className={styles.wsDivider} aria-hidden="true" />
              </h2>
              <p id="ws-reorder-hint" className={styles.srOnly}>
                Drag, or press Alt with the up and down arrows, to reorder.
              </p>
              {visibleFavorites.length > 0 ? (
                <ul className={styles.wsList} style={{ overflowAnchor: "none" }}>
                  {visibleFavorites.map((favorite) => (
                    <motion.li
                      layout={!reduce}
                      className={styles.wsItem}
                      data-lifted={dragId === favorite.id ? "" : undefined}
                      key={favorite.id}
                    >
                      <SidebarTip
                        label={favorite.name}
                        tipClassName={styles.wsTip}
                        enabled={collapsed}
                      >
                        <button
                          type="button"
                          className={styles.wsRow}
                          aria-describedby="ws-reorder-hint"
                          draggable
                          onDragStart={(event) => {
                            setDragId(favorite.id);
                            event.dataTransfer.effectAllowed = "move";
                            event.dataTransfer.setData("text/plain", favorite.id);
                          }}
                          onDragEnter={() => setDropId(favorite.id)}
                          onDragOver={(event) => {
                            if (dragId && dragId !== favorite.id) event.preventDefault();
                          }}
                          onDrop={(event) => {
                            event.preventDefault();
                            if (dragId && dragId !== favorite.id) {
                              moveFavorite(dragId, favorite.id);
                              setStatus("Favorites reordered");
                            }
                            setDragId(null);
                            setDropId(null);
                          }}
                          onDragEnd={() => {
                            setDragId(null);
                            setDropId(null);
                          }}
                          onKeyDown={(event) => {
                            if (event.altKey && event.key === "ArrowUp") {
                              event.preventDefault();
                              reorderFavorite(favorite, -1);
                            } else if (event.altKey && event.key === "ArrowDown") {
                              event.preventDefault();
                              reorderFavorite(favorite, 1);
                            }
                          }}
                          onClick={() => openTarget(favorite.id, favorite.name)}
                          data-drop={
                            dropId === favorite.id && dragId !== favorite.id ? "over" : undefined
                          }
                        >
                          <span className={styles.wsLead}>
                            <SidebarIcon name={favorite.icon} size={16} />
                          </span>
                          <span className={styles.wsName}>
                            {highlightText(favorite.name, normalizedQuery)}
                          </span>
                        </button>
                      </SidebarTip>
                    </motion.li>
                  ))}
                </ul>
              ) : normalizedQuery ? (
                <div className={styles.wsEmpty}>
                  <div className={styles.wsEmptyBody}>
                    <p>No matches for “{query}”</p>
                    <span>Try a different word or clear the search.</span>
                    <button type="button" className={styles.wsEmptyAction} onClick={() => setQuery("")}>
                      Clear search
                    </button>
                  </div>
                </div>
              ) : (
                <div className={styles.wsEmpty}>
                  <div className={styles.wsEmptyBody}>
                    <p>No favorites yet</p>
                    <span>Pin a page to keep it close.</span>
                  </div>
                </div>
              )}
            </section>

            <section className={styles.wsSection} aria-labelledby="ws-projects">
              <h2 id="ws-projects" className={styles.wsSectionTitle}>
                <span className={styles.wsSectionLabel}>Projects</span>
                <span className={styles.wsDivider} aria-hidden="true" />
              </h2>
              <ul className={styles.wsList}>
                {visibleProjects.map((project) => (
                  <motion.li
                    layout={!reduce}
                    className={styles.wsItem}
                    key={project.id}
                  >
                    <SidebarTip
                      label={project.name}
                      tipClassName={styles.wsTip}
                      enabled={collapsed}
                    >
                      <button
                        type="button"
                        className={styles.wsRow}
                        aria-current={project.id === "checkout-redesign" ? "page" : undefined}
                        onClick={() => openTarget(project.id, project.name)}
                      >
                        {project.id === "checkout-redesign" ? (
                          <span className={styles.wsHighlight} aria-hidden="true" />
                        ) : null}
                        <span className={styles.wsLead}>
                          <span className={styles.wsDot} data-tone={project.tone} />
                        </span>
                        <span
                          className={styles.wsName}
                          data-unread={project.unread ? "" : undefined}
                        >
                          {highlightText(project.name, normalizedQuery)}
                          {project.unread ? (
                            <span className={styles.srOnly}>, new activity</span>
                          ) : null}
                        </span>
                        <span className={styles.wsTrail}>
                          {project.unread ? (
                            <span className={styles.wsUnread} aria-hidden="true" />
                          ) : null}
                        </span>
                        <span className={styles.wsRailDot} aria-hidden="true">
                          {project.unread ? <span className={styles.wsRailDotFace} /> : null}
                        </span>
                      </button>
                    </SidebarTip>
                  </motion.li>
                ))}
              </ul>
              <div className={styles.wsComposerWrap}>
                <form
                  className={styles.wsComposer}
                  data-state={newProjectOpen ? "open" : "idle"}
                  data-invalid={newProjectError ? "" : undefined}
                  onSubmit={(event) => {
                    event.preventDefault();
                    createProject();
                  }}
                >
                  <span className={styles.wsLead} aria-hidden="true">
                    <span className={styles.wsPlus}>
                      <Plus size={15} strokeWidth={1.75} />
                    </span>
                  </span>
                  <span className={styles.wsComposerField}>
                    {newProjectOpen ? (
                      <input
                        ref={newProjectRef}
                        className={styles.wsComposerInput}
                        value={newProjectName}
                        placeholder="New project"
                        aria-label="New project name"
                        aria-invalid={Boolean(newProjectError)}
                        aria-describedby={`${projectHelpId} ws-project-error`}
                        onChange={(event) => {
                          setNewProjectName(event.target.value);
                          if (newProjectError) setNewProjectError("");
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Escape") {
                            event.preventDefault();
                            closeProjectComposer();
                          }
                        }}
                      />
                    ) : (
                      <span className={styles.wsComposerLabel} aria-hidden="true">
                        New project
                      </span>
                    )}
                  </span>
                  <span className={styles.wsComposerNote} aria-hidden="true">
                    {newProjectError}
                  </span>
                  {!newProjectOpen ? (
                    <button
                      type="button"
                      className={styles.wsComposerTrigger}
                      onClick={() => {
                        setNewProjectOpen(true);
                        setNewProjectError("");
                      }}
                    >
                      New project
                    </button>
                  ) : null}
                  <span id="ws-project-error" className={styles.srOnly} role="alert">
                    {newProjectError}
                  </span>
                  <span id={projectHelpId} className={styles.srOnly}>
                    Press Enter to create the project or Escape to cancel.
                  </span>
                </form>
              </div>
            </section>
          </div>
        </div>

        <div className={styles.wsFooter}>
          <div className={styles.wsStorageFold}>
            <div className={styles.wsStorage}>
              <div className={styles.wsStorageHead}>
                <span className={styles.wsStorageLabel}>Storage</span>
                <span className={styles.wsPercent}>
                  <RollingCount value={storagePercent} srText={`${storagePercent}%`} />
                  <span aria-hidden="true">%</span>
                </span>
              </div>
              <div
                className={styles.wsTrack}
                role="meter"
                aria-label="Storage used"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={storagePercent}
                aria-valuetext={`${storagePercent}%, ${workspaceStorage.usedGb} of ${workspaceStorage.totalGb} GB`}
              >
                <span
                  className={styles.wsFill}
                  style={{ transform: `scaleX(${storagePercent / 100})` }}
                />
              </div>
              <span className={styles.wsStorageDetail}>
                {workspaceStorage.usedGb} GB of {workspaceStorage.totalGb} GB
              </span>
            </div>
          </div>
          <button
            type="button"
            className={styles.wsUser}
            aria-label={`${workspaceUser.name}, ${userAway ? "away" : "active"}. ${
              userAway ? "Set status to active" : "Set status to away"
            }`}
            onClick={() => {
              setUserAway((away) => {
                setStatus(away ? "Status set to active" : "Status set to away");
                return !away;
              });
            }}
          >
            <InitialAvatar
              name={workspaceUser.name}
              size="md"
              status={userAway ? "offline" : "online"}
            />
            <span className={styles.wsUserText}>
              <span className={styles.wsUserName}>{workspaceUser.name}</span>
              <span className={styles.wsUserStatus}>{userAway ? "Away" : "Active"}</span>
            </span>
            <span className={styles.wsUserHint}>{userAway ? "Set active" : "Set away"}</span>
          </button>
        </div>
      </div>

      <p className={styles.srOnly} role="status" aria-live="polite">
        {status}
      </p>
      </motion.nav>
    );
  }

  return (
    <>
      {compact ? (
        <div className={styles.wsTopbar}>
          <button
            ref={openerRef}
            type="button"
            className={styles.wsOpener}
            aria-label="Open sidebar"
            aria-expanded={drawerOpen}
            aria-controls={navId}
            aria-keyshortcuts="["
            onClick={() => (drawerOpen ? closeDrawer() : openDrawer())}
          >
            <PanelIcon open />
          </button>
          <WorkspaceMark option={workspace} small />
          <span className={styles.wsTopbarText}>
            <span className={styles.wsTopbarPage}>{currentPage}</span>
            <span className={styles.wsTopbarWorkspace}>{workspace.name}</span>
          </span>
        </div>
      ) : null}
      {compact ? (
        typeof document !== "undefined" ? (
          createPortal(
            <>
              <motion.div
                className={styles.wsBackdrop}
                data-open={drawerOpen ? "" : undefined}
                aria-hidden="true"
                initial={false}
                animate={{ opacity: drawerOpen ? 1 : 0 }}
                transition={
                  reduce
                    ? { duration: 0 }
                    : { duration: motionTokens.duration.standard, ease: motionTokens.ease.standard }
                }
                onClick={closeDrawer}
              />
              <motion.div
                ref={drawerRef}
                className={styles.wsSheet}
                role="dialog"
                aria-modal="true"
                aria-label="Workspace sidebar"
                tabIndex={-1}
                data-shown={sheetShown ? "" : undefined}
                initial={false}
                animate={{ x: drawerOpen ? 0 : "-110%" }}
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 38 }}
                onAnimationComplete={() => {
                  if (!drawerOpen) setSheetShown(false);
                }}
                onKeyDown={onSheetKeyDown}
              >
                {renderSidebar("drawer")}
              </motion.div>
            </>,
            document.body,
          )
        ) : null
      ) : (
        renderSidebar("inline")
      )}
    </>
  );
}

function PanelIcon({ open = false }: { open?: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <rect x="2.75" y="3.75" width="14.5" height="12.5" rx="3.5" />
      <path
        d="M8.25 4.25v11.5"
        style={{
          transform: open ? "translateX(-2.5px)" : undefined,
          transformOrigin: "50% 50%",
          transformBox: "fill-box",
        }}
      />
    </svg>
  );
}

export default WorkspaceSidebar;
