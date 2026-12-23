import type { ReactNode } from "react";

export type DataGridCellValue =
  | string
  | number
  | boolean
  | null
  | undefined;

export interface DataGridRow {
  id: string;
  [key: string]: DataGridCellValue;
}

export type DataGridColumnType =
  | "text"
  | "number"
  | "currency"
  | "percent"
  | "select"
  | "date";

export type DataGridDensity = "compact" | "comfortable" | "spacious";

export type DataGridAggregate = "sum" | "avg" | "count" | "min" | "max";

export type DataGridExportFormat = "csv" | "xlsx";

export interface DataGridSelectOption {
  value: string;
  label: string;
}

export interface DataGridColumn {
  key: string;
  header: string;
  type?: DataGridColumnType;
  /** Preferred width in pixels. Defaults to 160. */
  width?: number;
  /** Width used for column virtualization. Defaults to 90. */
  minWidth?: number;
  align?: "left" | "center" | "right";
  editable?: boolean;
  sortable?: boolean;
  filterable?: boolean;
  pinned?: "left" | "right";
  hidden?: boolean;
  options?: DataGridSelectOption[];
  currency?: string;
  locale?: string;
  decimals?: number;
  aggregate?: DataGridAggregate;
  render?: (value: DataGridCellValue, row: DataGridRow, display: string) => ReactNode;
  format?: (value: DataGridCellValue, row: DataGridRow) => string;
  parse?: (input: string, row: DataGridRow) => DataGridCellValue;
}

export interface DataGridSort {
  key: string;
  direction: "asc" | "desc";
}

export type DataGridFilters = Record<string, string>;

export interface DataGridRowsRequest {
  offset: number;
  limit: number;
  sort: DataGridSort[];
  filters: DataGridFilters;
  search: string;
  signal?: AbortSignal;
}

export interface DataGridRowsResult {
  rows: DataGridRow[];
  total: number;
}

export interface DataGridDataSource {
  rows: (request: DataGridRowsRequest) => Promise<DataGridRowsResult>;
  /** Rows fetched per request. Defaults to 100. */
  blockSize?: number;
}

export interface DataGridExportNode {
  /** Sheet name at the top level, group label when nested. */
  name: string;
  rows: DataGridRow[];
  /** Nested groups are written as subtotal blocks. */
  children?: DataGridExportNode[];
}

const DAY = 86400000;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** A calendar day in ISO form, read in UTC so a local clock never shifts it. */
export function isoDay(value: Date | string | number): string {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }
  const date = value instanceof Date ? value : new Date(value);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(
    date.getUTCDate(),
  )}`;
}

export function parseIsoDay(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate(),
  )}`;
}

export function addIsoDays(value: string, days: number): string {
  const date = parseIsoDay(value) ?? new Date(Date.UTC(1970, 0, 1));
  return isoDay(new Date(date.getTime() + days * DAY));
}

export function isoDayDiff(a: string, b: string): number {
  const first = parseIsoDay(a);
  const second = parseIsoDay(b);
  if (!first || !second) return 0;
  return Math.round((first.getTime() - second.getTime()) / DAY);
}

export function numberValue(value: DataGridCellValue): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value.replace(/[^0-9.+-]/g, ""));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

const dates = new Map<string, Intl.DateTimeFormat>();
const numbers = new Map<string, Intl.NumberFormat>();

function formatDate(value: string, locale: string): string {
  const date = parseIsoDay(value);
  if (!date) return value;
  let formatter = dates.get(locale);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, {
      timeZone: "UTC", year: "numeric", month: "short", day: "numeric",
    });
    if (dates.size >= 32) dates.clear();
    dates.set(locale, formatter);
  }
  return formatter.format(date);
}

