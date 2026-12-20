"use client";

import { useEffect, useRef, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import * as Tabs from "@radix-ui/react-tabs";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bell,
  CalendarDays,
  Check,
  Copy,
  Ellipsis,
  Flag,
  Link2,
  Plus,
  Share2,
  Star,
  UserRound,
} from "lucide-react";
import { cx } from "../../lib/cx";
import { motionTokens } from "../../lib/motion-tokens";
import { pageHeaderData } from "./page-header.data";
import styles from "./page-header.module.css";

function Avatar({
  name,
  photo,
  tone,
  size = "md",
}: {
  name: string;
  photo?: string;
  tone: string;
  size?: "sm" | "md";
}) {
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span className={cx(styles.avatar, styles[`tone-${tone}`], size === "sm" && styles.avatarSmall)}>
      {photo ? (
        // biome-ignore lint/performance/noImgElement: member photos are consumer-provided thumbnails.
        <img src={photo} alt="" loading="lazy" decoding="async" />
      ) : null}
      <span aria-hidden="true">{initials}</span>
    </span>
  );
}

function RollingCount({ value }: { value: number }) {
  const reduce = useReducedMotion() ?? false;
  return (
    <span className={styles.count} aria-hidden="true">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={value}
          initial={reduce ? { opacity: 0 } : { y: 8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { y: -8, opacity: 0 }}
          transition={reduce ? { duration: 0 } : motionTokens.spring.snappy}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function HeaderMenu({
  compact,
  onStatus,
}: {
  compact: boolean;
  onStatus: (message: string) => void;
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button type="button" className={styles.iconButton} aria-label="More actions">
          <Ellipsis size={17} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className={styles.menu} sideOffset={8} align="end" loop>
          {compact ? (
            <>
              <DropdownMenu.Item className={styles.menuItem} onSelect={() => onStatus("Follow enabled")}>
                <Star size={14} aria-hidden="true" />
                Follow
              </DropdownMenu.Item>
              <DropdownMenu.Item className={styles.menuItem} onSelect={() => onStatus("Share link copied")}>
                <Share2 size={14} aria-hidden="true" />
                Share
              </DropdownMenu.Item>
              <DropdownMenu.Separator className={styles.menuSeparator} />
            </>
          ) : null}
          <DropdownMenu.Item className={styles.menuItem} onSelect={() => onStatus("Link copied")}>
            <Copy size={14} aria-hidden="true" />
            Copy link
          </DropdownMenu.Item>
          <DropdownMenu.Item className={styles.menuItem} onSelect={() => onStatus("Project archived")}>
            <Flag size={14} aria-hidden="true" />
            Archive project
          </DropdownMenu.Item>
          <DropdownMenu.Item className={cx(styles.menuItem, styles.menuDanger)} onSelect={() => onStatus("Project deleted")}>
            Delete project
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function PageHeader() {
  const reduce = useReducedMotion() ?? false;
  const [tab, setTab] = useState("overview");
  const [followed, setFollowed] = useState(false);
  const [condensed, setCondensed] = useState(false);
  const [compact, setCompact] = useState(false);
  const [status, setStatus] = useState("");
  const rootRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const data = pageHeaderData;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new ResizeObserver(([entry]) => {
      setCompact(entry.contentRect.width < 600);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  function announce(message: string) {
    setStatus(message);
  }

  return (
    <section ref={rootRef} className={styles.frame} aria-label="Project page header">
      <div
        ref={scrollerRef}
        className={styles.scroller}
        role="region"
        aria-label="Project content"
        onScroll={(event) => setCondensed(event.currentTarget.scrollTop > 16)}
      >
        <header className={styles.header} data-condensed={condensed ? "" : undefined}>
          <div className={styles.headerTop}>
            <div className={styles.heading}>
              <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
                {data.breadcrumbs.map((crumb, index) => (
                  <span className={styles.breadcrumbItem} key={crumb}>
                    {index > 0 ? <span className={styles.breadcrumbSlash}>/</span> : null}
                    <button
                      type="button"
                      className={styles.breadcrumb}
                      aria-current={index === data.breadcrumbs.length - 1 ? "page" : undefined}
                    >
                      {crumb}
                    </button>
                  </span>
                ))}
              </nav>
              <div className={styles.titleRow}>
                <h1 className={styles.title}>{data.title}</h1>
                <span className={styles.statusBadge}>
                  <span className={styles.statusDot} aria-hidden="true" />
                  {data.status}
                </span>
              </div>
              <p className={styles.description}>{data.description}</p>
            </div>
            <div className={styles.actions}>
              {compact ? null : (
                <>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    aria-pressed={followed}
                    onClick={() => {
                      setFollowed((next) => !next);
                      announce(followed ? "Follow removed" : "Following project");
                    }}
                  >
                    <Bell size={15} fill={followed ? "currentColor" : "none"} aria-hidden="true" />
                    <span className={styles.secondaryLabel}>{followed ? "Following" : "Follow"}</span>
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => announce("Share dialog opened")}
                  >
                    <Share2 size={15} aria-hidden="true" />
                    <span className={styles.secondaryLabel}>Share update</span>
                  </button>
                </>
              )}
              <HeaderMenu compact={compact} onStatus={announce} />
              <button type="button" className={styles.primaryButton} onClick={() => announce("New issue created")}>
                <Plus size={15} aria-hidden="true" />
                <span className={styles.createLabel}>New issue</span>
              </button>
            </div>
          </div>

          <div className={styles.meta}>
            <span className={styles.metaGroup}>
              <span className={styles.avatarStack} role="group" aria-label={`${data.members.length} project members`}>
                {data.members.map((member) => (
                  <Avatar key={member.id} {...member} size="sm" />
                ))}
                <span className={cx(styles.avatar, styles.avatarSmall, styles.avatarMore)}>
                  +{data.memberOverflow}
                </span>
              </span>
              <span className={styles.metaDivider} aria-hidden="true" />
            </span>
            <span className={styles.metaItem}>
              <UserRound size={13} aria-hidden="true" />
              {data.owner}
            </span>
            <span className={styles.metaItem}>
              <CalendarDays size={13} aria-hidden="true" />
              Target {data.targetDate}
            </span>
          </div>

          <Tabs.Root value={tab} onValueChange={setTab} className={styles.tabsRoot}>
            <Tabs.List className={styles.tabsList} aria-label="Project sections">
              {data.tabs.map((item) => (
                <Tabs.Trigger key={item.id} value={item.id} className={styles.tab}>
                  <span>{item.label}</span>
                  {item.count > 0 ? <RollingCount value={item.count} /> : null}
                </Tabs.Trigger>
              ))}
            </Tabs.List>
            {data.tabs.map((item) => (
              <Tabs.Content key={item.id} value={item.id} className={styles.tabPanel}>
                {item.id === "overview" ? (
                  <div className={styles.overview}>
                    <div className={styles.progressSection}>
                      <div className={styles.progressSummary}>
                        <span>
                          {data.issuesDone} of {data.issuesTotal} issues done
                        </span>
                        <span>{data.progress}%</span>
                      </div>
                      <div className={styles.progressTrack} aria-hidden="true">
                        <motion.span
                          className={styles.progressFill}
                          initial={reduce ? false : { width: 0 }}
                          animate={{ width: `${data.progress}%` }}
                          transition={reduce ? { duration: 0 } : motionTokens.spring.gentle}
                        />
                      </div>
                    </div>

                    <section className={styles.milestonesBlock} aria-labelledby="page-header-milestones">
                      <h2 id="page-header-milestones">Milestones</h2>
                      <ul>
                        {data.milestones.map((milestone) => (
                          <li className={styles.milestone} data-state={milestone.state} key={milestone.id}>
                            <span className={styles.milestoneCheck} aria-hidden="true">
                              {milestone.state === "done" ? <Check size={10} strokeWidth={2.6} /> : null}
                            </span>
                            <span className={styles.milestoneLabel}>{milestone.label}</span>
                            <span className={styles.milestoneDate}>{milestone.date}</span>
                          </li>
                        ))}
                      </ul>
                    </section>

                    <div className={styles.activity}>
                      <h2>Recent activity</h2>
                      <ul>
                        {data.activity.map((entry) => (
                          <li key={entry.id}>
                            <span className={styles.activityLine}>
                              <Avatar name={entry.actor} tone="teal" size="sm" />
                              <strong>{entry.actor}</strong> {entry.action} <span>{entry.target}</span>
                            </span>
                            <span className={styles.activityTime}>{entry.time}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : (
                  <div className={styles.placeholderPanel}>
                    <span className={styles.placeholderIcon}>
                      <Link2 size={18} aria-hidden="true" />
                    </span>
                    <h2>{item.label}</h2>
                    <p>The {item.label.toLowerCase()} view is ready for your project data.</p>
                  </div>
                )}
              </Tabs.Content>
            ))}
          </Tabs.Root>
        </header>
      </div>
      <p className={styles.srOnly} role="status" aria-live="polite">
        {status}
      </p>
    </section>
  );
}

export default PageHeader;
