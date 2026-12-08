"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  CSSProperties,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Clock3,
  Coffee,
  Flag,
  Hash,
  Leaf,
  Lightbulb,
  Plane,
  Search,
  Smile,
  Trophy,
  X,
} from "lucide-react";
import { motionTokens } from "../lib/motion-tokens";
import {
  DEFAULT_RECENT,
  EMOJI_GROUPS,
  getEmoji,
  type EmojiRecord,
} from "./emoji-data";
import styles from "./emoji-picker.module.css";

export type SkinTone = 0 | 1 | 2 | 3 | 4 | 5;

export interface EmojiSelection {
  /** Emoji with the chosen skin tone applied. */
  emoji: string;
  /** The emoji without a tone. */
  base: string;
  name: string;
  skinTone: SkinTone;
}

export interface EmojiPickerProps {
  /** Called by click, Enter, or Space. Check event.shiftKey to stay open for several picks. */
  onSelect?: (
    selection: EmojiSelection,
    event: globalThis.MouseEvent | globalThis.KeyboardEvent,
  ) => void;
  /** Controlled skin tone: 0 is the default yellow, 1 to 5 go from light to dark. */
  skinTone?: SkinTone;
  /** Tone before anything has been stored. */
  defaultSkinTone?: SkinTone;
  onSkinToneChange?: (tone: SkinTone) => void;
  /** localStorage key for recent emoji and the tone. Pass null to keep them in memory for this page only. */
  storageKey?: string | null;
  /** How many recently used emoji to keep. */
  recentLimit?: number;
  /** Shown under Popular until something has been picked. */
  defaultRecent?: string[];
  /** Emoji per row. Defaults to as many 36px cells as fit, at least 6. */
  columns?: number;
  autoFocus?: boolean;
  searchPlaceholder?: string;
  /** Accessible name of the picker group. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

interface Cell {
  record: EmojiRecord;
  id: string;
  /** Position in the reading order of every cell, used by the keyboard. */
  index: number;
  /** Top offset of the row this cell sits on. */
  top: number;
}

interface GridRow {
  kind: "header" | "row";
  label?: string;
  items?: Cell[];
  top: number;
  /** Index among all rows, for aria-rowindex. */
  index: number;
}

interface RowMeta {
  top: number;
  start: number;
  count: number;
}

const CELL = 36;
const HEADER = 28;
const OVERSCAN = 3;

const TONES: { name: string; emoji: string }[] = [
  { name: "Default", emoji: "✋" },
  { name: "Light", emoji: "✋🏻" },
  { name: "Medium light", emoji: "✋🏼" },
  { name: "Medium", emoji: "✋🏽" },
  { name: "Medium dark", emoji: "✋🏾" },
  { name: "Dark", emoji: "✋🏿" },
];

const CATEGORY_ICONS = [
  Clock3,
  Smile,
  Leaf,
  Coffee,
  Plane,
  Trophy,
  Lightbulb,
  Hash,
  Flag,
];

interface Section {
  key: string;
  label: string;
  items: EmojiRecord[];
  header: boolean;
}

