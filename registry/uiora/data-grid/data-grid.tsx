"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Columns3,
  Download,
  Rows2,
  SlidersHorizontal,
  Minus,
  Pin,
  PinOff,
  RotateCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  aggregate,
  aggregateLabel,
  defaultAggregate,
  downloadFile,
  extend,
  format,
  fromTsv,
  parse,
  parseClipboardData,
  rowMatcher,
  safeFileName,
  sortRows,
  toCsv,
  toHtmlTable,
  toTsv,
  type DataGridAggregate,
  type DataGridCellValue,
  type DataGridColumn,
  type DataGridDensity,
  type DataGridExportFormat,
  type DataGridExportNode,
  type DataGridFilters,
  type DataGridRow,
  type DataGridRowsRequest,
  type DataGridRowsResult,
  type DataGridSort,
} from "./data-grid-model";
import { buildDataGridXlsx } from "./data-grid-xlsx";
import styles from "./data-grid.module.css";

export type {
  DataGridAggregate,
  DataGridCellValue,
  DataGridColumn,
  DataGridColumnType,
  DataGridDensity,
  DataGridExportFormat,
  DataGridFilters,
  DataGridRow,
  DataGridRowsRequest,
  DataGridRowsResult,
  DataGridSelectOption,
  DataGridSort,
} from "./data-grid-model";

export interface DataGridDataSource {
  rows: (request: DataGridRowsRequest) => Promise<DataGridRowsResult>;
  blockSize?: number;
}

export type DataGridPin = "left" | "right" | null;

export interface DataGridProps {
  columns: DataGridColumn[];
  /** Names the grid and its export. */
  label: string;
  /** Controlled rows. Leave out to let the grid own edits. */
  rows?: DataGridRow[];
  defaultRows?: DataGridRow[];
  onRowsChange?: (rows: DataGridRow[]) => void;
  /** Server mode. Rows, sorting, filters, and search are requested in blocks. */
  dataSource?: DataGridDataSource;
  sort?: DataGridSort[];
  defaultSort?: DataGridSort[];
  onSortChange?: (sort: DataGridSort[]) => void;
  filters?: DataGridFilters;
  defaultFilters?: DataGridFilters;
  onFiltersChange?: (filters: DataGridFilters) => void;
  search?: string;
  defaultSearch?: string;
  onSearchChange?: (search: string) => void;
  selectedIds?: string[];
  defaultSelectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  hiddenColumns?: string[];
  defaultHiddenColumns?: string[];
  onHiddenColumnsChange?: (keys: string[]) => void;
  pinnedColumns?: Record<string, DataGridPin>;
  defaultPinnedColumns?: Record<string, DataGridPin>;
  onPinnedColumnsChange?: (columns: Record<string, DataGridPin>) => void;
  density?: DataGridDensity;
  defaultDensity?: DataGridDensity;
  onDensityChange?: (density: DataGridDensity) => void;
  groupBy?: string | null;
  defaultGroupBy?: string | null;
  onGroupByChange?: (key: string | null) => void;
  rowNumbers?: boolean;
  selectable?: boolean;
  editable?: boolean;
  showToolbar?: boolean;
  showFooter?: boolean;
  maxHeight?: number;
  overscanRows?: number;
  overscanColumns?: number;
  emptyLabel?: string;
  loadingLabel?: string;
  error?: string | null;
  exportFileName?: string;
  onDeleteRows?: (ids: string[]) => void;
  onExport?: (format: DataGridExportFormat, rows: DataGridRow[]) => void;
  rowLabel?: (row: DataGridRow, index: number) => string;
  className?: string;
}

interface CellPosition {
  rowId: string;
  key: string;
}

interface CellRange {
  anchor: CellPosition;
  focus: CellPosition;
}

interface EditingCell extends CellPosition {
  value: string;
}

interface GroupEntry {
  kind: "group";
  id: string;
  label: string;
  rows: DataGridRow[];
  summary: string;
}

interface RowEntry {
  kind: "row";
  row: DataGridRow;
}

type GridEntry = GroupEntry | RowEntry;

interface GridColumn {
  kind: "select" | "row-number" | "data";
  key: string;
  width: number;
  pin: DataGridPin;
  column?: DataGridColumn;
}

const ROW_HEIGHT: Record<DataGridDensity, number> = {
  compact: 32,
  comfortable: 40,
  spacious: 48,
};
const DENSITY_LABEL: Record<DataGridDensity, string> = {
  compact: "Compact",
  comfortable: "Comfortable",
  spacious: "Spacious",
};
const GUTTER_WIDTH = 48;
const HEADER_HEIGHT = 45;
const TOTALS_HEIGHT = 40;

function cellAddress(row: number, column: number) {
  let name = "";
  for (let index = column + 1; index > 0; index = Math.floor((index - 1) / 26)) {
    name = String.fromCharCode(65 + ((index - 1) % 26)) + name;
  }
  return name + (row + 1);
}

const FILTER_HEIGHT = 34;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function useControlledState<T>(
  controlled: T | undefined,
  initial: T,
  onChange?: (value: T) => void,
): [T, (value: T) => void] {
  const [own, setOwn] = useState(initial);
  const value = controlled === undefined ? own : controlled;
  const update = (next: T) => {
    if (controlled === undefined) setOwn(next);
    onChange?.(next);
  };
  return [value, update];
}

function initialPins(columns: readonly DataGridColumn[]) {
  return Object.fromEntries(
    columns
      .filter((column) => column.pinned)
      .map((column) => [column.key, column.pinned ?? null]),
  ) as Record<string, DataGridPin>;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Rows could not be loaded.";
}

function withValue(
  row: DataGridRow,
  key: string,
  value: DataGridCellValue,
): DataGridRow {
  return { ...row, [key]: value };
}

function RowCheckbox({
  checked,
  mixed = false,
  label,
  onChange,
}: {
  checked: boolean;
  mixed?: boolean;
  label: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    if (input.current) input.current.indeterminate = mixed;
  }, [mixed]);
  return (
    <label className={styles.checkHit}>
      <input
        ref={input}
        className={styles.checkInput}
        type="checkbox"
        checked={checked}
        aria-label={label}
        onChange={onChange}
      />
      <span
        className={styles.checkBox}
        data-on={checked || mixed || undefined}
        data-mixed={mixed || undefined}
        aria-hidden="true"
      >
        {mixed ? <Minus size={12} strokeWidth={2} /> : <Check size={12} strokeWidth={2.2} />}
      </span>
    </label>
  );
}

function SortMark({
  direction,
  order,
}: {
  direction: "asc" | "desc" | null;
  order: number;
}) {
  return (
    <span className={styles.sortMark} aria-hidden="true">
      {direction === "asc" ? (
        <ArrowUp size={14} strokeWidth={1.8} />
      ) : direction === "desc" ? (
        <ArrowDown size={14} strokeWidth={1.8} />
      ) : (
        <ChevronsUpDown size={14} strokeWidth={1.6} />
      )}
      {order > 0 && <span className={styles.sortOrder}>{order}</span>}
    </span>
  );
}