/** Display text for a value, using the column formatter when one is supplied. */
export function format(
  value: DataGridCellValue,
  column: DataGridColumn,
  row: DataGridRow,
): string {
  if (column.format) return column.format(value, row);
  if (value === null || value === undefined) return "";
  const locale = column.locale ?? "en-US";
  const type = column.type ?? "text";
  if (type === "select") {
    const match = column.options?.find(
      (option) => option.value === String(value),
    );
    return match?.label ?? String(value);
  }
  if (type === "date") {
    return typeof value === "string" ? formatDate(value, locale) : String(value);
  }
  if (type === "currency" || type === "percent" || type === "number") {
    const amount = numberValue(value);
    if (amount === null) return String(value);
    const key = [locale, type, column.currency, column.decimals].join(":");
    let formatter = numbers.get(key);
    if (!formatter) {
      formatter = new Intl.NumberFormat(locale, {
        style: type === "number" ? "decimal" : type,
        currency: type === "currency" ? column.currency ?? "USD" : undefined,
        maximumFractionDigits: column.decimals ?? (type === "percent" ? 1 : 2),
      });
      if (numbers.size >= 64) numbers.clear();
      numbers.set(key, formatter);
    }
    return formatter.format(amount);
  }
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

/** Parse user input back into the value shape the column stores. */
export function parse(
  input: string,
  column: DataGridColumn,
  row: DataGridRow,
): DataGridCellValue {
  if (column.parse) return column.parse(input, row);
  const text = input.trim();
  const type = column.type ?? "text";
  if (text === "") return null;
  if (type === "number") {
    const value = Number(text.replace(/,/g, ""));
    return Number.isFinite(value) ? value : undefined;
  }
  if (type === "currency") {
    const value = Number(text.replace(/[^0-9.+-]/g, ""));
    return Number.isFinite(value) ? value : undefined;
  }
  if (type === "percent") {
    const percent = text.endsWith("%");
    const value = Number(text.replace(/[^0-9.+-]/g, ""));
    if (!Number.isFinite(value)) return undefined;
    return percent ? value / 100 : value;
  }
  if (type === "date") {
    return parseIsoDay(text) ? isoDay(text) : undefined;
  }
  if (type === "select") {
    const match = column.options?.find(
      (option) =>
        option.value === text ||
        option.label.toLowerCase() === text.toLowerCase(),
    );
    return match?.value ?? text;
  }
  return input;
}

interface FilterExpression {
  operator: "=" | ">" | "<" | ">=" | "<=" | null;
  value: string;
  range: [string, string] | null;
}

function filterExpression(filter: string): FilterExpression | null {
  const text = filter.trim();
  if (!text) return null;
  const range = /^(.+?)\.\.(.+)$/.exec(text);
  if (range) {
    return {
      operator: null,
      value: text,
      range: [range[1]?.trim() ?? "", range[2]?.trim() ?? ""],
    };
  }
  const operator = /^(>=|<=|>|<|=)\s*(.+)$/.exec(text);
  if (operator) {
    return {
      operator: operator[1] as FilterExpression["operator"],
      value: operator[2]?.trim() ?? "",
      range: null,
    };
  }
  return { operator: null, value: text, range: null };
}

function compareNumber(
  value: number,
  expression: FilterExpression,
): boolean {
  if (expression.range) {
    const low = Number(expression.range[0].replace(/,/g, ""));
    const high = Number(expression.range[1].replace(/,/g, ""));
    return (
      Number.isFinite(low) &&
      Number.isFinite(high) &&
      value >= Math.min(low, high) &&
      value <= Math.max(low, high)
    );
  }
  const target = Number(expression.value.replace(/,/g, ""));
  if (!Number.isFinite(target)) return true;
  switch (expression.operator) {
    case ">":
      return value > target;
    case "<":
      return value < target;
    case ">=":
      return value >= target;
    case "<=":
      return value <= target;
    case "=":
    case null:
      return value === target;
    default:
      return true;
  }
}

/** Numeric filter with support for `>`, `<`, `>=`, `<=`, `=` and `a..b` ranges. */
export function numberFilter(
  value: DataGridCellValue,
  filter: string,
): boolean {
  const expression = filterExpression(filter);
  if (!expression) return true;
  const number = numberValue(value);
  if (number === null) return false;
  return compareNumber(number, expression);
}

/** Date filter over ISO day strings, with the same operator syntax as numeric filters. */
export function dateFilter(
  value: DataGridCellValue,
  filter: string,
): boolean {
  const expression = filterExpression(filter);
  if (!expression) return true;
  const day = typeof value === "string" ? isoDay(value) : "";
  if (!parseIsoDay(day)) return false;
  if (expression.range) {
    const low = expression.range[0];
    const high = expression.range[1];
    return day >= low && day <= high;
  }
  const target =
    parseIsoDay(expression.value)?.toISOString().slice(0, 10) ??
    expression.value;
  switch (expression.operator) {
    case ">":
      return day > target;
    case "<":
      return day < target;
    case ">=":
      return day >= target;
    case "<=":
      return day <= target;
    case "=":
    case null:
      return day === target;
    default:
      return true;
  }
}

export function textFilter(
  value: DataGridCellValue,
  filter: string,
): boolean {
  const text = filter.trim().toLowerCase();
  if (!text) return true;
  return String(value ?? "")
    .toLowerCase()
    .includes(text);
}

/** True when a row passes every column filter and the toolbar search. */
export function rowMatcher(
  row: DataGridRow,
  columns: readonly DataGridColumn[],
  filters: DataGridFilters,
  search: string,
): boolean {
  for (const column of columns) {
    const filter = filters[column.key] ?? "";
    if (!filter.trim()) continue;
    const value = row[column.key];
    const type = column.type ?? "text";
    if (
      (type === "number" || type === "currency" || type === "percent") &&
      !numberFilter(value, filter)
    ) {
      return false;
    }
    if (type === "date" && !dateFilter(value, filter)) return false;
    if (type === "select") {
      const display = format(value, column, row);
      if (!textFilter(display, filter)) return false;
    }
    if (type === "text" && !textFilter(value, filter)) return false;
  }
  const query = search.trim().toLowerCase();
  if (!query) return true;
  return columns.some((column) =>
    format(row[column.key], column, row)
      .toLowerCase()
      .includes(query),
  );
}

function valueForSort(
  value: DataGridCellValue,
  column: DataGridColumn,
): string | number | null {
  if (value === null || value === undefined) return null;
  const type = column.type ?? "text";
  if (
    type === "number" ||
    type === "currency" ||
    type === "percent"
  ) {
    return numberValue(value);
  }
  if (type === "date") {
    return typeof value === "string" ? isoDay(value) : String(value);
  }
  if (typeof value === "boolean") return value ? 1 : 0;
  return String(value);
}

/** Stable multi-column sort. Empty values sink to the bottom in both directions. */
export function sortRows(
  rows: readonly DataGridRow[],
  columns: readonly DataGridColumn[],
  sort: readonly DataGridSort[],
): DataGridRow[] {
  if (sort.length === 0) return [...rows];
  const byKey = new Map(columns.map((column) => [column.key, column]));
  return [...rows].sort((a, b) => {
    for (const entry of sort) {
      const column = byKey.get(entry.key);
      if (!column) continue;
      const left = valueForSort(a[entry.key], column);
      const right = valueForSort(b[entry.key], column);
      if (left === null && right === null) continue;
      if (left === null) return 1;
      if (right === null) return -1;
      const order =
        typeof left === "number" && typeof right === "number"
          ? left - right
          : String(left).localeCompare(String(right), column.locale ?? "en", {
              numeric: true,
              sensitivity: "base",
            });
      if (order !== 0) return entry.direction === "asc" ? order : -order;
    }
    return 0;
  });
}

export function aggregate(
  values: readonly DataGridCellValue[],
  method: DataGridAggregate,
): number {
  if (method === "count") {
    return values.filter((value) => value !== null && value !== undefined && value !== "").length;
  }
  const numbers = values
    .map(numberValue)
    .filter((value): value is number => value !== null);
  if (numbers.length === 0) return 0;
  if (method === "sum") {
    return numbers.reduce((total, value) => total + value, 0);
  }
  if (method === "avg") {
    return (
      numbers.reduce((total, value) => total + value, 0) / numbers.length
    );
  }
  if (method === "min") return Math.min(...numbers);
  return Math.max(...numbers);
}

export function defaultAggregate(
  type: DataGridColumnType | undefined,
): DataGridAggregate | null {
  if (type === "currency" || type === "number" || type === "percent") {
    return "sum";
  }
  return null;
}

export function aggregateLabel(method: DataGridAggregate): string {
  if (method === "avg") return "Avg";
  if (method === "count") return "Count";
  if (method === "min") return "Min";
  if (method === "max") return "Max";
  return "Total";
}

function escapeDelimited(value: string, delimiter: string): string {
  if (
    value.includes(delimiter) ||
    value.includes('"') ||
    value.includes("\n") ||
    value.includes("\r")
  ) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function toDelimited(matrix: readonly (readonly string[])[], delimiter: string): string {
  return matrix
    .map((row) =>
      row.map((cell) => escapeDelimited(cell, delimiter)).join(delimiter),
    )
    .join("\n");
}

export function toTsv(matrix: readonly (readonly string[])[]): string {
  return toDelimited(matrix, "\t");
}

export function fromDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text.charAt(index);
    if (quoted) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
      continue;
    }
    if (char === delimiter) {
      row.push(field);
      field = "";
      continue;
    }
    if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      continue;
    }
    field += char;
  }
  row.push(field);
  if (row.length > 1 || row[0] !== "" || rows.length === 0) rows.push(row);
  return rows;
}

