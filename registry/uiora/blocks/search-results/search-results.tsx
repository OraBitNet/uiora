"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
} from "motion/react";
import {
  Check,
  Clock,
  CornerDownLeft,
  FileSpreadsheet,
  FileText,
  Film,
  Link2,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { createPortal } from "react-dom";
import { cx } from "../../lib/cx";
import { motionTokens } from "../../lib/motion-tokens";
import {
  searchRecentSearches,
  searchResults as sampleSearchResults,
  searchSuggestedSearches,
  searchTeams as sampleSearchTeams,
  type SearchFileResult,
  type SearchResult,
  type SearchTeam,
} from "./search-results.data";
import styles from "./search-results.module.css";

export type SearchSort = "relevance" | "newest" | "title";

export interface SearchResultsProps {
  /** Everything that can be found in the workspace index. */
  results?: SearchResult[];
  /** Team facet options in display order. */
  teams?: SearchTeam[];
  /** Recent queries shown first in the suggestions. */
  recentSearches?: string[];
  /** Suggested queries shown under recent ones. */
  suggestedSearches?: string[];
  /** Query shown and run on first render. */
  defaultQuery?: string;
  /** Initial sort order. */
  defaultSort?: SearchSort;
  /** ISO day used for relative dates and the edited range. */
  today?: string;
  /** Workspace name used in the placeholder and region label. */
  workspace?: string;
  /** Simulated query time in milliseconds while skeletons show. Set 0 to skip. */
  latency?: number;
  /** Called each time a query runs. */
  onSearch?: (query: string) => void;
  /** Called when the preview's primary action is taken. */
  onOpen?: (result: SearchResult) => void;
  className?: string;
}

type SuggestionOption = {
  id: string;
  label: string;
  group: "recent" | "suggested";
};

type Month = {
  label: string;
  short: string;
  year: number;
  start: Date;
  end: Date;
};

const SORT_OPTIONS: Array<{ value: SearchSort; label: string }> = [
  { value: "relevance", label: "Best match" },
  { value: "newest", label: "Newest" },
  { value: "title", label: "A to Z" },
];

const TYPE_OPTIONS: Array<{ value: SearchResult["kind"]; label: string }> = [
  { value: "doc", label: "Docs" },
  { value: "person", label: "People" },
  { value: "file", label: "Files" },
];

function escapePattern(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function tokenize(value: string) {
  return value
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
    .filter(Boolean);
}

function searchableText(result: SearchResult) {
  if (result.kind === "doc") {
    return [result.title, result.path, result.snippet, result.body.join(" "), result.author]
      .join(" ")
      .toLowerCase();
  }
  if (result.kind === "person") {
    return [
      result.person,
      result.title,
      result.role,
      result.snippet,
      result.email,
      result.location,
      result.owns,
    ]
      .join(" ")
      .toLowerCase();
  }
  return [result.title, result.ext, result.snippet, result.owner].join(" ").toLowerCase();
}

function resultTitle(result: SearchResult) {
  return result.kind === "person" ? result.person : result.title;
}

function resultMatches(result: SearchResult, words: string[]) {
  if (words.length === 0) return true;
  const haystack = searchableText(result);
  return words.every((word) => haystack.includes(word));
}

function resultScore(result: SearchResult, words: string[]) {
  if (words.length === 0) return 0;
  const title = resultTitle(result).toLowerCase();
  const snippet = result.snippet.toLowerCase();
  const body =
    result.kind === "doc"
      ? result.body.join(" ").toLowerCase()
      : result.kind === "person"
        ? `${result.role} ${result.owns}`.toLowerCase()
        : `${result.ext} ${result.owner}`.toLowerCase();
  let score = 0;
  for (const word of words) {
    if (title.includes(word)) score += 0;
    else if (snippet.includes(word)) score += 3;
    else if (body.includes(word)) score += 5;
    else return Number.POSITIVE_INFINITY;
  }
  return score;
}

function matchCount(result: SearchResult, words: string[]) {
  if (words.length === 0) return 0;
  const text = (
    result.kind === "doc"
      ? `${result.title} ${result.body.join(" ")}`
      : result.kind === "person"
        ? `${result.person} ${result.snippet}`
        : `${result.title} ${result.snippet}`
  ).toLowerCase();
  return words.reduce((total, word) => {
    let cursor = 0;
    let count = 0;
    while (cursor < text.length) {
      const found = text.indexOf(word, cursor);
      if (found < 0) break;
      count += 1;
      cursor = found + word.length;
    }
    return total + count;
  }, 0);
}

function Highlighted({ text, words }: { text: string; words: string[] }) {
  const normalized = words
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map(escapePattern);
  if (normalized.length === 0) return text;
  const parts = text.split(new RegExp(`(${normalized.join("|")})`, "gi"));
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <mark className={styles.mark} key={`${part}-${index}`}>
            {part}
          </mark>
        ) : (
          <span key={`${part}-${index}`}>{part}</span>
        ),
      )}
    </>
  );
}

function parseDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? new Date(0) : date;
}

function startOfMonth(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

function addMonths(date: Date, amount: number) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + amount, 1));
}

function buildMonths(today: string, count = 13): Month[] {
  const base = startOfMonth(parseDate(today));
  return Array.from({ length: count }, (_, index) => {
    const value = addMonths(base, index - (count - 1));
    return {
      label: value.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }),
      short: value.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
      year: value.getUTCFullYear(),
      start: value,
      end: addMonths(value, 1),
    };
  });
}

function relativeDate(value: string, today: string) {
  const date = parseDate(value);
  const base = parseDate(today);
  const days = Math.round((base.getTime() - date.getTime()) / 86_400_000);
  if (Number.isNaN(days) || days < 0) {
    return `on ${date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    })}`;
  }
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 14) return "last week";
  if (days < 31) return `${Math.round(days / 7)} weeks ago`;
  return `on ${date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  })}`;
}

