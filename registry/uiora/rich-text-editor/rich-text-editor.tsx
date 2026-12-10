"use client";

import { forwardRef, useCallback, useEffect, useEffectEvent, useId, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, FocusEvent as ReactFocusEvent, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bold,
  Check,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  Strikethrough,
} from "lucide-react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./rich-text-editor.module.css";

/** What an edit produced: clean HTML, its Markdown twin, plain text, and whether anything is left. */
export interface RichTextValue {
  html: string;
  markdown: string;
  text: string;
  empty: boolean;
}

export interface RichTextHistory {
  canUndo: boolean;
  canRedo: boolean;
}

export interface RichTextEditorHandle {
  focus: () => void;
  getHTML: () => string;
  getMarkdown: () => string;
  getText: () => string;
  setHTML: (html: string) => void;
  setMarkdown: (markdown: string) => void;
  clear: () => void;
  undo: () => void;
  redo: () => void;
  element: HTMLDivElement | null;
}

export interface RichTextEditorProps {
  /** Controlled HTML. The surface only rewrites itself when this differs from what the editor last emitted. */
  value?: string;
  /** Initial HTML when uncontrolled. */
  defaultValue?: string;
  /** Initial content as Markdown, used when no HTML value is given. */
  defaultMarkdown?: string;
  /** Called after each edit with the clean HTML, Markdown, and text. */
  onChange?: (value: RichTextValue) => void;
  /** Reports whether the editor's own history can step back or forward. */
  onHistoryChange?: (state: RichTextHistory) => void;
  /** Shown while the editor is empty. */
  placeholder?: string;
  /** Hint on the empty line that holds the caret. */
  blockHint?: string;
  readOnly?: boolean;
  autoFocus?: boolean;
  "aria-label"?: string;
  className?: string;
  style?: CSSProperties;
}

type BlockId = "paragraph" | "h1" | "h2" | "h3" | "ul" | "ol" | "quote" | "code" | "rule";
type ToolbarFace = "marks" | "link";

interface ToolbarState {
  face: ToolbarFace;
  top: number;
  left: number;
  below: boolean;
}

interface SlashState {
  top: number;
  left: number;
  query: string;
  index: number;
  above: boolean;
}

interface Point {
  node: Node;
  offset: number;
}

