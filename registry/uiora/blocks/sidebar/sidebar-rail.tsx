"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import {
  railPinnedItems,
  railPrimaryItems,
  railProfile,
  railProject,
  railWorkspaceItems,
  type RailNavItem,
} from "./sidebar.data";
import {
  InitialAvatar,
  RollingCount,
  SidebarIcon,
  SidebarTip,
} from "./sidebar-primitives";
import styles from "./sidebar.module.css";

const spring = { type: "spring" as const, stiffness: 420, damping: 38, mass: 0.8 };

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest(
      "input, textarea, select, [contenteditable='true'], [role='menu'], [role='dialog']",
    ),
  );
}

function PanelIcon() {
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
      <path d="M8.25 4.25v11.5" />
    </svg>
  );
}

function RailLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3.5 5.5 19.5 12 15.6z" fill="currentColor" />
      <path d="M12 3.5l6.5 16-6.5-3.9z" fill="currentColor" opacity=".55" />
    </svg>
  );
}

function RailCrumbLabel({ label, reduce }: { label: string; reduce: boolean }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={label}
        className={styles.railCrumbValue}
        initial={reduce ? false : { y: 8 }}
        animate={{ y: 0 }}
        exit={reduce ? undefined : { y: -8, opacity: 0 }}
        transition={reduce ? { duration: 0 } : spring}
      >
        {label}
      </motion.span>
    </AnimatePresence>
  );
}

function isCurrentItem(item: RailNavItem, activeId: string) {
  return (
    item.id === activeId ||
    Boolean(item.children?.some((child) => child.id === activeId))
  );
}