function longDate(value: string) {
  return parseDate(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function teamLabel(teams: SearchTeam[], id: string) {
  return teams.find((team) => team.id === id)?.label ?? id;
}

function resultMeta(result: SearchResult, teams: SearchTeam[]) {
  if (result.kind === "doc") return `Doc in ${result.path}`;
  if (result.kind === "person") return `${result.title}, ${result.location}`;
  return `${result.ext}, ${result.pages ? `${result.pages} pages, ` : ""}${result.size}, ${teamLabel(teams, result.team)}`;
}

function revealInScroller(
  scroller: HTMLElement | null,
  target: HTMLElement | null,
  topInset = 0,
) {
  if (!scroller || !target) return;
  const viewport = scroller.getBoundingClientRect();
  const row = target.getBoundingClientRect();
  const visibleTop = viewport.top + topInset;
  if (row.top < visibleTop) {
    scroller.scrollTop += row.top - visibleTop;
  } else if (row.bottom > viewport.bottom) {
    scroller.scrollTop += row.bottom - viewport.bottom;
  }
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

function PersonAvatar({
  name,
  photo,
  size = 18,
  className,
}: {
  name: string;
  photo?: string;
  size?: number;
  className?: string;
}) {
  const source = photo ?? peoplePhotos[name.toLowerCase()];
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      className={cx(styles.avatar, className)}
      style={{ width: size, height: size, fontSize: Math.max(7, Math.round(size * 0.3)) }}
    >
      {source ? <img src={source} alt="" loading="lazy" decoding="async" /> : null}
      <span aria-hidden="true">{initials}</span>
    </span>
  );
}

function FigmaGlyph() {
  return (
    <svg className={styles.brand} viewBox="0 0 38 57" aria-hidden="true">
      <path fill="#1ABCFE" d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0Z" />
      <path fill="#0ACF83" d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0Z" />
      <path fill="#FF7262" d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19Z" />
      <path fill="#F24E1E" d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5Z" />
      <path fill="#A259FF" d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5Z" />
    </svg>
  );
}

function FileGlyph({ result }: { result: SearchFileResult }) {
  if (result.ext === "Figma") return <FigmaGlyph />;
  if (result.ext === "Spreadsheet") return <FileSpreadsheet size={20} strokeWidth={1.75} />;
  if (result.ext === "Video") return <Film size={20} strokeWidth={1.75} />;
  return <FileText size={20} strokeWidth={1.75} />;
}

function ResultGlyph({ result }: { result: SearchResult }) {
  if (result.kind === "doc") return <FileText size={20} strokeWidth={1.75} />;
  if (result.kind === "person") {
    return <PersonAvatar name={result.person} photo={result.photo} size={40} />;
  }
  if (result.photo && result.ext !== "Figma") {
    return (
      <span className={styles.thumb}>
        <img src={result.photo} alt="" loading="lazy" decoding="async" />
      </span>
    );
  }
  return (
    <span className={styles.glyph}>
      <FileGlyph result={result} />
    </span>
  );
}

function MonthRange({
  months,
  start,
  end,
  onChange,
}: {
  months: Month[];
  start: number;
  end: number;
  onChange: (start: number, end: number) => void;
}) {
  const max = months.length - 1;
  const startLabel = months[start].label;
  const endLabel = months[end].label;
  const fillLeft = (start / max) * 100;
  const fillRight = 100 - (end / max) * 100;

  return (
    <div className={styles.rangeRoot}>
      <div className={styles.rangeHeader}>
        <span className={styles.rangeLabel}>Edited</span>
        <span className={styles.rangeReadout} aria-hidden="true">
          {startLabel} <span className={styles.rangeDash}>–</span> {endLabel}
        </span>
      </div>
      <div className={styles.rangeBody}>
        <div className={styles.rangeControl}>
          <div className={styles.rangeTrack}>
            <span
              className={styles.rangeFill}
              style={{ left: `${fillLeft}%`, right: `${fillRight}%` }}
            />
          </div>
          <input
            className={cx(styles.rangeInput, styles.rangeStart)}
            type="range"
            min={0}
            max={max}
            step={1}
            value={start}
            aria-label="Edited after"
            aria-valuetext={startLabel}
            onChange={(event) => {
              const next = Math.min(Number(event.target.value), end);
              onChange(next, end);
            }}
          />
          <input
            className={cx(styles.rangeInput, styles.rangeEnd)}
            type="range"
            min={0}
            max={max}
            step={1}
            value={end}
            aria-label="Edited before"
            aria-valuetext={endLabel}
            onChange={(event) => {
              const next = Math.max(Number(event.target.value), start);
              onChange(start, next);
            }}
          />
        </div>
      </div>
      <p className={styles.hint}>Applies to docs and files</p>
    </div>
  );
}

function RollingNumber({ value }: { value: number }) {
  const reduce = useReducedMotion() ?? false;
  return (
    <span className={styles.roll} aria-hidden="true">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          className={styles.rollValue}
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

function ActiveCursor({ reduce }: { reduce: boolean }) {
  return (
    <motion.span
      layoutId="search-results-cursor"
      className={styles.cursor}
      aria-hidden="true"
      transition={reduce ? { duration: 0 } : motionTokens.spring.morph}
    />
  );
}

function BottomSheet({
  open,
  onClose,
  title,
  maxHeight = 0.9,
  restoreFocus,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  maxHeight?: number;
  restoreFocus?: HTMLElement | null;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const reduce = useReducedMotion() ?? false;
  const titleId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  const onCloseRef = useRef(onClose);
  const [scrolled, setScrolled] = useState(false);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() =>
      sheetRef.current?.focus({ preventScroll: true }),
    );
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const nodes = [
        ...(sheetRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? []),
      ].filter((element) => element.getClientRects().length > 0);
      if (nodes.length === 0) {
        event.preventDefault();
        sheetRef.current?.focus({ preventScroll: true });
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === sheetRef.current)) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleKeyDown);
      document.documentElement.style.overflow = previousOverflow;
      if (restoreFocus) {
        window.requestAnimationFrame(() => restoreFocus.focus({ preventScroll: true }));
      }
    };
  }, [open, restoreFocus]);

  useEffect(() => {
    if (open) setScrolled(false);
  }, [open]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <>
          <motion.button
            type="button"
            className={styles.sheetBackdrop}
            aria-label="Close"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={sheetRef}
            className={styles.sheet}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            data-expanded=""
            data-scrolled={scrolled ? "" : undefined}
            style={{ "--sheet-max": maxHeight } as CSSProperties}
            initial={reduce ? { opacity: 0 } : { y: "100%" }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: "100%" }}
            transition={reduce ? { duration: 0.16 } : motionTokens.spring.smooth}
            drag={reduce ? false : "y"}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.2 }}
            dragSnapToOrigin
            onDragEnd={(_, info) => {
              if (info.offset.y > 140) onClose();
            }}
          >
            <div
              className={styles.sheetHeader}
              onPointerDown={(event) => {
                if (!reduce) dragControls.start(event);
              }}
            >
              <button
                type="button"
                className={styles.sheetGrabber}
                aria-label="Collapse sheet"
                aria-expanded="true"
              >
                <span className={styles.sheetGrabberBar} aria-hidden="true" />
              </button>
              <div className={styles.sheetHeadRow}>
                <div className={styles.sheetHeadText}>
                  <h2 className={styles.sheetTitle} id={titleId}>
                    {title}
                  </h2>
                </div>
                <button
                  type="button"
                  className={styles.sheetClose}
                  aria-label="Close"
                  onClick={onClose}
                >
                  <X size={16} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div
              ref={bodyRef}
              className={styles.sheetBody}
              onScroll={(event) => setScrolled(event.currentTarget.scrollTop > 0)}
            >
              {children}
            </div>
            {footer ? <div className={styles.sheetFooter}>{footer}</div> : null}
            <span className={styles.srOnly} role="status" aria-live="polite" />
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

