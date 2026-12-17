#!/usr/bin/env node
/**
 * uiora migrate-from-shadcn
 * ---------------------------------------------------------------------------
 * Scans a project for `@/components/ui/<name>` imports and rewrites the ones
 * the map can resolve safely. Everything else becomes a report item: missing
 * exports, compound components that need a props rewrite, Tailwind classes,
 * and `cn()` usage.
 *
 *   node scripts/migrate-from-shadcn.mjs ../my-app
 *   node scripts/migrate-from-shadcn.mjs ../my-app --write
 *   node scripts/migrate-from-shadcn.mjs ../my-app --json
 *
 * Dry-run is the default. `--write` only changes import specifiers; it never
 * edits props, className values, or styles.
 */
import { readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  SHADCN_MAPPING_BY_NAME,
  TAILWIND_TOKEN_RE,
  TOKEN_CLASS_MAP,
} from "./lib/shadcn-migration.mjs";

const SKIP_DIRS = new Set([
  ".git",
  ".next",
  ".nuxt",
  ".output",
  ".turbo",
  ".vercel",
  ".claude",
  ".agents",
  ".codex",
  ".cursor",
  "build",
  "coverage",
  "dist",
  "node_modules",
  "out",
]);

const SOURCE_EXTENSION = /\.(?:[cm]?[jt]sx?)$/;
const UI_SPECIFIER_RE = /^(?:@|~)\/components\/ui\/([a-z0-9-]+)(?:\/[^"']*)?$/;
const MAX_FILE_BYTES = 1_000_000;

function usage() {
  return `Usage: node scripts/migrate-from-shadcn.mjs [project-dir] [options]

Options:
  --write     Apply safe import-specifier replacements (default: dry run)
  --json      Print a machine-readable report
  --help      Show this help

The report always includes manual components, unresolved imports, Tailwind
class warnings, and cn() usage. --write never touches props or styles.`;
}

function parseArgs(argv) {
  const options = { projectDir: ".", write: false, json: false, help: false };
  for (const arg of argv) {
    if (arg === "--write") options.write = true;
    else if (arg === "--json") options.json = true;
    else if (arg === "--dry-run") options.write = false;
    else if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg.startsWith("-")) throw new Error(`Unknown option: ${arg}`);
    else if (options.projectDir === ".") options.projectDir = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  return options;
}

async function walkSourceFiles(root) {
  const files = [];

  async function walk(directory) {
    let entries;
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue;
        await walk(full);
      } else if (entry.isFile() && SOURCE_EXTENSION.test(entry.name)) {
        const info = await stat(full).catch(() => null);
        if (info && info.size <= MAX_FILE_BYTES) files.push(full);
      }
    }
  }

  await walk(root);
  return files.sort();
}

function lineAt(source, index) {
  let line = 1;
  for (let cursor = 0; cursor < index; cursor += 1) {
    if (source.charCodeAt(cursor) === 10) line += 1;
  }
  return line;
}

function parseImportClause(clause, statementTypeOnly = false) {
  const namedMatch = clause.match(/\{([\s\S]*?)\}/);
  const before = (namedMatch ? clause.slice(0, namedMatch.index) : clause)
    .replace(/^,|,$/g, "")
    .trim();
  const namespace = /\*\s+as\s+([A-Za-z_$][\w$]*)/.exec(before)?.[1] ?? null;
  const defaultImport = namespace
    ? null
    : before.replace(/,\s*$/, "").trim() || null;
  const named = namedMatch
    ? namedMatch[1]
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => {
          let value = part;
          let typeOnly = statementTypeOnly;
          if (value.startsWith("type ")) {
            typeOnly = true;
            value = value.slice(5).trim();
          }
          const [name, local] = value.split(/\s+as\s+/).map((item) => item.trim());
          return { name, local: local || name, typeOnly };
        })
    : [];
  return { defaultImport, namespace, named };
}

function componentFromSpecifier(specifier) {
  const match = specifier.match(UI_SPECIFIER_RE);
  return match?.[1] ?? null;
}