export function fromTsv(text: string): string[][] {
  return fromDelimited(text.replace(/\r\n?/g, "\n"), "\t");
}

export function toHtmlTable(matrix: readonly (readonly string[])[]): string {
  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  const rows = matrix
    .map(
      (row) =>
        `<tr>${row
          .map((cell) => `<td>${escapeHtml(cell)}</td>`)
          .join("")}</tr>`,
    )
    .join("");
  return `<table><tbody>${rows}</tbody></table>`;
}

export function parseClipboardData(data: DataTransfer | null): string[][] {
  if (!data) return [];
  const text = data.getData("text/plain");
  if (text.trim()) return fromTsv(text);
  const html = data.getData("text/html");
  if (!html || typeof DOMParser === "undefined") return [];
  const document = new DOMParser().parseFromString(html, "text/html");
  const table = document.querySelector("table");
  if (!table) return [];
  return [...table.rows].map((row) =>
    [...row.cells].map((cell) => cell.textContent?.trim() ?? ""),
  );
}

/** Repeat a matrix's values across a larger target, as a spreadsheet fill does. */
export function extend<T>(
  values: readonly (readonly T[])[],
  rows: number,
  columns: number,
): T[][] {
  if (values.length === 0 || rows <= 0 || columns <= 0) return [];
  const sourceRows = values.length;
  const sourceColumns = Math.max(
    0,
    ...values.map((row) => row.length),
  );
  if (sourceColumns === 0) return [];
  return Array.from({ length: rows }, (_, row) =>
    Array.from(
      { length: columns },
      (_, column) =>
        values[row % sourceRows]?.[column % sourceColumns] as T,
    ),
  );
}

export function toCsv(
  rows: readonly DataGridRow[],
  columns: readonly DataGridColumn[],
): string {
  const matrix = [
    columns.map((column) => column.header),
    ...rows.map((row) =>
      columns.map((column) => format(row[column.key], column, row)),
    ),
  ];
  return toDelimited(matrix, ",");
}

export function downloadFile(
  name: string,
  data: string | Uint8Array,
  type: string,
): void {
  if (typeof document === "undefined") return;
  const part: BlobPart =
    typeof data === "string"
      ? data
      : (data.buffer.slice(
          data.byteOffset,
          data.byteOffset + data.byteLength,
        ) as ArrayBuffer);
  const url = URL.createObjectURL(new Blob([part], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function safeFileName(value: string, extension: string): string {
  const base =
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "export";
  return `${base}.${extension}`;
}
