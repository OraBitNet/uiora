"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Copy,
  FilePlus2,
  FolderPlus,
  Link2,
  Pencil,
  Search,
  Share2,
  UserPlus,
} from "lucide-react";
import { cx } from "../../lib/cx";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./command-palette.module.css";

export interface CommandItem {
  id: string;
  label: string;
  description?: string;
  group?: string;
  keywords?: string[];
  icon?: ReactNode;
  shortcut?: string;
}

export interface CommandPaletteProps {
  /** Commands to search. */
  items: CommandItem[];
  /** Input placeholder. */
  placeholder?: string;
  /** Called on click or Enter. */
  onSelect?: (item: CommandItem) => void;
  /** Called on Escape with an empty query. */
  onClose?: () => void;
  /** Visually hidden label for the input. */
  label?: string;
  /** Focus the search input on mount. */
  autoFocus?: boolean;
}

type RankedItem = {
  item: CommandItem;
  index: number;
  score: number;
};

const iconMap: Record<string, ReactNode> = {
  "new-project": <FolderPlus size={15} strokeWidth={1.8} />,
  "new-document": <FilePlus2 size={15} strokeWidth={1.8} />,
  "invite-teammate": <UserPlus size={15} strokeWidth={1.8} />,
  "edit-project": <Pencil size={15} strokeWidth={1.8} />,
  "duplicate-project": <Copy size={15} strokeWidth={1.8} />,
  "share-project": <Share2 size={15} strokeWidth={1.8} />,
  "copy-share-link": <Link2 size={15} strokeWidth={1.8} />,
};

