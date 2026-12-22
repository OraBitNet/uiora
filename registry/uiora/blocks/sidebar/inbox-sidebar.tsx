"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronRight, Ellipsis, Tag, X } from "lucide-react";
import {
  inboxFolders,
  inboxLabels,
  inboxMessages,
  inboxMoreFolders,
  inboxUser,
  type InboxMessage,
} from "./sidebar.data";
import {
  InitialAvatar,
  RollingCount,
  SidebarIcon,
  SidebarTip,
} from "./sidebar-primitives";
import styles from "./sidebar.module.css";

const spring = { type: "spring" as const, stiffness: 420, damping: 38, mass: 0.8 };

export interface InboxSidebarProps {
  /** Start with the sidebar collapsed to its icon rail. */
  defaultCollapsed?: boolean;
  /** Called when the sidebar collapses or expands. */
  onCollapsedChange?: (collapsed: boolean) => void;
}

type ComposerState = {
  mode: "new" | "reply";
  to: string;
  subject: string;
  body: string;
  error: string;
};

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest(
      "input, textarea, select, [contenteditable='true'], [role='menu'], [role='dialog']",
    ),
  );
}

function folderIcon(id: string) {
  switch (id) {
    case "inbox":
      return "inbox";
    case "starred":
      return "star";
    case "snoozed":
      return "clock";
    case "sent":
      return "send";
    case "drafts":
      return "file";
    case "all-mail":
      return "mail";
    case "spam":
      return "shield-alert";
    case "trash":
      return "trash";
    default:
      return "archive";
  }
}