const BLOCK_TAGS = new Set(["P", "H1", "H2", "H3", "UL", "OL", "BLOCKQUOTE", "PRE", "HR"]);
/** List items are structural but never the block a caret edits, so they stay out of BLOCK_TAGS. */
const ALLOWED_TAGS = new Set([...BLOCK_TAGS, "LI"]);
const MARK_TAGS = new Set(["STRONG", "EM", "S", "CODE", "A", "BR"]);
const SAFE_HREF = /^(https?:|mailto:|tel:|\/|#)/i;
const MAX_HISTORY = 300;
const MERGE_WINDOW = 800;

const BLOCK_ITEMS: { id: BlockId; label: string; hint: string; icon: typeof Pilcrow }[] = [
  { id: "paragraph", label: "Paragraph", hint: "P", icon: Pilcrow },
  { id: "h1", label: "Heading 1", hint: "#", icon: Heading1 },
  { id: "h2", label: "Heading 2", hint: "##", icon: Heading2 },
  { id: "h3", label: "Heading 3", hint: "###", icon: Heading3 },
  { id: "ul", label: "Bulleted list", hint: "-", icon: List },
  { id: "ol", label: "Numbered list", hint: "1.", icon: ListOrdered },
  { id: "quote", label: "Quote", hint: ">", icon: Quote },
  { id: "code", label: "Code block", hint: "```", icon: Code },
  { id: "rule", label: "Divider", hint: "---", icon: Minus },
];

const SHORTCUTS: { pattern: RegExp; id: BlockId }[] = [
  { pattern: /^#\s$/, id: "h1" },
  { pattern: /^##\s$/, id: "h2" },
  { pattern: /^###\s$/, id: "h3" },
  { pattern: /^[-*+]\s$/, id: "ul" },
  { pattern: /^\d+[.)]\s$/, id: "ol" },
  { pattern: /^>\s$/, id: "quote" },
  { pattern: /^```$/, id: "code" },
  { pattern: /^(---|\*\*\*|___)$/, id: "rule" },
];

/** Bare input gets a scheme; an email becomes a mailto link. */
export function normalizeUrl(input: string): string {
  const value = input.trim();
  if (!value) return "";
  if (/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(value)) return `mailto:${value}`;
  if (SAFE_HREF.test(value)) return value;
  return `https://${value}`;
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Keeps the tags the editor understands, drops every other attribute, and turns common aliases into marks. */
export function sanitizeHtml(html: string): string {
  if (typeof document === "undefined" || !html) return "";
  const template = document.createElement("template");
  template.innerHTML = html;
  const queued: ChildNode[] = Array.from(template.content.childNodes);
  while (queued.length) {
    const node = queued.shift();
    if (!node) continue;
    if (node.nodeType === Node.TEXT_NODE) continue;
    if (!(node instanceof HTMLElement)) {
      node.remove();
      continue;
    }
    const tag = node.tagName;
    if (tag === "BR") continue;
    const alias = tag === "B" ? "strong" : tag === "I" ? "em" : tag === "DEL" || tag === "STRIKE" ? "s" : tag === "DIV" || tag === "SECTION" ? "p" : null;
    if (alias) {
      const next = document.createElement(alias);
      next.append(...Array.from(node.childNodes));
      node.replaceWith(next);
      queued.push(next);
      continue;
    }
    if (tag === "A") {
      const href = node.getAttribute("href") ?? "";
      if (!SAFE_HREF.test(href)) {
        node.replaceWith(...Array.from(node.childNodes));
        queued.push(...Array.from(node.childNodes));
        continue;
      }
      for (const attribute of Array.from(node.attributes)) {
        if (attribute.name !== "href") node.removeAttribute(attribute.name);
      }
      node.setAttribute("href", href);
      queued.push(...Array.from(node.childNodes));
      continue;
    }
    if (!ALLOWED_TAGS.has(tag) && !MARK_TAGS.has(tag)) {
      node.replaceWith(...Array.from(node.childNodes));
      queued.push(...Array.from(node.childNodes));
      continue;
    }
    for (const attribute of Array.from(node.attributes)) node.removeAttribute(attribute.name);
    if (tag === "P" && !(node.textContent ?? "").trim() && !node.querySelector("br")) {
      node.remove();
      continue;
    }
    queued.push(...Array.from(node.childNodes));
  }
  return template.content.childNodes.length ? template.innerHTML : "";
}

function inlineMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
  if (!(node instanceof HTMLElement)) return "";
  const inner = Array.from(node.childNodes).map(inlineMarkdown).join("");
  switch (node.tagName) {
    case "STRONG":
      return `**${inner.trim()}**`;
    case "EM":
      return `*${inner.trim()}*`;
    case "S":
      return `~~${inner.trim()}~~`;
    case "CODE":
      return `\`${inner}\``;
    case "A":
      return `[${inner}](${node.getAttribute("href") ?? ""})`;
    case "BR":
      return "\n";
    default:
      return inner;
  }
}

function blockMarkdown(node: HTMLElement, depth = 0): string {
  const indent = "  ".repeat(depth);
  switch (node.tagName) {
    case "H1":
      return `# ${inlineMarkdown(node).trim()}`;
    case "H2":
      return `## ${inlineMarkdown(node).trim()}`;
    case "H3":
      return `### ${inlineMarkdown(node).trim()}`;
    case "HR":
      return "---";
    case "PRE":
      return `\`\`\`\n${(node.textContent ?? "").replace(/\n$/, "")}\n\`\`\``;
    case "BLOCKQUOTE":
      return Array.from(node.children)
        .map((child) => `> ${blockMarkdown(child as HTMLElement, depth)}`)
        .join("\n");
    case "UL":
    case "OL":
      return Array.from(node.children)
        .map((item, index) => {
          const marker = node.tagName === "OL" ? `${index + 1}. ` : "- ";
          const nested = Array.from(item.children).filter(
            (child) => child.tagName === "UL" || child.tagName === "OL",
          ) as HTMLElement[];
          const text = Array.from(item.childNodes)
            .filter((child) => !nested.includes(child as HTMLElement))
            .map(inlineMarkdown)
            .join("")
            .trim();
          const tails = nested.map((child) => `\n${blockMarkdown(child, depth + 1)}`).join("");
          return `${indent}${marker}${text}${tails}`;
        })
        .join("\n");
    default:
      return `${indent}${inlineMarkdown(node).trim()}`;
  }
}

function markdownOf(input: string | HTMLElement): string {
  if (typeof input !== "string") {
    return Array.from(input.childNodes)
      .filter((node): node is HTMLElement => node instanceof HTMLElement && node.tagName !== "BR")
      .map((node) => blockMarkdown(node))
      .filter(Boolean)
      .join("\n\n");
  }
  if (typeof document === "undefined" || !input) return "";
  const template = document.createElement("template");
  template.innerHTML = input;
  return Array.from(template.content.childNodes)
    .filter((node): node is HTMLElement => node instanceof HTMLElement && node.tagName !== "BR")
    .map((node) => blockMarkdown(node))
    .filter(Boolean)
    .join("\n\n");
}

export function htmlToMarkdown(input: string | HTMLElement): string {
  return markdownOf(input);
}

function inlineMarkdownToHtml(text: string): string {
  let out = escapeHtml(text);
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/~~([^~]+)~~/g, "<s>$1</s>");
  out = out.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_match, label: string, href: string) => `<a href="${normalizeUrl(href)}">${label}</a>`);
  return out;
}

/** Markdown to the editor's own HTML: headings, lists, quotes, fenced code, rules, and the inline marks. */
export function markdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  let list: { tag: "ul" | "ol"; items: string[] } | null = null;
  let quote: string[] = [];
  let code: string[] | null = null;
  const flushList = () => {
    if (!list) return;
    out.push(`<${list.tag}>${list.items.map((item) => `<li>${item}</li>`).join("")}</${list.tag}>`);
    list = null;
  };
  const flushQuote = () => {
    if (!quote.length) return;
    out.push(`<blockquote><p>${quote.join("<br>")}</p></blockquote>`);
    quote = [];
  };
  for (const line of lines) {
    if (code) {
      if (/^\s*```/.test(line)) {
        out.push(`<pre>${escapeHtml(code.join("\n"))}</pre>`);
        code = null;
      } else {
        code.push(line);
      }
      continue;
    }
    if (/^\s*```/.test(line)) {
      flushList();
      flushQuote();
      code = [];
      continue;
    }
    if (!line.trim()) {
      flushList();
      flushQuote();
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      flushList();
      flushQuote();
      const level = Math.min(heading[1].length, 3);
      out.push(`<h${level}>${inlineMarkdownToHtml(heading[2])}</h${level}>`);
      continue;
    }
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      flushList();
      flushQuote();
      out.push("<hr>");
      continue;
    }
    const quoted = /^>\s?(.*)$/.exec(line);
    if (quoted) {
      flushList();
      quote.push(inlineMarkdownToHtml(quoted[1]));
      continue;
    }
    const bullet = /^\s*[-*+]\s+(.*)$/.exec(line);
    const ordered = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (bullet || ordered) {
      flushQuote();
      const tag = bullet ? "ul" : "ol";
      if (!list || list.tag !== tag) {
        flushList();
        list = { tag, items: [] };
      }
      list.items.push(inlineMarkdownToHtml((bullet ?? ordered)?.[1] ?? ""));
      continue;
    }
    flushList();
    flushQuote();
    out.push(`<p>${inlineMarkdownToHtml(line)}</p>`);
  }
  flushList();
  flushQuote();
  if (code) out.push(`<pre>${escapeHtml(code.join("\n"))}</pre>`);
  return out.join("");
}

