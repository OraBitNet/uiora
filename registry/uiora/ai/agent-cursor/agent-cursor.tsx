"use client";

import {
  forwardRef,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { Check, LoaderCircle, Pencil, Play, RotateCcw } from "lucide-react";
import { ClaudeMark } from "../../lib/ai-marks";
import { cx } from "../../lib/cx";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./agent-cursor.module.css";

export type DocBlockType = "title" | "heading" | "paragraph";

/** A read-only document block with a stable id. */
export interface DocBlock {
  id: string;
  type: DocBlockType;
  text: string;
}

/** One scripted change. Rewrites replace a block, inserts add after it, and fixes replace a word. */
export type AgentEdit =
  | { type: "rewrite"; blockId: string; text: string }
  | { type: "insert"; afterId: string; block: DocBlock }
  | { type: "fix"; blockId: string; from: string; to: string };

export type AgentCursorPhase =
  | "idle"
  | "thinking"
  | "editing"
  | "review"
  | "accepted"
  | "reverted"
  | "stopped"
  | "empty"
  | "error";

export interface AgentCursorAgent {
  name: string;
  mark?: ReactNode;
  color?: string;
}

export interface AgentCursorCollaborator {
  name: string;
  avatar?: string;
  color?: string;
}

export interface AgentCursorProps
  extends Omit<HTMLAttributes<HTMLElement>, "children" | "title"> {
  /** The document as title, heading and paragraph blocks. Compared by content. */
  blocks?: DocBlock[];
  /** A muted line below the title, such as the owner and target date. */
  meta?: string;
  /** Edits played in order. Ignored when `run` is supplied. */
  edits?: AgentEdit[];
  /** Produces the edits for this run. The signal aborts on Stop or unmount. */
  run?: (signal: AbortSignal) => Promise<AgentEdit[]>;
  /** The agent identity, mark, and cursor color. */
  agent?: AgentCursorAgent;
  /** A second, human cursor. Set null to hide it. */
  collaborator?: AgentCursorCollaborator | null;
  /** Starts once when the card first enters view. */
  autoPlay?: boolean;
  /** Replays the built-in sample after review. Off for supplied edits. */
  loop?: boolean;
  /** Playback speed multiplier. */
  speed?: number;
  onAccept?: (blocks: DocBlock[]) => void;
  onUndo?: (blocks: DocBlock[]) => void;
  onPhaseChange?: (phase: AgentCursorPhase) => void;
  /** Marks the built-in run as simulated in the live-region announcement. */
  simulated?: boolean;
}

type EditTint = "block" | { text: string };

interface SelectionRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface LineRect {
  top: number;
  right: number;
  bottom: number;
  left: number;
  height: number;
}

interface StreamChunk {
  id: number;
  text: string;
}

const sampleDoc: DocBlock[] = [
  {
    id: "title",
    type: "title",
    text: "Usage-based billing launch",
  },
  {
    id: "intro",
    type: "paragraph",
    text: "Team plans move to metered billing on November 18.",
  },
  {
    id: "goals-heading",
    type: "heading",
    text: "Goals",
  },
  {
    id: "goals",
    type: "paragraph",
    text: "Show live usage and send alerts before teams need their first bill.",
  },
  {
    id: "rollout",
    type: "paragraph",
    text: "Start with 5% of workpsaces. Expand to all teams on December 2.",
  },
];

const sampleEdits: AgentEdit[] = [
  {
    type: "rewrite",
    blockId: "goals",
    text: "Show live usage and send alerts before teams hit their budget.",
  },
  {
    type: "insert",
    afterId: "goals",
    block: {
      id: "rollout-heading",
      type: "heading",
      text: "Rollout",
    },
  },
  {
    type: "fix",
    blockId: "rollout",
    from: "workpsaces",
    to: "workspaces",
  },
];

const sampleMeta = "Emma Collins · Target Nov 18, 2026";
const playback = {
  read: 1500,
  rewriteLead: 720,
  insertLead: 520,
  fixLead: 460,
  editGap: 560,
} as const;
const sleep = (milliseconds: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("The run was stopped.", "AbortError"));
      return;
    }
    const timer = window.setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, milliseconds);
    const abort = () => {
      window.clearTimeout(timer);
      reject(new DOMException("The run was stopped.", "AbortError"));
    };
    signal.addEventListener("abort", abort, { once: true });
  });

