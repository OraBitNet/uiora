"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Copy,
  Menu,
  TableOfContents,
} from "lucide-react";
import {
  docsArticle,
  docsGroups,
  docsVersions,
  type DocsGroup,
  type DocsPage,
} from "./sidebar.data";
import { InitialAvatar, SidebarIcon, SidebarTip } from "./sidebar-primitives";
import styles from "./sidebar.module.css";

const spring = { type: "spring" as const, stiffness: 420, damping: 38, mass: 0.8 };

export interface DocsSidebarProps {
  /** Start with the navigation collapsed to its icon rail. */
  defaultCollapsed?: boolean;
  /** Called when the navigation collapses or expands. */
  onCollapsedChange?: (collapsed: boolean) => void;
}

type NavEntry = {
  key: string;
  type: "group" | "page";
  group: DocsGroup;
  page?: DocsPage;
};

function findPage(pageId: string) {
  for (const group of docsGroups) {
    const page = group.pages.find((item) => item.id === pageId);
    if (page) return { group, page };
  }
  return null;
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest(
      "input, textarea, select, [contenteditable='true'], [role='menu'], [role='dialog']",
    ),
  );
}

function highlightText(text: string, query: string) {
  if (!query) return text;
  const index = text.toLowerCase().indexOf(query.toLowerCase());
  if (index === -1) return text;
  return (
    <>
      {text.slice(0, index)}
      <mark>{text.slice(index, index + query.length)}</mark>
      {text.slice(index + query.length)}
    </>
  );
}