function collectImports(source) {
  const results = [];
  const importRe =
    /(?:^|\n)[ \t]*import\s+(type\s+)?([\s\S]*?)\s+from\s+["']([^"']+)["']/g;
  for (const match of source.matchAll(importRe)) {
    const specifier = match[3];
    if (!componentFromSpecifier(specifier)) continue;
    const start = match.index + match[0].lastIndexOf(specifier);
    results.push({
      specifier,
      start,
      length: specifier.length,
      line: lineAt(source, start),
      kind: "import",
      clause: parseImportClause(match[2], Boolean(match[1])),
    });
  }

  const exportRe =
    /(?:^|\n)[ \t]*export\s+(type\s+)?([\s\S]*?)\s+from\s+["']([^"']+)["']/g;
  for (const match of source.matchAll(exportRe)) {
    const specifier = match[3];
    if (!componentFromSpecifier(specifier)) continue;
    const start = match.index + match[0].lastIndexOf(specifier);
    results.push({
      specifier,
      start,
      length: specifier.length,
      line: lineAt(source, start),
      kind: "export",
      clause: parseImportClause(match[2], Boolean(match[1])),
    });
  }

  const requireRe = /require\s*\(\s*["']([^"']+)["']\s*\)/g;
  for (const match of source.matchAll(requireRe)) {
    const specifier = match[1];
    if (!componentFromSpecifier(specifier)) continue;
    const start = match.index + match[0].indexOf(specifier);
    results.push({
      specifier,
      start,
      length: specifier.length,
      line: lineAt(source, start),
      kind: "require",
      clause: { defaultImport: null, namespace: null, named: [] },
    });
  }

  return results.sort((left, right) => left.start - right.start);
}

function missingSymbols(clause, mapping) {
  const missing = [];
  if (clause.namespace) {
    missing.push(`* as ${clause.namespace}`);
  }
  if (clause.defaultImport) {
    missing.push(clause.defaultImport);
  }
  for (const item of clause.named) {
    const pool = item.typeOnly
      ? [...(mapping.exports ?? []), ...(mapping.typeExports ?? [])]
      : (mapping.exports ?? []);
    if (!pool.includes(item.name)) missing.push(item.name);
  }
  return [...new Set(missing)];
}

function analyzeImport(record, file) {
  const component = componentFromSpecifier(record.specifier);
  const mapping = component ? SHADCN_MAPPING_BY_NAME.get(component) : null;
  const imported = record.clause.named.map((item) => ({
    name: item.name,
    local: item.local,
    typeOnly: item.typeOnly,
  }));
  if (record.clause.defaultImport) {
    imported.push({ name: "default", local: record.clause.defaultImport, typeOnly: false });
  }
  if (record.clause.namespace) {
    imported.push({ name: "*", local: record.clause.namespace, typeOnly: false });
  }

  const base = {
    file,
    line: record.line,
    specifier: record.specifier,
    component,
    imported,
    action: "manual",
    replacement: null,
    note: null,
    reasons: [],
  };

  if (!mapping) {
    return {
      ...base,
      reasons: [`No shadcn "${component}" entry in the migration map. Inspect the registry before choosing a target.`],
    };
  }

  if (record.kind === "require") {
    return {
      ...base,
      replacement: mapping.target ? `@/${mapping.target}` : null,
      note: mapping.note,
      reasons: ["require() import: rewrite it to an ESM named import before migrating."],
    };
  }

  if (mapping.action === "manual" || !mapping.target) {
    const namespaceReason = record.clause.namespace
      ? `Namespace import "* as ${record.clause.namespace}" cannot be preserved: the target does not export the same module surface as @/components/ui/${component}.`
      : null;
    return {
      ...base,
      replacement: mapping.target ? `@/${mapping.target}` : null,
      note: mapping.note,
      reasons: [
        ...(namespaceReason ? [namespaceReason] : []),
        mapping.note ?? "No safe 1:1 target.",
      ],
    };
  }

  const missing = missingSymbols(record.clause, mapping);
  if (missing.length > 0) {
    return {
      ...base,
      replacement: `@/${mapping.target}`,
      note: mapping.note,
      reasons: [`Target module does not export: ${missing.join(", ")}. Rewrite the callsite against ${mapping.target}.`],
    };
  }

  return {
    ...base,
    action: "replace",
    replacement: `@/${mapping.target}`,
    note: mapping.note,
    reasons: [],
  };
}