export function InboxSidebar({
  defaultCollapsed = false,
  onCollapsedChange,
}: InboxSidebarProps) {
  const reduce = useReducedMotion() ?? false;
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [mode, setMode] = useState<"wide" | "rail" | "drawer">("wide");
  const [ready, setReady] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [folder, setFolder] = useState("inbox");
  const [labelsOpen, setLabelsOpen] = useState(true);
  const [moreOpen, setMoreOpen] = useState(false);
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const [messages, setMessages] = useState<InboxMessage[]>(inboxMessages);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [composer, setComposer] = useState<ComposerState | null>(null);
  const [moveMenuId, setMoveMenuId] = useState<string | null>(null);
  const [moveMenuPos, setMoveMenuPos] = useState<{ top: number; right: number } | null>(null);
  const [dragMessageId, setDragMessageId] = useState<string | null>(null);
  const [dropFolder, setDropFolder] = useState<string | null>(null);
  const [status, setStatus] = useState("Drag a message onto a folder, or use Move to");
  const rootRef = useRef<HTMLDivElement>(null);
  const toRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const moveMenuRef = useRef<HTMLDivElement>(null);

  const effectiveCollapsed = collapsed || mode === "rail";
  const currentFolder =
    inboxFolders.find((item) => item.id === folder) ??
    inboxMoreFolders.find((item) => item.id === folder);
  const activeLabelData = inboxLabels.find((item) => item.id === activeLabel);

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      const nextMode = width < 640 ? "drawer" : width < 720 ? "rail" : "wide";
      setMode(nextMode);
      if (nextMode !== "drawer") setDrawerOpen(false);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (isTypingTarget(event.target)) return;
      if (event.key === "[") {
        event.preventDefault();
        if (mode === "drawer") {
          setDrawerOpen((open) => !open);
        } else {
          updateCollapsed(!collapsed);
        }
      } else if (event.key === "Escape") {
        if (moveMenuId) {
          setMoveMenuId(null);
        } else if (drawerOpen) {
          setDrawerOpen(false);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [collapsed, drawerOpen, mode, moveMenuId]);

  useEffect(() => {
    if (!composer) return;
    const frame = window.requestAnimationFrame(() => toRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [composer]);

  useEffect(() => {
    if (!moveMenuId) return;
    const frame = window.requestAnimationFrame(() => {
      moveMenuRef.current?.querySelector<HTMLElement>("[role='menuitem']")?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [moveMenuId]);

  useEffect(() => {
    if (!moveMenuId) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Element | null;
      if (moveMenuRef.current?.contains(event.target as Node)) return;
      if (target?.closest("[data-inbox-move-trigger]")) return;
      setMoveMenuId(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [moveMenuId]);

  const labelFiltered = activeLabel
    ? messages.filter((message) => message.label === activeLabel)
    : null;
  const visibleMessages = (labelFiltered ?? messages).filter((message) => {
    if (folder === "starred") return Boolean(message.starred);
    if (folder === "all-mail") return true;
    return message.folder === folder;
  });
  const unreadCount = visibleMessages.filter((message) => message.unread).length;
  const title = activeLabelData?.label ?? currentFolder?.label ?? "Inbox";

  function updateCollapsed(next: boolean) {
    setCollapsed(next);
    onCollapsedChange?.(next);
    setStatus(next ? "Inbox collapsed" : "Inbox expanded");
  }

  function folderCount(id: string) {
    if (id === "starred") return messages.filter((message) => message.starred).length;
    if (id === "sent") return messages.filter((message) => message.folder === "sent").length;
    if (id === "drafts") return messages.filter((message) => message.folder === "drafts").length;
    if (id === "snoozed") return messages.filter((message) => message.folder === "snoozed").length;
    if (id === "archive") return messages.filter((message) => message.folder === "archive").length;
    return messages.filter((message) => message.folder === id && message.unread).length;
  }

  function labelCount(id: string) {
    return messages.filter(
      (message) =>
        message.label === id && message.folder !== "spam" && message.folder !== "trash",
    ).length;
  }

  function openMessage(message: InboxMessage) {
    setSelectedId(message.id);
    setMessages((current) =>
      current.map((item) => (item.id === message.id ? { ...item, unread: false } : item)),
    );
    setStatus(`Opened ${message.subject}`);
  }

  function toggleStar(message: InboxMessage) {
    setMessages((current) =>
      current.map((item) =>
        item.id === message.id ? { ...item, starred: !item.starred } : item,
      ),
    );
    setStatus(message.starred ? `${message.subject} unstarred` : `${message.subject} starred`);
  }

  function moveMessage(messageId: string, nextFolder: string) {
    const message = messages.find((item) => item.id === messageId);
    if (!message) return;
    setMessages((current) =>
      current.map((item) =>
        item.id === messageId ? { ...item, folder: nextFolder, unread: false } : item,
      ),
    );
    const label = inboxFolders.find((item) => item.id === nextFolder)?.label ?? nextFolder;
    setStatus(
      nextFolder === "archive"
        ? `Archived “${message.subject}”`
        : `Moved “${message.subject}” to ${label}`,
    );
    setDropFolder(null);
    setMoveMenuId(null);
  }

  function archiveMessage(message: InboxMessage) {
    moveMessage(message.id, message.folder === "archive" ? "inbox" : "archive");
  }

  function openComposer(mode: "new" | "reply", message?: InboxMessage) {
    setComposer({
      mode,
      to: message ? `${message.sender.toLowerCase().replace(/\s+/g, ".")}@fieldnote.studio` : "",
      subject: message ? `Re: ${message.subject}` : "",
      body: "",
      error: "",
    });
    if (message) setSelectedId(message.id);
  }

  function closeComposer() {
    setComposer(null);
  }

  function saveDraft() {
    if (!composer) return;
    if (composer.body.trim() || composer.subject.trim()) {
      const draft: InboxMessage = {
        id: `draft-${Date.now()}`,
        sender: inboxUser.name,
        subject: composer.subject.trim() || "(No subject)",
        preview: composer.body.trim().slice(0, 96) || "Empty draft",
        time: "Now",
        folder: "drafts",
        label: "design",
        tone: "violet",
      };
      setMessages((current) => [draft, ...current]);
      setStatus("Draft saved");
    } else {
      setStatus("Composer closed");
    }
    closeComposer();
  }

  function sendMessage() {
    if (!composer) return;
    if (!composer.to.trim()) {
      setComposer({ ...composer, error: "Add a recipient." });
      toRef.current?.focus();
      return;
    }
    if (!composer.body.trim()) {
      setComposer({ ...composer, error: "Write a message before sending." });
      bodyRef.current?.focus();
      return;
    }
    const sent: InboxMessage = {
      id: `sent-${Date.now()}`,
      sender: composer.to.trim(),
      subject: composer.subject.trim() || "(No subject)",
      preview: composer.body.trim().slice(0, 96),
      time: "Now",
      folder: "sent",
      label: "design",
      tone: "violet",
    };
    setMessages((current) => [sent, ...current]);
    closeComposer();
    setStatus("Message sent");
  }

  function onComposerKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      saveDraft();
    } else if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      sendMessage();
    }
  }

  function onRowKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>, message: InboxMessage) {
    if (event.key.toLowerCase() === "e") {
      event.preventDefault();
      archiveMessage(message);
    } else if (event.key.toLowerCase() === "s") {
      event.preventDefault();
      toggleStar(message);
    }
  }

  function onMoveMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const items = [...(moveMenuRef.current?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? [])];
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(index + 1 + items.length) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      setMoveMenuId(null);
    }
  }

  return (
    <div ref={rootRef} className={styles.inboxRoot}>
      <section
        className={styles.inboxShell}
        aria-label="Mail"
        data-dragging={dragMessageId ? "" : undefined}
        data-drawer={drawerOpen ? "" : undefined}
        data-ready={ready ? "" : undefined}
        style={{ ["--drawer" as string]: drawerOpen ? 1 : 0 }}
      >
        <button
          type="button"
          className={styles.inboxBackdrop}
          aria-label="Close mail navigation"
          data-open={drawerOpen ? "" : undefined}
          tabIndex={drawerOpen ? 0 : -1}
          onClick={() => setDrawerOpen(false)}
        />
        <motion.aside
          id="inbox-sidebar"
          className={styles.inboxSidebar}
          data-rail={effectiveCollapsed ? "" : undefined}
          data-drawer-mode={mode === "drawer" ? "" : undefined}
          animate={{
            width:
              mode === "drawer"
                ? "min(288px, calc(100cqw - 56px))"
                : effectiveCollapsed
                  ? 64
                  : 240,
          }}
          initial={false}
          transition={reduce ? { duration: 0 } : spring}
        >
          <div className={styles.inboxComposeSlot}>
            {!composer ? (
              <SidebarTip
                label="Compose"
                tipClassName={styles.inboxTip}
                enabled={effectiveCollapsed}
              >
                <motion.button
                  type="button"
                  layoutId={reduce ? undefined : "inbox-compose"}
                  className={styles.inboxCompose}
                  aria-haspopup="dialog"
                  onClick={() => openComposer("new")}
                >
                  <span className={styles.inboxComposeInner}>
                    <SidebarIcon name="pen" size={16} />
                    <span className={styles.inboxComposeText}>Compose</span>
                  </span>
                </motion.button>
              </SidebarTip>
            ) : null}
          </div>

          <nav className={styles.inboxNav} aria-label="Mailboxes">
            <ul className={styles.inboxNavList}>
              {inboxFolders.map((item) => {
                const count = folderCount(item.id);
                const current = !activeLabel && folder === item.id;
                return (
                  <li key={item.id}>
                    <SidebarTip
                      label={item.label}
                      tipClassName={styles.inboxTip}
                      enabled={effectiveCollapsed}
                    >
                      <button
                        type="button"
                        className={styles.inboxNavItem}
                        aria-current={current ? "page" : undefined}
                        data-drop={
                          dragMessageId
                            ? item.id ===
                              messages.find((message) => message.id === dragMessageId)?.folder
                              ? "off"
                              : dropFolder === item.id
                                ? "over"
                                : undefined
                            : undefined
                        }
                        onClick={() => {
                          setFolder(item.id);
                          setActiveLabel(null);
                          setStatus(`${item.label} opened`);
                        }}
                        onDragEnter={() => {
                          if (dragMessageId) setDropFolder(item.id);
                        }}
                        onDragOver={(event) => {
                          if (dragMessageId) event.preventDefault();
                        }}
                        onDragLeave={() => {
                          if (dropFolder === item.id) setDropFolder(null);
                        }}
                        onDrop={(event) => {
                          event.preventDefault();
                          if (dragMessageId) moveMessage(dragMessageId, item.id);
                          setDragMessageId(null);
                        }}
                      >
                        {current ? <span className={styles.inboxNavActive} /> : null}
                        <span className={styles.inboxNavIcon}>
                          <SidebarIcon name={folderIcon(item.id)} />
                        </span>
                        <span className={styles.inboxNavLabel}>{item.label}</span>
                        <span className={styles.inboxNavTrail}>
                          {count > 0 ? (
                            <span
                              className={styles.inboxNavCount}
                              data-strong={item.strong ? "" : undefined}
                            >
                              <RollingCount value={count} />
                            </span>
                          ) : null}
                        </span>
                        {item.count ? (
                          <span className={styles.inboxNavDot} aria-hidden="true" />
                        ) : null}
                      </button>
                    </SidebarTip>
                  </li>
                );
              })}
            </ul>

            <div className={styles.inboxSection}>
              <span className={styles.inboxSectionRule} aria-hidden="true" />
              <SidebarTip
                label="Labels"
                tipClassName={styles.inboxTip}
                enabled={effectiveCollapsed}
              >
                <button
                  type="button"
                  className={styles.inboxSectionToggle}
                  aria-expanded={labelsOpen}
                  aria-controls="inbox-labels"
                  data-active={activeLabel ? "" : undefined}
                  onClick={() => setLabelsOpen((open) => !open)}
                >
                  <Tag
                    className={styles.inboxSectionIcon}
                    size={16}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className={styles.inboxSectionTitle}>Labels</span>
                  <ChevronRight
                    className={styles.inboxChevron}
                    size={14}
                    aria-hidden="true"
                  />
                </button>
              </SidebarTip>
              <AnimatePresence initial={false}>
                {labelsOpen ? (
                  <motion.div
                    id="inbox-labels"
                    className={styles.inboxSectionBody}
                    initial={reduce ? false : { height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={reduce ? { duration: 0 } : spring}
                  >
                    <ul className={styles.inboxNavList}>
                      {inboxLabels.map((label) => {
                        const count = labelCount(label.id);
                        return (
                          <li key={label.id}>
                            <SidebarTip
                              label={label.label}
                              tipClassName={styles.inboxTip}
                              enabled={effectiveCollapsed}
                            >
                              <button
                                type="button"
                                className={styles.inboxNavItem}
                                aria-current={activeLabel === label.id ? "page" : undefined}
                                onClick={() => {
                                  setActiveLabel((current) =>
                                    current === label.id ? null : label.id,
                                  );
                                  setStatus(`${label.label} selected`);
                                }}
                              >
                                {activeLabel === label.id ? (
                                  <span className={styles.inboxNavActive} />
                                ) : null}
                                <span className={styles.inboxNavIcon}>
                                  <i className={styles.inboxSwatch} data-tone={label.tone} />
                                </span>
                                <span className={styles.inboxNavLabel}>{label.label}</span>
                                <span className={styles.inboxNavTrail}>
                                  <span className={styles.inboxNavCount}>
                                    <RollingCount value={count} />
                                  </span>
                                </span>
                              </button>
                            </SidebarTip>
                          </li>
                        );
                      })}
                    </ul>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <div className={styles.inboxSection}>
              <span className={styles.inboxSectionRule} aria-hidden="true" />
              <SidebarTip
                label="More"
                tipClassName={styles.inboxTip}
                enabled={effectiveCollapsed}
              >
                <button
                  type="button"
                  className={styles.inboxSectionToggle}
                  aria-expanded={moreOpen}
                  aria-controls="inbox-more"
                  onClick={() => setMoreOpen((open) => !open)}
                >
                  <Ellipsis
                    className={styles.inboxSectionIcon}
                    size={16}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className={styles.inboxSectionTitle}>More</span>
                  <ChevronRight
                    className={styles.inboxChevron}
                    size={14}
                    aria-hidden="true"
                  />
                </button>
              </SidebarTip>
              <AnimatePresence initial={false}>
                {moreOpen ? (
                  <motion.div
                    id="inbox-more"
                    className={styles.inboxSectionBody}
                    initial={reduce ? false : { height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={reduce ? { duration: 0 } : spring}
                  >
                    <ul className={styles.inboxNavList}>
                      {inboxMoreFolders.map((item) => {
                        const count = folderCount(item.id);
                        const current = !activeLabel && folder === item.id;
                        return (
                          <li key={item.id}>
                            <SidebarTip
                              label={item.label}
                              tipClassName={styles.inboxTip}
                              enabled={effectiveCollapsed}
                            >
                              <button
                                type="button"
                                className={styles.inboxNavItem}
                                aria-current={current ? "page" : undefined}
                                onClick={() => {
                                  setFolder(item.id);
                                  setActiveLabel(null);
                                  setStatus(`${item.label} opened`);
                                }}
                              >
                                {current ? <span className={styles.inboxNavActive} /> : null}
                                <span className={styles.inboxNavIcon}>
                                  <SidebarIcon name={folderIcon(item.id)} />
                                </span>
                                <span className={styles.inboxNavLabel}>{item.label}</span>
                                <span className={styles.inboxNavTrail}>
                                  {count > 0 ? (
                                    <span
                                      className={styles.inboxNavCount}
                                      data-strong={item.strong ? "" : undefined}
                                    >
                                      <RollingCount value={count} />
                                    </span>
                                  ) : null}
                                </span>
                                {item.count ? (
                                  <span className={styles.inboxNavDot} aria-hidden="true" />
                                ) : null}
                              </button>
                            </SidebarTip>
                          </li>
                        );
                      })}
                    </ul>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </nav>

          <SidebarTip
            label={inboxUser.name}
            tipClassName={styles.inboxTip}
            enabled={effectiveCollapsed}
          >
            <div className={styles.inboxAccount}>
              <InitialAvatar name={inboxUser.name} status="online" />
              <span className={styles.inboxAccountText}>
                <span>{inboxUser.name}</span>
                <span>{inboxUser.email}</span>
              </span>
            </div>
          </SidebarTip>
        </motion.aside>

        <div className={styles.inboxPane}>
          <header className={styles.inboxPaneHeader}>
            <div className={styles.inboxPaneTitle}>
              <button
                type="button"
                className={styles.inboxPaneToggle}
                aria-label={
                  mode === "drawer"
                    ? "Open mailboxes"
                    : effectiveCollapsed
                      ? "Expand sidebar"
                      : "Collapse sidebar"
                }
                aria-expanded={mode === "drawer" ? drawerOpen : !effectiveCollapsed}
                aria-controls="inbox-sidebar"
                aria-keyshortcuts="["
                onClick={() => {
                  if (mode === "drawer") setDrawerOpen(true);
                  else updateCollapsed(!collapsed);
                }}
              >
                <PanelIcon />
              </button>
              <h2 id="inbox-title" className={styles.inboxTitle} tabIndex={-1}>
                <span className={styles.inboxTitleText}>{title}</span>
              </h2>
            </div>
            <p className={styles.inboxSummary}>
              <span>{visibleMessages.length} messages</span>
              {unreadCount > 0 ? (
                <span className={styles.inboxUnreadClause}>
                  , <span>{unreadCount} unread</span>
                </span>
              ) : null}
            </p>
            {mode === "drawer" ? (
              <div className={styles.inboxHeaderCompose}>
                {!composer ? (
                  <button
                    type="button"
                    className={styles.inboxCompose}
                    aria-label="Compose"
                    onClick={() => openComposer("new")}
                  >
                    <SidebarIcon name="pen" size={16} />
                  </button>
                ) : null}
              </div>
            ) : null}
          </header>

          <div className={styles.inboxViewport}>
            <ul className={styles.inboxList} aria-labelledby="inbox-title">
              <AnimatePresence initial={false}>
                {visibleMessages.map((message) => (
                  <motion.li
                    layout={!reduce}
                    initial={reduce ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    transition={reduce ? { duration: 0 } : spring}
                    className={styles.inboxRow}
                    data-unread={message.unread ? "" : undefined}
                    data-selected={selectedId === message.id ? "" : undefined}
                    data-dragging={dragMessageId === message.id ? "" : undefined}
                    key={message.id}
                  >
                    <button
                      type="button"
                      className={styles.inboxRowMain}
                      aria-keyshortcuts="E S"
                      aria-label={`${message.sender}: ${message.subject}${
                        message.unread ? ", unread" : ""
                      }, labeled ${inboxLabels.find((label) => label.id === message.label)?.label ?? ""}`}
                      draggable={mode !== "drawer"}
                      onDragStart={(event) => {
                        setDragMessageId(message.id);
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("text/plain", message.id);
                      }}
                      onDragEnd={() => {
                        setDragMessageId(null);
                        setDropFolder(null);
                      }}
                      onClick={() => openMessage(message)}
                      onKeyDown={(event) => onRowKeyDown(event, message)}
                    >
                      {message.unread ? <span className={styles.inboxDot} /> : null}
                      <InitialAvatar name={message.sender} size="md" />
                      <span className={styles.inboxRowText}>
                        <span className={styles.inboxRowTop}>
                          <span className={styles.inboxSender}>{message.sender}</span>
                          <span className={styles.inboxRowLabels} aria-hidden="true">
                            <i className={styles.inboxSwatch} data-tone={message.label} />
                          </span>
                          <span className={styles.inboxMeta}>
                            {message.starred ? (
                              <span className={styles.inboxStarMark} aria-hidden="true">
                                <SidebarIcon name="star" size={12} />
                              </span>
                            ) : null}
                            <time>{message.time}</time>
                          </span>
                        </span>
                        <span className={styles.inboxLine}>
                          <span className={styles.inboxSubject}>{message.subject}</span>
                          <span className={styles.inboxPreview}>{message.preview}</span>
                        </span>
                      </span>
                    </button>
                    <div className={styles.inboxActions}>
                      <button
                        type="button"
                        className={styles.inboxAction}
                        aria-label={
                          message.starred
                            ? `Unstar “${message.subject}”`
                            : `Star “${message.subject}”`
                        }
                        aria-pressed={Boolean(message.starred)}
                        onClick={() => toggleStar(message)}
                      >
                        <SidebarIcon
                          name="star"
                          size={16}
                          strokeWidth={message.starred ? 2 : 1.75}
                        />
                      </button>
                      <button
                        type="button"
                        className={styles.inboxAction}
                        aria-label={`Archive: “${message.subject}”`}
                        onClick={() => archiveMessage(message)}
                      >
                        <SidebarIcon name="archive" size={16} />
                      </button>
                      <button
                        type="button"
                        className={styles.inboxAction}
                        aria-label={`Move “${message.subject}”`}
                        aria-haspopup="menu"
                        aria-expanded={moveMenuId === message.id}
                        data-inbox-move-trigger=""
                        onClick={(event) => {
                          if (moveMenuId === message.id) {
                            setMoveMenuId(null);
                            return;
                          }
                          const rect = event.currentTarget.getBoundingClientRect();
                          setMoveMenuPos({
                            top: rect.bottom + 4,
                            right: Math.max(8, window.innerWidth - rect.right),
                          });
                          setMoveMenuId(message.id);
                        }}
                      >
                        <SidebarIcon name="folder-input" size={16} />
                      </button>
                    </div>
                    {typeof document !== "undefined" && moveMenuId === message.id && moveMenuPos
                      ? createPortal(
                          <motion.div
                            ref={moveMenuRef}
                            className={styles.inboxMenu}
                            role="menu"
                            aria-label={`Move “${message.subject}”`}
                            style={{
                              position: "fixed",
                              top: moveMenuPos.top,
                              right: moveMenuPos.right,
                            }}
                            initial={reduce ? false : { opacity: 0, scale: 0.96, y: -2 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            onKeyDown={onMoveMenuKeyDown}
                          >
                            <div className={styles.inboxMenuLabel}>Move to</div>
                            {inboxFolders
                              .filter((item) => item.id !== message.folder)
                              .map((item) => (
                                <button
                                  type="button"
                                  role="menuitem"
                                  className={styles.inboxMenuItem}
                                  key={item.id}
                                  onClick={() => moveMessage(message.id, item.id)}
                                >
                                  <SidebarIcon name={folderIcon(item.id)} size={15} />
                                  {item.label}
                                  <span className={styles.inboxMenuCheck}>
                                    {message.folder === item.id ? <Check size={13} /> : null}
                                  </span>
                                </button>
                              ))}
                          </motion.div>,
                          document.body,
                        )
                      : null}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            {visibleMessages.length === 0 ? (
              <div className={styles.inboxEmpty}>
                <SidebarIcon name="inbox" size={28} strokeWidth={1.5} />
                <p>No messages here</p>
                <span>Try another folder or clear the label filter.</span>
              </div>
            ) : null}
          </div>

          <div className={styles.inboxStatusBar}>
            <p className={styles.srOnly} role="status" aria-live="polite">
              {status}
            </p>
            <p className={styles.inboxStatusText} aria-hidden="true">
              <span>{status}</span>
            </p>
          </div>
        </div>

        <AnimatePresence>
          {composer ? (
            <motion.div
              className={styles.inboxComposer}
              role="dialog"
              aria-modal="false"
              aria-labelledby="inbox-composer-title"
              layoutId={reduce ? undefined : "inbox-compose"}
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
              transition={reduce ? { duration: 0 } : spring}
              onKeyDown={onComposerKeyDown}
            >
              <form
                className={styles.inboxComposerForm}
                onSubmit={(event) => {
                  event.preventDefault();
                  sendMessage();
                }}
              >
                <header className={styles.inboxComposerHeader}>
                  <h3 id="inbox-composer-title">
                    {composer.mode === "reply" ? "Reply" : "New message"}
                  </h3>
                  <button
                    type="button"
                    className={styles.inboxAction}
                    aria-label="Close and save draft"
                    onClick={saveDraft}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </header>
                <label className={styles.inboxField} data-invalid={!composer.to && composer.error ? "" : undefined}>
                  <span>To</span>
                  <input
                    ref={toRef}
                    value={composer.to}
                    placeholder="name@company.com"
                    aria-label="To"
                    onChange={(event) => setComposer({ ...composer, to: event.target.value, error: "" })}
                  />
                  <span />
                </label>
                <label className={styles.inboxField}>
                  <span>Subject</span>
                  <input
                    value={composer.subject}
                    placeholder="Subject"
                    aria-label="Subject"
                    onChange={(event) => setComposer({ ...composer, subject: event.target.value })}
                  />
                  <span />
                </label>
                {composer.error ? (
                  <p className={styles.inboxError} role="alert">
                    {composer.error}
                  </p>
                ) : null}
                <textarea
                  ref={bodyRef}
                  className={styles.inboxBody}
                  value={composer.body}
                  placeholder="Write a message…"
                  aria-label="Message body"
                  onChange={(event) => setComposer({ ...composer, body: event.target.value, error: "" })}
                />
                <footer className={styles.inboxComposerFooter}>
                  <button
                    type="button"
                    className={styles.inboxComposerSecondary}
                    onClick={saveDraft}
                  >
                    Save draft
                  </button>
                  <span className={styles.inboxComposerNote}>Cmd/Ctrl + Enter to send</span>
                  <button type="submit" className={styles.inboxComposerSend}>
                    <SidebarIcon name="send" size={14} />
                    Send
                  </button>
                </footer>
              </form>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </section>
    </div>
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

export default InboxSidebar;