function escapePattern(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function wordStart(text: string, word: string) {
  if (!text) return false;
  return new RegExp(`(?:^|\\s)${escapePattern(word)}`, "i").test(text);
}

function isSubsequence(word: string, text: string) {
  let index = 0;
  const needle = word.toLowerCase();
  const haystack = text.toLowerCase();
  for (const char of haystack) {
    if (char === needle[index]) index += 1;
    if (index === needle.length) return true;
  }
  return false;
}

function matchScore(item: CommandItem, words: string[]) {
  if (words.length === 0) return 0;
  let score = 0;
  const label = item.label.toLowerCase();
  const description = item.description ?? "";
  const keywords = (item.keywords ?? []).join(" ");

  for (const word of words) {
    if (label.startsWith(word)) score += 0;
    else if (label.includes(word)) score += 2;
    else if (wordStart(description, word) || wordStart(keywords, word)) score += 5;
    else if (isSubsequence(word, label)) score += 9;
    else return Number.POSITIVE_INFINITY;
  }
  return score;
}

function highlightLabel(label: string, words: string[]) {
  const marked = new Set<number>();
  const lower = label.toLowerCase();
  for (const word of words) {
    if (!word) continue;
    const direct = lower.indexOf(word);
    if (direct >= 0) {
      for (let index = direct; index < direct + word.length; index += 1) marked.add(index);
      continue;
    }
    let cursor = 0;
    for (let index = 0; index < lower.length && cursor < word.length; index += 1) {
      if (lower[index] === word[cursor]) {
        marked.add(index);
        cursor += 1;
      }
    }
  }

  return [...label].map((char, index) =>
    marked.has(index) ? (
      <mark className={styles.mark} key={`${char}-${index}`}>
        {char}
      </mark>
    ) : (
      <span key={`${char}-${index}`}>{char}</span>
    ),
  );
}

function Keycaps({ shortcut }: { shortcut: string }) {
  return (
    <span className={styles.keycaps} aria-hidden="true">
      {shortcut.split(/\s+/).map((key) => (
        <kbd className={styles.keycap} key={key}>
          {key}
        </kbd>
      ))}
    </span>
  );
}

export function CommandPalette({
  items,
  placeholder = "Search commands",
  onSelect,
  onClose,
  label = "Command palette",
  autoFocus = false,
}: CommandPaletteProps) {
  const reduce = useReducedMotion() ?? false;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const baseId = useId();
  const listId = `${baseId}-list`;
  const labelId = `${baseId}-label`;
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const ranked = useMemo<RankedItem[]>(
    () =>
      items
        .map((item, index) => ({ item, index, score: matchScore(item, words) }))
        .filter((entry) => Number.isFinite(entry.score))
        .sort((a, b) => a.score - b.score || a.index - b.index),
    [items, words],
  );

  const groups = useMemo(() => {
    const grouped = new Map<string, RankedItem[]>();
    for (const entry of ranked) {
      const group = entry.item.group || "Actions";
      const rows = grouped.get(group) ?? [];
      rows.push(entry);
      grouped.set(group, rows);
    }
    return [...grouped.entries()];
  }, [ranked]);

  const flat = useMemo(() => groups.flatMap(([, rows]) => rows), [groups]);
  const activeItem = flat[active]?.item;

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    function onWindowKeyDown(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onWindowKeyDown);
    return () => window.removeEventListener("keydown", onWindowKeyDown);
  }, []);

  function run(item: CommandItem) {
    onSelect?.(item);
    setQuery("");
    inputRef.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => (flat.length === 0 ? 0 : (current + 1) % flat.length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => (flat.length === 0 ? 0 : (current - 1 + flat.length) % flat.length));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActive(Math.max(0, flat.length - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (activeItem) run(activeItem);
    } else if (event.key === "Escape") {
      event.preventDefault();
      if (query) setQuery("");
      else onClose?.();
    }
  }

  const activeOptionId = activeItem ? `${baseId}-option-${activeItem.id}` : undefined;

  return (
    <motion.section
      className={styles.panel}
      aria-label={label}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={reduce ? { duration: 0 } : motionTokens.spring.smooth}
    >
      <div className={styles.searchRow}>
        <Search size={17} strokeWidth={1.8} className={styles.searchIcon} aria-hidden="true" />
        <input
          ref={inputRef}
          className={styles.input}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          role="combobox"
          aria-labelledby={labelId}
          aria-controls={listId}
          aria-expanded="true"
          aria-autocomplete="list"
          aria-activedescendant={activeOptionId}
          autoComplete="off"
          spellCheck={false}
        />
        <span id={labelId} className={styles.srOnly}>
          {label}
        </span>
        <span className={styles.searchHint} aria-hidden="true">
          <kbd>⌘</kbd>
          <kbd>K</kbd>
        </span>
        {onClose ? (
          <button type="button" className={styles.closeButton} aria-label="Close command palette" onClick={onClose}>
            Esc
          </button>
        ) : null}
      </div>

      <motion.div layout className={styles.resultsFrame} transition={reduce ? { duration: 0 } : motionTokens.spring.smooth}>
        <div id={listId} role="listbox" aria-label={`${label} results`} className={styles.results}>
          {groups.length === 0 ? (
            <div className={styles.empty}>
              <Search size={18} strokeWidth={1.7} aria-hidden="true" />
              <span>No commands match “{query}”</span>
              <small>Try a shorter word or a different action.</small>
            </div>
          ) : (
            groups.map(([group, rows]) => (
              <div role="group" aria-labelledby={`${baseId}-group-${group}`} className={styles.group} key={group}>
                <div id={`${baseId}-group-${group}`} className={styles.groupLabel}>
                  {group}
                </div>
                {rows.map((entry) => {
                  const globalIndex = flat.findIndex((candidate) => candidate.item.id === entry.item.id);
                  const selected = globalIndex === active;
                  return (
                    <button
                      id={`${baseId}-option-${entry.item.id}`}
                      key={entry.item.id}
                      type="button"
                      role="option"
                      aria-label={entry.item.label}
                      aria-selected={selected}
                      className={styles.option}
                      data-active={selected ? "" : undefined}
                      onMouseMove={() => setActive(globalIndex)}
                      onClick={() => run(entry.item)}
                    >
                      <span className={styles.optionIcon}>{entry.item.icon ?? iconMap[entry.item.id] ?? <ArrowRight size={15} />}</span>
                      <span className={styles.optionCopy}>
                        <span className={styles.optionLabel}>{highlightLabel(entry.item.label, words)}</span>
                        {entry.item.description ? <span className={styles.optionDescription}>{entry.item.description}</span> : null}
                      </span>
                      {entry.item.shortcut ? <Keycaps shortcut={entry.item.shortcut} /> : null}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </motion.div>

      <footer className={styles.footer}>
        <span className={styles.footerHint}>
          <kbd>↑</kbd><kbd>↓</kbd> navigate
        </span>
        <span className={styles.footerHint}>
          <kbd>↵</kbd> open
        </span>
        <span className={styles.footerHint}>
          <kbd>esc</kbd> close
        </span>
        <span className={cx(styles.footerHint, styles.footerBrand)}>Uiora commands</span>
      </footer>
      <p className={styles.srOnly} role="status" aria-live="polite">
        {flat.length === 0 ? "No results" : `${flat.length} results`}
      </p>
    </motion.section>
  );
}

export default CommandPalette;