function renderInlineCode(text: string): ReactNode {
  const tokens = [
    "Halden-Signature",
    "whsec_",
    "halden listen --forward-to localhost:3000/webhooks",
    "timingSafeEqual",
    "tolerance",
    "HMAC-SHA256",
    "HMAC SHA-256",
    "t",
    "v1",
  ];
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}_])(${tokens
      .sort((left, right) => right.length - left.length)
      .map((token) => token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("|")})(?![\\p{L}\\p{N}_])`,
    "gu",
  );
  return text.split(pattern).map((part, index) =>
    tokens.includes(part) ? (
      <code className={styles.docsInlineCode} key={`${part}-${index}`}>
        {part}
      </code>
    ) : (
      part
    ),
  );
}

function CodeBlock({
  label,
  language,
  code,
  onStatus,
}: {
  label: string;
  language: string;
  code: string;
  onStatus: (message: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <section className={styles.docsCodeBlock} aria-label={`${label} source code`}>
      <header className={styles.docsCodeHeader}>
        <span className={styles.docsCodeFile}>
          <SidebarIcon name="file-code" size={16} />
          <span>{label}</span>
          <span className={styles.docsCodeLanguage}>{language}</span>
        </span>
        <button
          type="button"
          className={styles.docsCodeCopy}
          aria-label="Copy code"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopied(true);
              onStatus("Code copied");
              window.setTimeout(() => setCopied(false), 1600);
            } catch {
              onStatus("Could not copy code");
            }
          }}
        >
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          <span>{copied ? "Copied" : "Copy code"}</span>
        </button>
      </header>
      <pre className={styles.docsCodePre} tabIndex={0}>
        <code>{code}</code>
      </pre>
    </section>
  );
}

export function DocsSidebar({
  defaultCollapsed = false,
  onCollapsedChange,
}: DocsSidebarProps) {
  const reduce = useReducedMotion() ?? false;
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [mobile, setMobile] = useState(false);
  const [wide, setWide] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(
    new Set(docsGroups.filter((group) => group.open).map((group) => group.id)),
  );
  const [query, setQuery] = useState("");
  const [selectedPageId, setSelectedPageId] = useState("verify-signatures");
  const [activeKey, setActiveKey] = useState("verify-signatures");
  const [version, setVersion] = useState(docsVersions[0].value);
  const [versionOpen, setVersionOpen] = useState(false);
  const [versionMenuPos, setVersionMenuPos] = useState<{ top: number; right: number } | null>(
    null,
  );
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [activeOutline, setActiveOutline] = useState(0);
  const [indicator, setIndicator] = useState({ top: 0, height: 0 });
  const [status, setStatus] = useState("");
  const rootRef = useRef<HTMLElement>(null);
  const treeRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const outlineBodyRef = useRef<HTMLDivElement>(null);
  const versionMenuRef = useRef<HTMLDivElement>(null);
  const versionTriggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const scrollFrame = useRef<number | null>(null);

  const selected = findPage(selectedPageId);
  const isArticle = selectedPageId === "verify-signatures";
  const currentVersion = docsVersions.find((item) => item.value === version);
  const latestVersion = docsVersions[0];
  const normalizedQuery = query.trim().toLowerCase();

  const visibleGroups = docsGroups
    .map((group) => {
      const groupMatches = group.label.toLowerCase().includes(normalizedQuery);
      const pages = normalizedQuery
        ? groupMatches
          ? group.pages
          : group.pages.filter(
              (page) =>
                page.label.toLowerCase().includes(normalizedQuery) ||
                Boolean(page.description?.toLowerCase().includes(normalizedQuery)),
            )
        : group.pages;
      if (normalizedQuery && !groupMatches && pages.length === 0) return null;
      return { group, pages, groupMatches };
    })
    .filter((entry): entry is { group: DocsGroup; pages: DocsPage[]; groupMatches: boolean } =>
      Boolean(entry),
    );

  const navEntries: NavEntry[] = [];
  for (const { group, pages } of visibleGroups) {
    navEntries.push({ key: group.id, type: "group", group });
    const open = normalizedQuery ? true : !collapsed && expanded.has(group.id);
    if (open) {
      for (const page of pages) {
        navEntries.push({ key: page.id, type: "page", group, page });
      }
    }
  }
  const pageMatchCount = normalizedQuery
    ? visibleGroups.reduce((count, entry) => count + entry.pages.length, 0)
    : 0;

  const outline = isArticle ? docsArticle.outline : [{ id: "top", label: "Overview" }];
  const currentSection =
    outline[activeOutline]?.label ?? outline[0]?.label ?? docsArticle.title;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      setMobile(width < 480);
      setWide(width >= 1000);
      if (width >= 480) setMobileNavOpen(false);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (isTypingTarget(event.target)) return;
      if (event.key === "[") {
        event.preventDefault();
        if (mobile) {
          setMobileNavOpen((open) => !open);
        } else {
          updateCollapsed(!collapsed);
        }
      } else if (event.key === "Escape") {
        if (versionOpen) {
          setVersionOpen(false);
          versionTriggerRef.current?.focus();
        } else if (mobileNavOpen) {
          setMobileNavOpen(false);
        } else if (query) {
          setQuery("");
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [collapsed, mobile, mobileNavOpen, query, versionOpen]);

  useEffect(() => {
    if (!versionOpen) return;
    const frame = window.requestAnimationFrame(() => {
      versionMenuRef.current
        ?.querySelector<HTMLElement>("[role='menuitemradio'][aria-checked='true']")
        ?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [versionOpen]);

  useEffect(() => {
    if (!versionOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (
        !rootRef.current?.contains(event.target as Node) &&
        !versionMenuRef.current?.contains(event.target as Node)
      ) {
        setVersionOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [versionOpen]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const frame = window.requestAnimationFrame(() => searchRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [mobileNavOpen]);

  useEffect(() => {
    return () => {
      if (scrollFrame.current !== null) window.cancelAnimationFrame(scrollFrame.current);
    };
  }, []);

  useEffect(() => {
    const body = outlineBodyRef.current;
    if (!body) return;
    const links = [...body.querySelectorAll<HTMLElement>("[data-outline-link]")];
    const active = links[activeOutline];
    if (!active) return;
    const bodyRect = body.getBoundingClientRect();
    const rect = active.getBoundingClientRect();
    setIndicator({ top: rect.top - bodyRect.top, height: rect.height });
  }, [activeOutline, outline.length, wide, mobile]);

  function updateCollapsed(next: boolean) {
    setCollapsed(next);
    onCollapsedChange?.(next);
    setStatus(next ? "Documentation navigation collapsed" : "Documentation navigation expanded");
  }

  function toggleGroup(id: string) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function focusNav(key: string) {
    setActiveKey(key);
    window.requestAnimationFrame(() => {
      treeRef.current
        ?.querySelector<HTMLElement>(`[data-nav-key="${key}"]`)
        ?.focus();
    });
  }

  function navigatePage(pageId: string) {
    const target = findPage(pageId);
    if (!target) return;
    setSelectedPageId(pageId);
    setActiveKey(pageId);
    setExpanded((current) => new Set(current).add(target.group.id));
    setStatus(`Opened ${target.page.label}`);
    setMobileNavOpen(false);
    setActiveOutline(0);
    window.requestAnimationFrame(() => {
      scrollerRef.current?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    });
  }

  function onNavKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>, entry: NavEntry) {
    const index = navEntries.findIndex((item) => item.key === entry.key);
    const open = expanded.has(entry.group.id) || Boolean(normalizedQuery);
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (navEntries[index + 1]) focusNav(navEntries[index + 1].key);
        break;
      case "ArrowUp":
        event.preventDefault();
        if (navEntries[index - 1]) focusNav(navEntries[index - 1].key);
        break;
      case "Home":
        event.preventDefault();
        if (navEntries[0]) focusNav(navEntries[0].key);
        break;
      case "End":
        event.preventDefault();
        {
          const last = navEntries.at(-1);
          if (last) focusNav(last.key);
        }
        break;
      case "ArrowRight": {
        event.preventDefault();
        if (entry.type === "group") {
          if (!open) toggleGroup(entry.group.id);
          else {
            const firstPage = navEntries[index + 1];
            if (firstPage?.type === "page") focusNav(firstPage.key);
          }
        }
        break;
      }
      case "ArrowLeft":
        event.preventDefault();
        if (entry.type === "page") {
          focusNav(entry.group.id);
        } else if (open) {
          toggleGroup(entry.group.id);
        }
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (entry.type === "group") toggleGroup(entry.group.id);
        else if (entry.page) navigatePage(entry.page.id);
        break;
    }
  }

  function onFilterKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    const firstPage = navEntries.find((entry) => entry.type === "page");
    const firstEntry = firstPage ?? navEntries[0];
    if (event.key === "ArrowDown" && firstEntry) {
      event.preventDefault();
      focusNav(firstEntry.key);
    } else if (event.key === "Enter" && firstPage?.page) {
      event.preventDefault();
      navigatePage(firstPage.page.id);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setQuery("");
    }
  }

  function scrollToOutline(index: number) {
    const scroller = scrollerRef.current;
    const heading = scroller?.querySelector<HTMLElement>(`[data-outline-index="${index}"]`);
    if (!scroller || !heading) return;
    const offset =
      heading.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 20;
    scroller.scrollTo({ top: offset, behavior: reduce ? "auto" : "smooth" });
    setActiveOutline(index);
  }

  function onArticleScroll() {
    if (scrollFrame.current !== null) return;
    scrollFrame.current = window.requestAnimationFrame(() => {
      scrollFrame.current = null;
      const scroller = scrollerRef.current;
      if (!scroller) return;
      const headings = [
        ...scroller.querySelectorAll<HTMLElement>("[data-outline-index]"),
      ];
      const top = scroller.getBoundingClientRect().top + 64;
      let next = 0;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= top) {
          next = Number(heading.dataset.outlineIndex ?? 0);
        }
      }
      setActiveOutline(next);
    });
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}${window.location.pathname}#${selectedPageId}`,
      );
      setStatus("Link copied");
    } catch {
      setStatus("Could not copy link");
    }
  }

  function onVersionMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const items = [
      ...(versionMenuRef.current?.querySelectorAll<HTMLElement>("[role='menuitemradio']") ?? []),
    ];
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(index + 1 + items.length) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      setVersionOpen(false);
      versionTriggerRef.current?.focus();
    }
  }

  function openVersionMenu() {
    const rect = versionTriggerRef.current?.getBoundingClientRect();
    if (rect) {
      setVersionMenuPos({
        top: rect.bottom + 4,
        right: Math.max(8, window.innerWidth - rect.right),
      });
    }
    setVersionOpen(true);
  }

  function selectVersion(next: string) {
    setVersion(next);
    setVersionOpen(false);
    setStatus(`Showing ${next}`);
    versionTriggerRef.current?.focus();
  }

  function renderTree() {
    if (visibleGroups.length === 0) {
      return (
        <div className={styles.docsEmpty}>
          <div className={styles.docsEmptyBody}>
            <p>No pages match “{query}”</p>
            <span>Try a broader word, or clear the filter.</span>
            <button type="button" className={styles.docsEmptyAction} onClick={() => setQuery("")}>
              Clear filter
            </button>
          </div>
        </div>
      );
    }
    return visibleGroups.map(({ group, pages, groupMatches }) => {
      const open = normalizedQuery ? true : expanded.has(group.id);
      const holds = pages.some((page) => page.id === selectedPageId);
      return (
        <div className={styles.docsGroupInner} key={group.id}>
          <SidebarTip
            label={group.label}
            tipClassName={styles.docsTip}
            enabled={collapsed && !mobile}
          >
            <button
              type="button"
              className={styles.docsGroupButton}
              data-nav-key={group.id}
              data-holds={holds ? "" : undefined}
              aria-expanded={collapsed && !mobile ? false : open}
              aria-controls={`docs-group-${group.id}`}
              tabIndex={activeKey === group.id ? 0 : -1}
              onClick={() => {
                setActiveKey(group.id);
                if (collapsed && !mobile) {
                  setExpanded((current) => new Set(current).add(group.id));
                  updateCollapsed(false);
                } else {
                  toggleGroup(group.id);
                }
              }}
              onKeyDown={(event) =>
                onNavKeyDown(event, { key: group.id, type: "group", group })
              }
            >
              <span className={styles.docsGroupIcon}>
                <SidebarIcon name={group.icon} size={16} />
              </span>
              <span className={styles.docsGroupLabel}>
                {highlightText(group.label, groupMatches ? normalizedQuery : "")}
              </span>
              {holds && !open ? (
                <span className={styles.docsActiveDot} aria-hidden="true" />
              ) : null}
              <ChevronRight className={styles.docsChevron} size={14} aria-hidden="true" />
            </button>
          </SidebarTip>
          <AnimatePresence initial={false}>
            {open && !(collapsed && !mobile) ? (
              <motion.div
                initial={reduce ? false : { height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={reduce ? { duration: 0 } : spring}
              >
                <ul id={`docs-group-${group.id}`} className={styles.docsPages}>
                  {pages.map((page) => {
                    const current = page.id === selectedPageId;
                    return (
                      <li key={page.id}>
                        <button
                          type="button"
                          className={styles.docsPage}
                          data-nav-key={page.id}
                          aria-current={current ? "page" : undefined}
                          tabIndex={activeKey === page.id ? 0 : -1}
                          onClick={() => navigatePage(page.id)}
                          onKeyDown={(event) =>
                            onNavKeyDown(event, {
                              key: page.id,
                              type: "page",
                              group,
                              page,
                            })
                          }
                        >
                          {current ? (
                            <span className={styles.docsPageHighlight} aria-hidden="true" />
                          ) : null}
                          <span className={styles.docsPageText}>
                            <span className={styles.docsPageTitle}>
                              {highlightText(page.label, normalizedQuery)}
                            </span>
                            {page.description &&
                            normalizedQuery &&
                            page.description.toLowerCase().includes(normalizedQuery) ? (
                              <span className={styles.docsPageHeading}>
                                {highlightText(page.description, normalizedQuery)}
                              </span>
                            ) : null}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      );
    });
  }

  const articleTitle = isArticle ? docsArticle.title : (selected?.page.label ?? docsArticle.title);
  const articleLede = isArticle
    ? docsArticle.lede
    : "This page is ready for your documentation source. Keep the same layout and connect the article body to your content pipeline.";
  const articleSections = isArticle ? docsArticle.sections : [];

  return (
    <section ref={rootRef} className={styles.docsRoot} aria-label="Halden API documentation">
      <div className={styles.docsFrame}>
        <motion.div
          className={styles.docsSidebar}
          data-rail={collapsed && !mobile ? "" : undefined}
          animate={{ width: mobile ? "100%" : collapsed ? 64 : wide ? 256 : 240 }}
          initial={false}
          transition={reduce ? { duration: 0 } : spring}
        >
          <div className={styles.docsBrand}>
            <span className={styles.docsWordmark}>
              Halden <span>docs</span>
            </span>
            <div className={styles.docsBrandActions}>
              <div className={styles.docsVersionWrap} role="group" aria-label="Documentation version">
                <button
                  ref={versionTriggerRef}
                  type="button"
                  className={styles.docsVersionTrigger}
                  data-state={versionOpen ? "open" : "closed"}
                  aria-haspopup="menu"
                  aria-expanded={versionOpen}
                  onClick={() => {
                    if (versionOpen) setVersionOpen(false);
                    else openVersionMenu();
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowDown") {
                      event.preventDefault();
                      openVersionMenu();
                    }
                  }}
                >
                  <span>{version}</span>
                  <ChevronDown size={15} strokeWidth={1.8} aria-hidden="true" />
                </button>
                {typeof document !== "undefined"
                  ? createPortal(
                  <AnimatePresence>
                    {versionOpen && versionMenuPos ? (
                    <motion.div
                      ref={versionMenuRef}
                      className={styles.docsVersionMenu}
                      role="menu"
                      aria-label="Documentation version"
                      style={{ position: "fixed", top: versionMenuPos.top, right: versionMenuPos.right }}
                      initial={reduce ? false : { opacity: 0, y: -4, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, y: -2, scale: 0.98 }}
                      transition={reduce ? { duration: 0 } : spring}
                      onKeyDown={onVersionMenuKeyDown}
                    >
                      {docsVersions.map((item) => (
                        <button
                          type="button"
                          role="menuitemradio"
                          aria-checked={item.value === version}
                          key={item.value}
                          className={styles.docsVersionItem}
                          onClick={() => {
                            selectVersion(item.value);
                          }}
                        >
                          {item.label}
                          <span>
                            {item.value === version ? (
                              <Check size={13} aria-hidden="true" />
                            ) : null}
                          </span>
                        </button>
                      ))}
                    </motion.div>
                    ) : null}
                  </AnimatePresence>,
                      document.body,
                    )
                  : null}
              </div>
              <button
                type="button"
                className={styles.docsMenuButton}
                aria-label="Documentation menu"
                aria-expanded={mobileNavOpen}
                aria-controls="docs-nav-panel"
                onClick={() => setMobileNavOpen((open) => !open)}
              >
                <Menu size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            id="docs-nav-panel"
            className={styles.docsNavPanel}
            data-open={mobileNavOpen ? "" : undefined}
            aria-hidden={mobile && !mobileNavOpen ? "true" : undefined}
          >
            <div className={styles.docsNavInner}>
              <div className={styles.docsSearchRow}>
                <div className={styles.docsSearchClip}>
                  <label className={styles.docsSearch}>
                    <span className={styles.srOnly}>Search docs</span>
                    <span className={styles.docsSearchShell}>
                      <SidebarIcon name="search" size={18} strokeWidth={2} />
                      <input
                        ref={searchRef}
                        type="search"
                        placeholder="Search docs"
                        value={query}
                        autoComplete="off"
                        spellCheck={false}
                        aria-controls="docs-tree"
                        onChange={(event) => setQuery(event.target.value)}
                        onKeyDown={onFilterKeyDown}
                      />
                      {query ? (
                        <button
                          type="button"
                          className={styles.docsSearchClear}
                          aria-label="Clear search"
                          onClick={() => setQuery("")}
                        >
                          ×
                        </button>
                      ) : null}
                    </span>
                  </label>
                </div>
                <button
                  type="button"
                  className={styles.docsRailToggle}
                  aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                  aria-expanded={!collapsed}
                  aria-keyshortcuts="["
                  onClick={() => updateCollapsed(!collapsed)}
                >
                  <PanelIcon />
                </button>
              </div>
              <nav ref={treeRef} id="docs-tree" className={styles.docsNav} aria-label="Documentation">
                {renderTree()}
              </nav>
            </div>
          </div>
        </motion.div>

        <button
          type="button"
          className={styles.docsScrim}
          aria-label="Close documentation navigation"
          data-open={mobileNavOpen ? "" : undefined}
          tabIndex={mobileNavOpen ? 0 : -1}
          onClick={() => setMobileNavOpen(false)}
        />

        <div className={styles.docsMain}>
          <div className={styles.docsBannerWrap}>
            <AnimatePresence initial={false}>
              {currentVersion?.notice ? (
                <motion.div
                  key={version}
                  initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                  exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={reduce ? { duration: 0 } : spring}
                  style={{ overflow: "hidden" }}
                >
                  <div className={styles.docsBanner}>
                    <span className={styles.docsBannerIcon} aria-hidden="true">
                      <CircleAlert size={16} strokeWidth={1.75} />
                    </span>
                    <div className={styles.docsBannerText}>
                      <p>{currentVersion.notice}</p>
                    </div>
                    <button type="button" onClick={() => selectVersion(latestVersion.value)}>
                      Use {latestVersion.value}
                    </button>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
          <div className={styles.docsOutline}>
            <button
              type="button"
              className={styles.docsOutlineToggle}
              aria-expanded={outlineOpen}
              aria-controls="docs-outline"
              aria-label={`On this page, ${currentSection}`}
              onClick={() => setOutlineOpen((open) => !open)}
            >
              <TableOfContents size={16} strokeWidth={1.75} aria-hidden="true" />
              <span className={styles.docsTogglePrefix} aria-hidden="true">
                On this page
              </span>
              <span className={styles.docsCurrentSection} aria-hidden="true">
                <span>{currentSection}</span>
              </span>
              <ChevronDown className={styles.docsToggleChevron} size={16} aria-hidden="true" />
            </button>
            <div
              id="docs-outline"
              className={styles.docsOutlinePanel}
              data-open={outlineOpen ? "" : undefined}
            >
              <nav className={styles.docsOutlineNav} aria-label="On this page">
                <p className={styles.docsOutlineTitle} aria-hidden="true">
                  On this page
                </p>
                <div ref={outlineBodyRef} className={styles.docsOutlineBody}>
                  <span
                    className={styles.docsIndicator}
                    aria-hidden="true"
                    style={{
                      height: indicator.height,
                      transform: `translateY(${indicator.top}px)`,
                    }}
                  />
                  <ol className={styles.docsOutlineList}>
                    {outline.map((item, index) => (
                      <li key={item.id}>
                        <a
                          href={`#docs-${item.id}`}
                          data-outline-link=""
                          aria-current={activeOutline === index ? "location" : undefined}
                          onClick={(event) => {
                            event.preventDefault();
                            scrollToOutline(index);
                          }}
                        >
                          {item.label}
                        </a>
                      </li>
                    ))}
                  </ol>
                </div>
              </nav>
            </div>
          </div>

          <div ref={scrollerRef} className={styles.docsScroller} onScroll={onArticleScroll}>
            <article className={styles.docsArticle} aria-labelledby="docs-article-title">
              <h2 id="docs-article-title" tabIndex={-1}>
                {articleTitle}
              </h2>
              <p className={styles.docsLede}>{articleLede}</p>
              {isArticle ? (
                <div className={styles.docsByline}>
                  <InitialAvatar name={docsArticle.author} />
                  <span className={styles.docsBylineText}>
                    <strong>{docsArticle.author}</strong>
                    <span>Updated {docsArticle.updated}</span>
                  </span>
                  <button
                    type="button"
                    className={styles.docsCopyLink}
                    aria-label="Copy link"
                    onClick={copyLink}
                  >
                    <Copy size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>Copy link</span>
                  </button>
                </div>
              ) : null}
              {articleSections.map((section, index) => (
                <section
                  className={styles.docsSection}
                  key={section.id}
                  aria-labelledby={`docs-${section.id}`}
                  data-outline-index={index}
                >
                  <h3 id={`docs-${section.id}`} tabIndex={-1}>
                    {section.title}
                  </h3>
                  {section.paragraphs.map((paragraph, paragraphIndex) => (
                    <p key={paragraphIndex}>{renderInlineCode(paragraph)}</p>
                  ))}
                  {section.code ? (
                    <div className={styles.docsCode}>
                      <CodeBlock
                        label={section.code.label}
                        language={section.code.language}
                        code={section.code.code}
                        onStatus={setStatus}
                      />
                    </div>
                  ) : null}
                  {section.note ? (
                    <aside className={styles.docsNote}>
                      <CircleAlert size={16} strokeWidth={1.75} aria-hidden="true" />
                      <p>{renderInlineCode(section.note)}</p>
                    </aside>
                  ) : null}
                  {section.steps ? (
                    <ol className={styles.docsSteps}>
                      {section.steps.map((step) => (
                        <li key={step}>
                          <span>{renderInlineCode(step)}</span>
                        </li>
                      ))}
                    </ol>
                  ) : null}
                </section>
              ))}
              <nav className={styles.docsPager} aria-label="Previous and next page">
                {docsArticle.pager.previous ? (
                  <button
                    type="button"
                    className={styles.docsPagerLink}
                    onClick={() => navigatePage(docsArticle.pager.previous.page)}
                  >
                    <span>
                      <ChevronLeft size={14} strokeWidth={1.75} aria-hidden="true" />
                      Previous
                    </span>
                    <strong>{docsArticle.pager.previous.label}</strong>
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  className={`${styles.docsPagerLink} ${styles.docsPagerNext}`}
                  onClick={() => navigatePage(docsArticle.pager.next.page)}
                >
                  <span>
                    Next
                    <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <strong>{docsArticle.pager.next.label}</strong>
                </button>
              </nav>
            </article>
          </div>
        </div>
      </div>

      <p className={styles.srOnly} role="status" aria-live="polite">
        {normalizedQuery
          ? `${pageMatchCount} ${pageMatchCount === 1 ? "page" : "pages"} match ${query}`
          : status}
      </p>
    </section>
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

export default DocsSidebar;