function PreviewContent({
  result,
  words,
  teams,
  today,
  onPrimary,
  onCopy,
}: {
  result: SearchResult | null;
  words: string[];
  teams: SearchTeam[];
  today: string;
  onPrimary: (result: SearchResult) => void;
  onCopy: () => void;
}) {
  if (!result) {
    return (
      <div className={styles.previewEmpty}>
        <Search size={20} strokeWidth={1.7} aria-hidden="true" />
        <p>Select a result to preview it here.</p>
      </div>
    );
  }

  const matches = matchCount(result, words);
  const team = teamLabel(teams, result.team);
  const primaryLabel =
    result.kind === "doc" ? "Open doc" : result.kind === "person" ? "View profile" : "Download";

  return (
    <article className={styles.previewCard} aria-label={`Preview of ${resultTitle(result)}`}>
      {result.kind === "file" && result.photo ? (
        <div className={styles.previewMedia}>
          <img src={result.photo} alt="" loading="lazy" decoding="async" />
        </div>
      ) : null}
      <header className={styles.previewHead}>
        {result.kind === "person" ? (
          <PersonAvatar name={result.person} photo={result.photo} size={40} />
        ) : result.kind === "file" ? (
          <span className={styles.previewGlyph}>
            <FileGlyph result={result} />
          </span>
        ) : null}
        <div className={styles.previewTitles}>
          <h3 className={styles.previewTitle}>
            <Highlighted text={resultTitle(result)} words={words} />
          </h3>
          <p className={styles.previewMeta}>{resultMeta(result, teams)}</p>
        </div>
      </header>
      <div className={styles.previewBody}>
        {result.kind === "doc" ? (
          result.body.map((paragraph, index) => (
            <p key={`${result.id}-p-${index}`}>
              <Highlighted text={paragraph} words={words} />
            </p>
          ))
        ) : (
          <p>
            <Highlighted text={result.snippet} words={words} />
          </p>
        )}
      </div>
      <dl className={styles.facts}>
        <div>
          <dt>Matches</dt>
          <dd className={styles.num}>{matches}</dd>
        </div>
        <div>
          <dt>Team</dt>
          <dd>{team}</dd>
        </div>
        {result.kind === "doc" ? (
          <>
            <div>
              <dt>Author</dt>
              <dd className={styles.factPerson}>
                <PersonAvatar name={result.author} size={22} />
                {result.author}
              </dd>
            </div>
            <div>
              <dt>Length</dt>
              <dd className={styles.num}>{result.readMinutes} min read</dd>
            </div>
            <div>
              <dt>Last edited</dt>
              <dd className={styles.num}>
                {longDate(result.updated)}
                <span className={styles.factMuted}>, {relativeDate(result.updated, today)}</span>
              </dd>
            </div>
          </>
        ) : null}
        {result.kind === "person" ? (
          <>
            <div>
              <dt>Email</dt>
              <dd className={styles.truncate}>{result.email}</dd>
            </div>
            <div>
              <dt>Owns</dt>
              <dd>{result.owns}</dd>
            </div>
          </>
        ) : null}
        {result.kind === "file" ? (
          <>
            <div>
              <dt>Owner</dt>
              <dd className={styles.factPerson}>
                <PersonAvatar name={result.owner} size={22} />
                {result.owner}
              </dd>
            </div>
            <div>
              <dt>Last edited</dt>
              <dd className={styles.num}>
                {longDate(result.updated)}
                <span className={styles.factMuted}>, {relativeDate(result.updated, today)}</span>
              </dd>
            </div>
          </>
        ) : null}
      </dl>
      <div className={styles.previewActions}>
        <button type="button" className={styles.primaryButton} onClick={() => onPrimary(result)}>
          {primaryLabel}
        </button>
        <button
          type="button"
          className={styles.secondaryButton}
          aria-label="Copy link"
          onClick={onCopy}
        >
          <Link2 size={16} strokeWidth={1.75} aria-hidden="true" />
          Copy link
        </button>
      </div>
      <p className={styles.previewStatus} role="status" />
    </article>
  );
}