function ToolButton({
  label,
  active = false,
  disabled = false,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={styles.toolButton}
      aria-label={label}
      title={label}
      aria-pressed={active || undefined}
      data-active={active || undefined}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function DataGrid({
  columns,
  label,
  rows,
  defaultRows = [],
  onRowsChange,
  dataSource,
  sort,
  defaultSort = [],
  onSortChange,
  filters,
  defaultFilters = {},
  onFiltersChange,
  search,
  defaultSearch = "",
  onSearchChange,
  selectedIds,
  defaultSelectedIds = [],
  onSelectionChange,
  hiddenColumns,
  defaultHiddenColumns = [],
  onHiddenColumnsChange,
  pinnedColumns,
  defaultPinnedColumns,
  onPinnedColumnsChange,
  density,
  defaultDensity = "comfortable",
  onDensityChange,
  groupBy,
  defaultGroupBy = null,
  onGroupByChange,
  rowNumbers = true,
  selectable = true,
  editable = true,
  showToolbar = true,
  showFooter = true,
  maxHeight = 520,
  overscanRows = 6,
  overscanColumns = 240,
  emptyLabel = "No rows to show",
  loadingLabel = "Loading rows",
  error,
  exportFileName,
  onDeleteRows,
  onExport,
  rowLabel,
  className,
}: DataGridProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const toolbar = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const closeMenus = (event: Event) => {
      for (const menu of toolbar.current?.querySelectorAll<HTMLDetailsElement>("details[open]") ?? []) {
        if (!menu.contains(event.target as Node)) menu.open = false;
      }
    };
    const dismiss = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const menu = toolbar.current?.querySelector<HTMLDetailsElement>("details[open]");
      if (!menu) return;
      menu.open = false;
      menu.querySelector("summary")?.focus();
    };
    document.addEventListener("keydown", dismiss);
    document.addEventListener("pointerdown", closeMenus);
    document.addEventListener("focusin", closeMenus);
    return () => {
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("pointerdown", closeMenus);
      document.removeEventListener("focusin", closeMenus);
    };
  }, []);
  const grid = useRef<HTMLDivElement>(null);
  const inputEditor = useRef<HTMLInputElement>(null);
  const selectEditor = useRef<HTMLSelectElement>(null);
  const [ownRows, setOwnRows] = useState(defaultRows);
  const currentRows = rows ?? ownRows;
  const rowsRef = useRef(currentRows);
  rowsRef.current = currentRows;
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [historyRevision, setHistoryRevision] = useState(0);
  const undoStack = useRef<DataGridRow[][]>([]);
  const redoStack = useRef<DataGridRow[][]>([]);
  const [announcement, setAnnouncement] = useState("");
  const [range, setRange] = useState<CellRange | null>(null);
  const [editing, setEditing] = useState<EditingCell | null>(null);
  const restoreGridFocus = useRef(false);
  useLayoutEffect(() => {
    if (!editing) {
      if (restoreGridFocus.current) grid.current?.focus({ preventScroll: true });
      restoreGridFocus.current = false;
      return;
    }
    const node = inputEditor.current ?? selectEditor.current;
    if (!node) return;
    node.focus();
    if (node instanceof HTMLInputElement) node.select();
  }, [editing?.key, editing?.rowId]);
  const [filterOpen, setFilterOpen] = useState(
    Object.keys(defaultFilters).length > 0,
  );
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    () => new Set(),
  );
  const [viewport, setViewport] = useState({
    width: 900,
    height: maxHeight,
    scrollLeft: 0,
    scrollTop: 0,
  });
  const [serverVersion, setServerVersion] = useState(0);
  const [serverLoading, setServerLoading] = useState(!!dataSource);
  const [serverError, setServerError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const dragRange = useRef(false);
  const fillDrag = useRef<CellRange | null>(null);
  const [fillFocus, setFillFocus] = useState<CellPosition | null>(null);

  const [sorts, setSorts] = useControlledState(
    sort,
    defaultSort,
    onSortChange,
  );
  const [filterValues, setFilterValues] = useControlledState(
    filters,
    defaultFilters,
    onFiltersChange,
  );
  const [query, setQuery] = useControlledState(
    search,
    defaultSearch,
    onSearchChange,
  );
  const [selection, setSelection] = useControlledState(
    selectedIds,
    defaultSelectedIds,
    onSelectionChange,
  );
  const [hidden, setHidden] = useControlledState(
    hiddenColumns,
    defaultHiddenColumns,
    onHiddenColumnsChange,
  );
  const [pins, setPins] = useControlledState(
    pinnedColumns,
    defaultPinnedColumns ?? initialPins(columns),
    onPinnedColumnsChange,
  );
  const [rowDensity, setRowDensity] = useControlledState(
    density,
    defaultDensity,
    onDensityChange,
  );
  const [grouping, setGrouping] = useControlledState(
    groupBy,
    defaultGroupBy,
    onGroupByChange,
  );

  const rowHeight = ROW_HEIGHT[rowDensity];
  const hiddenSet = useMemo(() => new Set(hidden), [hidden]);
  const selectedSet = useMemo(() => new Set(selection), [selection]);
  const visibleColumns = useMemo(
    () => columns.filter((column) => !hiddenSet.has(column.key)),
    [columns, hiddenSet],
  );
  const groupColumn = grouping
    ? visibleColumns.find((column) => column.key === grouping) ?? null
    : null;
  const activeFilters = Object.values(filterValues).filter((value) =>
    value.trim(),
  ).length;

  const commitRows = useCallback(
    (next: DataGridRow[], message: string) => {
      const previous = rowsRef.current;
      undoStack.current.push(previous);
      if (undoStack.current.length > 100) undoStack.current.shift();
      redoStack.current = [];
      if (rows === undefined) setOwnRows(next);
      onRowsChange?.(next);
      rowsRef.current = next;
      setHistoryRevision((value) => value + 1);
      setAnnouncement(message);
    },
    [onRowsChange, rows],
  );

  const applySnapshot = useCallback(
    (snapshot: DataGridRow[], message: string) => {
      if (rows === undefined) setOwnRows(snapshot);
      onRowsChange?.(snapshot);
      rowsRef.current = snapshot;
      setHistoryRevision((value) => value + 1);
      setAnnouncement(message);
    },
    [onRowsChange, rows],
  );

  const undo = useCallback(() => {
    const previous = undoStack.current.pop();
    if (!previous) return;
    redoStack.current.push(rowsRef.current);
    applySnapshot(previous, "Undid the last grid change.");
  }, [applySnapshot]);

  const redo = useCallback(() => {
    const next = redoStack.current.pop();
    if (!next) return;
    undoStack.current.push(rowsRef.current);
    applySnapshot(next, "Redid the grid change.");
  }, [applySnapshot]);

  const sortedRows = useMemo(() => {
    if (dataSource) return currentRows;
    if (!query && !Object.keys(filterValues).length && !sorts.length) return currentRows;
    const filtered = currentRows.filter((row) =>
      rowMatcher(row, columns, filterValues, query),
    );
    return sortRows(filtered, columns, sorts);
  }, [columns, currentRows, dataSource, filterValues, query, sorts]);

  const groups = useMemo(() => {
    if (!groupColumn || dataSource) return [];
    const map = new Map<string, DataGridRow[]>();
    for (const row of sortedRows) {
      const key = format(row[groupColumn.key], groupColumn, row) || "Empty";
      const list = map.get(key);
      if (list) list.push(row);
      else map.set(key, [row]);
    }
    return [...map.entries()].map(([name, groupRows]): GroupEntry => {
      const numeric = visibleColumns
        .map((column) => ({
          column,
          method: column.aggregate ?? defaultAggregate(column.type),
        }))
        .find(
          (
            entry,
          ): entry is { column: DataGridColumn; method: DataGridAggregate } =>
            entry.method !== null,
        );
      const summary = numeric
        ? `${aggregateLabel(numeric.method)} ${format(
            aggregate(
              groupRows.map((row) => row[numeric.column.key]),
              numeric.method,
            ),
            numeric.column,
            groupRows[0] ?? { id: "", [numeric.column.key]: 0 },
          )}`
        : `${groupRows.length} ${groupRows.length === 1 ? "row" : "rows"}`;
      return {
        kind: "group",
        id: `${groupColumn.key}:${name}`,
        label: name,
        rows: groupRows,
        summary,
      };
    });
  }, [dataSource, groupColumn, sortedRows, visibleColumns]);

  const entries = useMemo((): GridEntry[] => {
    if (!groupColumn || dataSource) {
      return sortedRows.map((row) => ({ kind: "row", row }));
    }
    const result: GridEntry[] = [];
    for (const group of groups) {
      result.push(group);
      if (!collapsedGroups.has(group.id)) {
        for (const row of group.rows) result.push({ kind: "row", row });
      }
    }
    return result;
  }, [collapsedGroups, dataSource, groupColumn, groups, sortedRows]);

  const visibleDataRows = useMemo(
    () =>
      entries.flatMap((entry) => (entry.kind === "row" ? [entry.row] : [])),
    [entries],
  );
  const visibleDataIndex = useMemo(
    () => new Map(visibleDataRows.map((row, index) => [row.id, index])),
    [visibleDataRows],
  );

  const orderedColumns = useMemo(() => {
    const left = visibleColumns.filter((column) => pins[column.key] === "left");
    const right = visibleColumns.filter(
      (column) => pins[column.key] === "right",
    );
    const middle = visibleColumns.filter(
      (column) => !left.includes(column) && !right.includes(column),
    );
    return [...left, ...middle, ...right];
  }, [pins, visibleColumns]);

  const gridColumns = useMemo((): GridColumn[] => {
    const result: GridColumn[] = [];
    if (selectable) {
      result.push({
        kind: "select",
        key: "__select",
        width: GUTTER_WIDTH,
        pin: "left",
      });
    }
    if (rowNumbers && !selectable) {
      result.push({
        kind: "row-number",
        key: "__number",
        width: GUTTER_WIDTH,
        pin: "left",
      });
    }
    for (const column of orderedColumns) {
      result.push({
        kind: "data",
        key: column.key,
        width: widths[column.key] ?? (pins[column.key] && viewport.width < 460 ? Math.min(column.width ?? 160, 118) : column.width ?? 160),
        pin: pins[column.key] ?? null,
        column,
      });
    }
    return result;
  }, [orderedColumns, pins, rowNumbers, selectable, viewport.width, widths]);

  const gridIndex = useMemo(
    () => new Map(gridColumns.map((column, index) => [column.key, index])),
    [gridColumns],
  );
  const gridWidth = gridColumns.reduce((sum, column) => sum + column.width, 0);
  const template = gridColumns
    .map((column) => `${Math.max(column.width, 1)}px`)
    .join(" ");
  const leftPins = useMemo(() => {
    const result = new Map<string, number>();
    let cursor = 0;
    for (const column of gridColumns) {
      if (column.pin !== "left") break;
      result.set(column.key, cursor);
      cursor += column.width;
    }
    return result;
  }, [gridColumns]);
  const rightPins = useMemo(() => {
    const result = new Map<string, number>();
    let cursor = 0;
    for (let index = gridColumns.length - 1; index >= 0; index -= 1) {
      const column = gridColumns[index];
      if (column?.pin !== "right") break;
      result.set(column.key, cursor);
      cursor += column.width;
    }
    return result;
  }, [gridColumns]);
  const leftPinWidth = [...leftPins.values()].reduce(
    (max, offset) => Math.max(max, offset),
    0,
  );
  const lastLeft = gridColumns.filter((column) => column.pin === "left").at(-1);
  const pinnedLeftWidth = lastLeft
    ? (leftPins.get(lastLeft.key) ?? 0) + lastLeft.width
    : 0;
  const effectiveLeft = pinnedLeftWidth || leftPinWidth;

  const visibleGridKeys = useMemo(() => {
    const result = new Set<string>();
    let cursor = 0;
    const left = viewport.scrollLeft - overscanColumns;
    const right = viewport.scrollLeft + viewport.width + overscanColumns;
    for (const column of gridColumns) {
      const columnStart = cursor;
      const columnEnd = cursor + column.width;
      cursor = columnEnd;
      if (
        column.pin ||
        (columnEnd >= left && columnStart <= right)
      ) {
        result.add(column.key);
      }
    }
    return result;
  }, [gridColumns, overscanColumns, viewport.scrollLeft, viewport.width]);

  const requestKey = useMemo(
    () =>
      JSON.stringify({
        sorts,
        filters: filterValues,
        query,
      }),
    [filterValues, query, sorts],
  );
  const cache = useRef<{
    key: string;
    blocks: Map<number, DataGridRow[]>;
    total: number;
  }>({ key: "", blocks: new Map(), total: 0 });

  const serverRows = useMemo(() => {
    if (!dataSource || cache.current.key !== requestKey) {
      return [] as DataGridRow[];
    }
    const blockSize = Math.max(1, dataSource.blockSize ?? 100);
    const result = Array.from(
      { length: cache.current.total },
      (_, index) =>
        ({
          id: `__loading-${index}`,
        }) as DataGridRow,
    );
    for (const [block, blockRows] of cache.current.blocks) {
      blockRows.forEach((row, offset) => {
        const index = block * blockSize + offset;
        if (index < result.length) result[index] = row;
      });
    }
    return result;
  }, [dataSource, requestKey, serverVersion]);

  const sourceRows = dataSource ? serverRows : sortedRows;
  const displayEntries = useMemo((): GridEntry[] => {
    if (!dataSource) return entries;
    return sourceRows.map((row) => ({ kind: "row", row }));
  }, [dataSource, entries, sourceRows]);
  const displayDataRows = useMemo(
    () =>
      dataSource
        ? sourceRows.filter((row) => !row.id.startsWith("__loading-"))
        : visibleDataRows,
    [dataSource, sourceRows, visibleDataRows],
  );
  const displayDataIndex = useMemo(
    () => new Map(displayDataRows.map((row, index) => [row.id, index])),
    [displayDataRows],
  );

  const headerHeight = HEADER_HEIGHT + (filterOpen ? FILTER_HEIGHT : 0);
  const bodyTop = Math.max(0, viewport.scrollTop - headerHeight);
  const firstVisible = clamp(
    Math.floor(bodyTop / rowHeight) - overscanRows,
    0,
    Math.max(0, displayEntries.length - 1),
  );
  const lastVisible = clamp(
    Math.ceil((bodyTop + viewport.height) / rowHeight) + overscanRows,
    firstVisible + 1,
    displayEntries.length,
  );

  useEffect(() => {
    if (!dataSource) return;
    const blockSize = Math.max(1, dataSource.blockSize ?? 100);
    if (cache.current.key !== requestKey) {
      cache.current = { key: requestKey, blocks: new Map(), total: 0 };
      setServerLoading(true);
      setServerError(null);
    }
    const total = cache.current.total;
    const endIndex =
      total > 0
        ? Math.min(total - 1, lastVisible)
        : blockSize - 1;
    const firstBlock = Math.floor(firstVisible / blockSize);
    const lastBlock = Math.floor(Math.max(firstVisible, endIndex) / blockSize);
    const missing: number[] = [];
    for (let block = firstBlock; block <= lastBlock; block += 1) {
      if (!cache.current.blocks.has(block)) missing.push(block);
    }
    if (missing.length === 0) {
      setServerLoading(false);
      return;
    }
    const controller = new AbortController();
    setServerLoading(true);
    setServerError(null);
    Promise.all(
      missing.map(async (block) => {
        const result = await dataSource.rows({
          offset: block * blockSize,
          limit: blockSize,
          sort: sorts,
          filters: filterValues,
          search: query,
          signal: controller.signal,
        });
        return { block, result };
      }),
    )
      .then((results) => {
        if (controller.signal.aborted) return;
        const active = cache.current;
        for (const { block, result } of results) {
          active.blocks.set(block, result.rows);
          active.total = Math.max(0, result.total);
        }
        const allowed = new Set(
          Array.from(
            { length: lastBlock - firstBlock + 1 },
            (_, index) => firstBlock + index,
          ),
        );
        while (active.blocks.size > 40) {
          const oldest = active.blocks.keys().next().value;
          if (oldest === undefined) break;
          if (!allowed.has(oldest)) active.blocks.delete(oldest);
          else {
            const next = Array.from(active.blocks.keys()).find(
              (key) => !allowed.has(key),
            );
            if (next === undefined) break;
            active.blocks.delete(next);
          }
        }
        setServerVersion((value) => value + 1);
        setServerLoading(false);
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setServerError(errorMessage(reason));
        setServerLoading(false);
      });
    return () => controller.abort();
  }, [
    dataSource,
    filterValues,
    firstVisible,
    lastVisible,
    query,
    requestKey,
    retryToken,
    sorts,
  ]);

  useLayoutEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const measure = () => {
      const width = node.clientWidth || 900;
      const height = node.clientHeight || maxHeight;
      setViewport((current) => ({
        ...current,
        width,
        height,
      }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [maxHeight]);

  useLayoutEffect(() => {
    if (dataSource || !visibleDataRows.length || !orderedColumns.length) return;
    if (range && visibleDataIndex.has(range.focus.rowId) && visibleDataIndex.has(range.anchor.rowId) &&
      orderedColumns.some((column) => column.key === range.focus.key) &&
      orderedColumns.some((column) => column.key === range.anchor.key)) return;
    const first = { rowId: visibleDataRows[0].id, key: orderedColumns[0].key };
    setRange({ anchor: first, focus: first });
  }, [dataSource, orderedColumns, range, visibleDataIndex, visibleDataRows]);

  const active = range?.focus ?? null;
  const activeRowIndex = active
    ? displayDataIndex.get(active.rowId) ?? -1
    : -1;
  const activeColumnIndex = active
    ? orderedColumns.findIndex((column) => column.key === active.key)
    : -1;

  const ensureVisible = useCallback(
    (rowId: string, key: string) => {
      const node = scroller.current;
      if (!node) return;
      const entryIndex = displayEntries.findIndex(
        (entry) => entry.kind === "row" && entry.row.id === rowId,
      );
      if (entryIndex < 0) return;
      const column = gridColumns.find((candidate) => candidate.key === key);
      if (!column) return;
      let left = 0;
      for (const item of gridColumns) {
        if (item.key === key) break;
        left += item.width;
      }
      const top = headerHeight + entryIndex * rowHeight;
      let nextTop = node.scrollTop;
      if (top < node.scrollTop + headerHeight) {
        nextTop = Math.max(0, top - headerHeight);
      } else if (top + rowHeight > node.scrollTop + viewport.height - (showFooter ? TOTALS_HEIGHT : 0)) {
        nextTop = top + rowHeight - viewport.height + (showFooter ? TOTALS_HEIGHT : 0);
      }
      let nextLeft = node.scrollLeft;
      const safeLeft = effectiveLeft;
      if (!column.pin && left < node.scrollLeft + safeLeft) {
        nextLeft = Math.max(0, left - safeLeft);
      } else if (!column.pin && left + column.width > node.scrollLeft + viewport.width) {
        nextLeft = left + column.width - viewport.width;
      }
      if (nextTop !== node.scrollTop) {
        node.scrollTop = nextTop;
        setViewport((current) => ({ ...current, scrollTop: nextTop }));
      }
      if (nextLeft !== node.scrollLeft) {
        node.scrollLeft = nextLeft;
        setViewport((current) => ({ ...current, scrollLeft: nextLeft }));
      }
    },
    [
      displayEntries,
      effectiveLeft,
      gridColumns,
      headerHeight,
      rowHeight,
      showFooter,
      viewport.height,
      viewport.width,
    ],
  );

  useEffect(() => {
    if (active) ensureVisible(active.rowId, active.key);
  }, [active, ensureVisible]);

  useEffect(() => {
    const finish = () => {
      dragRange.current = false;
      const source = fillDrag.current;
      const target = fillFocus;
      fillDrag.current = null;
      setFillFocus(null);
      if (!source || !target) return;
      const rowIds = visibleDataRows.map((row) => row.id);
      const sourceRowStart = Math.min(
        rowIds.indexOf(source.anchor.rowId),
        rowIds.indexOf(source.focus.rowId),
      );
      const sourceRowEnd = Math.max(
        rowIds.indexOf(source.anchor.rowId),
        rowIds.indexOf(source.focus.rowId),
      );
      const targetRowIndex = rowIds.indexOf(target.rowId);
      if (sourceRowStart < 0 || sourceRowEnd < 0 || targetRowIndex < 0) return;
      const sourceColStart = Math.min(
        orderedColumns.findIndex((column) => column.key === source.anchor.key),
        orderedColumns.findIndex((column) => column.key === source.focus.key),
      );
      const sourceColEnd = Math.max(
        orderedColumns.findIndex((column) => column.key === source.anchor.key),
        orderedColumns.findIndex((column) => column.key === source.focus.key),
      );
      const targetColIndex = orderedColumns.findIndex(
        (column) => column.key === target.key,
      );
      if (sourceColStart < 0 || sourceColEnd < 0 || targetColIndex < 0) return;
      const rowStart = Math.min(sourceRowStart, targetRowIndex);
      const rowEnd = Math.max(sourceRowEnd, targetRowIndex);
      const colStart = Math.min(sourceColStart, targetColIndex);
      const colEnd = Math.max(sourceColEnd, targetColIndex);
      if (
        rowStart === sourceRowStart &&
        rowEnd === sourceRowEnd &&
        colStart === sourceColStart &&
        colEnd === sourceColEnd
      ) {
        return;
      }
      const sourceValues = visibleDataRows.slice(sourceRowStart, sourceRowEnd + 1).map((row) =>
        orderedColumns.slice(sourceColStart, sourceColEnd + 1).map((column) => row[column.key] ?? null),
      );
      if (rowStart < sourceRowStart) sourceValues.reverse();
      if (colStart < sourceColStart) sourceValues.forEach((values) => { values.reverse(); });
      const filled = extend(
        sourceValues,
        rowEnd - rowStart + 1,
        colEnd - colStart + 1,
      );
      if (rowStart < sourceRowStart) filled.reverse();
      if (colStart < sourceColStart) filled.forEach((values) => { values.reverse(); });
      const next = currentRows.map((row) => {
        const rowOffset = (visibleDataIndex.get(row.id) ?? -1) - rowStart;
        if (rowOffset < 0 || rowOffset >= filled.length) return row;
        let updated = row;
        const values = filled[rowOffset] ?? [];
        for (let columnOffset = 0; columnOffset < values.length; columnOffset += 1) {
          const column = orderedColumns[colStart + columnOffset];
          if (!column || column.editable === false) continue;
          updated = withValue(
            updated,
            column.key,
            values[columnOffset] ?? null,
          );
        }
        return updated;
      });
      setRange({
        anchor: { rowId: rowIds[rowStart], key: orderedColumns[colStart].key },
        focus: { rowId: rowIds[rowEnd], key: orderedColumns[colEnd].key },
      });
      commitRows(
        next,
        `Filled ${rowEnd - rowStart + 1} rows across ${
          colEnd - colStart + 1
        } columns.`,
      );
    };
    const move = (event: globalThis.PointerEvent) => {
      if (!fillDrag.current) return;
      const element = document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest<HTMLElement>("[data-grid-cell='true']");
      if (!element?.dataset.rowId || !element.dataset.columnKey || !grid.current?.contains(element)) {
        return;
      }
      setFillFocus({
        rowId: element.dataset.rowId,
        key: element.dataset.columnKey,
      });
    };
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    window.addEventListener("pointermove", move);
    return () => {
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      window.removeEventListener("pointermove", move);
    };
  }, [
    commitRows,
    currentRows,
    fillFocus,
    visibleDataIndex,
    orderedColumns,
    visibleDataRows,
  ]);

  const setFiltersAndKeep = (key: string, value: string) => {
    const next = { ...filterValues };
    if (value.trim()) next[key] = value;
    else delete next[key];
    setFilterValues(next);
  };

  const updateSort = (key: string, additive: boolean) => {
    const index = sorts.findIndex((entry) => entry.key === key);
    if (!additive && index >= 0) {
      const current = sorts[index];
      if (current?.direction === "asc") {
        setSorts(
          sorts.map((entry) =>
            entry.key === key ? { ...entry, direction: "desc" } : entry,
          ),
        );
      } else {
        setSorts(sorts.filter((entry) => entry.key !== key));
      }
      return;
    }
    if (!additive) {
      setSorts([{ key, direction: "asc" }]);
      return;
    }
    if (index < 0) {
      setSorts([...sorts, { key, direction: "asc" }]);
      return;
    }
    setSorts(
      sorts.map((entry) =>
        entry.key === key
          ? {
              ...entry,
              direction: entry.direction === "asc" ? "desc" : "asc",
            }
          : entry,
      ),
    );
  };

  const toggleSelection = (ids: string[], selected: boolean) => {
    const next = new Set(selection);
    for (const id of ids) {
      if (selected) next.add(id);
      else next.delete(id);
    }
    const list = [...next];
    setSelection(list);
    setAnnouncement(
      list.length
        ? `${list.length} ${list.length === 1 ? "row" : "rows"} selected.`
        : "Selection cleared.",
    );
  };

  const rangeBounds = useMemo(() => {
    if (!range) return null;
    const rowA = visibleDataIndex.get(range.anchor.rowId);
    const rowB = visibleDataIndex.get(range.focus.rowId);
    const colA = orderedColumns.findIndex(
      (column) => column.key === range.anchor.key,
    );
    const colB = orderedColumns.findIndex(
      (column) => column.key === range.focus.key,
    );
    if (rowA === undefined || rowB === undefined || colA < 0 || colB < 0) {
      return null;
    }
    return {
      rowStart: Math.min(rowA, rowB),
      rowEnd: Math.max(rowA, rowB),
      colStart: Math.min(colA, colB),
      colEnd: Math.max(colA, colB),
    };
  }, [orderedColumns, range, visibleDataIndex]);

  const fillPreview = useMemo(() => {
    if (!rangeBounds || !fillFocus) return null;
    const rowIndex = visibleDataIndex.get(fillFocus.rowId);
    const colIndex = orderedColumns.findIndex(
      (column) => column.key === fillFocus.key,
    );
    if (rowIndex === undefined || colIndex < 0) return null;
    return {
      rowStart: Math.min(rangeBounds.rowStart, rowIndex),
      rowEnd: Math.max(rangeBounds.rowEnd, rowIndex),
      colStart: Math.min(rangeBounds.colStart, colIndex),
      colEnd: Math.max(rangeBounds.colEnd, colIndex),
    };
  }, [fillFocus, orderedColumns, rangeBounds, visibleDataIndex]);

  const moveCell = (
    rowDelta: number,
    columnDelta: number,
    extendRange = false,
  ) => {
    if (visibleDataRows.length === 0 || orderedColumns.length === 0) return;
    const rowIndex =
      activeRowIndex < 0
        ? 0
        : clamp(activeRowIndex + rowDelta, 0, visibleDataRows.length - 1);
    const columnIndex =
      activeColumnIndex < 0
        ? 0
        : clamp(activeColumnIndex + columnDelta, 0, orderedColumns.length - 1);
    const row = visibleDataRows[rowIndex];
    const column = orderedColumns[columnIndex];
    if (!row || !column) return;
    const focus = { rowId: row.id, key: column.key };
    setRange((current) => ({
      anchor: extendRange && current ? current.anchor : focus,
      focus,
    }));
  };

  const beginEdit = (initial?: string) => {
    if (!editable || !active) return;
    const row = currentRows.find((candidate) => candidate.id === active.rowId);
    const column = columns.find((candidate) => candidate.key === active.key);
    if (!row || !column || column.editable === false) return;
    const value = initial ?? (column.type === "date" || column.type === "select"
      ? String(row[column.key] ?? "")
      : format(row[column.key], column, row));
    setEditing({ ...active, value });
  };

  const finishEdit = (direction: "down" | "right" | "left" | null = null) => {
    if (!editing) return;
    const row = currentRows.find((candidate) => candidate.id === editing.rowId);
    const column = columns.find(
      (candidate) => candidate.key === editing.key,
    );
    if (!row || !column) {
      setEditing(null);
      return;
    }
    const parsed = parse(editing.value, column, row);
    if (parsed === undefined) {
      setAnnouncement(`Enter a valid ${column.type ?? "cell"} value.`);
      return;
    }
    if (parsed !== row[column.key]) {
      const next = currentRows.map((candidate) =>
        candidate.id === row.id
          ? withValue(candidate, column.key, parsed)
          : candidate,
      );
      commitRows(
        next,
        `${format(parsed, column, row) || "Empty"} entered in ${
          column.header
        }.`,
      );
    }
    restoreGridFocus.current = direction !== null;
    setEditing(null);
    if (direction === "down") moveCell(1, 0);
    if (direction === "right") moveCell(0, 1);
    if (direction === "left") moveCell(0, -1);
  };

  const onEditorKeyDown = (event: KeyboardEvent<HTMLInputElement | HTMLSelectElement>) => {
    event.stopPropagation();
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      restoreGridFocus.current = true;
      setEditing(null);
    } else if (event.key === "Enter") {
      event.preventDefault();
      finishEdit("down");
    } else if (event.key === "Tab") {
      event.preventDefault();
      finishEdit(event.shiftKey ? "left" : "right");
    }
  };

  const selectionText = useCallback((): string[][] => {
    if (!rangeBounds) return [];
    return visibleDataRows
      .slice(rangeBounds.rowStart, rangeBounds.rowEnd + 1)
      .map((row) =>
        orderedColumns
          .slice(rangeBounds.colStart, rangeBounds.colEnd + 1)
          .map((column) => format(row[column.key], column, row)),
      );
  }, [orderedColumns, rangeBounds, visibleDataRows]);

  const clearRange = useCallback(() => {
    if (!editable || !rangeBounds) return;
    const rowIds = new Set(
      visibleDataRows
        .slice(rangeBounds.rowStart, rangeBounds.rowEnd + 1)
        .map((row) => row.id),
    );
    const keys = new Set(
      orderedColumns
        .slice(rangeBounds.colStart, rangeBounds.colEnd + 1)
        .filter((column) => column.editable !== false)
        .map((column) => column.key),
    );
    if (rowIds.size === 0 || keys.size === 0) return;
    const next = currentRows.map((row) => {
      if (!rowIds.has(row.id)) return row;
      let updated = row;
      for (const key of keys) updated = withValue(updated, key, null);
      return updated;
    });
    commitRows(
      next,
      `Cleared ${rowIds.size} ${rowIds.size === 1 ? "row" : "rows"}.`,
    );
  }, [
    commitRows,
    currentRows,
    editable,
    orderedColumns,
    rangeBounds,
    visibleDataRows,
  ]);

  const pasteMatrix = (matrix: string[][]) => {
    if (!editable || !range || matrix.length === 0) return;
    const startRow = Math.max(activeRowIndex, 0);
    const startColumn = Math.max(activeColumnIndex, 0);
    let changed = 0;
    const next = currentRows.map((row) => {
      const targetRow = (visibleDataIndex.get(row.id) ?? -1) - startRow;
      if (targetRow < 0 || targetRow >= matrix.length) return row;
      let updated = row;
      const values = matrix[targetRow] ?? [];
      values.forEach((value, valueIndex) => {
        const column = orderedColumns[startColumn + valueIndex];
        if (!column || column.editable === false) return;
        const parsed = parse(value, column, row);
        if (parsed === undefined) return;
        if (updated[column.key] !== parsed) {
          updated = withValue(updated, column.key, parsed);
          changed += 1;
        }
      });
      return updated;
    });
    if (changed === 0) {
      setAnnouncement("Nothing was pasted.");
      return;
    }
    commitRows(next, `Pasted ${changed} ${changed === 1 ? "value" : "values"}.`);
  };

  const onGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (
      target !== event.currentTarget &&
      target.closest("input, select, button, textarea, summary")
    ) {
      return;
    }
    const command = event.metaKey || event.ctrlKey;
    if (command && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
      return;
    }
    if (command && event.key.toLowerCase() === "y") {
      event.preventDefault();
      redo();
      return;
    }
    if (command && event.key.toLowerCase() === "a") {
      event.preventDefault();
      const first = visibleDataRows[0];
      const last = visibleDataRows.at(-1);
      const firstColumn = orderedColumns[0];
      const lastColumn = orderedColumns.at(-1);
      if (first && last && firstColumn && lastColumn) {
        setRange({
          anchor: { rowId: first.id, key: firstColumn.key },
          focus: { rowId: last.id, key: lastColumn.key },
        });
        setAnnouncement(
          `${visibleDataRows.length} rows and ${orderedColumns.length} columns selected.`,
        );
      }
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setEditing(null);
      setRange(
        active ? { anchor: active, focus: active } : null,
      );
      return;
    }
    if (event.key === "F2") {
      event.preventDefault();
      beginEdit();
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      clearRange();
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (event.shiftKey) moveCell(-1, 0);
      else beginEdit();
      return;
    }
    if (event.key === "Tab") {
      if (event.shiftKey ? activeColumnIndex <= 0 : activeColumnIndex >= orderedColumns.length - 1) return;
      event.preventDefault();
      moveCell(0, event.shiftKey ? -1 : 1);
      return;
    }
    const page = Math.max(1, Math.floor(viewport.height / rowHeight) - 1);
    const moves: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      PageUp: [-page, 0],
      PageDown: [page, 0],
      Home: [0, -orderedColumns.length],
      End: [0, orderedColumns.length],
    };
    if (command && event.key === "Home" && visibleDataRows[0]) {
      event.preventDefault();
      const firstColumn = orderedColumns[0];
      if (firstColumn) {
        setRange({
          anchor: {
            rowId: visibleDataRows[0].id,
            key: firstColumn.key,
          },
          focus: {
            rowId: visibleDataRows[0].id,
            key: firstColumn.key,
          },
        });
      }
      return;
    }
    if (command && event.key === "End") {
      event.preventDefault();
      const row = visibleDataRows.at(-1);
      const column = orderedColumns.at(-1);
      if (row && column) {
        setRange({
          anchor: { rowId: row.id, key: column.key },
          focus: { rowId: row.id, key: column.key },
        });
      }
      return;
    }
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      moveCell(move[0], move[1], event.shiftKey);
      return;
    }
    if (
      event.key.length === 1 &&
      !command &&
      !event.altKey &&
      editable
    ) {
      beginEdit(event.key);
    }
  };

  const handleCopy = (
    event: ClipboardEvent<HTMLDivElement>,
    cut = false,
  ) => {
    if (editing) return;
    const matrix = selectionText();
    if (matrix.length === 0) return;
    event.preventDefault();
    event.clipboardData.setData("text/plain", toTsv(matrix));
    event.clipboardData.setData("text/html", toHtmlTable(matrix));
    setAnnouncement(
      `${matrix.length} ${matrix.length === 1 ? "row" : "rows"} copied.`,
    );
    if (cut && editable) clearRange();
  };

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    if (editing || !editable) return;
    const data = parseClipboardData(event.clipboardData);
    if (data.length === 0) {
      const text = event.clipboardData.getData("text/plain");
      if (text.trim()) pasteMatrix(fromTsv(text));
      return;
    }
    event.preventDefault();
    pasteMatrix(data);
  };

  const address = rangeBounds ? cellAddress(rangeBounds.rowStart, rangeBounds.colStart) : "";
  const endAddress = rangeBounds ? cellAddress(rangeBounds.rowEnd, rangeBounds.colEnd) : "";
  const selectionSummary = useMemo(() => {
    if (!rangeBounds) return "";
    let count = 0;
    let sum = 0;
    let numericCount = 0;
    for (let rowIndex = rangeBounds.rowStart; rowIndex <= rangeBounds.rowEnd; rowIndex++) {
      const row = visibleDataRows[rowIndex];
      for (let columnIndex = rangeBounds.colStart; columnIndex <= rangeBounds.colEnd; columnIndex++) {
        const value = row[orderedColumns[columnIndex].key];
        if (value === null || value === undefined || value === "") continue;
        count++;
        if (typeof value === "number") {
          sum += value;
          numericCount++;
        }
      }
    }
    const stats = [`Count ${count.toLocaleString("en-US")}`];
    if (numericCount) {
      stats.push(`Sum ${sum.toLocaleString("en-US")}`, `Avg ${(sum / numericCount).toLocaleString("en-US")}`);
    }
    return stats.join("  ");
  }, [rangeBounds, orderedColumns, visibleDataRows]);

  const totals = useMemo(() => {
    const values = new Map<string, string>();
    if (!showFooter || dataSource) return values;
    for (const column of orderedColumns) {
      const method = column.aggregate ?? defaultAggregate(column.type);
      if (!method) continue;
      const value = aggregate(sortedRows.map((row) => row[column.key]), method);
      const amount = new Intl.NumberFormat(column.locale ?? "en-US", {
        notation: "compact",
        maximumFractionDigits: 1,
        style: method === "count" ? "decimal" : column.type === "currency" || column.type === "percent" ? column.type : "decimal",
        currency: column.currency ?? "USD",
      }).format(value);
      values.set(column.key, `${method === "sum" ? "Sum" : aggregateLabel(method)} ${amount}`);
    }
    return values;
  }, [dataSource, orderedColumns, showFooter, sortedRows]);
  const rowCount = dataSource ? sourceRows.length : sortedRows.length;
  const rowCountLabel = `${rowCount.toLocaleString("en-US")} ${rowCount === 1 ? "row" : "rows"}`;

  const exportRows = useMemo(
    () =>
      dataSource
        ? sourceRows.filter((row) => !row.id.startsWith("__loading-"))
        : sortedRows,
    [dataSource, sortedRows, sourceRows],
  );

  const exportNodes = useCallback((): DataGridExportNode[] => {
    if (groupColumn && !dataSource) {
      return [
        {
          name: label,
          rows: [],
          children: groups.map((group) => ({
            name: group.label,
            rows: group.rows,
          })),
        },
      ];
    }
    return [{ name: label, rows: exportRows }];
  }, [dataSource, exportRows, groupColumn, groups, label]);

  const exportGrid = (format: DataGridExportFormat) => {
    onExport?.(format, exportRows);
    const file = safeFileName(exportFileName ?? label, format);
    if (format === "csv") {
      downloadFile(
        file,
        toCsv(exportRows, visibleColumns),
        "text/csv;charset=utf-8",
      );
    } else {
      downloadFile(
        file,
        buildDataGridXlsx(exportNodes(), visibleColumns, label),
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
    }
    setAnnouncement(
      `${format.toUpperCase()} export prepared with ${exportRows.length} rows.`,
    );
  };

  const deleteSelected = () => {
    if (selection.length === 0) return;
    const ids = new Set(selection);
    const next = currentRows.filter((row) => !ids.has(row.id));
    commitRows(
      next,
      `${selection.length} ${selection.length === 1 ? "row" : "rows"} deleted.`,
    );
    onDeleteRows?.([...ids]);
    setSelection([]);
  };

  const toggleGroup = (id: string) => {
    const next = new Set(collapsedGroups);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setCollapsedGroups(next);
    setAnnouncement(next.has(id) ? "Group collapsed." : "Group expanded.");
  };

  const rowAriaLabel = (row: DataGridRow, index: number) =>
    rowLabel?.(row, index) ??
    `${format(row[columns[0]?.key ?? "id"], columns[0] ?? {
      key: "id",
      header: "Row",
    }, row) || `Row ${index + 1}`}`;

  const activeCellId =
    active && visibleGridKeys.has(active.key)
      ? `${uid}-cell-${encodeURIComponent(active.rowId)}-${encodeURIComponent(
          active.key,
        )}`
      : undefined;
  const allFilteredSelected =
    visibleDataRows.length > 0 &&
    visibleDataRows.every((row) => selectedSet.has(row.id));
  const someFilteredSelected =
    !allFilteredSelected &&
    visibleDataRows.some((row) => selectedSet.has(row.id));
  const effectiveError =
    error ?? (serverError ? "Rows could not be loaded." : null);
  const loadingEmpty =
    serverLoading && displayEntries.length === 0 && !effectiveError;
  const empty =
    !serverLoading &&
    !effectiveError &&
    displayEntries.length === 0;

  const rowStyle = (index: number): CSSProperties =>
    ({
      "--row-y": `${index * rowHeight}px`,
      "--row-height": `${rowHeight}px`,
      gridTemplateColumns: template,
      width: gridWidth,
    }) as CSSProperties;

  const cellStyle = (key: string): CSSProperties => {
    const index = gridIndex.get(key);
    const pinLeft = leftPins.get(key);
    const pinRight = rightPins.get(key);
    return {
      gridColumn: `${(index ?? 0) + 1} / span 1`,
      "--pin-left": pinLeft === undefined ? undefined : `${pinLeft}px`,
      "--pin-right": pinRight === undefined ? undefined : `${pinRight}px`,
    } as CSSProperties;
  };

  const dataCell = (row: DataGridRow, column: DataGridColumn) => {
    if (!visibleGridKeys.has(column.key)) return null;
    const rowIndex = displayDataIndex.get(row.id) ?? -1;
    const inRange =
      rowIndex >= 0 &&
      rangeBounds !== null &&
      rowIndex >= rangeBounds.rowStart &&
      rowIndex <= rangeBounds.rowEnd &&
      orderedColumns.findIndex((item) => item.key === column.key) >=
        rangeBounds.colStart &&
      orderedColumns.findIndex((item) => item.key === column.key) <=
        rangeBounds.colEnd;
    const inFill =
      rowIndex >= 0 &&
      fillPreview !== null &&
      rowIndex >= fillPreview.rowStart &&
      rowIndex <= fillPreview.rowEnd &&
      orderedColumns.findIndex((item) => item.key === column.key) >=
        fillPreview.colStart &&
      orderedColumns.findIndex((item) => item.key === column.key) <=
        fillPreview.colEnd;
    const isActive = active?.rowId === row.id && active.key === column.key;
    const isEditing = editing?.rowId === row.id && editing.key === column.key;
    const fillEdge =
      rangeBounds !== null &&
      rowIndex === rangeBounds.rowEnd &&
      orderedColumns.findIndex((item) => item.key === column.key) ===
        rangeBounds.colEnd;
    const numeric =
      column.type === "number" ||
      column.type === "currency" ||
      column.type === "percent";
    const display = format(row[column.key], column, row);
    const pin = pins[column.key] ?? null;
    return (
      <div
        key={column.key}
        id={`${uid}-cell-${encodeURIComponent(row.id)}-${encodeURIComponent(
          column.key,
        )}`}
        className={styles.cell}
        role="gridcell"
        aria-colindex={(gridIndex.get(column.key) ?? 0) + 1}
        aria-selected={inRange || undefined}
        aria-readonly={column.editable === false || !editable || undefined}
        data-grid-cell="true"
        data-row-id={row.id}
        data-column-key={column.key}
        data-align={column.align ?? (numeric ? "right" : "left")}
        data-pinned={pin ?? undefined}
        data-primary={column.key === columns[0]?.key || undefined}
        data-selected={inRange || undefined}
        data-active={isActive || undefined}
        data-fill={inFill || undefined}
        data-fill-edge={fillEdge || undefined}
        style={cellStyle(column.key)}
        title={display}
        onPointerDown={(event) => {
          if (event.button !== 0 || isEditing) return;
          grid.current?.focus({ preventScroll: true });
          const focus = { rowId: row.id, key: column.key };
          setRange((current) => ({
            anchor:
              event.shiftKey && current ? current.anchor : focus,
            focus,
          }));
          dragRange.current = true;
        }}
        onPointerEnter={() => {
          if (!dragRange.current) return;
          const focus = { rowId: row.id, key: column.key };
          setRange((current) =>
            current ? { ...current, focus } : { anchor: focus, focus },
          );
        }}
        onDoubleClick={() => {
          setRange({ anchor: { rowId: row.id, key: column.key }, focus: { rowId: row.id, key: column.key } });
          beginEdit();
        }}
      >
        {isEditing ? (
          column.type === "select" ? (
            <select
              ref={selectEditor}
              className={styles.editor}
              aria-label={`Edit ${column.header}`}
              value={editing.value}
              onChange={(event) => setEditing({ ...editing, value: event.currentTarget.value })}
              onBlur={() => finishEdit()}
              onKeyDown={onEditorKeyDown}
            >
              <option value="">Empty</option>
              {(column.options ?? []).map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : (
            <input
              ref={inputEditor}
              className={styles.editor}
              aria-label={`Edit ${column.header}`}
              type={column.type === "date" ? "date" : "text"}
              inputMode={
                column.type === "number" ||
                column.type === "currency" ||
                column.type === "percent"
                  ? "decimal"
                  : undefined
              }
              value={editing.value}
              onChange={(event) => setEditing({ ...editing, value: event.currentTarget.value })}
              onBlur={() => finishEdit()}
              onKeyDown={onEditorKeyDown}
            />
          )
        ) : (
          <span className={styles.cellText}>
            {column.render ? column.render(row[column.key], row, display) : display}
          </span>
        )}
        {editable && column.editable !== false && fillEdge && !isEditing && (
          <span
            className={styles.fillHandle}
            aria-hidden="true"
            onPointerDown={(event) => {
              event.preventDefault();
              event.stopPropagation();
              if (!range) return;
              fillDrag.current = range;
              setFillFocus(range.focus);
            }}
          />
        )}
      </div>
    );
  };

  const visibleDataColumns = gridColumns.filter(
    (column) => column.kind === "data" && visibleGridKeys.has(column.key),
  );

  return (
    <section
      className={[styles.root, className].filter(Boolean).join(" ")}
      aria-label={label}
      aria-busy={serverLoading || undefined}
      data-history-revision={historyRevision}
    >
      {showToolbar && (
        <div ref={toolbar} className={styles.toolbar}>
          <label className={styles.search}>
            <Search size={15} strokeWidth={1.8} aria-hidden="true" />
            <span className={styles.srOnly}>Search {label}</span>
            <input
              type="search"
              id={`${uid}-search`}
              name="search"
              value={query}
              placeholder="Search"
              onChange={(event) => setQuery(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setQuery("");
              }}
            />
            {query && (
              <button
                type="button"
                className={styles.clearSearch}
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                <X size={13} strokeWidth={2} />
              </button>
            )}
          </label>

          <span className={styles.rowCount}>{rowCountLabel}</span>
          <div className={styles.toolbarGroup}>
            <div className={styles.history}>
              <ToolButton label="Undo" disabled={!undoStack.current.length} onClick={undo}>
                <RotateCcw size={15} strokeWidth={1.6} />
              </ToolButton>
              <ToolButton label="Redo" disabled={!redoStack.current.length} onClick={redo}>
                <RotateCw size={15} strokeWidth={1.6} />
              </ToolButton>
            </div>
            <ToolButton label="Filters" active={filterOpen || activeFilters > 0} onClick={() => setFilterOpen((open) => !open)}>
              <SlidersHorizontal size={15} strokeWidth={1.6} />
              <span className={styles.toolLabel}>Filter</span>
              {activeFilters > 0 && <span className={styles.toolBadge}>{activeFilters}</span>}
            </ToolButton>
            <details className={styles.columnMenu} name={uid}>
              <summary aria-label="Columns" title="Columns">
                <Columns3 size={15} strokeWidth={1.8} aria-hidden="true" />
                <span className={styles.toolLabel}>Columns</span>
              </summary>
              <div className={styles.columnPanel}>
                <label className={styles.selectTool}>
                  <span className={styles.srOnly}>Group rows</span>
                  <select
                    id={`${uid}-grouping`}
                    name="grouping"
                    value={grouping ?? ""}
                    aria-label="Group rows"
                    disabled={!!dataSource}
                    onChange={(event) =>
                      setGrouping(event.currentTarget.value || null)
                    }
                  >
                    <option value="">No grouping</option>
                    {visibleColumns.map((column) => (
                      <option key={column.key} value={column.key}>
                        Group by {column.header}
                      </option>
                    ))}
                  </select>
                </label>
                {columns.map((column) => {
                  const isHidden = hiddenSet.has(column.key);
                  const pin = pins[column.key] ?? null;
                  return (
                    <div className={styles.columnChoice} key={column.key}>
                      <label>
                        <input
                          type="checkbox"
                          checked={!isHidden}
                          disabled={!isHidden && visibleColumns.length === 1}
                          onChange={() =>
                            setHidden(
                              isHidden
                                ? hidden.filter((key) => key !== column.key)
                                : [...hidden, column.key],
                            )
                          }
                        />
                        <span>{column.header}</span>
                      </label>
                      <div className={styles.pinChoice} role="group" aria-label={`Pin ${column.header}`}>
                        <button
                          type="button"
                          aria-label={`Pin ${column.header} left`}
                          aria-pressed={pin === "left"}
                          onClick={() =>
                            setPins({
                              ...pins,
                              [column.key]: pin === "left" ? null : "left",
                            })
                          }
                        >
                          <Pin size={12} strokeWidth={1.8} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Pin ${column.header} right`}
                          aria-pressed={pin === "right"}
                          onClick={() =>
                            setPins({
                              ...pins,
                              [column.key]: pin === "right" ? null : "right",
                            })
                          }
                        >
                          <Pin size={12} strokeWidth={1.8} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Unpin ${column.header}`}
                          aria-pressed={pin === null}
                          onClick={() =>
                            setPins({ ...pins, [column.key]: null })
                          }
                        >
                          <PinOff size={12} strokeWidth={1.8} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </details>

            <details className={styles.columnMenu} name={uid}>
              <summary aria-label={`Row density, ${rowDensity}`} title="Row density">
                <Rows2 size={15} strokeWidth={1.6} aria-hidden="true" />
                <span className={styles.toolLabel}>Density</span>
              </summary>
              <div className={styles.menuPanel}>
                {(Object.keys(ROW_HEIGHT) as DataGridDensity[]).map((value) => (
                  <button key={value} type="button" aria-pressed={rowDensity === value}
                    onClick={() => setRowDensity(value)}>
                    {DENSITY_LABEL[value]}
                  </button>
                ))}
              </div>
            </details>
            <details className={styles.columnMenu} name={uid}>
              <summary aria-label="Export" title="Export">
                <Download size={15} strokeWidth={1.6} aria-hidden="true" />
                <span className={styles.toolLabel}>Export</span>
              </summary>
              <div className={styles.menuPanel}>
                <button type="button" onClick={() => exportGrid("csv")}>CSV</button>
                <button type="button" onClick={() => exportGrid("xlsx")}>Excel (.xlsx)</button>
              </div>
            </details>
          </div>
        </div>
      )}

      <div
        ref={scroller}
        className={styles.scroller}
        style={{ maxHeight }}
        onScroll={(event) => {
          const node = event.currentTarget;
          setViewport((current) => ({
            ...current,
            scrollLeft: node.scrollLeft,
            scrollTop: node.scrollTop,
            width: node.clientWidth || current.width,
            height: node.clientHeight || current.height,
          }));
        }}
      >
        <div
          ref={grid}
          className={styles.grid}
          role="grid"
          tabIndex={0}
          aria-label={label}
          aria-rowcount={displayEntries.length + 1 + (showFooter && !empty && !loadingEmpty && !effectiveError ? 1 : 0)}
          aria-colcount={gridColumns.length}
          aria-multiselectable={selectable || undefined}
          aria-readonly={!editable || undefined}
          aria-activedescendant={activeCellId}
          style={
            {
              width: gridWidth,
              "--row-size": `${HEADER_HEIGHT}px`,
              "--header-height": `${headerHeight}px`,
              "--viewport-width": `${viewport.width}px`,
            } as CSSProperties
          }
          onKeyDown={onGridKeyDown}
          onCopy={(event) => handleCopy(event)}
          onCut={(event) => handleCopy(event, true)}
          onPaste={handlePaste}
          onFocus={() => {
            if (!range && visibleDataRows[0] && orderedColumns[0]) {
              setRange({
                anchor: {
                  rowId: visibleDataRows[0].id,
                  key: orderedColumns[0].key,
                },
                focus: {
                  rowId: visibleDataRows[0].id,
                  key: orderedColumns[0].key,
                },
              });
            }
          }}
        >
          <div
            className={styles.header}
            role="row"
            aria-rowindex={1}
            style={{
              gridTemplateColumns: template,
              width: gridWidth,
              height: HEADER_HEIGHT,
            }}
          >
            {gridColumns.map((column) => {
              if (!visibleGridKeys.has(column.key)) return null;
              if (column.kind === "select") {
                return (
                  <div
                    key={column.key}
                    className={styles.specialCell}
                    role="columnheader"
                    aria-colindex={(gridIndex.get(column.key) ?? 0) + 1}
                    data-pinned={column.pin ?? undefined}
                    style={cellStyle(column.key)}
                  >
                    <RowCheckbox
                      checked={allFilteredSelected}
                      mixed={someFilteredSelected}
                      label="Select all visible rows"
                      onChange={(event) =>
                        toggleSelection(
                          visibleDataRows.map((row) => row.id),
                          event.currentTarget.checked,
                        )
                      }
                    />
                  </div>
                );
              }
              if (column.kind === "row-number") {
                return (
                  <div
                    key={column.key}
                    className={styles.specialCell}
                    role="columnheader"
                    aria-colindex={(gridIndex.get(column.key) ?? 0) + 1}
                    data-pinned={column.pin ?? undefined}
                    style={cellStyle(column.key)}
                  >
                    <span className={styles.srOnly}>Row number</span>
                  </div>
                );
              }
              const definition = column.column;
              if (!definition) return null;
              const sortIndex = sorts.findIndex(
                (entry) => entry.key === definition.key,
              );
              const direction =
                sortIndex >= 0 ? sorts[sortIndex]?.direction ?? null : null;
              const numeric =
                definition.type === "number" ||
                definition.type === "currency" ||
                definition.type === "percent";
              return (
                <div
                  key={column.key}
                  className={styles.headerCell}
                  role="columnheader"
                  aria-colindex={(gridIndex.get(column.key) ?? 0) + 1}
                  aria-sort={
                    definition.sortable === false
                      ? undefined
                      : direction === "asc"
                        ? "ascending"
                        : direction === "desc"
                          ? "descending"
                          : "none"
                  }
                  data-pinned={column.pin ?? undefined}
                  data-active={active?.key === column.key || undefined}
                  data-align={definition.align ?? (numeric ? "right" : "left")}
                  style={cellStyle(column.key)}
                >
                  <button
                    type="button"
                    className={styles.headerButton}
                    disabled={definition.sortable === false}
                    aria-label={`Sort by ${definition.header}${
                      direction
                        ? `, currently ${
                            direction === "asc" ? "ascending" : "descending"
                          }`
                        : ""
                    }. Hold Shift to add a sort. Alt and arrows resize.`}
                    onKeyDown={(event) => {
                      if (!event.altKey || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
                      event.preventDefault();
                      const width = column.width + (event.key === "ArrowLeft" ? -12 : 12);
                      setWidths((values) => ({ ...values, [column.key]: Math.max(definition.minWidth ?? 90, width) }));
                    }}
                    onClick={(event) =>
                      updateSort(definition.key, event.shiftKey)
                    }
                  >
                    <span>{definition.header}</span>
                    {definition.sortable !== false && (
                      <SortMark direction={direction} order={sorts.length > 1 ? sortIndex + 1 : 0} />
                    )}
                  </button>
                  <span
                    className={styles.resizer}
                    aria-hidden="true"
                    onDoubleClick={() => setWidths((values) => {
                      const next = { ...values };
                      delete next[column.key];
                      return next;
                    })}
                    onPointerDown={(event) => {
                      event.currentTarget.setPointerCapture(event.pointerId);
                      const start = event.clientX;
                      const handle = event.currentTarget;
                      handle.onpointermove = (move) => {
                        const width = Math.max(definition.minWidth ?? 90, column.width + move.clientX - start);
                        setWidths((values) => ({ ...values, [column.key]: width }));
                      };
                      handle.onlostpointercapture = () => {
                        handle.onpointermove = null;
                        handle.onlostpointercapture = null;
                      };
                    }}
                  />
                </div>
              );
            })}
          </div>

          {filterOpen && (
            <div
              className={styles.filterRow}
              style={{
                gridTemplateColumns: template,
                width: gridWidth,
                height: FILTER_HEIGHT,
              }}
            >
              {gridColumns.map((column) => {
                if (!visibleGridKeys.has(column.key)) return null;
                if (column.kind !== "data" || !column.column) {
                  return (
                    <div
                      key={column.key}
                      className={styles.filterCell}
                      data-pinned={column.pin ?? undefined}
                      style={cellStyle(column.key)}
                    />
                  );
                }
                const definition = column.column;
                const placeholder =
                  definition.type === "number" ||
                  definition.type === "currency" ||
                  definition.type === "percent"
                    ? "> 10"
                    : definition.type === "date"
                      ? "2026-01-01.."
                      : definition.filterable === false
                        ? ""
                        : "Filter";
                return (
                  <div
                    key={column.key}
                    className={styles.filterCell}
                    data-pinned={column.pin ?? undefined}
                    style={cellStyle(column.key)}
                  >
                    <input
                      type="text"
                      aria-label={`Filter ${definition.header}`}
                      placeholder={placeholder}
                      disabled={definition.filterable === false}
                      value={filterValues[definition.key] ?? ""}
                      onChange={(event) =>
                        setFiltersAndKeep(
                          definition.key,
                          event.currentTarget.value,
                        )
                      }
                    />
                  </div>
                );
              })}
            </div>
          )}

          <div
            className={styles.body}
            role="rowgroup"
            style={{ height: Math.max(displayEntries.length * rowHeight, 120) }}
          >
            {displayEntries
              .slice(firstVisible, lastVisible)
              .map((entry, offset) => {
                const index = firstVisible + offset;
                if (entry.kind === "group") {
                  const collapsed = collapsedGroups.has(entry.id);
                  return (
                    <div
                      key={entry.id}
                      className={styles.groupRow}
                      role="row"
                      aria-rowindex={index + 2}
                      aria-expanded={!collapsed}
                      style={rowStyle(index)}
                    >
                      <div
                        className={styles.groupCell}
                        role="gridcell"
                        aria-colspan={gridColumns.length}
                        aria-colindex={1}
                      >
                        <button
                          type="button"
                          className={styles.groupButton}
                          onClick={() => toggleGroup(entry.id)}
                        >
                          {collapsed ? (
                            <ChevronRight size={15} strokeWidth={1.8} />
                          ) : (
                            <ChevronDown size={15} strokeWidth={1.8} />
                          )}
                          <strong>{entry.label}</strong>
                          <span>{entry.rows.length}</span>
                          <span className={styles.groupSummary}>
                            {entry.summary}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                }
                const { row } = entry;
                const selected = selectedSet.has(row.id);
                const loading = row.id.startsWith("__loading-");
                return (
                  <div
                    key={row.id}
                    className={styles.row}
                    role="row"
                    aria-rowindex={index + 2}
                    aria-selected={selected || undefined}
                    data-selected={selected || undefined}
                    data-loading={loading || undefined}
                    style={rowStyle(index)}
                  >
                    {selectable && visibleGridKeys.has("__select") && (
                      <div
                        className={styles.specialCell}
                        role="gridcell"
                        aria-colindex={(gridIndex.get("__select") ?? 0) + 1}
                        data-pinned="left"
                        style={cellStyle("__select")}
                        data-active={active?.rowId === row.id || undefined}
                      >
                        {rowNumbers && <span className={styles.gutterNumber}>{index + 1}</span>}
                        <RowCheckbox
                          checked={selected}
                          label={`Select ${rowAriaLabel(
                            row,
                            displayDataIndex.get(row.id) ?? index,
                          )}`}
                          onChange={(event) =>
                            toggleSelection([row.id], event.currentTarget.checked)
                          }
                        />
                      </div>
                    )}
                    {rowNumbers && !selectable && visibleGridKeys.has("__number") && (
                      <div
                        className={styles.numberCell}
                        role="rowheader"
                        aria-colindex={(gridIndex.get("__number") ?? 0) + 1}
                        data-pinned="left"
                        style={cellStyle("__number")}
                      >
                        {loading ? "" : (displayDataIndex.get(row.id) ?? index) + 1}
                      </div>
                    )}
                    {loading
                      ? visibleDataColumns.map((column) => (
                          <div
                            key={column.key}
                            className={styles.cell}
                            role="gridcell"
                            aria-colindex={
                              (gridIndex.get(column.key) ?? 0) + 1
                            }
                            data-pinned={
                              pins[column.key] ?? column.pin ?? undefined
                            }
                            style={cellStyle(column.key)}
                          >
                            <span className={styles.skeleton} />
                          </div>
                        ))
                      : orderedColumns.map((column) =>
                          dataCell(row, column),
                        )}
                  </div>
                );
              })}

            {(empty || loadingEmpty || effectiveError) && (
              <div
                className={styles.stateRow}
                role="row"
                aria-rowindex={2}
              >
                <div
                  className={styles.stateCell}
                  role="gridcell"
                  aria-colindex={1}
                  aria-colspan={gridColumns.length}
                >
                  {effectiveError ? (
                    <>
                      <span>{effectiveError}</span>
                      <button
                        type="button"
                        className={styles.retry}
                        onClick={() => setRetryToken((value) => value + 1)}
                      >
                        <RotateCcw size={14} strokeWidth={1.8} />
                        Retry
                      </button>
                    </>
                  ) : loadingEmpty ? (
                    <>
                      <span className={styles.loader} aria-hidden="true" />
                      <span>{loadingLabel}</span>
                    </>
                  ) : (
                    <span>{emptyLabel}</span>
                  )}
                </div>
              </div>
            )}
          </div>
          {showFooter && !empty && !loadingEmpty && !effectiveError && (
            <div className={styles.totals} role="row" aria-rowindex={displayEntries.length + 2} style={{ gridTemplateColumns: template, height: TOTALS_HEIGHT }}>
              {gridColumns.map((column, index) => (
                <div key={column.key} className={styles.cell} role="gridcell" aria-colindex={index + 1}
                  data-pinned={column.pin ?? undefined} style={cellStyle(column.key)}>
                  <span className={styles.cellText}>
                    {column.key === orderedColumns[0]?.key ? rowCountLabel : totals.get(column.key)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showFooter && (
        <div className={styles.footer}>
          <span className={styles.status}>
            {address}{address !== endAddress && `:${endAddress}`}
          </span>
          {selection.length > 0 ? (
            <>
              <span className={styles.selectionSummary}>{selection.length} selected</span>
              {editable && <ToolButton label="Delete selected rows" onClick={deleteSelected}>
                <Trash2 size={15} strokeWidth={1.8} />
              </ToolButton>}
            </>
          ) : <span className={styles.selectionSummary}>{selectionSummary}</span>}
          {activeFilters > 0 && <ToolButton label="Clear filters" onClick={() => setFilterValues({})}>
            <X size={15} strokeWidth={1.8} />
          </ToolButton>}
        </div>
      )}

      <p className={styles.srOnly} role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
      <p className={styles.srOnly}>
        {selectionSummary}. Use arrow keys to move, Enter or F2 to edit,
        Shift plus arrow keys to extend the selection, and Command or Control
        plus C to copy.
      </p>
    </section>
  );
}