/** Plain text with one line per block, which is what a form submits and a reader hears. */
function plainTextOf(node: HTMLElement): string {
  const lines: string[] = [];
  for (const child of Array.from(node.childNodes)) {
    if (!(child instanceof HTMLElement) || child.tagName === "BR") {
      const text = child.textContent?.trim();
      if (text) lines.push(text);
      continue;
    }
    if (child.tagName === "HR") continue;
    if (child.tagName === "UL" || child.tagName === "OL") {
      for (const item of Array.from(child.children)) lines.push((item.textContent ?? "").trim());
      continue;
    }
    const text = (child.textContent ?? "").trim();
    if (text) lines.push(text);
  }
  return lines.join("\n");
}

export const RichTextEditor = forwardRef<RichTextEditorHandle, RichTextEditorProps>(
  function RichTextEditor(
    {
      value,
      defaultValue,
      defaultMarkdown,
      onChange,
      onHistoryChange,
      placeholder = "Start typing",
      blockHint = "Type / to open the insert menu",
      readOnly = false,
      autoFocus = false,
      "aria-label": ariaLabel = "Editor",
      className,
      style,
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const listId = useId();
    const rootRef = useRef<HTMLDivElement>(null);
    const surfaceRef = useRef<HTMLDivElement>(null);
    const toolbarRef = useRef<HTMLDivElement>(null);
    const linkInputRef = useRef<HTMLInputElement>(null);
    const savedRange = useRef<Range | null>(null);
    const lastEmitted = useRef("");
    const history = useRef<string[]>([""]);
    const cursor = useRef(0);
    const lastPush = useRef(0);
    const silent = useRef(false);
    const slashBlock = useRef<HTMLElement | null>(null);
    const slashAnchor = useRef(0);
    const hintBlock = useRef<HTMLElement | null>(null);
    const marksFace = useRef<HTMLDivElement>(null);
    const linkFace = useRef<HTMLDivElement>(null);
    const announceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const [empty, setEmpty] = useState(true);
    const [marks, setMarks] = useState({ bold: false, italic: false, strike: false, code: false, link: null as string | null, block: "p" });
    const [toolbar, setToolbar] = useState<ToolbarState | null>(null);
    const [linkValue, setLinkValue] = useState("");
    const [slash, setSlash] = useState<SlashState | null>(null);
    const [faceSize, setFaceSize] = useState({ width: 0, height: 0 });
    const [announcement, setAnnouncement] = useState("");

    const announce = useCallback((message: string) => {
      setAnnouncement("");
      if (announceTimer.current) clearTimeout(announceTimer.current);
      announceTimer.current = setTimeout(() => setAnnouncement(message), 30);
    }, []);

    useEffect(() => () => { if (announceTimer.current) clearTimeout(announceTimer.current); }, []);

    /* ------------------------------------------------------------------ */
    /* DOM helpers                                                         */
    /* ------------------------------------------------------------------ */

    function ancestorOf(node: Node | null, tag: string): HTMLElement | null {
      const root = surfaceRef.current;
      let current: Node | null = node;
      while (current && current !== root) {
        if (current instanceof HTMLElement && current.tagName === tag) return current;
        current = current.parentNode;
      }
      return null;
    }

    function blockOf(node: Node | null): HTMLElement | null {
      const root = surfaceRef.current;
      let current: Node | null = node;
      while (current && current !== root) {
        if (current instanceof HTMLElement && BLOCK_TAGS.has(current.tagName)) return current;
        current = current.parentNode;
      }
      return null;
    }

    function offsetIn(block: HTMLElement, range?: Range): number {
      const selection = window.getSelection();
      const active = range ?? (selection?.rangeCount ? selection.getRangeAt(0) : null);
      if (!active) return 0;
      const measure = document.createRange();
      measure.selectNodeContents(block);
      measure.setEnd(active.endContainer, active.endOffset);
      return measure.toString().length;
    }

    function pointAt(block: HTMLElement, offset: number): Point {
      let remaining = offset;
      const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        const length = node.textContent?.length ?? 0;
        if (remaining <= length) return { node, offset: remaining };
        remaining -= length;
        node = walker.nextNode();
      }
      return { node: block, offset: block.childNodes.length };
    }

    function selectPoints(from: Point, to: Point) {
      const selection = window.getSelection();
      if (!selection) return;
      const range = document.createRange();
      range.setStart(from.node, from.offset);
      range.setEnd(to.node, to.offset);
      selection.removeAllRanges();
      selection.addRange(range);
    }

    function placeCaretAtEnd(element: HTMLElement) {
      const selection = window.getSelection();
      if (!selection) return;
      const range = document.createRange();
      range.selectNodeContents(element);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
    }

    function unwrap(node: HTMLElement) {
      const parent = node.parentNode;
      if (!parent) return;
      while (node.firstChild) parent.insertBefore(node.firstChild, node);
      node.remove();
    }

    function currentBlock(): HTMLElement | null {
      const selection = window.getSelection();
      return blockOf(selection?.anchorNode ?? null);
    }

    function deleteBack(count: number) {
      const block = currentBlock();
      if (!block) return;
      const end = offsetIn(block);
      selectPoints(pointAt(block, Math.max(0, end - count)), pointAt(block, end));
      document.execCommand("delete");
    }

    function formatBlock(tag: string) {
      document.execCommand("formatBlock", false, `<${tag}>`);
    }

    /** The block type a selection reads as: a quote or code block wins over the paragraph inside it. */
    function blockTagOf(node: Node | null) {
      const root = surfaceRef.current;
      let current: Node | null = node;
      let tag = "p";
      while (current && current !== root) {
        if (current instanceof HTMLElement) {
          const name = current.tagName;
          if (name === "BLOCKQUOTE" || name === "PRE") return name.toLowerCase();
          if (name === "LI") return current.parentElement?.tagName.toLowerCase() ?? "ul";
          if (name === "H1" || name === "H2" || name === "H3") return name.toLowerCase();
          if (name === "P") tag = "p";
        }
        current = current.parentNode;
      }
      return tag;
    }

    /** Turns a block back into a paragraph, taking its inline content with it. */
    function downgradeBlock(tag: string) {
      const target = ancestorOf(window.getSelection()?.anchorNode ?? null, tag.toUpperCase());
      if (!target) {
        formatBlock("p");
        return;
      }
      const paragraph = document.createElement("p");
      const take = (parent: Element) => {
        for (const child of Array.from(parent.childNodes)) {
          if (child instanceof HTMLElement && (child.tagName === "P" || child.tagName === "DIV" || child.tagName === "BLOCKQUOTE")) take(child);
          else paragraph.appendChild(child.cloneNode(true));
        }
      };
      take(target);
      target.replaceWith(paragraph);
      const selection = window.getSelection();
      if (!selection) return;
      const range = document.createRange();
      range.selectNodeContents(paragraph);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
    }

    function applyBlock(id: BlockId, options?: { toggle?: boolean }) {
      const tag = blockTagOf(window.getSelection()?.anchorNode ?? null);
      const toggle = options?.toggle ?? false;
      switch (id) {
        case "paragraph":
          formatBlock("p");
          break;
        case "h1":
        case "h2":
        case "h3":
          // Choosing the block type a block already has turns it back into a paragraph.
          if (toggle && tag === id) downgradeBlock(id);
          else formatBlock(id);
          break;
        // `formatBlock` needs the real tag name, so a quote becomes blockquote and a code block becomes pre.
        case "quote":
          if (toggle && tag === "blockquote") downgradeBlock("blockquote");
          else formatBlock("blockquote");
          break;
        case "code":
          if (toggle && tag === "pre") downgradeBlock("pre");
          else formatBlock("pre");
          break;
        case "ul":
          document.execCommand("insertUnorderedList");
          break;
        case "ol":
          document.execCommand("insertOrderedList");
          break;
        case "rule":
          document.execCommand("insertHorizontalRule");
          break;
      }
    }

    /* ------------------------------------------------------------------ */
    /* Value and history                                                   */
    /* ------------------------------------------------------------------ */

    const emit = useCallback(() => {
      const surface = surfaceRef.current;
      if (!surface) return;
      const html = sanitizeHtml(surface.innerHTML);
      const text = plainTextOf(surface);
      lastEmitted.current = html;
      setEmpty(!text.trim());
      onChange?.({ html, markdown: markdownOf(html), text, empty: !text.trim() });
    }, [onChange]);

    const pushHistory = useCallback((html: string) => {
      if (silent.current) return;
      const now = Date.now();
      if (now - lastPush.current < MERGE_WINDOW && cursor.current === history.current.length - 1) {
        history.current[cursor.current] = html;
      } else {
        const next = history.current.slice(0, cursor.current + 1);
        next.push(html);
        history.current = next.slice(-MAX_HISTORY);
        cursor.current = history.current.length - 1;
      }
      lastPush.current = now;
      onHistoryChange?.({ canUndo: cursor.current > 0, canRedo: cursor.current < history.current.length - 1 });
    }, [onHistoryChange]);

    const commit = useCallback(() => {
      const surface = surfaceRef.current;
      if (!surface) return;
      const html = sanitizeHtml(surface.innerHTML);
      emit();
      pushHistory(html);
    }, [emit, pushHistory]);

    const restore = useCallback((html: string) => {
      const surface = surfaceRef.current;
      if (!surface) return;
      silent.current = true;
      surface.innerHTML = html;
      placeCaretAtEnd(surface);
      silent.current = false;
      emit();
      onHistoryChange?.({ canUndo: cursor.current > 0, canRedo: cursor.current < history.current.length - 1 });
    }, [emit, onHistoryChange]);

    const undo = useCallback(() => {
      if (cursor.current <= 0) return;
      cursor.current -= 1;
      restore(history.current[cursor.current] ?? "");
      announce("Undone");
    }, [restore, announce]);

    const redo = useCallback(() => {
      if (cursor.current >= history.current.length - 1) return;
      cursor.current += 1;
      restore(history.current[cursor.current] ?? "");
      announce("Redone");
    }, [restore, announce]);

    const replaceContent = useCallback((html: string) => {
      const surface = surfaceRef.current;
      if (!surface) return;
      const clean = sanitizeHtml(html);
      surface.innerHTML = clean || "<p><br></p>";
      lastEmitted.current = clean;
      history.current = [clean];
      cursor.current = 0;
      lastPush.current = 0;
      setEmpty(!plainTextOf(surface).trim());
      emit();
      onHistoryChange?.({ canUndo: false, canRedo: false });
      placeCaretAtEnd(surface);
    }, [emit, onHistoryChange]);

    useImperativeHandle(ref, () => ({
      focus: () => surfaceRef.current?.focus({ preventScroll: true }),
      getHTML: () => sanitizeHtml(surfaceRef.current?.innerHTML ?? ""),
      getMarkdown: () => markdownOf(sanitizeHtml(surfaceRef.current?.innerHTML ?? "")),
      getText: () => (surfaceRef.current ? plainTextOf(surfaceRef.current) : ""),
      setHTML: (html: string) => replaceContent(html),
      setMarkdown: (markdown: string) => replaceContent(markdownToHtml(markdown)),
      clear: () => replaceContent(""),
      undo,
      redo,
      get element() {
        return surfaceRef.current;
      },
    }), [replaceContent, undo, redo]);

    /* ------------------------------------------------------------------ */
    /* Overlay geometry                                                    */
    /* ------------------------------------------------------------------ */

    function markHint(block: HTMLElement | null) {
      const previous = hintBlock.current;
      if (previous && previous !== block) previous.removeAttribute("data-hint");
      if (block && !block.hasAttribute("data-hint")) block.setAttribute("data-hint", "");
      hintBlock.current = block;
    }

    // The toolbar keeps the height of its current face, so the surface springs instead of jumping between the two.
    useLayoutEffect(() => {
      const face = toolbar?.face === "link" ? linkFace.current : marksFace.current;
      if (!face) return;
      const measure = () => setFaceSize({ width: face.offsetWidth, height: face.offsetHeight });
      measure();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(measure);
      observer.observe(face);
      return () => observer.disconnect();
    }, [toolbar?.face, toolbar]);

    function toolbarSpot(range: Range): { top: number; left: number; below: boolean } {
      const root = rootRef.current;
      if (!root) return { top: 0, left: 0, below: false };
      const rootRect = root.getBoundingClientRect();
      const rects = range.getClientRects();
      const first = rects.length ? rects[0] : range.getBoundingClientRect();
      const last = rects.length ? rects[rects.length - 1] : first;
      const center = (first.left + last.right) / 2 - rootRect.left;
      const margin = Math.min(132, rootRect.width / 2);
      const left = Math.max(margin, Math.min(rootRect.width - margin, center));
      const above = first.top - rootRect.top;
      const below = above < 46;
      return { top: below ? last.bottom - rootRect.top : above, left, below };
    }

    function readMarks() {
      const selection = window.getSelection();
      let bold = false;
      let italic = false;
      let strike = false;
      try {
        bold = document.queryCommandState("bold");
        italic = document.queryCommandState("italic");
        strike = document.queryCommandState("strikeThrough");
      } catch {
        /* A detached selection cannot answer, and the marks simply stay off. */
      }
      const anchor = ancestorOf(selection?.anchorNode ?? null, "A");
      return {
        bold,
        italic,
        strike,
        code: Boolean(ancestorOf(selection?.anchorNode ?? null, "CODE")),
        link: anchor?.getAttribute("href") ?? null,
        block: blockTagOf(selection?.anchorNode ?? null),
      };
    }

    const refreshOverlay = useEffectEvent(() => {
      const surface = surfaceRef.current;
      const root = rootRef.current;
      if (!surface || !root) return;
      // Focus inside the toolbar belongs to the editor's own overlays; the saved range still describes the text.
      if (toolbarRef.current?.contains(document.activeElement)) return;
      const selection = window.getSelection();
      if (!selection?.rangeCount || !surface.contains(selection.anchorNode)) {
        setToolbar(null);
        markHint(null);
        return;
      }
      const range = selection.getRangeAt(0);
      savedRange.current = range.cloneRange();
      setMarks(readMarks());
      const block = blockOf(range.startContainer);
      const lineEmpty = block ? !(block.textContent ?? "").trim() && block.tagName !== "HR" : false;
      markHint(lineEmpty && document.activeElement === surface ? block : null);
      if (readOnly || range.collapsed || !range.toString().trim()) {
        setToolbar((current) => (current?.face === "link" ? current : null));
        return;
      }
      const spot = toolbarSpot(range);
      setToolbar((current) => ({ face: current?.face ?? "marks", ...spot }));
    });

    /* ------------------------------------------------------------------ */
    /* Slash menu                                                          */
    /* ------------------------------------------------------------------ */

    function openSlash() {
      const selection = window.getSelection();
      const surface = surfaceRef.current;
      const root = rootRef.current;
      const block = currentBlock();
      if (!selection?.rangeCount || !surface || !root || !block) return;
      const range = selection.getRangeAt(0);
      const offset = offsetIn(block, range);
      const text = block.textContent ?? "";
      const before = text.slice(0, offset - 1);
      if (before && !/\s$/.test(before)) return;
      const rootRect = root.getBoundingClientRect();
      const rect = range.getBoundingClientRect();
      const left = Math.max(8, Math.min(rootRect.width - 240, rect.left - rootRect.left));
      const spaceBelow = window.innerHeight - rect.bottom;
      const below = spaceBelow > 300;
      slashBlock.current = block;
      slashAnchor.current = offset - 1;
      setSlash({ top: below ? rect.bottom - rootRect.top + 6 : rect.top - rootRect.top - 274, left, query: "", index: 0, above: !below });
    }

    function closeSlash() {
      slashBlock.current = null;
      setSlash(null);
    }

    function chooseBlock(id: BlockId) {
      const surface = surfaceRef.current;
      const block = slashBlock.current;
      if (surface) surface.focus({ preventScroll: true });
      // The slash and whatever was typed after it are scaffolding: take them out before the block changes.
      if (block) {
        const caret = offsetIn(block);
        const start = slashAnchor.current;
        if (caret > start) {
          selectPoints(pointAt(block, start), pointAt(block, caret));
          document.execCommand("delete");
        }
      }
      closeSlash();
      applyBlock(id);
      commit();
      refreshOverlay();
      announce(`Inserted ${BLOCK_ITEMS.find((item) => item.id === id)?.label ?? "block"}`);
    }

    function syncSlash() {
      const state = slashBlock.current;
      if (!state) return;
      const selection = window.getSelection();
      const block = blockOf(selection?.anchorNode ?? null);
      if (!block || block !== state) {
        closeSlash();
        return;
      }
      const caret = offsetIn(block);
      const text = block.textContent ?? "";
      const start = slashAnchor.current;
      if (caret <= start || text[start] !== "/" || /\s/.test(text.slice(start + 1, caret))) {
        closeSlash();
        return;
      }
      const query = text.slice(start + 1, caret);
      setSlash((current) => (current ? { ...current, query, index: 0 } : current));
    }

    /* ------------------------------------------------------------------ */
    /* Editing commands                                                    */
    /* ------------------------------------------------------------------ */

    function run(command: string, value?: string) {
      const surface = surfaceRef.current;
      if (!surface) return;
      surface.focus({ preventScroll: true });
      document.execCommand(command, false, value);
      commit();
      refreshOverlay();
    }

    function toggleCode() {
      const selection = window.getSelection();
      const surface = surfaceRef.current;
      if (!selection?.rangeCount || !surface) return;
      const range = selection.getRangeAt(0);
      const existing = ancestorOf(range.commonAncestorContainer, "CODE");
      if (existing) {
        unwrap(existing);
        announce("Code removed");
      } else if (!range.collapsed) {
        const code = document.createElement("code");
        try {
          range.surroundContents(code);
        } catch {
          code.append(range.extractContents());
          range.insertNode(code);
        }
        const next = document.createRange();
        next.selectNodeContents(code);
        selection.removeAllRanges();
        selection.addRange(next);
        announce("Set as code");
      }
      surface.focus({ preventScroll: true });
      commit();
      refreshOverlay();
    }

    function openLink() {
      const selection = window.getSelection();
      if (!selection?.rangeCount) return;
      const range = selection.getRangeAt(0);
      savedRange.current = range.cloneRange();
      const anchor = ancestorOf(range.commonAncestorContainer, "A");
      const spot = toolbarSpot(range);
      setLinkValue(anchor?.getAttribute("href") ?? "");
      setToolbar({ face: "link", ...spot });
      requestAnimationFrame(() => linkInputRef.current?.focus());
    }

    function applyLink(href: string) {
      const surface = surfaceRef.current;
      if (!surface) return;
      const range = savedRange.current;
      const selection = window.getSelection();
      if (range && selection) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
      surface.focus({ preventScroll: true });
      const normalized = normalizeUrl(href);
      const anchor = ancestorOf(window.getSelection()?.anchorNode ?? null, "A");
      if (!normalized) {
        if (anchor) unwrap(anchor);
        announce("Link removed");
      } else if (anchor) {
        anchor.setAttribute("href", normalized);
        announce("Link updated");
      } else {
        document.execCommand("createLink", false, normalized);
        announce("Link inserted");
      }
      setToolbar(null);
      commit();
      refreshOverlay();
    }

    function toggleMark(kind: "bold" | "italic" | "strike") {
      const command = kind === "strike" ? "strikeThrough" : kind;
      run(command);
      announce(kind === "bold" ? "Bold toggled" : kind === "italic" ? "Italic toggled" : "Strikethrough toggled");
    }

    /* ------------------------------------------------------------------ */
    /* Native input events                                                 */
    /* ------------------------------------------------------------------ */

    function handleShortcut() {
      const selection = window.getSelection();
      const block = currentBlock();
      if (!selection?.rangeCount || !block || block.tagName === "PRE") return;
      const offset = offsetIn(block);
      const text = (block.textContent ?? "").slice(0, offset);
      const rule = SHORTCUTS.find((item) => item.pattern.test(text));
      if (!rule) return;
      deleteBack(text.length);
      applyBlock(rule.id, { toggle: true });
      commit();
    }

    function handleParagraph(event: InputEvent): boolean {
      const block = currentBlock();
      if (!block) return false;
      const emptyLine = !(block.textContent ?? "").trim();
      if ((block.tagName === "UL" || block.tagName === "OL") && emptyLine) {
        event.preventDefault();
        formatBlock("p");
        return true;
      }
      if (block.tagName === "BLOCKQUOTE" && emptyLine) {
        event.preventDefault();
        formatBlock("p");
        return true;
      }
      if (block.tagName === "PRE" && (block.textContent ?? "").endsWith("\n")) {
        event.preventDefault();
        const text = block.textContent ?? "";
        selectPoints(pointAt(block, text.length - 1), pointAt(block, text.length));
        document.execCommand("delete");
        formatBlock("p");
        return true;
      }
      return false;
    }

    function handleBackspace(event: InputEvent): boolean {
      const selection = window.getSelection();
      const block = currentBlock();
      if (!selection?.isCollapsed || !block) return false;
      if (!["H1", "H2", "H3", "BLOCKQUOTE", "PRE"].includes(block.tagName)) return false;
      if (offsetIn(block) !== 0) return false;
      event.preventDefault();
      formatBlock("p");
      return true;
    }

    const onBeforeInput = useEffectEvent((event: InputEvent) => {
      if (readOnly) return;
      if (event.inputType === "historyUndo") {
        event.preventDefault();
        undo();
        return;
      }
      if (event.inputType === "historyRedo") {
        event.preventDefault();
        redo();
        return;
      }
      if (event.isComposing) return;
      if (event.inputType === "insertParagraph" && handleParagraph(event)) return;
      if (event.inputType === "deleteContentBackward" && handleBackspace(event)) return;
    });

    const onInput = useEffectEvent((event: InputEvent) => {
      if (readOnly || event.isComposing) return;
      handleShortcut();
      if (!slashBlock.current && event.data === "/") openSlash();
      else if (slashBlock.current) syncSlash();
      commit();
      refreshOverlay();
    });

    const onPaste = useEffectEvent((event: ClipboardEvent) => {
      if (readOnly) return;
      const data = event.clipboardData;
      if (!data) return;
      const html = data.getData("text/html");
      const text = data.getData("text/plain");
      if (!html && !text) return;
      event.preventDefault();
      const clean = html ? sanitizeHtml(html) : markdownToHtml(text);
      document.execCommand("insertHTML", false, clean || escapeHtml(text));
      commit();
      refreshOverlay();
      announce("Content pasted");
    });

    const onSelectionChange = useEffectEvent(() => {
      const surface = surfaceRef.current;
      if (!surface) return;
      refreshOverlay();
    });

    useEffect(() => {
      const surface = surfaceRef.current;
      if (!surface) return;
      const before = (event: Event) => onBeforeInput(event as InputEvent);
      const input = (event: Event) => onInput(event as InputEvent);
      const paste = (event: Event) => onPaste(event as ClipboardEvent);
      surface.addEventListener("beforeinput", before);
      surface.addEventListener("input", input);
      surface.addEventListener("paste", paste);
      document.addEventListener("selectionchange", onSelectionChange);
      const reposition = () => { if (toolbar || slash) refreshOverlay(); };
      window.addEventListener("scroll", reposition, true);
      window.addEventListener("resize", reposition);
      return () => {
        surface.removeEventListener("beforeinput", before);
        surface.removeEventListener("input", input);
        surface.removeEventListener("paste", paste);
        document.removeEventListener("selectionchange", onSelectionChange);
        window.removeEventListener("scroll", reposition, true);
        window.removeEventListener("resize", reposition);
      };
    }, [toolbar, slash]);

    // The first content is written once by hand: a controlled value only takes over when it differs from what the editor emitted.
    useEffect(() => {
      const surface = surfaceRef.current;
      if (!surface) return;
      const initial = typeof value === "string"
        ? sanitizeHtml(value)
        : typeof defaultValue === "string"
          ? sanitizeHtml(defaultValue)
          : typeof defaultMarkdown === "string"
            ? sanitizeHtml(markdownToHtml(defaultMarkdown))
            : "";
      surface.innerHTML = initial || "<p><br></p>";
      lastEmitted.current = initial;
      history.current = [initial];
      cursor.current = 0;
      setEmpty(!plainTextOf(surface).trim());
      if (autoFocus) {
        surface.focus({ preventScroll: true });
        placeCaretAtEnd(surface);
      }
    }, []);

    useEffect(() => {
      const surface = surfaceRef.current;
      if (!surface || typeof value !== "string" || value === lastEmitted.current) return;
      const clean = sanitizeHtml(value);
      surface.innerHTML = clean || "<p><br></p>";
      lastEmitted.current = clean;
      history.current = [clean];
      cursor.current = 0;
      setEmpty(!plainTextOf(surface).trim());
    }, [value]);

    /* ------------------------------------------------------------------ */
    /* Keyboard                                                            */
    /* ------------------------------------------------------------------ */

    function focusToolbar() {
      const first = toolbarRef.current?.querySelector<HTMLButtonElement>("button");
      first?.focus();
    }

    function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
      if (readOnly) return;
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      if (mod && key === "u") {
        event.preventDefault();
        return;
      }
      if (event.altKey && event.key === "F10" && toolbar) {
        event.preventDefault();
        focusToolbar();
        return;
      }
      if (slash) {
        if (event.key === "ArrowDown") {
          event.preventDefault();
          setSlash((current) => current ? { ...current, index: Math.min(current.index + 1, BLOCK_ITEMS.length - 1) } : current);
          return;
        }
        if (event.key === "ArrowUp") {
          event.preventDefault();
          setSlash((current) => current ? { ...current, index: Math.max(current.index - 1, 0) } : current);
          return;
        }
        if (event.key === "Enter" || event.key === "Tab") {
          event.preventDefault();
          chooseBlock(BLOCK_ITEMS[slash.index]?.id ?? "paragraph");
          return;
        }
        if (event.key === "Escape") {
          event.preventDefault();
          closeSlash();
          return;
        }
        if (event.key === "Backspace" && !slash.query) {
          closeSlash();
        }
      }
      if (mod && key === "b") {
        event.preventDefault();
        toggleMark("bold");
        return;
      }
      if (mod && key === "i") {
        event.preventDefault();
        toggleMark("italic");
        return;
      }
      if (mod && event.shiftKey && key === "x") {
        event.preventDefault();
        toggleMark("strike");
        return;
      }
      if (mod && key === "e") {
        event.preventDefault();
        toggleCode();
        return;
      }
      if (mod && key === "k") {
        event.preventDefault();
        openLink();
        return;
      }
      const block = currentBlock();
      if (event.key === "Tab" && block) {
        if (block.tagName === "PRE") {
          event.preventDefault();
          document.execCommand("insertText", false, "  ");
          return;
        }
        if (block.tagName === "UL" || block.tagName === "OL" || ancestorOf(window.getSelection()?.anchorNode ?? null, "LI")) {
          event.preventDefault();
          document.execCommand(event.shiftKey ? "outdent" : "indent");
        }
      }
    }

    function onToolbarKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
      const buttons = Array.from(toolbarRef.current?.querySelectorAll<HTMLElement>("button") ?? []);
      if (!buttons.length) return;
      const index = buttons.indexOf(document.activeElement as HTMLElement);
      if (event.key === "Escape") {
        event.preventDefault();
        surfaceRef.current?.focus({ preventScroll: true });
        return;
      }
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        buttons[(index + 1) % buttons.length]?.focus();
        return;
      }
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        buttons[(index - 1 + buttons.length) % buttons.length]?.focus();
      }
    }

    function keepSelection(event: ReactPointerEvent<HTMLElement>) {
      event.preventDefault();
    }

    function onRootBlur(event: ReactFocusEvent<HTMLDivElement>) {
      const next = event.relatedTarget as Node | null;
      if (next && rootRef.current?.contains(next)) return;
      setToolbar(null);
      markHint(null);
      closeSlash();
    }

    const filteredSlash = slash
      ? BLOCK_ITEMS.filter((item) => !slash.query || `${item.label}${item.hint}`.toLowerCase().includes(slash.query.toLowerCase()))
      : [];
    const activeIndex = slash ? Math.min(slash.index, Math.max(filteredSlash.length - 1, 0)) : 0;
    const markFace = toolbar?.face === "marks";
    const spring = reduced ? { duration: 0 } : motionTokens.spring.morph;

    return (
      <div
        ref={rootRef}
        className={cx(styles.root, className)}
        style={style}
        data-readonly={readOnly || undefined}
        onBlur={onRootBlur}
      >
        <div
          ref={surfaceRef}
          className={styles.editor}
          role="textbox"
          aria-multiline="true"
          aria-label={ariaLabel}
          aria-readonly={readOnly || undefined}
          aria-controls={slash ? listId : undefined}
          aria-activedescendant={slash ? `${listId}-${activeIndex}` : undefined}
          tabIndex={readOnly ? -1 : 0}
          contentEditable={!readOnly}
          suppressContentEditableWarning
          spellCheck
          data-empty={empty ? "" : undefined}
          style={{ "--placeholder": JSON.stringify(placeholder), "--hint": JSON.stringify(blockHint) } as CSSProperties}
          onKeyDown={onKeyDown}
        />

        <AnimatePresence>
          {toolbar && !readOnly ? (
            <motion.div
              key="toolbar"
              className={styles.toolbar}
              data-below={toolbar.below || undefined}
              style={{ top: toolbar.top, left: toolbar.left }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? motionTokens.duration.instant : motionTokens.duration.fast }}
            >
              <motion.div
                ref={toolbarRef}
                className={styles.surface}
                role="toolbar"
                aria-label="Text formatting"
                initial={false}
                animate={{ width: faceSize.width, height: faceSize.height }}
                transition={reduced ? { duration: 0 } : motionTokens.spring.morph}
                onKeyDown={onToolbarKeyDown}
              >
                <div ref={marksFace} className={styles.face} inert={!markFace} aria-hidden={!markFace}>
                  <div className={styles.row}>
                    <div className={styles.blockTools}>
                      <button type="button" className={styles.tool} aria-label="Heading 1" aria-pressed={marks.block === "h1"} title="Heading 1" onPointerDown={keepSelection} onClick={() => applyBlock("h1", { toggle: true })}><Heading1 size={16} strokeWidth={1.9} aria-hidden="true" /></button>
                      <button type="button" className={styles.tool} aria-label="Heading 2" aria-pressed={marks.block === "h2"} title="Heading 2" onPointerDown={keepSelection} onClick={() => applyBlock("h2", { toggle: true })}><Heading2 size={16} strokeWidth={1.9} aria-hidden="true" /></button>
                      <button type="button" className={styles.tool} aria-label="Quote" aria-pressed={marks.block === "blockquote"} title="Quote" onPointerDown={keepSelection} onClick={() => applyBlock("quote", { toggle: true })}><Quote size={16} strokeWidth={1.9} aria-hidden="true" /></button>
                    </div>
                    <span className={styles.divider} aria-hidden="true" />
                    <button type="button" className={styles.tool} aria-label="Bold" aria-pressed={marks.bold} title="Bold (Ctrl+B)" onPointerDown={keepSelection} onClick={() => toggleMark("bold")}><Bold size={15} strokeWidth={2} aria-hidden="true" /></button>
                    <button type="button" className={styles.tool} aria-label="Italic" aria-pressed={marks.italic} title="Italic (Ctrl+I)" onPointerDown={keepSelection} onClick={() => toggleMark("italic")}><Italic size={15} strokeWidth={2} aria-hidden="true" /></button>
                    <button type="button" className={styles.tool} aria-label="Strikethrough" aria-pressed={marks.strike} title="Strikethrough (Ctrl+Shift+X)" onPointerDown={keepSelection} onClick={() => toggleMark("strike")}><Strikethrough size={15} strokeWidth={2} aria-hidden="true" /></button>
                    <button type="button" className={styles.tool} aria-label="Inline code" aria-pressed={marks.code} title="Inline code (Ctrl+E)" onPointerDown={keepSelection} onClick={toggleCode}><Code size={15} strokeWidth={2} aria-hidden="true" /></button>
                    <span className={styles.divider} aria-hidden="true" />
                    <button type="button" className={styles.tool} aria-label="Link" aria-pressed={Boolean(marks.link)} title="Link (Ctrl+K)" onPointerDown={keepSelection} onClick={openLink}><Link2 size={15} strokeWidth={2} aria-hidden="true" /></button>
                  </div>
                </div>
                <div ref={linkFace} className={styles.face} inert={markFace} aria-hidden={markFace}>
                  <div className={styles.linkRow}>
                    <input
                      ref={linkInputRef}
                      className={styles.linkInput}
                      value={linkValue}
                      placeholder="Paste or enter a link"
                      aria-label="Link URL"
                      onChange={(event) => setLinkValue(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          applyLink(linkValue);
                        }
                        if (event.key === "Escape") {
                          event.preventDefault();
                          setToolbar(null);
                          surfaceRef.current?.focus({ preventScroll: true });
                        }
                      }}
                    />
                    <button type="button" className={styles.apply} data-ready={linkValue.trim() ? "" : undefined} aria-label="Apply link" onPointerDown={keepSelection} onClick={() => applyLink(linkValue)}><Check size={16} strokeWidth={2} aria-hidden="true" /></button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <AnimatePresence>
          {slash && !readOnly ? (
            <motion.div
              key="slash"
              className={styles.slash}
              data-above={slash.above || undefined}
              style={{ top: slash.top, left: slash.left }}
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
              transition={reduced ? { duration: motionTokens.duration.fast } : spring}
            >
              <div className={styles.slashBody}>
                <div className={styles.slashList} role="listbox" id={listId} aria-label="Insert block">
                  {filteredSlash.length ? (
                    <>
                      <motion.span
                        className={styles.slashHighlight}
                        style={{ height: 34, top: 0 }}
                        initial={false}
                        animate={{ y: activeIndex * 34 }}
                        transition={reduced ? { duration: 0 } : motionTokens.spring.snappy}
                        aria-hidden="true"
                      />
                      {filteredSlash.map((item, index) => {
                        const Icon = item.icon;
                        return (
                          // biome-ignore lint/a11y/useKeyWithClickEvents: the listbox is driven by the editor through aria-activedescendant.
                          <div
                            key={item.id}
                            id={`${listId}-${index}`}
                            role="option"
                            aria-selected={index === activeIndex}
                            className={styles.slashOption}
                            onPointerDown={keepSelection}
                            onClick={() => chooseBlock(item.id)}
                          >
                            <span className={styles.slashIcon} aria-hidden="true"><Icon size={15} strokeWidth={1.9} /></span>
                            <span className={styles.slashLabel}>{item.label}</span>
                            <span className={styles.slashHint}>{item.hint}</span>
                          </div>
                        );
                      })}
                    </>
                  ) : (
                    <div className={styles.slashOption}>No matching blocks</div>
                  )}
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <span className={styles.srOnly} role="status">{announcement}</span>
      </div>
    );
  },
);