function wordsOf(text: string): string[] {
  return text.match(/\S+\s*/g) ?? [];
}

function textRangeFor(element: HTMLElement): Range | null {
  const walker = element.ownerDocument.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT,
  );
  let first: Text | null = null;
  let last: Text | null = null;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!(node instanceof Text) || !node.data.trim()) continue;
    first ??= node;
    last = node;
  }
  if (!first || !last) return null;
  const range = element.ownerDocument.createRange();
  range.setStart(first, 0);
  range.setEnd(last, last.data.length);
  return range;
}

function mergeLineRects(rects: DOMRect[]): LineRect[] {
  const lines: LineRect[] = [];
  for (const rect of rects) {
    if (rect.width <= 1 || rect.height <= 1) continue;
    const line = lines.find(
      (item) => rect.top < item.bottom - 0.5 && rect.bottom > item.top + 0.5,
    );
    if (!line) {
      lines.push({
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        left: rect.left,
        height: rect.height,
      });
      continue;
    }
    line.top = Math.min(line.top, rect.top);
    line.left = Math.min(line.left, rect.left);
    line.right = Math.max(line.right, rect.right);
    line.bottom = Math.max(line.bottom, rect.bottom);
    line.height = line.bottom - line.top;
  }
  return lines;
}

function sourceKeyOf(blocks: DocBlock[]): string {
  return blocks.map((block) => `${block.id}:${block.type}:${block.text}`).join("\u0000");
}

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

function editTargetId(edit: AgentEdit): string {
  if (edit.type === "insert") return edit.afterId;
  return edit.blockId;
}

function replaceWord(text: string, from: string, to: string): string {
  if (!from) return text;
  const index = text.indexOf(from);
  if (index < 0) return text;
  return `${text.slice(0, index)}${to}${text.slice(index + from.length)}`;
}