export function SearchResults({
  results = sampleSearchResults,
  teams = sampleSearchTeams,
  recentSearches = searchRecentSearches,
  suggestedSearches = searchSuggestedSearches,
  defaultQuery = "onboarding",
  defaultSort = "relevance",
  today = "2026-09-24",
  workspace = "Northwind",
  latency = 650,
  onSearch,
  onOpen,
  className,
}: SearchResultsProps) {
  const id = useId();
  const reduce = useReducedMotion() ?? false;
  const rootRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const mainHeadRef = useRef<HTMLDivElement>(null);
  const queryRef = useRef<HTMLInputElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [inputValue, setInputValue] = useState(defaultQuery);
  const [committedQuery, setCommittedQuery] = useState(defaultQuery);
  const [recent, setRecent] = useState(recentSearches);
  const [sort, setSort] = useState<SearchSort>(defaultSort);
  const [loading, setLoading] = useState(latency > 0);
  const [selectedTypes, setSelectedTypes] = useState<SearchResult["kind"][]>([]);
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [monthStart, setMonthStart] = useState(0);
  const [monthEnd, setMonthEnd] = useState(12);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showAllSuggestions, setShowAllSuggestions] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const previewTriggerRef = useRef<HTMLElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(1200);
  const [status, setStatus] = useState("");

  const words = useMemo(() => tokenize(committedQuery), [committedQuery]);
  const months = useMemo(() => buildMonths(today), [today]);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      setContainerWidth(entry.contentRect.width);
    });
    observer.observe(node);
    setContainerWidth(node.getBoundingClientRect().width);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (latency <= 0) {
      setLoading(false);
      return;
    }
    timerRef.current = setTimeout(() => setLoading(false), latency);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [latency]);

  const scheduleLoading = useCallback(
    (callback: () => void) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (latency > 0) {
        setLoading(true);
        timerRef.current = setTimeout(() => {
          callback();
          setLoading(false);
        }, latency);
      } else {
        setLoading(false);
        callback();
      }
    },
    [latency],
  );

  const runSearch = useCallback(
    (next: string) => {
      const value = next.trim();
      setInputValue(next);
      setCommittedQuery(next);
      setMenuOpen(false);
      setShowAllSuggestions(false);
      setHighlighted(-1);
      setPreviewOpen(false);
      setFiltersOpen(false);
      if (value) {
        setRecent((current) =>
          [value, ...current.filter((entry) => entry.toLowerCase() !== value.toLowerCase())].slice(
            0,
            5,
          ),
        );
      }
      onSearch?.(next);
      scheduleLoading(() => setStatus(`${value ? `Results for ${value}` : "All results"} loaded`));
    },
    [onSearch, scheduleLoading],
  );

  const visibleSuggestions = useMemo(() => {
    const needle = showAllSuggestions ? "" : inputValue.trim().toLowerCase();
    const recentRows = recent
      .filter((entry) => !needle || entry.toLowerCase().includes(needle))
      .map<SuggestionOption>((entry, index) => ({
        id: `${id}-suggestions-r${index}`,
        label: entry,
        group: "recent",
      }));
    const suggestedRows = suggestedSearches
      .filter((entry) => !needle || entry.toLowerCase().includes(needle))
      .map<SuggestionOption>((entry, index) => ({
        id: `${id}-suggestions-s${index}`,
        label: entry,
        group: "suggested",
      }));
    const seen = new Set<string>();
    return [...recentRows, ...suggestedRows].filter((row) => {
      const key = row.label.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [id, inputValue, recent, showAllSuggestions, suggestedSearches]);

  const activeSuggestion = menuOpen && highlighted >= 0 ? visibleSuggestions[highlighted] : null;

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) return;
      const target = event.target as HTMLElement;
      if (!target.closest(`[data-search-suggestions]`)) setMenuOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  const baseMatches = useMemo(
    () => results.filter((result) => resultMatches(result, words)),
    [results, words],
  );

  const withinRange = useCallback(
    (result: SearchResult) => {
      const updated = parseDate(result.updated);
      return updated >= months[monthStart].start && updated < months[monthEnd].end;
    },
    [monthEnd, monthStart, months],
  );

  const typeCounts = useMemo(() => {
    const scoped = baseMatches.filter(
      (result) => withinRange(result) && (selectedTeams.length === 0 || selectedTeams.includes(result.team)),
    );
    return Object.fromEntries(
      TYPE_OPTIONS.map((option) => [
        option.value,
        scoped.filter((result) => result.kind === option.value).length,
      ]),
    ) as Record<SearchResult["kind"], number>;
  }, [baseMatches, selectedTeams, withinRange]);

  const teamCounts = useMemo(() => {
    const scoped = baseMatches.filter(
      (result) => withinRange(result) && (selectedTypes.length === 0 || selectedTypes.includes(result.kind)),
    );
    return Object.fromEntries(
      teams.map((team) => [team.id, scoped.filter((result) => result.team === team.id).length]),
    ) as Record<string, number>;
  }, [baseMatches, selectedTypes, teams, withinRange]);

  const filteredResults = useMemo(() => {
    const filtered = baseMatches.filter(
      (result) =>
        withinRange(result) &&
        (selectedTypes.length === 0 || selectedTypes.includes(result.kind)) &&
        (selectedTeams.length === 0 || selectedTeams.includes(result.team)),
    );
    const ranked = filtered.map((result, index) => ({ result, index, score: resultScore(result, words) }));
    ranked.sort((a, b) => {
      if (sort === "newest") {
        return parseDate(b.result.updated).getTime() - parseDate(a.result.updated).getTime();
      }
      if (sort === "title") {
        return resultTitle(a.result).localeCompare(resultTitle(b.result));
      }
      return a.score - b.score || a.index - b.index;
    });
    return ranked.map((entry) => entry.result);
  }, [baseMatches, selectedTeams, selectedTypes, sort, withinRange, words]);

  const activeIndex = Math.max(
    0,
    filteredResults.findIndex((result) => result.id === activeId),
  );

  useEffect(() => {
    if (filteredResults.length === 0) {
      setActiveId(null);
      return;
    }
    if (!filteredResults.some((result) => result.id === activeId)) {
      setActiveId(filteredResults[0].id);
    }
  }, [activeId, filteredResults]);

  useEffect(() => {
    if (!activeId) return;
    const scroller = mainRef.current;
    const header = mainHeadRef.current;
    const headerHeight =
      scroller && header
        ? Math.max(0, header.getBoundingClientRect().bottom - scroller.getBoundingClientRect().top)
        : 0;
    revealInScroller(
      scroller,
      document.getElementById(`${id}-r-${activeId}`),
      headerHeight,
    );
  }, [activeId, id]);

  const activeResult = filteredResults.find((result) => result.id === activeId) ?? null;

  const openResult = useCallback(
    (result: SearchResult) => {
      previewTriggerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setActiveId(result.id);
      setFiltersOpen(false);
      if (containerWidth < 1120) setPreviewOpen(true);
    },
    [containerWidth],
  );

  const moveResult = useCallback(
    (direction: number) => {
      if (filteredResults.length === 0) return;
      setActiveId((current) => {
        const index = Math.max(
          0,
          filteredResults.findIndex((result) => result.id === current),
        );
        const next = Math.min(filteredResults.length - 1, Math.max(0, index + direction));
        return filteredResults[next].id;
      });
    },
    [filteredResults],
  );

  const handleQueryKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (menuOpen && visibleSuggestions.length > 0) {
        setHighlighted((current) =>
          current < 0 ? 0 : Math.min(visibleSuggestions.length - 1, current + 1),
        );
      } else {
        const first = filteredResults[0];
        if (first) {
          setActiveId(first.id);
          document.getElementById(`${id}-results`)?.focus({ preventScroll: true });
        }
      }
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (menuOpen) setHighlighted((current) => Math.max(0, current - 1));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      runSearch(activeSuggestion?.label ?? inputValue);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      if (menuOpen) {
        setMenuOpen(false);
        setHighlighted(-1);
      } else if (inputValue) {
        setInputValue("");
        setCommittedQuery("");
        setMenuOpen(true);
        setShowAllSuggestions(true);
        setHighlighted(-1);
        setPreviewOpen(false);
        setFiltersOpen(false);
        onSearch?.("");
        scheduleLoading(() => setStatus("All results loaded"));
      }
    }
  };

  const handleResultsKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      queryRef.current?.focus({ preventScroll: true });
      return;
    }
    if (filteredResults.length === 0) return;
    if (event.key === "ArrowDown" || event.key.toLowerCase() === "j") {
      event.preventDefault();
      moveResult(1);
      return;
    }
    if (event.key === "ArrowUp" || event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (activeIndex === 0) {
        queryRef.current?.focus({ preventScroll: true });
      } else {
        moveResult(-1);
      }
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      setActiveId(filteredResults[0].id);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      setActiveId(filteredResults[filteredResults.length - 1].id);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (activeResult) openResult(activeResult);
    }
  };

  useEffect(() => {
    const handleSlash = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable
      ) {
        return;
      }
      event.preventDefault();
      queryRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", handleSlash);
    return () => document.removeEventListener("keydown", handleSlash);
  }, []);

  const toggleType = (value: SearchResult["kind"]) => {
    setSelectedTypes((current) =>
      current.includes(value) ? current.filter((entry) => entry !== value) : [...current, value],
    );
  };

  const toggleTeam = (value: string) => {
    setSelectedTeams((current) =>
      current.includes(value) ? current.filter((entry) => entry !== value) : [...current, value],
    );
  };

  const clearFilters = () => {
    setSelectedTypes([]);
    setSelectedTeams([]);
    setMonthStart(0);
    setMonthEnd(12);
  };

  const rangeActive = monthStart > 0 || monthEnd < months.length - 1;
  const filterCount =
    selectedTypes.length + selectedTeams.length + (rangeActive ? 1 : 0);
  const hasFilters = filterCount > 0;

  const chips: Array<{ id: string; label: string; remove: () => void }> = [
    ...selectedTypes.map((value) => ({
      id: `type-${value}`,
      label: TYPE_OPTIONS.find((option) => option.value === value)?.label ?? value,
      remove: () => toggleType(value),
    })),
    ...selectedTeams.map((value) => ({
      id: `team-${value}`,
      label: teamLabel(teams, value),
      remove: () => toggleTeam(value),
    })),
    ...(rangeActive
      ? [
          {
            id: "edited-range",
            label: `${months[monthStart].label} – ${months[monthEnd].label}`,
            remove: () => {
              setMonthStart(0);
              setMonthEnd(12);
            },
          },
        ]
      : []),
  ];

  const copyValue = async () => {
    if (!activeResult) return;
    const value = `${window.location.href.split("#")[0]}#${activeResult.id}`;
    try {
      await navigator.clipboard.writeText(value);
      setStatus("Link copied");
    } catch {
      setStatus("Could not copy");
    }
  };

  const handlePrimary = (result: SearchResult) => {
    onOpen?.(result);
    setPreviewOpen(false);
    setStatus(result.kind === "doc" ? "Opening document" : result.kind === "person" ? "Opening profile" : "Preparing download");
  };

  const renderFacets = (sheet = false) => (
    <div className={cx(styles.facets, sheet && styles.sheetFacets)}>
      {!sheet ? (
        <div className={styles.facetsHead}>
          <h3 className={styles.facetsTitle}>Filters</h3>
          <button
            type="button"
            className={styles.clearAll}
            disabled={!hasFilters}
            aria-hidden={!hasFilters}
            tabIndex={hasFilters ? 0 : -1}
            style={{ opacity: hasFilters ? 1 : 0 }}
            onClick={clearFilters}
          >
            Clear all
          </button>
        </div>
      ) : null}
      <fieldset className={styles.group}>
        <legend className={styles.legend}>Type</legend>
        <div className={styles.options}>
          {TYPE_OPTIONS.map((option) => {
            const count = typeCounts[option.value];
            const checked = selectedTypes.includes(option.value);
            return (
              <div className={styles.option} data-empty={!checked && count === 0 ? "" : undefined} key={option.value}>
                <label className={styles.checkboxField}>
                  <span className={styles.checkboxBox}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!checked && count === 0}
                      onChange={() => toggleType(option.value)}
                    />
                    <span className={styles.checkboxVisual} aria-hidden="true">
                      <Check size={12} strokeWidth={2.4} />
                    </span>
                  </span>
                  <span className={styles.checkboxCopy}>{option.label}</span>
                </label>
                <span className={styles.optionCount} aria-hidden="true">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </fieldset>
      <fieldset className={styles.group}>
        <legend className={styles.legend}>Team</legend>
        <div className={styles.options}>
          {teams.map((team) => {
            const count = teamCounts[team.id] ?? 0;
            const checked = selectedTeams.includes(team.id);
            return (
              <div className={styles.option} data-empty={!checked && count === 0 ? "" : undefined} key={team.id}>
                <label className={styles.checkboxField}>
                  <span className={styles.checkboxBox}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!checked && count === 0}
                      onChange={() => toggleTeam(team.id)}
                    />
                    <span className={styles.checkboxVisual} aria-hidden="true">
                      <Check size={12} strokeWidth={2.4} />
                    </span>
                  </span>
                  <span className={styles.checkboxCopy}>{team.label}</span>
                </label>
                <span className={styles.optionCount} aria-hidden="true">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </fieldset>
      <MonthRange
        months={months}
        start={monthStart}
        end={monthEnd}
        onChange={(start, end) => {
          setMonthStart(start);
          setMonthEnd(end);
        }}
      />
    </div>
  );

  const renderSkeletons = () => (
    <div className={styles.skeletons} aria-hidden="true">
      {Array.from({ length: 7 }, (_, index) => (
        <div className={styles.skeletonRow} key={index}>
          <span className={cx(styles.bone, index % 3 === 1 ? styles.boneRound : styles.boneSquare)} />
          <span className={styles.skeletonBody}>
            <span className={styles.bone} style={{ width: `${62 - index * 3}%` }} />
            <span className={styles.bone} style={{ width: `${38 + (index % 2) * 8}%` }} />
            <span className={styles.bone} style={{ width: `${88 - index * 2}%` }} />
          </span>
        </div>
      ))}
    </div>
  );

  return (
    <section
      ref={rootRef}
      className={cx(styles.root, className)}
      aria-label={`Search ${workspace}`}
    >
      <div className={styles.frame}>
        <header className={styles.top}>
          <div className={styles.queryWrap} data-search-suggestions>
            <form className={styles.query} role="search" onSubmit={(event) => event.preventDefault()}>
              <Search className={styles.queryIcon} size={18} strokeWidth={1.75} aria-hidden="true" />
              <label className={styles.srOnly} htmlFor={`${id}-query`}>
                Search {workspace}
              </label>
              <input
                id={`${id}-query`}
                ref={queryRef}
                className={styles.queryInput}
                type="text"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                spellCheck={false}
                placeholder={`Search docs, people, and files in ${workspace}`}
                role="combobox"
                aria-expanded={menuOpen}
                aria-controls={`${id}-suggestions`}
                aria-autocomplete="list"
                aria-activedescendant={activeSuggestion?.id}
                value={inputValue}
                onFocus={() => {
                  setMenuOpen(true);
                  setShowAllSuggestions(true);
                  setHighlighted(-1);
                }}
                onChange={(event) => {
                  setInputValue(event.target.value);
                  setMenuOpen(true);
                  setShowAllSuggestions(false);
                  setHighlighted(-1);
                }}
                onKeyDown={handleQueryKeyDown}
              />
              <AnimatePresence initial={false}>
                {inputValue ? (
                  <motion.button
                    type="button"
                    className={styles.queryClear}
                    aria-label="Clear search text"
                    initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
                    transition={reduce ? { duration: 0 } : motionTokens.spring.snappy}
                    onClick={() => {
                      setInputValue("");
                      setCommittedQuery("");
                      setMenuOpen(true);
                      setShowAllSuggestions(true);
                      setHighlighted(-1);
                      setPreviewOpen(false);
                      setFiltersOpen(false);
                      onSearch?.("");
                      scheduleLoading(() => setStatus("All results loaded"));
                      queryRef.current?.focus({ preventScroll: true });
                    }}
                  >
                    <X size={16} strokeWidth={1.75} aria-hidden="true" />
                  </motion.button>
                ) : null}
              </AnimatePresence>
              <kbd className={styles.slash}>
                /
              </kbd>
            </form>
            <AnimatePresence>
              {menuOpen && visibleSuggestions.length > 0 ? (
                <motion.div
                  className={styles.menu}
                  data-search-suggestions
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                  transition={reduce ? { duration: 0.12 } : motionTokens.spring.smooth}
                >
                  <div
                    id={`${id}-suggestions`}
                    className={styles.menuList}
                    role="listbox"
                    aria-label="Search suggestions"
                  >
                    {(["recent", "suggested"] as const).map((group) => {
                      const rows = visibleSuggestions.filter((row) => row.group === group);
                      if (rows.length === 0) return null;
                      return (
                        <div className={styles.menuGroup} key={group}>
                          <span
                            className={styles.menuLabel}
                            id={`${id}-suggestions-${group}`}
                            aria-hidden="true"
                          >
                            {group === "recent" ? "Recent" : "Suggested"}
                          </span>
                          <div
                            className={styles.menuRows}
                            role="group"
                            aria-labelledby={`${id}-suggestions-${group}`}
                          >
                            {rows.map((row) => {
                              const index = visibleSuggestions.findIndex((entry) => entry.id === row.id);
                              return (
                                <div
                                  className={styles.menuRow}
                                  data-active={highlighted === index ? "" : undefined}
                                  id={row.id}
                                  key={row.id}
                                  role="option"
                                  aria-selected={highlighted === index}
                                  onMouseEnter={() => setHighlighted(index)}
                                  onMouseDown={(event) => event.preventDefault()}
                                  onClick={() => runSearch(row.label)}
                                  onKeyDown={(event) => {
                                    if (event.key === "Enter" || event.key === " ") {
                                      event.preventDefault();
                                      runSearch(row.label);
                                    }
                                  }}
                                >
                                  {group === "recent" ? (
                                    <Clock size={16} strokeWidth={1.75} aria-hidden="true" />
                                  ) : (
                                    <Search size={16} strokeWidth={1.75} aria-hidden="true" />
                                  )}
                                  <span className={styles.menuText}>{row.label}</span>
                                  <CornerDownLeft
                                    className={styles.menuEnter}
                                    size={14}
                                    aria-hidden="true"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
          <button
            ref={filterButtonRef}
            type="button"
            className={styles.filterButton}
            aria-label="Filters"
            aria-haspopup="dialog"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen(true)}
          >
            <SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden="true" />
            Filters
            {filterCount > 0 ? <span className={styles.filterBadge}>{filterCount}</span> : null}
          </button>
        </header>

        <div className={styles.body}>
          <aside className={styles.sidebar} aria-label="Filters">
            {renderFacets()}
          </aside>
          <div ref={mainRef} className={styles.main}>
            <div ref={mainHeadRef} className={styles.mainHead}>
              <p className={styles.count}>
                <span className={styles.countValue}>
                  <RollingNumber value={filteredResults.length} />
                </span>
                <span> results</span>
                <span className={styles.countTime}>
                  {loading ? (
                    <span className={styles.countLoading}> searching…</span>
                  ) : (
                    <>
                      {" in "}
                      <span className={styles.num}>
                        {latency > 0 ? Math.max(0.02, latency / 5400).toFixed(2) : "0.01"}
                      </span>{" "}
                      seconds
                    </>
                  )}
                </span>
              </p>
              <div className={styles.sort} role="group" aria-label="Sort results">
                <div className={styles.sortTrack}>
                  {SORT_OPTIONS.map((option) => (
                    <button
                      type="button"
                      className={styles.sortButton}
                      key={option.value}
                      aria-pressed={sort === option.value}
                      tabIndex={sort === option.value ? 0 : -1}
                      onClick={() => setSort(option.value)}
                      onKeyDown={(event) => {
                        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                        event.preventDefault();
                        const index = SORT_OPTIONS.findIndex((entry) => entry.value === sort);
                        const next =
                          (index + (event.key === "ArrowRight" ? 1 : -1) + SORT_OPTIONS.length) %
                          SORT_OPTIONS.length;
                        setSort(SORT_OPTIONS[next].value);
                        const parent = event.currentTarget.parentElement;
                        const buttons = parent?.querySelectorAll<HTMLButtonElement>("button");
                        buttons?.[next]?.focus({ preventScroll: true });
                      }}
                    >
                      {sort === option.value ? (
                        <motion.span
                          layoutId="search-results-sort"
                          className={styles.sortSelection}
                          aria-hidden="true"
                          transition={reduce ? { duration: 0 } : motionTokens.spring.morph}
                        />
                      ) : null}
                      <span className={styles.sortLabel}>{option.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <p className={styles.srOnly} role="status" aria-live="polite">
              {status ||
                (loading
                  ? "Searching"
                  : `${filteredResults.length} ${
                      filteredResults.length === 1 ? "result" : "results"
                    } for ${committedQuery || "all content"}`)}
            </p>

            <div className={styles.chipsFrame}>
              <AnimatePresence initial={false}>
                {chips.length > 0 ? (
                  <motion.div
                    className={styles.chips}
                    initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={reduce ? { duration: 0.12 } : motionTokens.spring.smooth}
                  >
                    {chips.map((chip) => (
                      <button
                        type="button"
                        className={styles.chip}
                        key={chip.id}
                        aria-label={`Remove ${chip.label} filter`}
                        onClick={chip.remove}
                      >
                        <span className={styles.chipLabel}>{chip.label}</span>
                        <X size={12} strokeWidth={2} aria-hidden="true" />
                      </button>
                    ))}
                    <button type="button" className={styles.chipClear} onClick={clearFilters}>
                      Clear all
                    </button>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            <div className={styles.results} aria-busy={loading}>
              {loading ? (
                renderSkeletons()
              ) : filteredResults.length === 0 ? (
                <div className={styles.emptyWrap}>
                  <span className={styles.emptyIcon}>
                    <SearchX size={22} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <h3 className={styles.emptyTitle}>No results for “{committedQuery}”</h3>
                  <p className={styles.emptyText}>
                    Try a different search, or start from one of these suggestions.
                  </p>
                  <div className={styles.emptyActions}>
                    {suggestedSearches.slice(0, 3).map((suggestion) => (
                      <button
                        type="button"
                        className={styles.emptyAction}
                        key={suggestion}
                        onClick={() => runSearch(suggestion)}
                      >
                        {suggestion}
                      </button>
                    ))}
                    {hasFilters ? (
                      <button type="button" className={styles.emptyAction} onClick={clearFilters}>
                        Clear filters
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div
                  className={styles.list}
                  id={`${id}-results`}
                  role="listbox"
                  tabIndex={0}
                  aria-label={`Results for ${committedQuery || "all content"}`}
                  aria-activedescendant={
                    activeResult ? `${id}-r-${activeResult.id}` : undefined
                  }
                  onKeyDown={handleResultsKeyDown}
                >
                  {filteredResults.map((result) => {
                    const active = result.id === activeResult?.id;
                    const title = resultTitle(result);
                    return (
                      <div
                        className={styles.result}
                        id={`${id}-r-${result.id}`}
                        key={result.id}
                        role="option"
                        aria-selected={active}
                        data-active={active ? "" : undefined}
                        data-kind={result.kind}
                        onMouseEnter={() => setActiveId(result.id)}
                        onClick={() => openResult(result)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            openResult(result);
                          }
                        }}
                      >
                        {active ? <ActiveCursor reduce={reduce} /> : null}
                        <span className={styles.lead}>
                          <ResultGlyph result={result} />
                        </span>
                        <span className={styles.content}>
                          <span className={styles.titleRow}>
                            <span className={styles.title}>
                              <Highlighted text={title} words={words} />
                            </span>
                          </span>
                          <span className={styles.meta}>{resultMeta(result, teams)}</span>
                          <span className={styles.snippet}>
                            <Highlighted text={result.snippet} words={words} />
                          </span>
                          <span className={styles.foot}>
                            {result.kind === "doc" ? (
                              <>
                                <PersonAvatar
                                  name={result.author}
                                  size={18}
                                  className={styles.footAvatar}
                                />
                                <span>
                                  {result.author} edited {relativeDate(result.updated, today)}
                                </span>
                              </>
                            ) : null}
                            {result.kind === "file" ? (
                              <>
                                <PersonAvatar
                                  name={result.owner}
                                  photo={result.photo}
                                  size={18}
                                  className={styles.footAvatar}
                                />
                                <span>
                                  {result.owner} uploaded {relativeDate(result.updated, today)}
                                </span>
                              </>
                            ) : null}
                            {result.kind === "person" ? <span>{result.email}</span> : null}
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <p className={styles.keys}>
              <kbd>↑</kbd>
              <kbd>↓</kbd>
              <span>to move</span>
              <kbd>↵</kbd>
              <span>to open</span>
              <kbd>/</kbd>
              <span>to search</span>
            </p>
          </div>

          <aside className={styles.preview} aria-label="Preview">
            {loading ? (
              <div className={styles.previewSkeleton} aria-hidden="true">
                <span className={styles.bone} style={{ width: "82%", height: 18 }} />
                <span className={styles.bone} style={{ width: "54%" }} />
                <span className={styles.bone} style={{ width: "100%", marginTop: 12 }} />
                <span className={styles.bone} style={{ width: "94%" }} />
                <span className={styles.bone} style={{ width: "72%" }} />
              </div>
            ) : (
              <PreviewContent
                result={activeResult}
                words={words}
                teams={teams}
                today={today}
                onPrimary={handlePrimary}
                onCopy={copyValue}
              />
            )}
          </aside>
        </div>
      </div>

      <BottomSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filters"
        maxHeight={0.9}
        restoreFocus={filterButtonRef.current}
        footer={
          <>
            <button
              type="button"
              className={styles.secondaryButton}
              disabled={!hasFilters}
              onClick={clearFilters}
            >
              Clear all
            </button>
            <button
              type="button"
              className={cx(styles.primaryButton, styles.sheetDone)}
              onClick={() => setFiltersOpen(false)}
            >
              Show {filteredResults.length} results
            </button>
          </>
        }
      >
        <div className={styles.sheetFacets}>{renderFacets(true)}</div>
      </BottomSheet>

      <BottomSheet
        open={previewOpen && !!activeResult}
        onClose={() => setPreviewOpen(false)}
        restoreFocus={previewTriggerRef.current}
        title={
          activeResult?.kind === "doc"
            ? "Doc"
            : activeResult?.kind === "person"
              ? "Person"
              : "File"
        }
        maxHeight={0.92}
      >
        {activeResult ? (
          <div className={styles.sheetPreview}>
            <PreviewContent
              result={activeResult}
              words={words}
              teams={teams}
              today={today}
              onPrimary={handlePrimary}
              onCopy={copyValue}
            />
          </div>
        ) : null}
      </BottomSheet>
    </section>
  );
}

export default SearchResults;