export function EmojiPicker({
  onSelect,
  skinTone,
  defaultSkinTone,
  onSkinToneChange,
  storageKey = "arc-emoji-picker",
  recentLimit = 27,
  defaultRecent,
  columns: columnsProp,
  autoFocus = false,
  searchPlaceholder = "Search emoji",
  label = "Emoji picker",
  className,
  style,
}: EmojiPickerProps) {
  const baseId = useId().replace(/:/g, "");
  const gridId = `${baseId}-grid`;

  const emoji = useMemo(() => getEmoji(), []);
  const byGroup = useMemo(
    () => EMOJI_GROUPS.map((_, index) => emoji.filter((record) => record.group === index)),
    [emoji],
  );
  const byEmoji = useMemo(
    () => new Map(emoji.map((record) => [record.emoji, record])),
    [emoji],
  );

  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [internalTone, setInternalTone] = useState<SkinTone>(defaultSkinTone ?? 0);
  const [toneOpen, setToneOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [category, setCategory] = useState(0);
  const [categoryFocus, setCategoryFocus] = useState(0);
  const [columns, setColumns] = useState(columnsProp ?? 8);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewport, setViewport] = useState(0);
  const [gridFocused, setGridFocused] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const reduced = useReducedMotion();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toneButtonRef = useRef<HTMLButtonElement>(null);
  const toneMenuRef = useRef<HTMLDivElement>(null);
  const suppressRef = useRef(0);

  const tone = skinTone ?? internalTone;
  const normalized = query.trim().toLowerCase();

  /* Stored recent emoji and tone wait for mount so the first paint never reads the device. */
  useEffect(() => {
    if (!storageKey) return;
    try {
      const raw = localStorage.getItem(`${storageKey}:recent`);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setRecent(parsed.filter((value): value is string => typeof value === "string"));
        }
      }
      if (skinTone === undefined) {
        const stored = localStorage.getItem(`${storageKey}:tone`);
        if (stored) {
          const next = Number(stored);
          if (next >= 0 && next <= 5) setInternalTone(next as SkinTone);
        }
      }
    } catch {
      // Blocked storage falls back to memory.
    }
  }, [storageKey, skinTone]);

  const recentSource = recent.length > 0 ? recent : (defaultRecent ?? DEFAULT_RECENT);
  const popular = useMemo(() => {
    const seen = new Set<string>();
    const list: EmojiRecord[] = [];
    for (const value of recentSource) {
      const record = byEmoji.get(value);
      if (!record || seen.has(value)) continue;
      seen.add(value);
      list.push(record);
    }
    return list;
  }, [recentSource, byEmoji]);

  const results = useMemo(() => {
    if (!normalized) return [];
    const scored: { record: EmojiRecord; score: number; order: number }[] = [];
    emoji.forEach((record, order) => {
      const name = record.name.toLowerCase();
      if (name.startsWith(normalized)) {
        scored.push({ record, score: 0, order });
        return;
      }
      if (name.includes(normalized)) {
        scored.push({ record, score: 1, order });
        return;
      }
      if (record.keywords.some((keyword) => keyword.startsWith(normalized))) {
        scored.push({ record, score: 2, order });
        return;
      }
      if (record.keywords.some((keyword) => keyword.includes(normalized))) {
        scored.push({ record, score: 3, order });
      }
    });
    scored.sort((a, b) => a.score - b.score || a.order - b.order);
    return scored.map((entry) => entry.record);
  }, [emoji, normalized]);

  const sections = useMemo<Section[]>(() => {
    if (normalized) {
      return [{ key: "search", label: "", items: results, header: false }];
    }
    return [
      { key: "popular", label: "Popular", items: popular, header: popular.length > 0 },
      ...EMOJI_GROUPS.map((groupLabel, index) => ({
        key: groupLabel,
        label: groupLabel,
        items: byGroup[index],
        header: true,
      })),
    ];
  }, [normalized, results, popular, byGroup]);

  const layout = useMemo(() => {
    const rows: GridRow[] = [];
    const flat: Cell[] = [];
    const rowMeta: RowMeta[] = [];
    const sectionTops: number[] = [];
    let y = 0;
    let counter = 0;
    for (const section of sections) {
      sectionTops.push(y);
      if (section.items.length === 0) continue;
      if (section.header) {
        rows.push({ kind: "header", label: section.label, top: y, index: rows.length });
        y += HEADER;
      }
      for (let start = 0; start < section.items.length; start += columns) {
        const base = flat.length;
        const rowIndex = rows.length;
        const items: Cell[] = section.items
          .slice(start, start + columns)
          .map((record, offset) => ({
            record,
            id: `${baseId}-${counter++}`,
            index: base + offset,
            top: y,
          }));
        flat.push(...items);
        rows.push({ kind: "row", items, top: y, index: rowIndex });
        rowMeta.push({ top: y, start: base, count: items.length });
        y += CELL;
      }
    }
    return { rows, flat, rowMeta, sectionTops, height: y };
  }, [sections, columns, baseId]);

  const activeCell = layout.flat[Math.min(activeIndex, layout.flat.length - 1)];

  /* Measure the scroll box so the column count and virtual window follow the real size. */
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const measure = () => {
      setViewport(scroller.clientHeight);
      if (!columnsProp) {
        const width = scroller.clientWidth - 4;
        setColumns(Math.max(6, Math.floor(width / CELL)));
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [columnsProp]);

  /* A new query starts the roving position at the first cell. */
  useEffect(() => {
    setActiveIndex(0);
  }, [normalized]);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    if (!toneOpen) return;
    const menu = toneMenuRef.current;
    if (!menu) return;
    menu.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
    const close = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (menu.contains(target) || toneButtonRef.current?.contains(target)) return;
      setToneOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [toneOpen]);

  /* Escape closes the tone menu, then clears the search, and only then reaches a surrounding popover. */
  useEffect(() => {
    if (!toneOpen && !query) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (toneOpen) {
        event.preventDefault();
        event.stopPropagation();
        setToneOpen(false);
        toneButtonRef.current?.focus();
        return;
      }
      if (query) {
        event.preventDefault();
        event.stopPropagation();
        setQuery("");
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [toneOpen, query]);

  const visibleRows = useMemo(() => {
    const top = scrollTop;
    const bottom = scrollTop + (viewport || 408);
    const rows = layout.rows.filter((row) => {
      const height = row.kind === "header" ? HEADER : CELL;
      return row.top + height >= top - OVERSCAN * CELL && row.top <= bottom + OVERSCAN * CELL;
    });
    if (activeCell) {
      const activeRow = layout.rows.find(
        (row) => row.kind === "row" && row.top === activeCell.top,
      );
      if (activeRow && !rows.includes(activeRow)) rows.push(activeRow);
    }
    return rows;
  }, [layout.rows, activeCell, scrollTop, viewport]);

  function displayEmoji(record: EmojiRecord) {
    if (tone > 0 && record.skins[tone - 1]) return record.skins[tone - 1];
    return record.emoji;
  }

  function pushRecent(base: string) {
    setRecent((previous) => {
      const next = [base, ...previous.filter((value) => value !== base)].slice(
        0,
        Math.max(1, recentLimit),
      );
      if (storageKey) {
        try {
          localStorage.setItem(`${storageKey}:recent`, JSON.stringify(next));
        } catch {
          // Blocked storage falls back to memory.
        }
      }
      return next;
    });
  }

  function chooseTone(next: SkinTone) {
    if (skinTone === undefined) setInternalTone(next);
    onSkinToneChange?.(next);
    if (storageKey) {
      try {
        localStorage.setItem(`${storageKey}:tone`, String(next));
      } catch {
        // Blocked storage falls back to memory.
      }
    }
  }

  function choose(
    record: EmojiRecord,
    event: globalThis.MouseEvent | globalThis.KeyboardEvent,
  ) {
    pushRecent(record.emoji);
    onSelect?.(
      {
        emoji: tone > 0 && record.skins[tone - 1] ? record.skins[tone - 1] : record.emoji,
        base: record.emoji,
        name: record.name,
        skinTone: tone,
      },
      event,
    );
  }

  function scrollToCell(index: number) {
    const cell = layout.flat[index];
    const scroller = scrollerRef.current;
    if (!cell || !scroller) return;
    if (cell.top < scroller.scrollTop) {
      scroller.scrollTop = Math.max(0, cell.top - CELL);
    } else if (cell.top + CELL > scroller.scrollTop + scroller.clientHeight) {
      scroller.scrollTop = cell.top + CELL - scroller.clientHeight;
    }
  }

  function moveTo(index: number) {
    if (layout.flat.length === 0) return;
    const bounded = Math.max(0, Math.min(layout.flat.length - 1, index));
    setActiveIndex(bounded);
    scrollToCell(bounded);
  }

  function moveVertical(step: number) {
    const current = layout.flat[activeIndex];
    if (!current) return;
    const metaIndex = layout.rowMeta.findIndex((meta) => meta.top === current.top);
    if (metaIndex === -1) return;
    const column = activeIndex - layout.rowMeta[metaIndex].start;
    const targetIndex = Math.max(
      0,
      Math.min(layout.rowMeta.length - 1, metaIndex + step),
    );
    const target = layout.rowMeta[targetIndex];
    moveTo(target.start + Math.min(column, target.count - 1));
  }

  function onGridKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (layout.flat.length === 0) return;
    const current = layout.flat[activeIndex];
    const meta = layout.rowMeta.find((row) => row.top === current?.top);
    const position = meta ? activeIndex - meta.start : 0;
    switch (event.key) {
      case "ArrowRight":
        event.preventDefault();
        moveTo(activeIndex + 1);
        return;
      case "ArrowLeft":
        event.preventDefault();
        moveTo(activeIndex - 1);
        return;
      case "ArrowDown":
        event.preventDefault();
        moveVertical(1);
        return;
      case "ArrowUp":
        event.preventDefault();
        if (meta && layout.rowMeta[0].top === meta.top) {
          inputRef.current?.focus();
          return;
        }
        moveVertical(-1);
        return;
      case "Home":
        event.preventDefault();
        moveTo(event.metaKey || event.ctrlKey ? 0 : activeIndex - position);
        return;
      case "End":
        event.preventDefault();
        moveTo(
          event.metaKey || event.ctrlKey
            ? layout.flat.length - 1
            : meta
              ? meta.start + meta.count - 1
              : activeIndex,
        );
        return;
      case "PageDown":
        event.preventDefault();
        moveVertical(Math.max(1, Math.floor((viewport || 408) / CELL)));
        return;
      case "PageUp":
        event.preventDefault();
        if (meta && layout.rowMeta[0].top === meta.top) return;
        moveVertical(-Math.max(1, Math.floor((viewport || 408) / CELL)));
        return;
      case "Enter":
      case " ":
        event.preventDefault();
        if (current) choose(current.record, event.nativeEvent);
        return;
      default:
        break;
    }
    if (
      event.key.length === 1 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey
    ) {
      event.preventDefault();
      inputRef.current?.focus();
      setQuery((previous) => previous + event.key);
    }
  }

  function onSearchKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      gridRef.current?.focus();
      return;
    }
    if (event.key === "Enter") {
      const current = layout.flat[Math.min(activeIndex, layout.flat.length - 1)];
      if (!current) return;
      event.preventDefault();
      choose(current.record, event.nativeEvent);
    }
  }

  function onScroll() {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    setScrollTop(scroller.scrollTop);
    if (performance.now() < suppressRef.current || normalized) return;
    let next = 0;
    layout.sectionTops.forEach((top, index) => {
      if (top <= scroller.scrollTop + 2) next = index;
    });
    setCategory(next);
    setCategoryFocus(next);
  }

  function goToCategory(index: number) {
    const scroller = scrollerRef.current;
    setCategory(index);
    setCategoryFocus(index);
    if (!scroller) return;
    suppressRef.current = performance.now() + 600;
    scroller.scrollTo({
      top: layout.sectionTops[index] ?? 0,
      behavior: reduced ? "auto" : "smooth",
    });
  }

  function onCategoryKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const step = event.key === "ArrowRight" ? 1 : -1;
      const next = Math.max(0, Math.min(sections.length - 1, categoryFocus + step));
      setCategoryFocus(next);
      event.currentTarget.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      goToCategory(categoryFocus);
    }
  }

  function onToneKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "ArrowUp" && event.key !== "ArrowDown") {
      return;
    }
    event.preventDefault();
    const step = event.key === "ArrowLeft" || event.key === "ArrowDown" ? 5 : 1;
    const next = ((tone + step) % 6) as SkinTone;
    chooseTone(next);
    toneMenuRef.current
      ?.querySelectorAll<HTMLButtonElement>('[role="radio"]')
      [next]?.focus();
  }

  const statusMessage = normalized
    ? results.length === 0
      ? "No emoji found"
      : `${results.length} emoji found`
    : "";

  const previewEmoji = activeCell ? displayEmoji(activeCell.record) : "🙂";
  const previewName = activeCell?.record.name ?? "Emoji";

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(" ")}
      role="group"
      aria-label={label}
      style={style}
    >
      <div className={styles.toolbar}>
        <div className={styles.search} data-filled={query ? "" : undefined}>
          <Search size={15} aria-hidden="true" className={styles.searchIcon} />
          <input
            ref={inputRef}
            type="text"
            className={styles.input}
            value={query}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            role="combobox"
            aria-expanded
            aria-controls={gridId}
            aria-autocomplete="list"
            aria-activedescendant={searchFocused && activeCell ? activeCell.id : undefined}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onSearchKeyDown}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
          />
          {query ? (
            <button
              type="button"
              className={styles.clear}
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
            >
              <X size={13} aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <button
          ref={toneButtonRef}
          type="button"
          className={styles.tone}
          data-open={toneOpen ? "" : undefined}
          aria-haspopup="true"
          aria-expanded={toneOpen}
          aria-label={`Skin tone: ${TONES[tone].name}`}
          onClick={() => setToneOpen((open) => !open)}
        >
          <span className={styles.toneFace} aria-hidden="true">
            {TONES[tone].emoji}
          </span>
        </button>
        <div
          ref={toneMenuRef}
          className={styles.toneMenu}
          role="radiogroup"
          aria-label="Skin tone"
          data-open={toneOpen ? "" : undefined}
          onKeyDown={onToneKeyDown}
        >
          {TONES.map((option, index) => (
            <button
              key={option.name}
              type="button"
              role="radio"
              aria-checked={tone === index}
              aria-label={option.name}
              tabIndex={tone === index ? 0 : -1}
              className={styles.toneOption}
              onClick={() => {
                chooseTone(index as SkinTone);
                setToneOpen(false);
                toneButtonRef.current?.focus();
              }}
            >
              <span aria-hidden="true">{option.emoji}</span>
            </button>
          ))}
        </div>
      </div>

      {normalized ? null : (
        <div
          className={styles.categories}
          role="toolbar"
          aria-label="Emoji categories"
          onKeyDown={onCategoryKeyDown}
        >
          {sections.map((section, index) => {
            const Icon = CATEGORY_ICONS[index] ?? Smile;
            return (
              <button
                key={section.key}
                type="button"
                className={styles.category}
                aria-label={section.label}
                aria-current={category === index ? "true" : undefined}
                tabIndex={categoryFocus === index ? 0 : -1}
                onClick={() => goToCategory(index)}
              >
                <Icon size={14} aria-hidden="true" />
                {category === index ? (
                  <motion.span
                    layoutId={`${baseId}-category`}
                    className={styles.categoryIndicator}
                    transition={reduced ? { duration: 0 } : motionTokens.spring.morph}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      )}

      <div ref={scrollerRef} className={styles.scroller} onScroll={onScroll}>
        <div
          ref={gridRef}
          id={gridId}
          className={styles.grid}
          role="grid"
          aria-label={label}
          aria-rowcount={layout.rows.length}
          aria-colcount={columns}
          tabIndex={0}
          aria-activedescendant={gridFocused && activeCell ? activeCell.id : undefined}
          style={
            {
              "--emoji-columns": columns,
            } as CSSProperties
          }
          onKeyDown={onGridKeyDown}
          onFocus={() => setGridFocused(true)}
          onBlur={(event) => {
            if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
            setGridFocused(false);
          }}
        >
          {visibleRows.map((row) => {
            if (row.kind === "header") {
              return (
                <div
                  key={`${row.index}-header`}
                  role="row"
                  aria-rowindex={row.index + 1}
                  className={styles.headerRow}
                  style={{ top: row.top }}
                >
                  <div role="columnheader" className={styles.headerLabel}>
                    {row.label}
                  </div>
                </div>
              );
            }
            return (
              <div
                key={row.index}
                role="row"
                aria-rowindex={row.index + 1}
                className={styles.row}
                style={{ top: row.top }}
              >
                {row.items?.map((cell) => (
                  <button
                    key={cell.id}
                    id={cell.id}
                    type="button"
                    role="gridcell"
                    aria-label={cell.record.name}
                    aria-selected={activeCell?.id === cell.id}
                    tabIndex={-1}
                    className={styles.cell}
                    onClick={(event: ReactMouseEvent<HTMLButtonElement>) => {
                      gridRef.current?.focus();
                      choose(cell.record, event.nativeEvent);
                    }}
                    onPointerEnter={(event: ReactPointerEvent<HTMLButtonElement>) => {
                      if (event.pointerType !== "mouse") return;
                      setActiveIndex(cell.index);
                    }}
                  >
                    <span aria-hidden="true">{displayEmoji(cell.record)}</span>
                  </button>
                ))}
              </div>
            );
          })}
          <div className={styles.spacer} style={{ height: layout.height }} aria-hidden="true" />
        </div>
      </div>

      <div className={styles.preview} aria-hidden="true">
        <span className={styles.previewEmoji} key={previewEmoji}>
          {previewEmoji}
        </span>
        <span className={styles.previewName}>{previewName}</span>
      </div>

      <div className={styles.srOnly} role="status" aria-live="polite">
        {statusMessage}
      </div>
    </div>
  );
}

export default EmojiPicker;
