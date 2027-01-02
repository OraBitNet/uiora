"use client";

import { motion, useReducedMotion } from "motion/react";
import {
  forwardRef,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowDown,
  ArrowUp,
  BriefcaseBusiness,
  Check,
  CircleAlert,
  CornerDownLeft,
  Redo2,
  RotateCcw,
  Scissors,
  Smile,
  Sparkles,
  SpellCheck2,
  Square,
  Undo2,
  WandSparkles,
} from "lucide-react";
import { isAbortError, readTextSource } from "../../lib/ai-stream";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./ai-inline-edit.module.css";

export interface EditorDocument {
  title: string;
  paragraphs: string[];
}

export interface EditRequest {
  text: string;
  instruction: string;
  actionId?: string;
  before: string;
  after: string;
  paragraphIndex: number;
}

export interface CompletionRequest {
  paragraph: string;
  before: string;
  after: string;
  paragraphIndex: number;
}

export interface QuickAction {
  id: string;
  label: string;
  instruction: string;
}

export interface InlineEditLabels {
  edit: string;
  prompt: string;
  stop: string;
  acceptAll: string;
  rejectAll: string;
  applied: string;
  retry: string;
  simulated: string;
}

export interface AiInlineEditProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onChange"> {
  defaultDocument?: EditorDocument;
  onRequestEdit?: (
    request: EditRequest,
    signal: AbortSignal,
  ) => AsyncIterable<string> | Promise<string>;
  onSuggest?: (
    request: CompletionRequest,
    signal: AbortSignal,
  ) => Promise<string | null>;
  actions?: QuickAction[];
  onChange?: (document: EditorDocument) => void;
  author?: { name: string; avatar?: ReactNode };
  labels?: Partial<InlineEditLabels>;
}

type Segment =
  | { type: "text"; text: string }
  | { type: "hunk"; oldText: string; newText: string };

interface ReviewSession {
  paragraph: HTMLElement;
  paragraphIndex: number;
  before: string;
  after: string;
  original: string;
  candidate: string;
  segments: Segment[];
  decisions: ("pending" | "accept" | "reject")[];
  pending: string;
  streaming: boolean;
  controller: AbortController;
}

type LayerState =
  | { mode: "prompt"; paragraphIndex: number; start: number; end: number; original: string; before: string; after: string }
  | { mode: "streaming"; paragraphIndex: number; original: string; label: string }
  | { mode: "review"; paragraphIndex: number; original: string; remaining: number; total: number }
  | { mode: "applied"; paragraphIndex: number; count: number }
  | { mode: "error"; paragraphIndex: number; message: string };

type PromptLayer = Extract<LayerState, { mode: "prompt" }>;

interface Anchor {
  x: number;
  y: number;
}

interface LayerPosition {
  left: number;
  top: number;
}

interface SelectionState extends Anchor {
  top: number;
  paragraphIndex: number;
  start: number;
  end: number;
  original: string;
  before: string;
  after: string;
}

interface GhostState {
  paragraph: HTMLElement;
  paragraphIndex: number;
  span: HTMLSpanElement;
  text: string;
}

const sampleDocument: EditorDocument = {
  title: "Workspace launch plan",
  paragraphs: [
    "We are currently planning to ship workspace search next week.",
    "Teams have been asking for faster access to recent files, and the current search can miss work saved outside a project.",
    "The rollout happens in three stages. Internal teams and 20 pilot customers get access on Monday. Every workspace follows on the 9th.",
    "Next week we will",
  ],
};

const defaultActions: QuickAction[] = [
  { id: "shorten", label: "Shorten", instruction: "Make this shorter without losing the main point." },
  { id: "clear", label: "Make clearer", instruction: "Rewrite this so it is clear on the first read." },
  { id: "friendly", label: "Friendlier tone", instruction: "Use a warm, direct tone." },
  { id: "formal", label: "More formal", instruction: "Use a concise and professional tone." },
  { id: "grammar", label: "Fix grammar", instruction: "Correct grammar and spelling." },
];

const actionIcons = {
  shorten: Scissors,
  clear: WandSparkles,
  friendly: Smile,
  formal: BriefcaseBusiness,
  grammar: SpellCheck2,
} as const;

function QuickActionIcon({ id }: { id: string }) {
  const Icon = actionIcons[id as keyof typeof actionIcons] ?? WandSparkles;
  return <Icon size={15} strokeWidth={1.75} aria-hidden="true" />;
}

function actionStatusLabel(action?: QuickAction, instruction?: string) {
  if (instruction?.trim()) return "Rewriting";
  switch (action?.id) {
    case "shorten":
      return "Shortening";
    case "clear":
      return "Clarifying";
    case "friendly":
      return "Warming the tone";
    case "formal":
      return "Making it formal";
    case "grammar":
      return "Fixing grammar";
    default:
      return "Rewriting";
  }
}

function countWords(paragraphs: string[]) {
  const compact = paragraphs.join(" ").trim();
  return compact ? compact.split(/\s+/).length : 0;
}

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        window.clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });
}

async function* scriptedEdit(
  request: EditRequest,
  signal: AbortSignal,
): AsyncGenerator<string> {
  let output = request.text
    .replace(/\bare currently planning to\b/gi, "will")
    .replace(/\bjust\b/gi, "")
    .replace(/\bvery\b/gi, "")
    .replace(/\bperhaps\b/gi, "probably")
    .replace(/\bin order to\b/gi, "to")
    .replace(/\s{2,}/g, " ")
    .trim();
  if (request.actionId === "shorten") {
    const sentence = output.split(/(?<=[.!?])\s+/)[0] ?? output;
    const words = sentence.split(/\s+/);
    output = words.length > 18 ? `${words.slice(0, 18).join(" ")}.` : sentence;
  } else if (request.actionId === "friendly") {
    output = output.replace(/^We are/, "We're").replace(/should be very careful to/, "should");
  } else if (request.actionId === "formal") {
    output = output.replace(/^We're/, "We are").replace(/can't/g, "cannot");
  } else if (request.actionId === "clear") {
    output = output.replace(/, and decide whether access can expand/, ". Then decide if access can expand");
  } else if (request.actionId === "grammar") {
    output = output.charAt(0).toUpperCase() + output.slice(1);
    if (!/[.!?]$/.test(output)) output += ".";
  }
  const words = output.split(/(\s+)/);
  for (let index = 0; index < words.length; index += 3) {
    await wait(55, signal);
    yield words.slice(index, index + 3).join("");
  }
}

