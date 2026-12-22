"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  Activity,
  Archive,
  ArrowUpRight,
  BarChart3,
  Bell,
  Boxes,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Clock3,
  Code2,
  CreditCard,
  FileCode2,
  FileText,
  FlaskConical,
  Folder,
  FolderInput,
  Frame,
  GitBranch,
  HardDrive,
  Home,
  Inbox,
  LayoutDashboard,
  LayoutGrid,
  ListFilter,
  Mail,
  Map as MapIcon,
  Menu,
  MessageSquareText,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  PenLine,
  Plus,
  Route,
  Search,
  Send,
  Settings,
  ShieldAlert,
  Sparkles,
  SquarePen,
  Star,
  Tag,
  TableOfContents,
  Trash2,
  Users,
  Webhook,
  NotebookText,
  Rocket,
} from "lucide-react";
import styles from "./sidebar.module.css";

const icons = {
  home: Home,
  inbox: Inbox,
  folder: Folder,
  frame: Frame,
  calendar: CalendarDays,
  chart: BarChart3,
  activity: Activity,
  rocket: Rocket,
  map: MapIcon,
  file: FileText,
  "file-text": FileText,
  "file-code": FileCode2,
  message: MessageSquareText,
  star: Star,
  send: Send,
  archive: Archive,
  search: Search,
  grid: LayoutGrid,
  dashboard: LayoutDashboard,
  "git-branch": GitBranch,
  flask: FlaskConical,
  notebook: NotebookText,
  users: Users,
  settings: Settings,
  route: Route,
  boxes: Boxes,
  "credit-card": CreditCard,
  webhook: Webhook,
  code: Code2,
  tag: Tag,
  filter: ListFilter,
  clock: Clock3,
  "more-horizontal": MoreHorizontal,
  mail: Mail,
  "shield-alert": ShieldAlert,
  trash: Trash2,
  "folder-input": FolderInput,
  "square-pen": SquarePen,
  "panel-left": PanelLeftOpen,
  "panel-left-close": PanelLeftClose,
  plus: Plus,
  menu: Menu,
  "table-of-contents": TableOfContents,
  "circle-alert": CircleAlert,
  sparkles: Sparkles,
  "arrow-up-right": ArrowUpRight,
  check: Check,
  bell: Bell,
  "hard-drive": HardDrive,
  pen: PenLine,
  "chevron-down": ChevronDown,
  chevron: ChevronRight,
} as const;

export function SidebarIcon({
  name,
  size = 16,
  strokeWidth = 1.75,
}: {
  name: string;
  size?: number;
  strokeWidth?: number;
}) {
  const Icon = icons[name as keyof typeof icons] ?? LayoutGrid;
  return <Icon size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
}

function RollingDigit({ value }: { value: string }) {
  if (!/\d/.test(value)) {
    return <span className={styles.rollingSymbol}>{value}</span>;
  }
  const digit = Number(value);
  return (
    <span className={styles.rollingColumn} aria-hidden="true">
      <span
        className={styles.rollingTrack}
        style={{ transform: `translateY(-${digit}em)` }}
      >
        {Array.from({ length: 10 }, (_, index) => (
          <span key={index}>{index}</span>
        ))}
      </span>
    </span>
  );
}

export function RollingCount({
  value,
  srText,
}: {
  value: number;
  srText?: string;
}) {
  const digits = String(value);
  return (
    <>
      <span className={styles.rollingCount} aria-hidden="true">
        {digits.split("").map((digit, index) => (
          <RollingDigit key={`${digits.length}-${index}-${digit}`} value={digit} />
        ))}
      </span>
      <span className={styles.srOnly}>{srText ?? digits}</span>
    </>
  );
}

const peoplePhotos: Record<string, string> = {
  "andre williams": "/media/people/andre-williams.svg",
  "ava mitchell": "/media/people/ava-mitchell.svg",
  "chloe nguyen": "/media/people/chloe-nguyen.svg",
  "daniel kim": "/media/people/daniel-kim.svg",
  "diane foster": "/media/people/diane-foster.svg",
  "emma collins": "/media/people/emma-collins.svg",
  "hannah walsh": "/media/people/hannah-walsh.svg",
  "jasmine brooks": "/media/people/jasmine-brooks.svg",
  "jordan reyes": "/media/people/jordan-reyes.svg",
  "marcus johnson": "/media/people/marcus-johnson.svg",
  "mateo alvarez": "/media/people/mateo-alvarez.svg",
  "nathan cole": "/media/people/nathan-cole.svg",
  "olivia bennett": "/media/people/olivia-bennett.svg",
  "ryan sullivan": "/media/people/ryan-sullivan.svg",
  "sofia ramirez": "/media/people/sofia-ramirez.svg",
  "tyler hayes": "/media/people/tyler-hayes.svg",
};

export function InitialAvatar({
  name,
  photo,
  size = "sm",
  status,
}: {
  name: string;
  photo?: string;
  size?: "sm" | "md";
  status?: "online" | "offline";
}) {
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const source = photo ?? peoplePhotos[name.toLowerCase()];
  return (
    <span
      className={`${styles.avatar} ${size === "md" ? styles.avatarMd : styles.avatarSm}`}
      role="img"
      aria-label={status === "online" ? `${name}, online` : name}
    >
      {source ? (
        <img src={source} alt="" loading="lazy" decoding="async" />
      ) : (
        <span className={styles.avatarFallback} aria-hidden="true">
          {initials}
        </span>
      )}
      {status ? (
        <i
          className={status === "online" ? styles.avatarOnline : styles.avatarOffline}
          aria-hidden="true"
        />
      ) : null}
    </span>
  );
}

export function SidebarTip({
  label,
  children,
  tipClassName,
  enabled = true,
}: {
  label: string;
  children: ReactNode;
  tipClassName: string;
  enabled?: boolean;
}) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<number | null>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (enabled) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    setPosition(null);
  }, [enabled]);

  if (!enabled) return <>{children}</>;

  function show(delay: number) {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const anchor = anchorRef.current;
      const target = anchor?.firstElementChild ?? anchor;
      const rect = target?.getBoundingClientRect();
      if (!rect) return;
      setPosition({ top: rect.top + rect.height / 2, left: rect.right + 8 });
    }, delay);
  }

  function hide() {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    setPosition(null);
  }

  return (
    <>
      <span
        ref={anchorRef}
        className={styles.tipWrap}
        onPointerEnter={() => show(250)}
        onPointerLeave={hide}
        onFocus={() => show(0)}
        onBlur={hide}
      >
        {children}
      </span>
      {position
        ? createPortal(
            <span
              role="tooltip"
              className={`${tipClassName} ${styles.sidebarTip}`}
              data-state="instant-open"
              style={{ top: position.top, left: position.left }}
            >
              {label}
            </span>,
            document.body,
          )
        : null}
    </>
  );
}