function classSuggestions(tokens) {
  const suggestions = [];
  for (const token of tokens) {
    const replacement = TOKEN_CLASS_MAP.get(token);
    if (replacement) suggestions.push(`${token} → ${replacement}`);
  }
  return suggestions;
}

function scanStyleWarnings(source, file) {
  const warnings = [];
  const classRe = /className\s*=\s*(?:"([^"]*)"|'([^']*)'|`([^`]*)`)/g;
  for (const match of source.matchAll(classRe)) {
    const value = match[1] ?? match[2] ?? match[3] ?? "";
    const tokens = [...new Set(value.split(/\s+/).filter((token) => TAILWIND_TOKEN_RE.test(token)))];
    if (tokens.length === 0) continue;
    const start = match.index + Math.max(0, match[0].indexOf(value));
    warnings.push({
      file,
      line: lineAt(source, start),
      kind: "tailwind",
      classes: tokens,
      suggestions: classSuggestions(tokens),
      message: "Tailwind utility classes found; move layout/spacing/color to a CSS Module with uiora tokens.",
    });
  }

  for (const match of source.matchAll(/\bcn\s*\(/g)) {
    warnings.push({
      file,
      line: lineAt(source, match.index),
      kind: "cn",
      classes: [],
      suggestions: ["cn() → cx() from @/components/uiora/lib/cx"],
      message: "Replace the shadcn cn() helper with uiora cx(). Do not keep tailwind-merge.",
    });
  }

  const apiPatterns = [
    {
      re: /variant\s*=\s*["']default["']/g,
      message: 'Button/Badge variant "default" needs mapping: Button→"primary", Badge→tone="neutral".',
    },
    {
      re: /variant\s*=\s*["']destructive["']/g,
      message: 'variant "destructive" maps to Button variant="danger" or Badge tone="danger".',
    },
    {
      re: /size\s*=\s*["']icon["']/g,
      message: 'size="icon" has no direct size; use an icon-only Button with aria-label and verify the target size.',
    },
  ];
  for (const pattern of apiPatterns) {
    for (const match of source.matchAll(pattern.re)) {
      warnings.push({
        file,
        line: lineAt(source, match.index),
        kind: "api",
        classes: [],
        suggestions: [],
        message: pattern.message,
      });
    }
  }

  return warnings;
}

export async function analyzeProject(root) {
  const absoluteRoot = path.resolve(root);
  const info = await stat(absoluteRoot).catch(() => null);
  if (!info?.isDirectory()) {
    throw new Error(`Project directory does not exist: ${absoluteRoot}`);
  }

  const files = await walkSourceFiles(absoluteRoot);
  const imports = [];
  const styleWarnings = [];
  const unresolvedImports = [];
  const editsByFile = new Map();

  for (const absoluteFile of files) {
    const source = await readFile(absoluteFile, "utf8");
    const relativeFile = path.relative(absoluteRoot, absoluteFile).split(path.sep).join("/");
    const records = collectImports(source);
    if (records.length === 0) continue;

    const fileImports = records.map((record) => analyzeImport(record, relativeFile));
    imports.push(...fileImports);
    styleWarnings.push(...scanStyleWarnings(source, relativeFile));

    for (const [index, record] of records.entries()) {
      const analyzed = fileImports[index];
      if (analyzed.action !== "replace" || !analyzed.replacement) continue;
      const current = editsByFile.get(absoluteFile) ?? [];
      current.push({
        start: record.start,
        length: record.length,
        replacement: analyzed.replacement,
      });
      editsByFile.set(absoluteFile, current);
    }

    for (const analyzed of fileImports) {
      if (analyzed.component && !SHADCN_MAPPING_BY_NAME.has(analyzed.component)) {
        unresolvedImports.push({
          file: relativeFile,
          line: analyzed.line,
          specifier: analyzed.specifier,
          component: analyzed.component,
        });
      }
    }
  }

  const manualComponents = [];
  const seenManual = new Set();
  for (const entry of imports) {
    if (entry.action !== "manual" || !entry.component || seenManual.has(entry.component)) continue;
    seenManual.add(entry.component);
    const mapping = SHADCN_MAPPING_BY_NAME.get(entry.component);
    manualComponents.push({
      component: entry.component,
      suggestedTarget: mapping?.target ? `@/${mapping.target}` : null,
      reason: entry.reasons[0] ?? mapping?.note ?? "Manual migration required.",
    });
  }

  const filesWithShadcnImports = new Set(imports.map((entry) => entry.file)).size;
  const replaceableImports = imports.filter((entry) => entry.action === "replace").length;
  const report = {
    root: absoluteRoot,
    scannedFiles: files.length,
    summary: {
      filesWithShadcnImports,
      importsFound: imports.length,
      replaceableImports,
      manualImports: imports.length - replaceableImports,
      manualComponents: manualComponents.length,
      styleWarnings: styleWarnings.length,
      unresolvedImports: unresolvedImports.length,
      filesWritten: 0,
    },
    imports,
    manualComponents,
    unresolvedImports,
    styleWarnings,
  };

  return { report, editsByFile };
}

export async function migrateProject(root, { write = false } = {}) {
  const { report, editsByFile } = await analyzeProject(root);
  let filesWritten = 0;

  if (write) {
    for (const [absoluteFile, edits] of editsByFile) {
      const source = await readFile(absoluteFile, "utf8");
      const ordered = [...edits].sort((left, right) => right.start - left.start);
      let next = source;
      for (const edit of ordered) {
        next = `${next.slice(0, edit.start)}${edit.replacement}${next.slice(edit.start + edit.length)}`;
      }
      if (next !== source) {
        await writeFile(absoluteFile, next);
        filesWritten += 1;
      }
    }
  }

  report.summary.filesWritten = filesWritten;
  report.written = write;
  return report;
}

export function formatReport(report) {
  const lines = [
    "uiora migrate-from-shadcn",
    `Root: ${report.root}`,
    `Scanned ${report.scannedFiles} files; ${report.summary.filesWithShadcnImports} contain shadcn/ui imports.`,
    "",
  ];

  const replaceable = report.imports.filter((entry) => entry.action === "replace");
  lines.push(`Replaceable imports (${replaceable.length})`);
  if (replaceable.length === 0) lines.push("  None.");
  for (const entry of replaceable) {
    lines.push(`  ${entry.file}:${entry.line}  ${entry.specifier} -> ${entry.replacement}`);
    if (entry.note) lines.push(`    note: ${entry.note}`);
  }

  lines.push("", `Manual imports (${report.summary.manualImports})`);
  const manual = report.imports.filter((entry) => entry.action === "manual");
  if (manual.length === 0) lines.push("  None.");
  for (const entry of manual) {
    lines.push(`  ${entry.file}:${entry.line}  ${entry.specifier}`);
    for (const reason of entry.reasons) lines.push(`    ! ${reason}`);
  }

  if (report.unresolvedImports.length > 0) {
    lines.push("", `Unresolved components (${report.unresolvedImports.length})`);
    for (const entry of report.unresolvedImports) {
      lines.push(`  ${entry.file}:${entry.line}  ${entry.specifier}`);
    }
  }

  lines.push("", `Style warnings (${report.styleWarnings.length})`);
  if (report.styleWarnings.length === 0) lines.push("  None.");
  for (const warning of report.styleWarnings) {
    const detail = warning.classes.length > 0 ? ` [${warning.classes.join(" ")}]` : "";
    lines.push(`  ${warning.file}:${warning.line}  ${warning.kind}${detail}`);
    lines.push(`    ! ${warning.message}`);
    for (const suggestion of warning.suggestions) lines.push(`      ${suggestion}`);
  }

  lines.push("");
  if (report.written) {
    lines.push(`Wrote ${report.summary.filesWritten} file(s). Props and styles were not changed.`);
  } else {
    lines.push("Dry run: no files changed. Re-run with --write to apply safe import replacements.");
  }

  return lines.join("\n");
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(usage());
    return;
  }
  const report = await migrateProject(options.projectDir, { write: options.write });
  if (options.json) console.log(JSON.stringify(report, null, 2));
  else console.log(formatReport(report));
}

const isMain =
  process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  main().catch((error) => {
    console.error(`migrate-from-shadcn: ${error.message}`);
    process.exitCode = 1;
  });
}