function changedText(before: string, after: string): EditTint {
  if (!before) return after ? { text: after } : "block";
  let start = 0;
  const limit = Math.min(before.length, after.length);
  while (start < limit && before[start] === after[start]) start += 1;
  let endBefore = before.length;
  let endAfter = after.length;
  while (
    endBefore > start &&
    endAfter > start &&
    before[endBefore - 1] === after[endAfter - 1]
  ) {
    endBefore -= 1;
    endAfter -= 1;
  }
  const text = after.slice(start, endAfter);
  return text ? { text } : "block";
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export const AgentCursor = forwardRef<HTMLElement, AgentCursorProps>(
  function AgentCursor(
    {
      blocks,
      meta,
      edits,
      run,
      agent = { name: "Claude" },
      collaborator = { name: "Emma Collins" },
      autoPlay = true,
      loop,
      speed = 1,
      onAccept,
      onUndo,
      onPhaseChange,
      simulated,
      className,
      style,
      ...props
    },
    ref,
  ) {
    const rootRef = useRef<HTMLElement | null>(null);
    const docRef = useRef<HTMLDivElement | null>(null);
    const controllerRef = useRef<AbortController | null>(null);
    const originalRef = useRef<DocBlock[]>([]);
    const tokenRef = useRef(0);
    const chunkRef = useRef(0);
    const engagedRef = useRef(false);
    const reduced = useReducedMotion() ?? false;
    const inView = useInView(rootRef, { amount: 0.3 });
    const liveId = useId();
    const isSample = run === undefined && blocks === undefined && edits === undefined;
    const playbackSpeed = Math.max(0.25, speed || 1);
    const sourceBlocks = blocks ?? sampleDoc;
    const sourceKey = sourceKeyOf(sourceBlocks);
    const shouldLoop = loop ?? isSample;
    const [doc, setDoc] = useState<DocBlock[]>(sourceBlocks);
    const [phase, setPhase] = useState<AgentCursorPhase>(sourceBlocks.length ? "idle" : "empty");
    const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
    const [editTints, setEditTints] = useState<Map<string, EditTint>>(
      () => new Map(),
    );
    const [streamChunks, setStreamChunks] = useState<Map<string, StreamChunk[]>>(
      () => new Map(),
    );
    const [selection, setSelection] = useState<SelectionRect[]>([]);
    const [fixedWord, setFixedWord] = useState<{ blockId: string; word: string } | null>(null);
    const [appliedCount, setAppliedCount] = useState(0);
    const [totalEdits, setTotalEdits] = useState(0);
    const [announcement, setAnnouncement] = useState("Document ready.");
    const [engaged, setEngaged] = useState(false);
    const [cursor, setCursor] = useState<{
      ai: { x: number; y: number; flip: boolean };
      human: { x: number; y: number; flip: boolean } | null;
    }>({ ai: { x: 24, y: 16, flip: false }, human: null });
    const [lastSourceKey, setLastSourceKey] = useState(sourceKey);
    const previousPhase = useRef<AgentCursorPhase>(phase);

    if (lastSourceKey !== sourceKey) {
      setLastSourceKey(sourceKey);
      if (!controllerRef.current) {
        setDoc(sourceBlocks);
        setStreamChunks(new Map());
        setPhase(sourceBlocks.length ? "idle" : "empty");
      }
    }

    if (!engagedRef.current && engaged) {
      engagedRef.current = true;
    } else if (engagedRef.current && !engaged) {
      engagedRef.current = false;
    }

    const announce = (message: string) => {
      setAnnouncement("");
      window.setTimeout(() => setAnnouncement(message), 30);
    };

    useEffect(() => {
      if (previousPhase.current === phase) return;
      previousPhase.current = phase;
      onPhaseChange?.(phase);
    }, [onPhaseChange, phase]);

    useEffect(() => {
      return () => {
        tokenRef.current += 1;
        controllerRef.current?.abort();
        controllerRef.current = null;
      };
    }, []);

    useLayoutEffect(() => {
      const root = rootRef.current;
      if (!root) return;
      const measure = () => {
        const rootRect = root.getBoundingClientRect();
        const reviewState =
          phase === "review" || phase === "accepted" || phase === "reverted";
        const active = reviewState
          ? docRef.current?.querySelector<HTMLElement>('[data-block-id="title"]')
          : activeBlockId
            ? docRef.current?.querySelector<HTMLElement>(`[data-block-id="${CSS.escape(activeBlockId)}"]`)
            : docRef.current?.querySelector<HTMLElement>('[data-block-id="title"]');
        const humanBlock = docRef.current?.querySelector<HTMLElement>(
          '[data-block-id="goals"]',
        );
        const pointFor = (
          element: HTMLElement | null | undefined,
          fallbackY: number,
          atEnd = true,
        ) => {
          if (!element) return { x: 42, y: fallbackY, flip: false };
          const rect = element.getBoundingClientRect();
          const range = textRangeFor(element);
          const lines =
            range && typeof range.getClientRects === "function"
              ? mergeLineRects(Array.from(range.getClientRects()))
              : [];
          const line = atEnd ? lines.at(-1) : lines[0];
          const anchorX = line
            ? atEnd
              ? line.right
              : line.left + 22
            : rect.left + 22;
          const x = anchorX - rootRect.left;
          const y = (line?.top ?? rect.top) - rootRect.top;
          return {
            x: Math.max(18, Math.min(x, rootRect.width - 16)),
            y: Math.max(54, y),
            flip: x > rootRect.width - 160,
          };
        };
        const next = {
          ai:
            phase === "thinking"
              ? { x: 24, y: 16, flip: false }
              : pointFor(active, 108, !reviewState && Boolean(activeBlockId)),
          human: collaborator ? pointFor(humanBlock, 232) : null,
        };
        setCursor((current) => {
          const aiSame =
            Math.abs(current.ai.x - next.ai.x) < 0.5 &&
            Math.abs(current.ai.y - next.ai.y) < 0.5 &&
            current.ai.flip === next.ai.flip;
          const humanSame =
            (!current.human && !next.human) ||
            (current.human &&
              next.human &&
              Math.abs(current.human.x - next.human.x) < 0.5 &&
              Math.abs(current.human.y - next.human.y) < 0.5 &&
              current.human.flip === next.human.flip);
          return aiSame && humanSame ? current : next;
        });
      };
      measure();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(measure);
      observer.observe(root);
      return () => observer.disconnect();
    }, [activeBlockId, collaborator, phase]);

    useLayoutEffect(() => {
      const container = docRef.current;
      if (
        !container ||
        phase !== "editing" ||
        !activeBlockId ||
        fixedWord ||
        editTints.has(activeBlockId)
      ) {
        setSelection((current) => (current.length ? [] : current));
        return;
      }
      const block = container.querySelector<HTMLElement>(
        `[data-block-id="${CSS.escape(activeBlockId)}"]`,
      );
      if (!block) {
        setSelection((current) => (current.length ? [] : current));
        return;
      }
      const range = textRangeFor(block);
      if (!range) {
        setSelection((current) => (current.length ? [] : current));
        return;
      }
      const base = container.getBoundingClientRect();
      const lineRects =
        typeof range.getClientRects === "function"
          ? mergeLineRects(Array.from(range.getClientRects()))
          : [];
      const next = lineRects
        .map((rect) => ({
          top: rect.top - base.top,
          left: rect.left - base.left,
          width: rect.right - rect.left,
          height: rect.bottom - rect.top,
        }));
      setSelection((current) => {
        const same =
          current.length === next.length &&
          current.every((rect, index) => {
            const candidate = next[index];
            return (
              candidate !== undefined &&
              Math.abs(rect.top - candidate.top) < 0.5 &&
              Math.abs(rect.left - candidate.left) < 0.5 &&
              Math.abs(rect.width - candidate.width) < 0.5 &&
              Math.abs(rect.height - candidate.height) < 0.5
            );
          });
        return same ? current : next;
      });
    }, [activeBlockId, editTints, fixedWord, phase]);

    const streamText = async (
      blockId: string,
      text: string,
      signal: AbortSignal,
      emptyFirst = true,
    ) => {
      if (reduced) {
        setDoc((current) =>
          current.map((block) => (block.id === blockId ? { ...block, text } : block)),
        );
        return;
      }
      setStreamChunks((current) => {
        const next = new Map(current);
        next.set(blockId, []);
        return next;
      });
      if (emptyFirst) {
        setDoc((current) =>
          current.map((block) => (block.id === blockId ? { ...block, text: "" } : block)),
        );
        await sleep(110 / playbackSpeed, signal);
      }
      const chunks = wordsOf(text);
      for (let index = 0; index < chunks.length; index += 1) {
        const size = 3 + ((index * 5 + blockId.length) % 4);
        const next = chunks.slice(index, index + size).join("");
        index += size - 1;
        setDoc((current) =>
          current.map((block) =>
            block.id === blockId ? { ...block, text: `${block.text}${next}` } : block,
          ),
        );
        chunkRef.current += 1;
        const chunk = { id: chunkRef.current, text: next };
        setStreamChunks((current) => {
          const updated = new Map(current);
          const existing = updated.get(blockId) ?? [];
          updated.set(blockId, [...existing, chunk]);
          return updated;
        });
        await sleep(34 / playbackSpeed, signal);
      }
    };

    const settleStream = async (blockId: string, signal: AbortSignal) => {
      await sleep(reduced ? 0 : 140 / playbackSpeed, signal);
      setStreamChunks((current) => {
        if (!current.has(blockId)) return current;
        const next = new Map(current);
        next.delete(blockId);
        return next;
      });
    };

    const applyOneEdit = async (edit: AgentEdit, signal: AbortSignal) => {
      const targetId = editTargetId(edit);
      setActiveBlockId(targetId);
      if (edit.type === "rewrite") {
        const originalText =
          originalRef.current.find((block) => block.id === edit.blockId)?.text ?? "";
        await sleep(
          reduced ? 30 : playback.rewriteLead / playbackSpeed,
          signal,
        );
        await streamText(edit.blockId, edit.text, signal);
        await settleStream(edit.blockId, signal);
        setEditTints((current) => {
          const next = new Map(current);
          next.set(edit.blockId, changedText(originalText, edit.text));
          return next;
        });
        return;
      }
      if (edit.type === "fix") {
        setFixedWord({ blockId: edit.blockId, word: edit.from });
        await sleep(reduced ? 30 : playback.fixLead / playbackSpeed, signal);
        setDoc((current) =>
          current.map((block) =>
            block.id === edit.blockId
              ? { ...block, text: replaceWord(block.text, edit.from, edit.to) }
              : block,
          ),
        );
        setFixedWord(null);
        setEditTints((current) => {
          const next = new Map(current);
          next.set(edit.blockId, { text: edit.to });
          return next;
        });
        await sleep(reduced ? 30 : 180 / playbackSpeed, signal);
        return;
      }
      const nextBlock = { ...edit.block, text: "" };
      await sleep(reduced ? 30 : playback.insertLead / playbackSpeed, signal);
      setDoc((current) => {
        const index = current.findIndex((block) => block.id === edit.afterId);
        if (index < 0) return current;
        const exists = current.some((block) => block.id === edit.block.id);
        if (exists) return current;
        return [...current.slice(0, index + 1), nextBlock, ...current.slice(index + 1)];
      });
      setActiveBlockId(edit.block.id);
      await sleep(reduced ? 30 : 60 / playbackSpeed, signal);
      await streamText(edit.block.id, edit.block.text, signal, false);
      await settleStream(edit.block.id, signal);
      setEditTints((current) => {
        const next = new Map(current);
        next.set(edit.block.id, "block");
        return next;
      });
    };

    const stopPlayback = (announceStop = true) => {
      tokenRef.current += 1;
      controllerRef.current?.abort();
      controllerRef.current = null;
      setPhase("stopped");
      setStreamChunks(new Map());
      setFixedWord(null);
      if (announceStop) announce("Agent stopped.");
    };

    const beginPlayback = async () => {
      const currentSource = blocks ?? sampleDoc;
      if (!currentSource.length) {
        setPhase("empty");
        announce("There is no document content to edit.");
        return;
      }
      const token = tokenRef.current + 1;
      tokenRef.current = token;
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      originalRef.current = currentSource.map((block) => ({ ...block }));
      setDoc(currentSource.map((block) => ({ ...block })));
      setEditTints(new Map());
      setStreamChunks(new Map());
      setFixedWord(null);
      setAppliedCount(0);
      setTotalEdits(0);
      setPhase("thinking");
      announce("Reading the document.");
      try {
        await sleep(reduced ? 30 : playback.read / playbackSpeed, controller.signal);
        const planned = run ? await run(controller.signal) : edits ?? sampleEdits;
        if (controller.signal.aborted || token !== tokenRef.current) return;
        setTotalEdits(planned.length);
        setPhase("editing");
        for (let index = 0; index < planned.length; index += 1) {
          const edit = planned[index];
          if (!edit) continue;
          setAppliedCount(index + 1);
          await applyOneEdit(edit, controller.signal);
          await sleep(reduced ? 30 : playback.editGap / playbackSpeed, controller.signal);
        }
        if (controller.signal.aborted || token !== tokenRef.current) return;
        setActiveBlockId(null);
        setPhase("review");
        announce(
          `${planned.length} ${planned.length === 1 ? "edit is" : "edits are"} ready to review.`,
        );
      } catch (error) {
        if (controller.signal.aborted || token !== tokenRef.current || isAbort(error)) return;
        setStreamChunks(new Map());
        setFixedWord(null);
        setPhase("error");
        announce(error instanceof Error ? error.message : "The agent could not edit the document.");
      } finally {
        if (token === tokenRef.current) controllerRef.current = null;
      }
    };

    const startFromEffect = useEffectEvent(() => {
      void beginPlayback();
    });

    useEffect(() => {
      if (!autoPlay || !inView || phase !== "idle") return;
      startFromEffect();
    }, [autoPlay, inView, phase]);

    useEffect(() => {
      if (!inView || !controllerRef.current) return;
      const controller = controllerRef.current;
      const observer = () => {
        if (document.visibilityState !== "visible") controller.abort();
      };
      document.addEventListener("visibilitychange", observer);
      return () => document.removeEventListener("visibilitychange", observer);
    }, [inView]);

    const acceptEdits = (automatic = false) => {
      if (phase !== "review") return;
      setPhase("accepted");
      setEditTints(new Map());
      announce(automatic ? "Changes accepted automatically." : "Changes accepted.");
      onAccept?.(doc.map((block) => ({ ...block })));
    };

    const acceptFromEffect = useEffectEvent(() => {
      acceptEdits(true);
    });

    useEffect(() => {
      if (!shouldLoop || phase !== "review" || engaged || reduced || !isSample) return;
      const timer = window.setTimeout(() => acceptFromEffect(), 4200 / playbackSpeed);
      return () => window.clearTimeout(timer);
    }, [engaged, isSample, phase, playbackSpeed, reduced, shouldLoop]);

    const restartFromEffect = useEffectEvent(() => {
      setDoc((blocks ?? sampleDoc).map((block) => ({ ...block })));
      setEditTints(new Map());
      setStreamChunks(new Map());
      setAppliedCount(0);
      setTotalEdits(0);
      setActiveBlockId(null);
      setPhase("idle");
      window.setTimeout(() => {
        void beginPlayback();
      }, 240);
    });

    useEffect(() => {
      if (!shouldLoop || !isSample || phase !== "accepted" || engaged || reduced) return;
      const timer = window.setTimeout(() => restartFromEffect(), 1500 / playbackSpeed);
      return () => window.clearTimeout(timer);
    }, [engaged, isSample, phase, playbackSpeed, reduced, shouldLoop]);

    const undoEdits = () => {
      if (phase !== "review" && phase !== "accepted") return;
      const restored = originalRef.current.map((block) => ({ ...block }));
      setDoc(restored);
      setEditTints(new Map());
      setStreamChunks(new Map());
      setAppliedCount(0);
      setTotalEdits(0);
      setFixedWord(null);
      setPhase("reverted");
      announce("Changes undone.");
      onUndo?.(restored);
    };

    const agentColor = agent.color ?? "var(--tone-amber)";
    const collaboratorColor = collaborator?.color ?? "var(--tone-sky)";
    const running = phase === "thinking" || phase === "editing";
    const terminal = phase === "accepted" || phase === "reverted" || phase === "stopped" || phase === "error";
    const editLabel = appliedCount === 1 ? "1 edit" : `${appliedCount} edits`;
    const status =
      phase === "thinking"
        ? "Reading the doc"
        : phase === "editing"
          ? totalEdits > 0
            ? `Editing ${appliedCount} of ${totalEdits}`
            : `Editing ${editLabel}`
          : phase === "review"
            ? `${editLabel} ready for review`
            : phase === "accepted"
              ? `Accepted ${editLabel}`
              : phase === "reverted"
                ? "Changes undone"
                : phase === "stopped"
                  ? "Stopped"
                  : phase === "error"
                    ? "Connection error"
                    : phase === "empty"
                      ? "No content"
                      : "Ready";
    const cardStyle = {
      ...style,
      "--agent-cursor-color": agentColor,
      "--collaborator-color": collaboratorColor,
    } as CSSProperties;

    return (
      <section
        {...props}
        ref={(node) => {
          rootRef.current = node;
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
        }}
        className={cx(styles.root, className)}
        style={cardStyle}
        aria-label={doc.find((block) => block.type === "title")?.text ?? "Agent document"}
        aria-busy={running || undefined}
        data-phase={phase}
        onPointerEnter={() => setEngaged(true)}
        onPointerLeave={() => setEngaged(false)}
        onFocusCapture={() => setEngaged(true)}
        onBlurCapture={(event) => {
          const next = event.relatedTarget;
          if (!(next instanceof Node) || !event.currentTarget.contains(next)) setEngaged(false);
        }}
      >
        <header className={styles.header}>
          <div className={styles.identity}>
            <span
              className={cx(styles.agentMark, running && styles.agentMarkWorking)}
              aria-hidden="true"
            >
              {agent.mark ?? <ClaudeMark size={15} />}
            </span>
            {collaborator ? (
              <span className={styles.personMark} aria-hidden="true">
                {collaborator.avatar ? (
                  <img src={collaborator.avatar} alt="" />
                ) : (
                  <span>{initials(collaborator.name)}</span>
                )}
              </span>
            ) : null}
            <span className={styles.status}>
              {phase === "review" ? (
                <Pencil size={13} strokeWidth={1.8} aria-hidden="true" />
              ) : phase === "accepted" ? (
                <Check size={13} strokeWidth={2} aria-hidden="true" />
              ) : running ? (
                <LoaderCircle className={styles.statusSpinner} size={13} strokeWidth={1.8} aria-hidden="true" />
              ) : null}
              <span>{status}</span>
            </span>
          </div>
          {phase !== "review" ? (
            <button
              type="button"
              className={styles.headerAction}
              onClick={() => {
                if (running) stopPlayback();
                else void beginPlayback();
              }}
            >
              {running ? (
                <>
                  <span className={styles.stopIcon} aria-hidden="true" />
                  Stop
                </>
              ) : phase === "error" ? (
                <>
                  <RotateCcw size={14} strokeWidth={1.8} aria-hidden="true" />
                  Retry
                </>
              ) : terminal ? (
                <>
                  <RotateCcw size={14} strokeWidth={1.8} aria-hidden="true" />
                  Run again
                </>
              ) : (
                <>
                  <Play size={14} strokeWidth={1.8} aria-hidden="true" />
                  Ask agent
                </>
              )}
            </button>
          ) : null}
        </header>

        <div ref={docRef} className={styles.document}>
          <div className={styles.selectionLayer} aria-hidden="true">
            {selection.map((rect, index) => (
              <span
                key={index}
                className={styles.selection}
                style={{
                  top: rect.top,
                  left: rect.left,
                  width: rect.width,
                  height: rect.height,
                }}
              />
            ))}
          </div>
          {doc.length ? (
            <article className={styles.doc} aria-label={doc[0]?.text ?? "Document"}>
              {doc.map((block, index) => {
                const tint = editTints.get(block.id);
                const tintText = typeof tint === "object" ? tint.text : null;
                const streamed = streamChunks.get(block.id);
                const fixed = fixedWord?.blockId === block.id ? fixedWord.word : null;
                const fixedContent = fixed ? (
                  block.text.split(fixed).map((part, partIndex, all) => (
                    <span key={`${block.id}-${partIndex}`}>
                      {part}
                      {partIndex < all.length - 1 ? <span className={styles.fixWord}>{fixed}</span> : null}
                    </span>
                  ))
                ) : null;
                const start = tintText ? block.text.indexOf(tintText) : -1;
                const tintedContent =
                  tint === "block" ? (
                    <span className={styles.inlineTint}>{block.text}</span>
                  ) : start >= 0 && tintText ? (
                    <>
                      {block.text.slice(0, start)}
                      <span className={styles.inlineTint}>{tintText}</span>
                      {block.text.slice(start + tintText.length)}
                    </>
                  ) : (
                    block.text
                  );
                const streamedContent = streamed
                  ? streamed.map((chunk) => (
                      <span key={chunk.id} className={styles.streamChunk}>
                        {chunk.text}
                      </span>
                    ))
                  : null;
                const content = fixedContent ?? streamedContent ?? tintedContent;
                if (block.type === "title") {
                  return (
                    <div key={block.id} className={styles.block} data-type="title" data-block-id={block.id}>
                      <h3 className={styles.title}>
                        {content}
                      </h3>
                      {(meta ?? sampleMeta) && index === 0 ? (
                        <p className={styles.meta}>{meta ?? sampleMeta}</p>
                      ) : null}
                    </div>
                  );
                }
                if (block.type === "heading") {
                  return (
                    <div key={block.id} className={styles.block} data-type="heading" data-block-id={block.id}>
                      <h4 className={styles.heading}>
                        {content}
                      </h4>
                    </div>
                  );
                }
                return (
                  <div key={block.id} className={styles.block} data-type="paragraph" data-block-id={block.id}>
                    <p className={styles.paragraph}>
                      {content}
                    </p>
                  </div>
                );
              })}
            </article>
          ) : (
            <div className={styles.empty}>
              <p>No document content</p>
              <span>Add title, heading or paragraph blocks to begin.</span>
            </div>
          )}

          <div className={styles.cursorLayer} aria-hidden="true">
            {collaborator && cursor.human ? (
              <motion.div
                className={styles.cursor}
                data-human=""
                data-flip={cursor.human.flip || undefined}
                initial={false}
                animate={{ x: cursor.human.x, y: cursor.human.y }}
                transition={reduced ? { duration: 0 } : { duration: 0.42, ease: motionTokens.ease.inOut }}
              >
                <svg viewBox="0 0 18 20" aria-hidden="true" focusable="false">
                  <path d="M1 1.5 16 11l-6.2 1.4L6.4 18Z" />
                </svg>
                <span className={styles.cursorTag}>
                  {collaborator.avatar ? <img src={collaborator.avatar} alt="" /> : <span>{initials(collaborator.name)}</span>}
                  <span>{collaborator.name.split(" ")[0]}</span>
                </span>
              </motion.div>
            ) : null}
            {running ? (
              <motion.div
                className={styles.cursor}
                data-agent=""
                data-flip={cursor.ai.flip || undefined}
                initial={false}
                animate={{ x: cursor.ai.x, y: cursor.ai.y }}
                transition={reduced ? { duration: 0 } : { duration: 0.52, ease: motionTokens.ease.inOut }}
              >
                <svg viewBox="0 0 18 20" aria-hidden="true" focusable="false">
                  <path d="M1 1.5 16 11l-6.2 1.4L6.4 18Z" />
                </svg>
                <span className={styles.cursorTag}>
                  <span className={styles.agentMarkSmall}>{agent.mark ?? <ClaudeMark size={13} />}</span>
                  <span>{agent.name}</span>
                </span>
              </motion.div>
            ) : null}
          </div>
        </div>

        <AnimatePresence initial={false}>
          {phase === "review" ? (
            <motion.div
              key="review"
              className={styles.review}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: 5 }}
              transition={{ duration: reduced ? motionTokens.duration.instant : motionTokens.duration.fast, ease: [...motionTokens.ease.enter] }}
            >
              <div className={styles.reviewBar}>
                <div className={styles.reviewCopy}>
                  <span className={styles.reviewMark} aria-hidden="true">
                    {agent.mark ?? <ClaudeMark size={13} />}
                  </span>
                  <span>
                    <strong>{editLabel}</strong>
                    <span className={styles.reviewBy}> by {agent.name}</span>
                  </span>
                </div>
                <div className={styles.reviewActions}>
                  <button type="button" className={styles.undo} onClick={undoEdits}>
                    Undo
                  </button>
                  <button type="button" className={styles.accept} onClick={() => acceptEdits()}>
                    Accept
                  </button>
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <p id={liveId} className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
          {(simulated ?? run === undefined) && phase !== "idle" ? " Simulated, nothing was saved." : ""}
        </p>
      </section>
    );
  },
);

AgentCursor.displayName = "AgentCursor";