export function SidebarRail() {
  const reduce = useReducedMotion() ?? false;
  const [collapsed, setCollapsed] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [activeId, setActiveId] = useState("checkout-redesign");
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set(["projects"]));
  const [status, setStatus] = useState("");
  const rootRef = useRef<HTMLElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const activeSheetRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new ResizeObserver(([entry]) => {
      const nextNarrow = entry.contentRect.width < 480;
      setNarrow(nextNarrow);
      if (!nextNarrow) setSheetOpen(false);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && sheetOpen) {
        event.preventDefault();
        closeSheet();
        return;
      }
      if (isTypingTarget(event.target)) return;
      if (event.key === "[") {
        event.preventDefault();
        if (narrow) {
          if (sheetOpen) closeSheet();
          else openSheet();
          return;
        }
        if (collapsed) expandSidebar();
        else collapseSidebar();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeId, collapsed, narrow, sheetOpen]);

  useEffect(() => {
    if (!sheetOpen) return;
    const frame = window.requestAnimationFrame(() => activeSheetRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [sheetOpen]);

  function openSheet() {
    restoreFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const activeGroup = railWorkspaceItems.find((item) =>
      item.children?.some((child) => child.id === activeId),
    );
    if (activeGroup) {
      setOpenGroups((current) =>
        current.has(activeGroup.id) ? current : new Set(current).add(activeGroup.id),
      );
    }
    setSheetOpen(true);
  }

  function expandSidebar() {
    const activeGroup = railWorkspaceItems.find((item) =>
      item.children?.some((child) => child.id === activeId),
    );
    if (activeGroup) {
      setOpenGroups((current) =>
        current.has(activeGroup.id) ? current : new Set(current).add(activeGroup.id),
      );
    }
    setCollapsed(false);
    setStatus("Navigation expanded");
  }

  function collapseSidebar() {
    setOpenGroups(new Set());
    setCollapsed(true);
    setStatus("Navigation collapsed");
  }

  function closeSheet() {
    setSheetOpen(false);
    setStatus("Navigation closed");
    const target = restoreFocusRef.current;
    if (target) window.requestAnimationFrame(() => target.focus());
  }

  function selectItem(item: RailNavItem) {
    setActiveId(item.id);
    setStatus(`${item.label} selected`);
    if (narrow) closeSheet();
  }

  function toggleGroup(id: string) {
    setOpenGroups((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function onSheetKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeSheet();
      return;
    }
    if (event.key !== "Tab") return;
    const nodes = [
      ...(sheetRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ) ?? []),
    ].filter((element) => element.getClientRects().length > 0);
    if (nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const activeChild =
    railWorkspaceItems
      .flatMap((item) => (item.children ?? []).map((child) => ({ child, group: item })))
      .find((entry) => entry.child.id === activeId) ?? null;
  const activeTopLevel =
    [...railPrimaryItems, ...railWorkspaceItems, ...railPinnedItems].find((item) =>
      isCurrentItem(item, activeId),
    ) ?? null;
  const currentLabel = activeChild?.child.label ?? activeTopLevel?.label ?? railProject.title;
  const parentLabel = activeChild
    ? activeChild.group.label
    : railPinnedItems.some((item) => item.id === activeId)
      ? "Pinned"
      : null;
  const currentCrumbs = parentLabel
    ? [railProject.workspace, parentLabel, currentLabel]
    : [railProject.workspace, currentLabel];

  function renderItem(item: RailNavItem, inSheet: boolean) {
    const hasChildren = Boolean(item.children?.length);
    const open = openGroups.has(item.id);
    const listId = inSheet ? `rail-${item.id}-list-sheet` : `rail-${item.id}-list`;
    if (hasChildren) {
      return (
        <li key={item.id}>
          <SidebarTip
            label={item.label}
            tipClassName={styles.railTip}
            enabled={collapsed && !inSheet}
          >
            <button
              type="button"
              className={styles.railItem}
              aria-expanded={open}
              aria-controls={listId}
              onClick={() => toggleGroup(item.id)}
            >
              <span className={styles.railIcon}>
                <SidebarIcon name={item.icon} />
              </span>
              <span className={styles.railLabel}>{item.label}</span>
              <span className={styles.railChevron} data-open={open ? "" : undefined}>
                <SidebarIcon name="chevron" size={14} />
              </span>
            </button>
          </SidebarTip>
          <AnimatePresence initial={false}>
            {open ? (
              <motion.ul
                id={listId}
                className={styles.railChildren}
                initial={reduce ? false : { height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={reduce ? { duration: 0 } : spring}
              >
                {item.children?.map((child) => {
                  const childCurrent = child.id === activeId;
                  return (
                    <li key={child.id}>
                      <SidebarTip
                        label={child.label}
                        tipClassName={styles.railTip}
                        enabled={collapsed && !inSheet}
                      >
                        <button
                          ref={inSheet && childCurrent ? activeSheetRef : undefined}
                          type="button"
                          className={`${styles.railItem} ${styles.railNested} ${
                            childCurrent ? styles.railLit : ""
                          }`}
                          aria-current={childCurrent ? "page" : undefined}
                          onClick={() => selectItem({ ...item, ...child, icon: item.icon })}
                        >
                          {childCurrent ? (
                            <span className={styles.railHighlight} aria-hidden="true" />
                          ) : null}
                          <span className={styles.railLabel}>{child.label}</span>
                        </button>
                      </SidebarTip>
                    </li>
                  );
                })}
              </motion.ul>
            ) : null}
          </AnimatePresence>
        </li>
      );
    }

    return (
      <li key={item.id}>
        <SidebarTip
          label={item.label}
          tipClassName={styles.railTip}
          enabled={collapsed && !inSheet}
        >
          <button
            ref={inSheet && item.id === activeId ? activeSheetRef : undefined}
            type="button"
            className={`${styles.railItem} ${item.id === activeId ? styles.railLit : ""}`}
            aria-current={item.id === activeId ? "page" : undefined}
            onClick={() => selectItem(item)}
          >
            {item.id === activeId ? (
              <span className={styles.railHighlight} aria-hidden="true" />
            ) : null}
            <span className={styles.railIcon}>
              <SidebarIcon name={item.icon} />
            </span>
            <span className={styles.railLabel}>
              {item.label}
              {item.count ? (
                <span className={styles.srOnly}>, {item.count} unread</span>
              ) : null}
            </span>
            {item.count ? (
              <span className={styles.railCount} aria-hidden="true">
                <RollingCount value={item.count} srText="" />
              </span>
            ) : null}
            {item.count ? <span className={styles.railDot} aria-hidden="true" /> : null}
          </button>
        </SidebarTip>
      </li>
    );
  }

  function renderNavigation(inSheet: boolean) {
    const suffix = inSheet ? "-sheet" : "";
    return (
      <nav className={styles.railNav} aria-label="Northline">
        <div className={styles.railSection}>
          <ul className={styles.railList} role="list">
            {railPrimaryItems.map((item) => renderItem(item, inSheet))}
          </ul>
        </div>
        <div
          className={styles.railSection}
          role="group"
          aria-labelledby={`rail-workspace-heading${suffix}`}
        >
          <div className={styles.railHeading}>
            <span id={`rail-workspace-heading${suffix}`} className={styles.railHeadingText}>
              Workspace
            </span>
            <span className={styles.railDivider} aria-hidden="true" />
          </div>
          <ul className={styles.railList} role="list">
            {railWorkspaceItems.map((item) => renderItem(item, inSheet))}
          </ul>
        </div>
        <div
          className={styles.railSection}
          role="group"
          aria-labelledby={`rail-pinned-heading${suffix}`}
        >
          <div className={styles.railHeading}>
            <span id={`rail-pinned-heading${suffix}`} className={styles.railHeadingText}>
              Pinned
            </span>
            <span className={styles.railDivider} aria-hidden="true" />
          </div>
          <ul className={styles.railList} role="list">
            {railPinnedItems.map((item) => renderItem(item, inSheet))}
          </ul>
        </div>
        <ul className={`${styles.railList} ${styles.railFooterList}`} role="list">
          <li>
            <SidebarTip
              label="Settings"
              tipClassName={styles.railTip}
              enabled={collapsed && !inSheet}
            >
              <button
                type="button"
                className={styles.railItem}
                onClick={() => setStatus("Settings selected")}
              >
                <span className={styles.railIcon}>
                  <SidebarIcon name="settings" />
                </span>
                <span className={styles.railLabel}>Settings</span>
              </button>
            </SidebarTip>
          </li>
        </ul>
      </nav>
    );
  }

  return (
    <section
      ref={rootRef}
      className={styles.railShell}
      data-collapsed={collapsed ? "" : undefined}
      aria-label="Northline workspace"
    >
      <motion.div
        className={styles.railSlot}
        animate={{ width: collapsed ? 64 : 240 }}
        initial={false}
        transition={reduce ? { duration: 0 } : spring}
      >
        <div
          id="rail-sidebar"
          className={styles.railSidebar}
          data-collapsed={collapsed ? "" : undefined}
          style={{ width: "100%" }}
        >
          <div className={styles.railBrand}>
            <span className={styles.railMark} data-logo="" aria-hidden="true">
              <RailLogo />
            </span>
            <span className={styles.railStack}>
              <strong>Northline</strong>
              <span>Product design</span>
            </span>
          </div>
          {renderNavigation(false)}
          <div className={styles.railProfile}>
            <InitialAvatar name={railProfile.name} status="online" />
            <span className={styles.railStack}>
              <strong>{railProfile.name}</strong>
              <span>{railProfile.role}</span>
            </span>
          </div>
        </div>
      </motion.div>

      <div className={styles.railMain}>
        <header className={styles.railTopbar}>
          <button
            type="button"
            className={`${styles.railIconButton} ${styles.railToggle}`}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            aria-controls="rail-sidebar"
            aria-keyshortcuts="["
            onClick={() => {
              if (collapsed) expandSidebar();
              else collapseSidebar();
            }}
          >
            <PanelIcon />
          </button>
          <button
            type="button"
            className={`${styles.railIconButton} ${styles.railMenuButton}`}
            aria-label="Open navigation"
            aria-haspopup="dialog"
            aria-expanded={sheetOpen}
            aria-keyshortcuts="["
            onClick={openSheet}
          >
            <PanelIcon />
          </button>
          <nav className={styles.railCrumbs} aria-label="Breadcrumb">
            <ol>
              <li className={styles.railCrumbRoot}>{currentCrumbs[0]}</li>
              {currentCrumbs.length === 3 ? (
                <li className={styles.railCrumbParent}>
                  <span className={styles.railCrumbSwap}>
                    <RailCrumbLabel label={currentCrumbs[1]} reduce={reduce} />
                  </span>
                </li>
              ) : null}
              <li className={styles.railCrumbCurrent} aria-current="page">
                <span>
                  <RailCrumbLabel label={currentLabel} reduce={reduce} />
                </span>
              </li>
            </ol>
          </nav>
          <div className={styles.railTeam}>
            <div className={styles.railAvatarGroup} role="group" aria-label="People on this page">
              {railProject.members.slice(0, 3).map((member) => (
                <span className={styles.railAvatarSlot} key={member}>
                  <InitialAvatar name={member} />
                </span>
              ))}
              <span
                className={styles.railAvatarOverflow}
                role="img"
                aria-label="1 more people on this page"
              >
                +1
              </span>
            </div>
          </div>
        </header>

        <div className={styles.railContent}>
          <div className={styles.railSwap}>
            <h2 className={styles.railTitle}>{railProject.title}</h2>
            <p className={styles.railSummary}>{railProject.summary}</p>
          </div>
          <div className={styles.railStats}>
            {railProject.stats.map((stat) => (
              <div className={styles.railStat} key={stat.id}>
                <span className={styles.railStatLabel}>{stat.label}</span>
                <span className={styles.railStatValue}>
                  <RollingCount value={stat.value} />
                </span>
              </div>
            ))}
          </div>
          <div className={styles.railSwap}>
            <div className={styles.railListBlock}>
              <h3 className={styles.railListTitle}>Screens in flight</h3>
              <ul className={styles.railRows} role="list">
                {railProject.screens.map((screen) => (
                  <li className={styles.railRow} key={screen.id}>
                    <InitialAvatar name={screen.person} size="md" />
                    <span className={styles.railRowText}>
                      <strong>{screen.title}</strong>
                      <span>{screen.description}</span>
                    </span>
                    <span className={styles.railBadge} data-tone={screen.tone}>
                      {screen.status}
                    </span>
                    <span className={styles.railWhen}>{screen.when}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {narrow && sheetOpen ? (
          <motion.div
            className={styles.railOverlay}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.16 }}
          >
            <button
              type="button"
              className={styles.railScrim}
              aria-label="Close navigation"
              onClick={closeSheet}
            />
            <motion.div
              ref={sheetRef}
              className={styles.railSheet}
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              initial={reduce ? false : { x: -24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { x: -24, opacity: 0 }}
              transition={reduce ? { duration: 0 } : spring}
              drag={reduce ? false : "x"}
              dragConstraints={{ left: -288, right: 0 }}
              dragElastic={0.08}
              onKeyDown={onSheetKeyDown}
              onDragEnd={(_, info) => {
                if (info.offset.x < -72) closeSheet();
              }}
            >
              <div className={styles.railSheetHead}>
                <div className={styles.railBrand}>
                  <span className={styles.railMark} data-logo="" aria-hidden="true">
                    <RailLogo />
                  </span>
                  <span className={styles.railStack}>
                    <strong>Northline</strong>
                    <span>Product design</span>
                  </span>
                </div>
                <button
                  type="button"
                  className={styles.railIconButton}
                  aria-label="Close navigation"
                  onClick={closeSheet}
                >
                  <X size={18} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
              {renderNavigation(true)}
              <div className={styles.railProfile}>
                <InitialAvatar name={railProfile.name} status="online" />
                <span className={styles.railStack}>
                  <strong>{railProfile.name}</strong>
                  <span>{railProfile.role}</span>
                </span>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <p className={styles.srOnly} role="status" aria-live="polite">
        {status}
      </p>
    </section>
  );
}

export default SidebarRail;