async function scriptedCompletion(
  request: CompletionRequest,
  signal: AbortSignal,
) {
  if (!/^Next week we will\s*$/.test(request.paragraph.trim())) return null;
  await wait(320, signal);
  return "share a short walkthrough and collect questions from the pilot group.";
}

function wordTokens(text: string) {
  return text.match(/\s+|[\p{L}\p{N}_'-]+|[^\s]/gu) ?? [];
}

function diffSegments(original: string, candidate: string): Segment[] {
  const left = wordTokens(original);
  const right = wordTokens(candidate);
  if (left.length * right.length > 200_000) {
    return [{ type: "hunk", oldText: original, newText: candidate }];
  }
  const rows = left.length + 1;
  const columns = right.length + 1;
  const table = Array.from({ length: rows }, () => new Uint16Array(columns));

  for (let i = left.length - 1; i >= 0; i -= 1) {
    for (let j = right.length - 1; j >= 0; j -= 1) {
      table[i]![j] =
        left[i] === right[j]
          ? (table[i + 1]![j + 1] ?? 0) + 1
          : Math.max(table[i + 1]![j] ?? 0, table[i]![j + 1] ?? 0);
    }
  }

  const operations: { type: "equal" | "delete" | "insert"; text: string }[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    if (left[i] === right[j]) {
      operations.push({ type: "equal", text: left[i] ?? "" });
      i += 1;
      j += 1;
    } else if ((table[i + 1]![j] ?? 0) >= (table[i]![j + 1] ?? 0)) {
      operations.push({ type: "delete", text: left[i] ?? "" });
      i += 1;
    } else {
      operations.push({ type: "insert", text: right[j] ?? "" });
      j += 1;
    }
  }
  while (i < left.length) operations.push({ type: "delete", text: left[i++] ?? "" });
  while (j < right.length) operations.push({ type: "insert", text: right[j++] ?? "" });

  const segments: Segment[] = [];
  for (let index = 0; index < operations.length; ) {
    const operation = operations[index];
    if (operation?.type === "equal") {
      let text = "";
      while (operations[index]?.type === "equal") {
        text += operations[index]?.text ?? "";
        index += 1;
      }
      segments.push({ type: "text", text });
    } else {
      let oldText = "";
      let newText = "";
      while (operations[index] && operations[index]?.type !== "equal") {
        const current = operations[index];
        if (current?.type === "delete") oldText += current.text;
        else newText += current?.text ?? "";
        index += 1;
      }
      segments.push({ type: "hunk", oldText, newText });
    }
  }
  return segments;
}

function streamingSegments(original: string, candidate: string) {
  const originalTokens = wordTokens(original);
  const candidateTokens = wordTokens(candidate);
  const reached = Math.min(originalTokens.length, Math.max(candidateTokens.length, 1));
  const visibleOriginal = originalTokens.slice(0, reached).join("");
  return {
    segments: diffSegments(visibleOriginal, candidate),
    pending: original.slice(visibleOriginal.length),
  };
}

function truncate(value: string, length = 34) {
  const compact = value.replace(/\s+/g, " ").trim();
  return compact.length > length ? `${compact.slice(0, length)}…` : compact;
}

export const AiInlineEdit = forwardRef<HTMLDivElement, AiInlineEditProps>(
  function AiInlineEdit(
    {
      defaultDocument = sampleDocument,
      onRequestEdit,
      onSuggest,
      actions = defaultActions,
      onChange,
      author = { name: "Chloe Nguyen" },
      labels,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const reducedMotion = useReducedMotion();
    const baseId = useId();
    const rootRef = useRef<HTMLDivElement>(null);
    const editorRef = useRef<HTMLDivElement>(null);
    const promptInputRef = useRef<HTMLInputElement>(null);
    const reviewAcceptRef = useRef<HTMLButtonElement>(null);
    const layerRef = useRef<HTMLDivElement>(null);
    const documentRef = useRef<EditorDocument>({
      title: defaultDocument.title,
      paragraphs: [...defaultDocument.paragraphs],
    });
    const [viewDocument, setViewDocument] = useState(documentRef.current);
    const [documentVersion, setDocumentVersion] = useState(0);
    const [selection, setSelection] = useState<SelectionState | null>(null);
    const [wordCount, setWordCount] = useState(() => countWords(defaultDocument.paragraphs));
    const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
    const [history, setHistory] = useState({ undo: 0, redo: 0 });
    const [anchor, setAnchor] = useState<Anchor>({ x: 0, y: 0 });
    const [layerPosition, setLayerPosition] = useState<LayerPosition | null>(null);
    const [layer, setLayer] = useState<LayerState | null>(null);
    const [instruction, setInstruction] = useState("");
    const [actionIndex, setActionIndex] = useState(0);
    const [ghostHint, setGhostHint] = useState(false);
    const [announcement, setAnnouncement] = useState("");
    const reviewRef = useRef<ReviewSession | null>(null);
    const ghostRef = useRef<GhostState | null>(null);
    const controllerRef = useRef<AbortController | null>(null);
    const completionController = useRef<AbortController | null>(null);
    const saveTimer = useRef(0);
    const completionTimer = useRef(0);
    const finalizing = useRef(false);
    const undoRef = useRef<EditorDocument[]>([]);
    const redoRef = useRef<EditorDocument[]>([]);
    const lastEditRef = useRef<{
      prompt: PromptLayer;
      instruction: string;
      action?: QuickAction;
    } | null>(null);

    const copy: InlineEditLabels = {
      edit: "Ask AI",
      prompt: "Ask AI to edit the selection",
      stop: "Stop",
      acceptAll: "Accept all",
      rejectAll: "Reject all",
      applied: "Applied",
      retry: "Try again",
      simulated: "Sample edit shown. No rewrite service was called.",
      ...labels,
    };

    const promptRows = useMemo(() => {
      const typed = instruction.trim();
      if (typed) {
        return [
          { id: "custom", label: typed, detail: "Use this instruction" },
          ...actions.map((action) => ({
            id: action.id,
            label: action.label,
            detail: action.instruction,
          })),
        ];
      }
      return actions.map((action) => ({
        id: action.id,
        label: action.label,
        detail: action.instruction,
      }));
    }, [actions, instruction]);

    useEffect(
      () => () => {
        controllerRef.current?.abort();
        completionController.current?.abort();
        window.clearTimeout(saveTimer.current);
        window.clearTimeout(completionTimer.current);
      },
      [],
    );

    useEffect(() => {
      if (layer?.mode === "prompt") {
        requestAnimationFrame(() => promptInputRef.current?.focus());
      } else if (layer?.mode === "review") {
        requestAnimationFrame(() => {
          const first = editorRef.current?.querySelector<HTMLElement>(
            '[data-hunk-index="0"]',
          );
          if (first) first.focus();
          else reviewAcceptRef.current?.focus();
        });
      }
    }, [layer?.mode]);

    useLayoutEffect(() => {
      if (!layer) {
        setLayerPosition(null);
        return;
      }
      const node = layerRef.current;
      if (!node) return;

      const updatePosition = () => {
        const width = node.offsetWidth;
        const height = node.offsetHeight;
        const margin = 12;
        const gap = 10;
        const halfWidth = Math.min(width, window.innerWidth - margin * 2) / 2;
        const left = Math.min(
          Math.max(anchor.x, margin + halfWidth),
          Math.max(margin + halfWidth, window.innerWidth - margin - halfWidth),
        );
        const below = anchor.y + gap;
        const above = anchor.y - gap - height;
        const top =
          below + height <= window.innerHeight - margin
            ? below
            : above >= margin
              ? above
              : Math.max(margin, window.innerHeight - margin - height);
        setLayerPosition((current) =>
          current &&
          Math.abs(current.left - left) < 0.5 &&
          Math.abs(current.top - top) < 0.5
            ? current
            : { left, top },
        );
      };

      updatePosition();
      window.addEventListener("resize", updatePosition);
      const observer =
        typeof ResizeObserver === "undefined"
          ? null
          : new ResizeObserver(updatePosition);
      observer?.observe(node);
      return () => {
        window.removeEventListener("resize", updatePosition);
        observer?.disconnect();
      };
    }, [anchor.x, anchor.y, layer]);

    function persist(immediate = false) {
      window.clearTimeout(saveTimer.current);
      setSaveState("saving");
      const emit = () => {
        onChange?.({
          title: documentRef.current.title,
          paragraphs: [...documentRef.current.paragraphs],
        });
        setWordCount(countWords(documentRef.current.paragraphs));
        setSaveState("saved");
      };
      if (immediate) emit();
      else saveTimer.current = window.setTimeout(emit, 450);
    }

    function resetView(next: EditorDocument, focus?: { paragraph: number; offset: number }) {
      documentRef.current = {
        title: next.title,
        paragraphs: [...next.paragraphs],
      };
      setViewDocument({
        title: next.title,
        paragraphs: [...next.paragraphs],
      });
      setDocumentVersion((current) => current + 1);
      if (focus) {
        requestAnimationFrame(() => {
          const paragraph = editorRef.current?.querySelector<HTMLElement>(
            `[data-paragraph-index="${focus.paragraph}"]`,
          );
          if (!paragraph) return;
          paragraph.focus();
          setCaret(paragraph, Math.min(focus.offset, paragraph.textContent?.length ?? 0));
        });
      }
    }

    function syncHistory() {
      setHistory({
        undo: undoRef.current.length,
        redo: redoRef.current.length,
      });
    }

    function pushUndo() {
      undoRef.current.push({
        title: documentRef.current.title,
        paragraphs: [...documentRef.current.paragraphs],
      });
      redoRef.current = [];
      syncHistory();
    }

    function undoAI() {
      const previous = undoRef.current.pop();
      if (!previous) return;
      redoRef.current.push({
        title: documentRef.current.title,
        paragraphs: [...documentRef.current.paragraphs],
      });
      resetView(previous);
      persist(true);
      syncHistory();
      setLayer((current) => (current?.mode === "applied" ? null : current));
      setAnnouncement("Edit undone");
    }

    function redoAI() {
      const next = redoRef.current.pop();
      if (!next) return;
      undoRef.current.push({
        title: documentRef.current.title,
        paragraphs: [...documentRef.current.paragraphs],
      });
      resetView(next);
      persist(true);
      syncHistory();
      setAnnouncement("Edit redone");
    }

    function caretOffset(paragraph: HTMLElement) {
      const selectionNow = window.getSelection();
      if (!selectionNow?.rangeCount) return paragraph.textContent?.length ?? 0;
      const range = selectionNow.getRangeAt(0);
      if (!paragraph.contains(range.startContainer)) return paragraph.textContent?.length ?? 0;
      const prefix = document.createRange();
      prefix.selectNodeContents(paragraph);
      prefix.setEnd(range.startContainer, range.startOffset);
      return prefix.toString().length;
    }

    function setCaret(paragraph: HTMLElement, offset: number) {
      const node = paragraph.firstChild;
      const selectionNow = window.getSelection();
      if (!selectionNow) return;
      const range = document.createRange();
      if (node?.nodeType === Node.TEXT_NODE) {
        const length = node.textContent?.length ?? 0;
        range.setStart(node, Math.min(offset, length));
      } else {
        range.selectNodeContents(paragraph);
        range.collapse(false);
      }
      range.collapse(true);
      selectionNow.removeAllRanges();
      selectionNow.addRange(range);
    }

    function expandSelection(paragraph: HTMLElement, start: number, end: number) {
      const text = paragraph.textContent ?? "";
      let left = start;
      let right = end;
      while (left > 0 && /\S/.test(text[left - 1] ?? "")) left -= 1;
      while (right < text.length && /\S/.test(text[right] ?? "")) right += 1;
      return { start: left, end: right };
    }

    function readSelection(): SelectionState | null {
      const selectionNow = window.getSelection();
      if (!selectionNow?.rangeCount || selectionNow.isCollapsed) {
        setSelection(null);
        return null;
      }
      const range = selectionNow.getRangeAt(0);
      const element =
        range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
          ? (range.commonAncestorContainer as Element)
          : range.commonAncestorContainer.parentElement;
      const paragraph = element?.closest<HTMLElement>("[data-paragraph-index]");
      if (!paragraph || !editorRef.current?.contains(paragraph)) {
        setSelection(null);
        return null;
      }
      const paragraphIndex = Number(paragraph.dataset.paragraphIndex ?? 0);
      const prefix = document.createRange();
      prefix.selectNodeContents(paragraph);
      prefix.setEnd(range.startContainer, range.startOffset);
      const rawStart = prefix.toString().length;
      const rawEnd = rawStart + range.toString().length;
      const { start, end } = expandSelection(paragraph, rawStart, rawEnd);
      const paragraphText = paragraph.textContent ?? "";
      const bounds =
        typeof range.getBoundingClientRect === "function"
          ? range.getBoundingClientRect()
          : paragraph.getBoundingClientRect();
      const next: SelectionState = {
        x: bounds.left + bounds.width / 2,
        y: bounds.bottom,
        top: bounds.top,
        paragraphIndex,
        start,
        end,
        original: paragraphText.slice(start, end),
        before: paragraphText.slice(0, start),
        after: paragraphText.slice(end),
      };
      setSelection(next);
      return next;
    }

    function openPrompt(target?: SelectionState | null) {
      const chosen = target ?? selection ?? readSelection();
      if (!chosen) return;
      setAnchor({ x: chosen.x, y: chosen.y });
      setLayer({
        mode: "prompt",
        paragraphIndex: chosen.paragraphIndex,
        start: chosen.start,
        end: chosen.end,
        original: chosen.original,
        before: chosen.before,
        after: chosen.after,
      });
      setInstruction("");
      setActionIndex(0);
      setAnnouncement("Rewrite prompt opened");
    }

    function selectSentence(
      paragraph: HTMLElement,
      paragraphIndex: number,
      offset: number,
    ): SelectionState | null {
      const text = paragraph.textContent ?? "";
      let start = Math.min(Math.max(offset, 0), text.length);
      let end = start;
      while (start > 0 && !/[.!?]\s/.test(text.slice(start - 2, start))) start -= 1;
      while (end < text.length && !/[.!?]/.test(text[end - 1] ?? "")) end += 1;
      if (end < text.length) end += 1;
      start = start === 0 ? 0 : start + 1;
      const trimmedStart = text.slice(start, end).search(/\S/);
      if (trimmedStart < 0) return null;
      start += trimmedStart;
      const trimmedEnd = text.slice(start, end).trimEnd().length;
      end = start + trimmedEnd;

      const selectionNow = window.getSelection();
      if (!selectionNow) return null;
      selectionNow.removeAllRanges();
      const selectedRange = document.createRange();
      const textNode = paragraph.firstChild;
      if (textNode?.nodeType === Node.TEXT_NODE) {
        selectedRange.setStart(textNode, start);
        selectedRange.setEnd(textNode, end);
      } else {
        selectedRange.selectNodeContents(paragraph);
      }
      selectionNow.addRange(selectedRange);

      const paragraphBounds = paragraph.getBoundingClientRect();
      const rangeBounds =
        typeof selectedRange.getBoundingClientRect === "function"
          ? selectedRange.getBoundingClientRect()
          : paragraphBounds;
      const bounds = rangeBounds.width > 0 || rangeBounds.height > 0 ? rangeBounds : paragraphBounds;
      return {
        x: bounds.left + bounds.width / 2,
        y: bounds.bottom,
        top: bounds.top,
        paragraphIndex,
        start,
        end,
        original: text.slice(start, end),
        before: text.slice(0, start),
        after: text.slice(end),
      };
    }

    function openFromShortcut() {
      if (layer && layer.mode !== "applied") {
        closeLayer();
        return;
      }
      if (layer?.mode === "applied") setLayer(null);
      const selected = readSelection();
      if (selected) {
        openPrompt(selected);
        return;
      }
      const selectionNow = window.getSelection();
      if (!selectionNow?.rangeCount) return;
      const range = selectionNow.getRangeAt(0);
      const element =
        range.startContainer.nodeType === Node.ELEMENT_NODE
          ? (range.startContainer as Element)
          : range.startContainer.parentElement;
      const paragraph = element?.closest<HTMLElement>("[data-paragraph-index]");
      if (!paragraph || !editorRef.current?.contains(paragraph)) return;
      const paragraphIndex = Number(paragraph.dataset.paragraphIndex ?? 0);
      const chosen = selectSentence(paragraph, paragraphIndex, caretOffset(paragraph));
      if (!chosen) return;
      setSelection(chosen);
      openPrompt(chosen);
    }

    function closeLayer(restore = true) {
      controllerRef.current?.abort();
      controllerRef.current = null;
      const session = reviewRef.current;
      const focusParagraphIndex = session?.paragraphIndex ?? layer?.paragraphIndex;
      if (session && restore) {
        session.paragraph.textContent = documentRef.current.paragraphs[session.paragraphIndex] ?? "";
      }
      reviewRef.current = null;
      setLayer(null);
      setInstruction("");
      setActionIndex(0);
      if (focusParagraphIndex !== undefined) {
        requestAnimationFrame(() => {
          editorRef.current
            ?.querySelector<HTMLElement>(
              `[data-paragraph-index="${focusParagraphIndex}"]`,
            )
            ?.focus();
        });
      }
    }

    function segmentFinalText(session: ReviewSession) {
      let result = "";
      let hunkIndex = 0;
      for (const segment of session.segments) {
        if (segment.type === "text") result += segment.text;
        else {
          const decision = session.decisions[hunkIndex];
          result += decision === "accept" ? segment.newText : segment.oldText;
          hunkIndex += 1;
        }
      }
      return session.before + result + session.after;
    }

    function finalizeSession(session: ReviewSession) {
      if (finalizing.current) return;
      finalizing.current = true;
      const count = session.decisions.length;
      const finalParagraph = segmentFinalText(session);
      pushUndo();
      const nextParagraphs = [...documentRef.current.paragraphs];
      nextParagraphs[session.paragraphIndex] = finalParagraph;
      documentRef.current.paragraphs = nextParagraphs;
      resetView({ ...documentRef.current, paragraphs: nextParagraphs });
      persist(true);
      setLayer({ mode: "applied", paragraphIndex: session.paragraphIndex, count });
      setAnnouncement("Edit applied");
      reviewRef.current = null;
      controllerRef.current = null;
      finalizing.current = false;
    }

    function renderReview(session: ReviewSession) {
      const paragraph = session.paragraph;
      paragraph.textContent = "";
      const decide = (index: number, decision: "accept" | "reject") => {
        if (session.streaming) return;
        session.decisions[index] = decision;
        renderReview(session);
        const remaining = session.decisions.filter((item) => item === "pending").length;
        if (remaining === 0) {
          finalizeSession(session);
          return;
        }
        setLayer((current) =>
          current?.mode === "review" ? { ...current, remaining } : current,
        );
        requestAnimationFrame(() =>
          paragraph
            .querySelector<HTMLElement>("[data-hunk-index]")
            ?.focus(),
        );
      };
      const appendIcon = (button: HTMLButtonElement, pathData: string) => {
        const svg = window.document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("width", "14");
        svg.setAttribute("height", "14");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "currentColor");
        svg.setAttribute("stroke-width", "1.75");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");
        svg.setAttribute("aria-hidden", "true");
        const path = window.document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", pathData);
        svg.append(path);
        button.append(svg);
      };
      const appendHunkToolbar = (group: HTMLSpanElement, index: number) => {
        const toolbar = window.document.createElement("span");
        toolbar.className = styles.hunkToolbar;
        toolbar.contentEditable = "false";
        const accept = window.document.createElement("button");
        accept.type = "button";
        accept.className = styles.hunkButton;
        accept.tabIndex = -1;
        accept.setAttribute("aria-label", "Accept change");
        accept.title = "Accept change";
        appendIcon(accept, "M20 6 9 17l-5-5");
        accept.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          decide(index, "accept");
        });
        const reject = window.document.createElement("button");
        reject.type = "button";
        reject.className = styles.hunkButton;
        reject.tabIndex = -1;
        reject.setAttribute("aria-label", "Reject change");
        reject.title = "Reject change";
        appendIcon(reject, "M18 6 6 18M6 6l12 12");
        reject.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          decide(index, "reject");
        });
        toolbar.append(accept, reject);
        group.append(toolbar);
      };
      const appendHunk = (segment: Extract<Segment, { type: "hunk" }>, index: number) => {
        const decision = session.decisions[index] ?? "pending";
        if (decision !== "pending") {
          paragraph.append(
            document.createTextNode(
              decision === "accept" ? segment.newText : segment.oldText,
            ),
          );
          return;
        }
        const group = window.document.createElement("span");
        group.className = styles.diffHunk;
        group.contentEditable = "false";
        group.tabIndex = session.streaming ? -1 : 0;
        group.dataset.hunkIndex = String(index);
        group.setAttribute("role", "group");
        group.setAttribute(
          "aria-label",
          segment.oldText
            ? `Change ${truncate(segment.oldText)} to ${truncate(segment.newText || "nothing")}`
            : `Insert ${truncate(segment.newText)}`,
        );
        if (segment.oldText) {
          const deletion = window.document.createElement("del");
          deletion.textContent = segment.oldText;
          group.append(deletion);
        }
        if (segment.newText) {
          const insertion = window.document.createElement("ins");
          insertion.textContent = segment.newText;
          group.append(insertion);
        }
        if (!session.streaming) appendHunkToolbar(group, index);
        group.addEventListener("keydown", (event) => {
          if (session.streaming) return;
          if (event.key === "Enter") {
            event.preventDefault();
            event.stopPropagation();
            decide(index, "accept");
          } else if (event.key === "Backspace") {
            event.preventDefault();
            event.stopPropagation();
            decide(index, "reject");
          }
        });
        group.addEventListener("focus", () => {
          setAnnouncement(`${group.getAttribute("aria-label")}. Enter accepts, Backspace rejects.`);
        });
        paragraph.append(group);
      };

      let hunkIndex = 0;
      for (const segment of session.segments) {
        if (segment.type === "text") {
          paragraph.append(window.document.createTextNode(segment.text));
        } else {
          appendHunk(segment, hunkIndex);
          hunkIndex += 1;
        }
      }
      if (session.pending) {
        const pending = window.document.createElement("span");
        pending.className = styles.diffPending;
        pending.textContent = session.pending;
        paragraph.append(pending);
      }
    }

    async function requestEdit(
      action?: QuickAction,
      explicitInstruction?: string,
    ) {
      if (layer?.mode !== "prompt") return;
      const instructionValue = explicitInstruction ?? instruction.trim();
      lastEditRef.current = { prompt: layer, instruction: instructionValue, action };
      await runEdit(layer, instructionValue, action);
    }

    async function runEdit(
      promptLayer: PromptLayer,
      instructionValue: string,
      action?: QuickAction,
    ) {
      const request: EditRequest = {
        text: promptLayer.original,
        instruction: instructionValue || action?.instruction || "Improve this text.",
        actionId: instructionValue ? undefined : action?.id,
        before: promptLayer.before,
        after: promptLayer.after,
        paragraphIndex: promptLayer.paragraphIndex,
      };
      const paragraph = editorRef.current?.querySelector<HTMLElement>(
        `[data-paragraph-index="${promptLayer.paragraphIndex}"]`,
      );
      if (!paragraph) return;
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      const session: ReviewSession = {
        paragraph,
        paragraphIndex: promptLayer.paragraphIndex,
        before: promptLayer.before,
        after: promptLayer.after,
        original: promptLayer.original,
        candidate: "",
        segments: [],
        decisions: [],
        pending: "",
        streaming: true,
        controller,
      };
      reviewRef.current = session;
      setLayer({
        mode: "streaming",
        paragraphIndex: promptLayer.paragraphIndex,
        original: promptLayer.original,
        label: actionStatusLabel(action, instructionValue),
      });
      setInstruction("");
      setAnnouncement("Streaming edit");

      const redraw = (candidate: string) => {
        session.candidate = candidate;
        const next = streamingSegments(session.original, candidate);
        session.segments = next.segments;
        session.pending = next.pending;
        session.decisions = session.segments
          .filter((segment) => segment.type === "hunk")
          .map(() => "pending");
        renderReview(session);
      };

      try {
        const source = onRequestEdit
          ? onRequestEdit(request, controller.signal)
          : scriptedEdit(request, controller.signal);
        let candidate = "";
        for await (const chunk of readTextSource(source)) {
          if (controller.signal.aborted) return;
          candidate += chunk;
          redraw(candidate);
        }
        if (controller.signal.aborted) return;
        if (!candidate.trim()) {
          closeLayer(true);
          setAnnouncement("The edit returned no text");
          return;
        }
        session.streaming = false;
        session.pending = "";
        session.segments = diffSegments(session.original, candidate);
        session.decisions = session.segments
          .filter((segment) => segment.type === "hunk")
          .map(() => "pending");
        renderReview(session);
        const count = session.decisions.length;
        if (count === 0) {
          closeLayer(true);
          setAnnouncement("No changes were suggested");
          return;
        }
        setLayer({
          mode: "review",
          paragraphIndex: session.paragraphIndex,
          original: session.original,
          remaining: count,
          total: count,
        });
        setAnnouncement(
          onRequestEdit
            ? `${count} changes ready for review`
            : `${copy.simulated} ${count} changes ready for review.`,
        );
      } catch (reason) {
        if (isAbortError(reason) || controller.signal.aborted) return;
        paragraph.textContent = documentRef.current.paragraphs[session.paragraphIndex] ?? "";
        reviewRef.current = null;
        setLayer({
          mode: "error",
          paragraphIndex: session.paragraphIndex,
          message: reason instanceof Error ? reason.message : "The edit could not be created.",
        });
        setAnnouncement("The edit failed");
      }
    }

    function stopEdit() {
      const session = reviewRef.current;
      controllerRef.current?.abort();
      controllerRef.current = null;
      if (!session) {
        closeLayer();
        return;
      }
      if (!session.candidate.trim()) {
        closeLayer(true);
        return;
      }
      session.streaming = false;
      if (session.pending) {
        session.segments = [
          ...session.segments,
          { type: "text", text: session.pending },
        ];
        session.pending = "";
      }
      renderReview(session);
      const count = session.decisions.length;
      setLayer({
        mode: "review",
        paragraphIndex: session.paragraphIndex,
        original: session.original,
        remaining: count,
        total: count,
      });
      setAnnouncement("Edit stopped. Shown words are ready for review.");
    }

    function acceptAll() {
      const session = reviewRef.current;
      if (!session) return;
      session.decisions = session.decisions.map(() => "accept");
      finalizeSession(session);
    }

    function rejectAll() {
      closeLayer(true);
      setAnnouncement("Changes rejected");
    }

    function clearGhost() {
      completionController.current?.abort();
      window.clearTimeout(completionTimer.current);
      ghostRef.current?.span.remove();
      ghostRef.current = null;
      setGhostHint(false);
    }

    function acceptGhost() {
      const ghost = ghostRef.current;
      if (!ghost) return false;
      ghost.span.remove();
      ghostRef.current = null;
      setGhostHint(false);
      const paragraph = ghost.paragraph;
      const next = `${paragraph.textContent ?? ""}${ghost.text}`;
      paragraph.textContent = next;
      documentRef.current.paragraphs[ghost.paragraphIndex] = next;
      setCaret(paragraph, next.length);
      persist();
      setAnnouncement("Completion accepted");
      return true;
    }

    function scheduleCompletion(paragraph: HTMLElement, paragraphIndex: number) {
      completionController.current?.abort();
      window.clearTimeout(completionTimer.current);
      const text = paragraph.textContent ?? "";
      if (!text.trim()) return;
      completionTimer.current = window.setTimeout(async () => {
        const controller = new AbortController();
        completionController.current = controller;
        try {
          const suggestion = await (onSuggest ?? scriptedCompletion)(
            {
              paragraph: text,
              before: text,
              after: "",
              paragraphIndex,
            },
            controller.signal,
          );
          if (
            controller.signal.aborted ||
            !suggestion ||
            paragraph.textContent !== text
          ) {
            return;
          }
          const span = window.document.createElement("span");
          span.className = styles.ghost;
          span.contentEditable = "false";
          span.setAttribute("aria-hidden", "true");
          const pieces = suggestion.match(/\s+|\S+/g) ?? [suggestion];
          pieces.forEach((piece, index) => {
            const word = window.document.createElement("span");
            word.className = styles.ghostWord;
            word.textContent = piece;
            word.style.animationDelay = `${Math.min(index * 18, 360)}ms`;
            span.append(word);
          });
          paragraph.append(span);
          ghostRef.current = { paragraph, paragraphIndex, span, text: suggestion };
          setGhostHint(true);
        } catch {
          // Completion is optional and stays silent when unavailable.
        }
      }, 720);
    }

    function clearStructuredText() {
      const selected = window.getSelection();
      if (selected && !selected.isCollapsed) selected.removeAllRanges();
      setSelection(null);
    }

    function onParagraphInput(paragraph: HTMLElement, paragraphIndex: number) {
      const ghost = ghostRef.current;
      if (ghost?.paragraph === paragraph) {
        ghost.span.remove();
        ghostRef.current = null;
        setGhostHint(false);
      }
      const text = paragraph.textContent ?? "";
      documentRef.current.paragraphs[paragraphIndex] = text;
      redoRef.current = [];
      syncHistory();
      persist();
      clearStructuredText();
      const selected = window.getSelection();
      const caret = caretOffset(paragraph);
      if (selected && caret >= text.length) {
        scheduleCompletion(paragraph, paragraphIndex);
      } else {
        completionController.current?.abort();
      }
    }

    function splitParagraph(paragraph: HTMLElement, paragraphIndex: number, event: ReactKeyboardEvent) {
      const offset = caretOffset(paragraph);
      if (event.key === "Enter") {
        event.preventDefault();
        clearGhost();
        const text = paragraph.textContent ?? "";
        const before = text.slice(0, offset);
        const after = text.slice(offset);
        pushUndo();
        const paragraphs = [...documentRef.current.paragraphs];
        paragraphs.splice(paragraphIndex, 1, before, after);
        resetView({ ...documentRef.current, paragraphs }, {
          paragraph: paragraphIndex + 1,
          offset: 0,
        });
        persist(true);
        setAnnouncement("Paragraph split");
      } else if (event.key === "Backspace" && offset === 0 && paragraphIndex > 0) {
        event.preventDefault();
        clearGhost();
        const previous = documentRef.current.paragraphs[paragraphIndex - 1] ?? "";
        const current = documentRef.current.paragraphs[paragraphIndex] ?? "";
        pushUndo();
        const paragraphs = [...documentRef.current.paragraphs];
        paragraphs.splice(paragraphIndex - 1, 2, previous + current);
        resetView({ ...documentRef.current, paragraphs }, {
          paragraph: paragraphIndex - 1,
          offset: previous.length,
        });
        persist(true);
        setAnnouncement("Paragraph joined");
      }
    }

    function onRootKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === "k") {
        const target = event.target as HTMLElement;
        if (editorRef.current?.contains(target)) {
          event.preventDefault();
          openFromShortcut();
          return;
        }
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === "z") {
        const active = document.activeElement as HTMLElement | null;
        if (
          active &&
          (active.tagName === "INPUT" || active.tagName === "TEXTAREA")
        ) {
          return;
        }
        const editing =
          active?.isContentEditable && editorRef.current?.contains(active);
        if (editing) return;
        event.preventDefault();
        if (event.shiftKey) redoAI();
        else undoAI();
        return;
      }
      if (layer?.mode === "review") {
        if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
          event.preventDefault();
          acceptAll();
        } else if (event.key === "Escape") {
          event.preventDefault();
          rejectAll();
        }
      } else if (layer?.mode === "streaming" && event.key === "Escape") {
        event.preventDefault();
        stopEdit();
      } else if (ghostRef.current && event.key === "Tab") {
        event.preventDefault();
        acceptGhost();
      } else if (ghostRef.current && event.key === "Escape") {
        event.preventDefault();
        clearGhost();
      }
    }

    function onPromptKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActionIndex((current) => (current + 1) % Math.max(promptRows.length, 1));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActionIndex((current) =>
          (current - 1 + Math.max(promptRows.length, 1)) % Math.max(promptRows.length, 1),
        );
      } else if (event.key === "Escape") {
        event.preventDefault();
        closeLayer();
      } else if (event.key === "Enter") {
        event.preventDefault();
        const typed = instruction.trim();
        if (typed) {
          const action = actions[actionIndex - 1];
          if (actionIndex > 0 && action) void requestEdit(action, "");
          else void requestEdit(undefined, typed);
        } else {
          const action = actions[actionIndex];
          if (action) void requestEdit(action);
        }
      }
    }

    const layerPortal =
      layer && typeof document !== "undefined"
        ? createPortal(
            <motion.div
              layout
              id={`${baseId}-layer`}
              ref={layerRef}
              className={styles.layer}
              data-mode={layer.mode}
              role={layer.mode === "prompt" ? "dialog" : undefined}
              aria-label={layer.mode === "prompt" ? copy.prompt : undefined}
              initial={
                reducedMotion ? false : { opacity: 0, y: 6, scale: 0.97 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={
                reducedMotion ? { duration: 0 } : motionTokens.spring.smooth
              }
              style={{
                left: `${layerPosition?.left ?? anchor.x}px`,
                top: `${layerPosition?.top ?? anchor.y + 10}px`,
                visibility: layerPosition ? "visible" : "hidden",
              }}
              onKeyDown={(event) => {
                if (layer.mode === "review") {
                  if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                    event.preventDefault();
                    event.stopPropagation();
                    acceptAll();
                  } else if (event.key === "Escape") {
                    event.preventDefault();
                    event.stopPropagation();
                    rejectAll();
                  }
                } else if (layer.mode === "streaming" && event.key === "Escape") {
                  event.preventDefault();
                  event.stopPropagation();
                  stopEdit();
                }
              }}
            >
              <motion.div
                key={layer.mode}
                className={styles.layerBody}
                initial={reducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : {
                        duration: motionTokens.duration.fast,
                        ease: motionTokens.ease.standard,
                      }
                }
              >
                {layer.mode === "prompt" ? (
                  <>
                    <div className={styles.promptInput}>
                      <Sparkles size={16} strokeWidth={1.75} aria-hidden="true" />
                      <input
                        ref={promptInputRef}
                        role="combobox"
                        aria-label={copy.prompt}
                        aria-expanded="true"
                        aria-controls={`${baseId}-actions`}
                        aria-activedescendant={`${baseId}-action-${actionIndex}`}
                        placeholder={copy.prompt}
                        value={instruction}
                        onChange={(event) => {
                          setInstruction(event.target.value);
                          setActionIndex(0);
                        }}
                        onKeyDown={onPromptKeyDown}
                      />
                      <kbd className={styles.key}>esc</kbd>
                    </div>
                    <div
                      id={`${baseId}-actions`}
                      className={styles.actionList}
                      role="listbox"
                      aria-label="Rewrite actions"
                    >
                      {promptRows.map((row, index) => (
                        <button
                          key={`${row.id}-${row.label}`}
                          id={`${baseId}-action-${index}`}
                          type="button"
                          role="option"
                          aria-selected={index === actionIndex}
                          data-active={index === actionIndex || undefined}
                          onPointerMove={() => setActionIndex(index)}
                          onClick={() => {
                            if (row.id === "custom") {
                              void requestEdit(undefined, instruction.trim());
                              return;
                            }
                            const action = actions.find((item) => item.id === row.id);
                            if (action) void requestEdit(action, "");
                          }}
                        >
                          {index === actionIndex ? (
                            <motion.span
                              layoutId={`${baseId}-action-highlight`}
                              className={styles.actionHighlight}
                              transition={
                                reducedMotion
                                  ? { duration: 0 }
                                  : motionTokens.spring.snappy
                              }
                              aria-hidden="true"
                            />
                          ) : null}
                          <QuickActionIcon id={row.id} />
                          <span className={styles.actionLabel}>{row.label}</span>
                          {index === actionIndex ? (
                            <kbd className={styles.rowKey}>
                              <CornerDownLeft
                                size={12}
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                            </kbd>
                          ) : null}
                        </button>
                      ))}
                    </div>
                    <div className={styles.promptFooter} aria-hidden="true">
                      <span>
                        <kbd>
                          <ArrowUp size={12} strokeWidth={1.75} />
                        </kbd>
                        <kbd>
                          <ArrowDown size={12} strokeWidth={1.75} />
                        </kbd>
                        Choose
                      </span>
                      <span>
                        <kbd>
                          <CornerDownLeft size={12} strokeWidth={1.75} />
                        </kbd>
                        Run
                      </span>
                    </div>
                  </>
                ) : null}

                {layer.mode === "streaming" ? (
                  <div className={styles.statusLayer} role="status" aria-busy="true">
                    <span className={styles.spinner} aria-hidden="true" />
                    <span data-ai-shimmer="">{layer.label}</span>
                    <span className={styles.layerDot} aria-hidden="true" />
                    <button type="button" className={styles.stopButton} onClick={stopEdit}>
                      <Square size={9} fill="currentColor" aria-hidden="true" />
                      {copy.stop}
                    </button>
                    <kbd className={styles.key}>esc</kbd>
                  </div>
                ) : null}

                {layer.mode === "review" ? (
                  <div className={styles.reviewLayer}>
                    <span className={styles.reviewStatus}>
                      1 of {layer.remaining}{" "}
                      {layer.remaining === 1 ? "change" : "changes"}
                    </span>
                    <button type="button" className={styles.textButton} onClick={rejectAll}>
                      {copy.rejectAll}
                    </button>
                    <button
                      ref={reviewAcceptRef}
                      type="button"
                      className={styles.acceptButton}
                      aria-label={copy.acceptAll}
                      onClick={acceptAll}
                    >
                      {copy.acceptAll}
                      <kbd>Ctrl ↵</kbd>
                    </button>
                  </div>
                ) : null}

                {layer.mode === "applied" ? (
                  <div className={styles.statusLayer} role="status">
                    <Check
                      size={15}
                      strokeWidth={1.75}
                      className={styles.successIcon}
                      aria-hidden="true"
                    />
                    <span>
                      {copy.applied} {layer.count} of {layer.count}
                    </span>
                    <button type="button" className={styles.textButton} onClick={undoAI}>
                      <Undo2 size={14} strokeWidth={1.75} aria-hidden="true" />
                      Undo
                    </button>
                  </div>
                ) : null}

                {layer.mode === "error" ? (
                  <div className={styles.errorLayer} role="alert">
                    <CircleAlert size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{layer.message}</span>
                    <button
                      type="button"
                      className={styles.textButton}
                      onClick={() => {
                        const last = lastEditRef.current;
                        if (!last) return;
                        setAnchor({ x: anchor.x, y: anchor.y });
                        lastEditRef.current = last;
                        void runEdit(
                          last.prompt,
                          last.instruction,
                          last.action,
                        );
                      }}
                    >
                      <RotateCcw size={13} strokeWidth={1.75} aria-hidden="true" />
                      {copy.retry}
                    </button>
                    <kbd className={styles.key}>esc</kbd>
                  </div>
                ) : null}
              </motion.div>
            </motion.div>,
            document.body,
          )
        : null;

    const bubblePortal =
      selection && !layer && typeof document !== "undefined"
        ? createPortal(
            <button
              type="button"
              className={styles.editBubble}
              style={{ left: `${selection.x}px`, top: `${selection.top - 8}px` }}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => openPrompt(selection)}
            >
              <Sparkles size={14} strokeWidth={1.75} aria-hidden="true" />
              {copy.edit}
            </button>,
            document.body,
          )
        : null;

    return (
      <div
        {...props}
        ref={(node) => {
          rootRef.current = node;
          if (typeof forwardedRef === "function") forwardedRef(node);
          else if (forwardedRef) forwardedRef.current = node;
        }}
        className={[styles.root, className].filter(Boolean).join(" ")}
        onKeyDown={onRootKeyDown}
        data-streaming={layer?.mode === "streaming" || undefined}
        role="region"
        aria-label={`${viewDocument.title} editor`}
      >
        <div className={styles.header}>
          <div className={styles.authorBlock}>
            <span className={styles.avatar} aria-hidden="true">
              {author.avatar ?? author.name.slice(0, 1).toUpperCase()}
            </span>
            <span className={styles.authorCopy}>
              <span className={styles.authorName}>{author.name}</span>
              <span className={styles.saveState} role="status" aria-live="polite">
                {saveState === "saving" ? "Saving" : "Saved"}
              </span>
            </span>
          </div>
          <div className={styles.historyControls}>
            <button
              type="button"
              className={styles.historyButton}
              aria-label="Undo AI edit"
              title="Undo AI edit (Ctrl Z)"
              disabled={history.undo === 0}
              onClick={undoAI}
            >
              <Undo2 size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.historyButton}
              aria-label="Redo AI edit"
              title="Redo AI edit"
              disabled={history.redo === 0}
              onClick={redoAI}
            >
              <Redo2 size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          key={documentVersion}
          ref={editorRef}
          className={styles.editor}
          onMouseUp={() => {
            if (ghostRef.current) clearGhost();
            requestAnimationFrame(() => readSelection());
          }}
          onKeyUp={(event) => {
            if (event.key.startsWith("Arrow") || event.key === "Shift") {
              requestAnimationFrame(() => readSelection());
            }
          }}
        >
          <h1
            contentEditable
            suppressContentEditableWarning
            aria-label="Document title"
            onInput={(event) => {
              documentRef.current.title = event.currentTarget.textContent ?? "";
              persist();
            }}
            onBlur={() => persist(true)}
          >
            {viewDocument.title}
          </h1>
          <div className={styles.paragraphs}>
            {viewDocument.paragraphs.map((paragraph, index) => (
              <div
                key={`${documentVersion}-${index}`}
                data-paragraph-index={index}
                contentEditable
                suppressContentEditableWarning
                role="textbox"
                aria-multiline="false"
                aria-label={`Paragraph ${index + 1}`}
                onInput={(event) => onParagraphInput(event.currentTarget, index)}
                onMouseUp={() => {
                  if (ghostRef.current) clearGhost();
                  requestAnimationFrame(() => readSelection());
                }}
                onFocus={() => {
                  if (ghostRef.current && ghostRef.current.paragraphIndex !== index) clearGhost();
                }}
                onKeyDown={(event) => {
                  if (event.nativeEvent.isComposing) return;
                  if (
                    ghostRef.current &&
                    ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)
                  ) {
                    clearGhost();
                  }
                  if (
                    event.key === "Enter" ||
                    (event.key === "Backspace" && caretOffset(event.currentTarget) === 0)
                  ) {
                    splitParagraph(event.currentTarget, index, event);
                  }
                }}
              >
                {paragraph}
              </div>
            ))}
          </div>
        </div>

        <div className={styles.footer}>
          <span className={styles.footerHint}>
            {ghostHint ? (
              <>
                <kbd>Tab</kbd> to accept, <kbd>esc</kbd> to dismiss
              </>
            ) : layer?.mode === "review" ? (
              <>
                Tab through changes,{" "}
                <kbd>
                  <CornerDownLeft size={12} strokeWidth={1.75} aria-hidden="true" />
                </kbd>{" "}
                accept, <kbd>⌫</kbd> reject
              </>
            ) : (
              <>
                Select text to edit with AI, or press <kbd>Ctrl K</kbd>
              </>
            )}
          </span>
          <span className={styles.footerCount}>
            {wordCount} {wordCount === 1 ? "word" : "words"}
          </span>
        </div>
        <span className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </span>
        {bubblePortal}
        {layerPortal}
      </div>
    );
  },
);
