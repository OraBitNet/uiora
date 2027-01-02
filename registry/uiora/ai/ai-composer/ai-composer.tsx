"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  forwardRef,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  ArrowUp,
  AtSign,
  BookOpen,
  Bug,
  Camera,
  Check,
  ChevronDown,
  CircleAlert,
  Cloud,
  Copy,
  FileCode,
  FileText,
  GitBranch,
  Globe,
  Image,
  Languages,
  Lightbulb,
  Mic,
  Paperclip,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  SquarePen,
  Upload,
  WandSparkles,
  Wrench,
  X,
} from "lucide-react";
import {
  AiMarkdown,
  isAbortError,
  usePacedReveal,
} from "../../lib/ai-stream";
import { motionTokens } from "../../lib/motion-tokens";
import { useCopyFeedback } from "../../lib/use-copy-feedback";
import styles from "./ai-composer.module.css";

export type ComposerEffort = "low" | "medium" | "high" | "xhigh" | "max";

export interface ComposerModel {
  id: string;
  name: string;
  short?: string;
  note?: string;
  mark?: ReactNode;
  defaultEffort?: ComposerEffort;
}

export interface ComposerCommand {
  id: string;
  label: string;
  description?: string;
  value: string;
  icon?: "summarize" | "translate" | "explain" | "fix" | ReactNode;
}

export interface ComposerMention {
  id: string;
  label: string;
  kind?: "file" | "doc";
  description?: string;
  value: string;
}

export interface ComposerSuggestion {
  id: string;
  label: string;
  prompt: string;
  icon?: "summary" | "draft" | "bug" | ReactNode;
}

export interface ComposerAttachment {
  id: string;
  name: string;
  size?: number;
  kind: "file" | "image" | "text";
  file?: File;
  text?: string;
}

export interface ComposerToken {
  type: "command" | "mention";
  id: string;
  label: string;
  raw: string;
  start: number;
  end: number;
}

export interface ComposerMessage {
  text: string;
  tokens: ComposerToken[];
  attachments: ComposerAttachment[];
  files: File[];
  model: ComposerModel;
  effort: ComposerEffort;
  webSearch: boolean;
  thinking: boolean;
}

export type ComposerSendResult =
  | AsyncIterable<string>
  | Promise<AsyncIterable<string> | void>
  | void;

export interface ComposerLabels {
  message: string;
  hint: string;
  send: string;
  stop: string;
  attach: string;
  dictation: string;
  simulated: string;
  newChat?: string;
  copy?: string;
  copied?: string;
  retry?: string;
}

type ResolvedComposerLabels = Required<ComposerLabels>;

export interface AiComposerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onChange"> {
  onSend?: (
    message: ComposerMessage,
    options: { signal: AbortSignal },
  ) => ComposerSendResult;
  greeting?: string;
  suggestions?: ComposerSuggestion[];
  models?: ComposerModel[];
  defaultModel?: string;
  placeholder?: string;
  maxLength?: number;
  commands?: ComposerCommand[];
  mentions?: ComposerMention[];
  upload?: (
    file: File,
    options: {
      signal: AbortSignal;
      onProgress: (progress: number) => void;
    },
  ) => Promise<Partial<ComposerAttachment> | void>;
  onAttachSource?: (
    kind: "drive" | "github" | "screenshot",
    options: { signal: AbortSignal },
  ) => Promise<ComposerAttachment[]>;
  transcribe?: (audio: Blob, options: { signal: AbortSignal }) => Promise<string>;
  labels?: Partial<ComposerLabels>;
}

interface UploadItem extends ComposerAttachment {
  status: "uploading" | "ready" | "error";
  progress: number;
  error?: string;
  previewUrl?: string;
}

interface ThreadTurn {
  id: number;
  message: ComposerMessage;
  reply: string;
  complete: boolean;
  status: "idle" | "streaming" | "done" | "stopped" | "error";
  error?: string;
}

const sampleModels: ComposerModel[] = [
  { id: "atlas", name: "Atlas Pro", short: "Atlas", note: "Balanced reasoning", mark: <Sparkles size={14} />, defaultEffort: "medium" },
  { id: "atlas-fast", name: "Atlas Fast", short: "Fast", note: "Short answers", mark: <Sparkles size={14} />, defaultEffort: "low" },
  { id: "orbit", name: "Orbit", short: "Orbit", note: "Deep analysis", mark: <Lightbulb size={14} />, defaultEffort: "high" },
];

const sampleCommands: ComposerCommand[] = [
  { id: "summarize", label: "Summarize", description: "Condense the selected context", value: "/summarize", icon: "summarize" },
  { id: "translate", label: "Translate", description: "Translate into another language", value: "/translate", icon: "translate" },
  { id: "explain", label: "Explain", description: "Explain the selected material", value: "/explain", icon: "explain" },
  { id: "fix", label: "Fix", description: "Correct grammar and spelling", value: "/fix", icon: "fix" },
];

const sampleMentions: ComposerMention[] = [
  { id: "billing", label: "Billing API", kind: "doc", description: "Payments and subscriptions", value: "@billing-api" },
  { id: "launch", label: "Launch plan", kind: "doc", description: "Checklist and owners", value: "@launch-plan" },
  { id: "checkout", label: "checkout.tsx", kind: "file", description: "Checkout flow", value: "@checkout" },
];

const sampleSuggestions: ComposerSuggestion[] = [
  { id: "summary", label: "Summarize the launch checklist", prompt: "Summarize the launch checklist and call out open risks", icon: "summary" },
  { id: "draft", label: "Draft a reply to the team", prompt: "Draft a concise reply to the team about the launch plan", icon: "draft" },
  { id: "bug", label: "Explain the checkout retry bug", prompt: "Explain the checkout retry bug and how to fix it", icon: "bug" },
];

function suggestionIcon(icon: ComposerSuggestion["icon"]) {
  if (icon === "summary") return <FileText size={15} />;
  if (icon === "draft") return <WandSparkles size={15} />;
  if (icon === "bug") return <Bug size={15} />;
  return icon ?? <Sparkles size={15} />;
}

function commandIcon(icon: ComposerCommand["icon"]) {
  if (icon === "summarize") return <FileText size={16} />;
  if (icon === "translate") return <Languages size={16} />;
  if (icon === "explain") return <Lightbulb size={16} />;
  if (icon === "fix") return <Wrench size={16} />;
  return icon ?? <Sparkles size={16} />;
}

function tokenize(
  text: string,
  commands: ComposerCommand[],
  mentions: ComposerMention[],
): ComposerToken[] {
  const tokens: ComposerToken[] = [];
  const matcher = /(^|\s)([/@][\w-]+)/g;
  let match = matcher.exec(text);
  while (match) {
    const raw = match[2] ?? "";
    const start = (match.index ?? 0) + (match[1]?.length ?? 0);
    const end = start + raw.length;
    const command = commands.find((item) => item.value === raw);
    const mention = mentions.find((item) => item.value === raw);
    if (raw.startsWith("/")) {
      tokens.push({
        type: "command",
        id: command?.id ?? raw.slice(1),
        label: command?.label ?? raw.slice(1),
        raw,
        start,
        end,
      });
    } else if (raw.startsWith("@")) {
      tokens.push({
        type: "mention",
        id: mention?.id ?? raw.slice(1),
        label: mention?.label ?? raw.slice(1),
        raw,
        start,
        end,
      });
    }
    match = matcher.exec(text);
  }
  return tokens;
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

async function* simulatedReply(message: ComposerMessage, signal: AbortSignal) {
  const prompt = message.text.toLocaleLowerCase();
  const intro = message.thinking
    ? "I reviewed the request and separated the main decision from the supporting detail. "
    : "";
  const body =
    prompt.includes("draft") || prompt.includes("reply")
      ? "Hi team, here is the launch plan in one view. Owners and dates are set, with the remaining risks called out separately. Please review the open items before the next checkpoint and flag anything that could change the launch decision."
      : prompt.includes("launch") || prompt.includes("checklist")
        ? "Tighten the launch checklist around three decisions: the owner of each open risk, the evidence needed to close it, and the rollback trigger. Anything that does not change one of those decisions can wait until after launch."
        : prompt.includes("checkout") || prompt.includes("retry") || prompt.includes("bug")
          ? "Start with the checkout retry path. Reuse the original idempotency key on every retry so a timeout cannot create a second charge. Then add a focused test for the timeout and retry sequence, and confirm the first response is replayed instead of charging twice."
          : "Here is a concise starting point based on the context you provided. Confirm the owner, the deadline and the single outcome that matters most, then turn each dependency into a concrete next step. Add a source with @ when the answer needs more specific evidence.";
  const text = intro + body;
  const words = text.split(/(\s+)/);
  for (let index = 0; index < words.length; index += 4) {
    await wait(64, signal);
    yield words.slice(index, index + 4).join("");
  }
}

function ReplyText({
  text,
  reduced,
}: {
  text: string;
  reduced: boolean;
}) {
  const paced = usePacedReveal(text, reduced);
  return (
    <AiMarkdown
      className={styles.replyCopy}
      text={paced.text}
    />
  );
}

function formatSize(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

const effortOptions: Array<{
  value: ComposerEffort;
  label: string;
  note: string;
}> = [
  { value: "low", label: "Low", note: "Fast" },
  { value: "medium", label: "Medium", note: "Balanced" },
  { value: "high", label: "High", note: "Thorough" },
  { value: "xhigh", label: "Xhigh", note: "Deep" },
  { value: "max", label: "Max", note: "Maximum" },
];

export const AiComposer = forwardRef<HTMLDivElement, AiComposerProps>(
  function AiComposer(
    {
      onSend,
      greeting = "How can I help?",
      suggestions = sampleSuggestions,
      models = sampleModels,
      defaultModel,
      placeholder = "Ask anything, / for commands, @ to add context",
      maxLength = 4000,
      commands = sampleCommands,
      mentions = sampleMentions,
      upload,
      onAttachSource,
      transcribe,
      labels,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const reduced = useReducedMotion() ?? false;
    const baseId = useId();
    const rootRef = useRef<HTMLDivElement>(null);
    const threadRef = useRef<HTMLOListElement>(null);
    const threadPinned = useRef(true);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const attachTriggerRef = useRef<HTMLButtonElement>(null);
    const modelTriggerRef = useRef<HTMLButtonElement>(null);
    const attachMenuRef = useRef<HTMLDivElement>(null);
    const modelMenuRef = useRef<HTMLDivElement>(null);
    const recorderRef = useRef<MediaRecorder | null>(null);
    const dictationCancelled = useRef(false);
    const streamRef = useRef<{ controller: AbortController; id: number } | null>(null);
    const dictationController = useRef<AbortController | null>(null);
    const uploadControllers = useRef(new Map<string, AbortController>());
    const previewUrls = useRef(new Set<string>());
    const composingRef = useRef(false);
    const [text, setText] = useState("");
    const [modelId, setModelId] = useState(defaultModel ?? models[0]?.id ?? "");
    const [effort, setEffort] = useState<ComposerEffort>(
      models.find((item) => item.id === (defaultModel ?? models[0]?.id))?.defaultEffort ?? "medium",
    );
    const [webSearch, setWebSearch] = useState(false);
    const [thinking, setThinking] = useState(false);
    const [attachments, setAttachments] = useState<UploadItem[]>([]);
    const [picker, setPicker] = useState<{ type: "command" | "mention"; start: number; query: string } | null>(null);
    const [pickerActive, setPickerActive] = useState(0);
    const [menu, setMenu] = useState<"attach" | "model" | null>(null);
    const [turns, setTurns] = useState<ThreadTurn[]>([]);
    const [streamingId, setStreamingId] = useState<number | null>(null);
    const [streamProgress, setStreamProgress] = useState(0);
    const [recording, setRecording] = useState(false);
    const [dragging, setDragging] = useState(false);
    const [announcement, setAnnouncement] = useState("");
    const nextId = useRef(1);
    const copyFeedback = useCopyFeedback();

    const model = models.find((item) => item.id === modelId) ?? models[0];
    const tokens = useMemo(
      () => tokenize(text, commands, mentions),
      [commands, mentions, text],
    );
    const uploading = attachments.some((item) => item.status === "uploading");
    const overLimit = text.length > maxLength;
    const canSend =
      !streamingId &&
      !uploading &&
      !overLimit &&
      (text.trim().length > 0 || attachments.length > 0);
    const pickerGroups = useMemo<
      Array<{
        id: string;
        label: string;
        options: Array<ComposerCommand | ComposerMention>;
      }>
    >(() => {
      if (!picker) return [];
      const needle = picker.query.toLocaleLowerCase();
      if (picker.type === "command") {
        const options = commands.filter((item) =>
          `${item.label} ${item.value} ${item.description ?? ""}`
            .toLocaleLowerCase()
            .includes(needle),
        );
        return options.length
          ? [{ id: "commands", label: "Commands", options }]
          : [];
      }
      const options = mentions.filter((item) =>
        `${item.label} ${item.value} ${item.description ?? ""}`
          .toLocaleLowerCase()
          .includes(needle),
      );
      const files = options.filter((item) => item.kind === "file");
      const docs = options.filter((item) => item.kind !== "file");
      return [
        ...(files.length
          ? [{ id: "files", label: "Files", options: files }]
          : []),
        ...(docs.length
          ? [{ id: "docs", label: "Docs", options: docs }]
          : []),
      ];
    }, [commands, mentions, picker]);
    const pickerOptions = useMemo(
      () => pickerGroups.flatMap((group) => group.options),
      [pickerGroups],
    );

    const copy: ResolvedComposerLabels = {
      message: "Message",
      hint: "Enter sends, Shift Enter adds a line, slash opens commands, and at mentions context.",
      send: "Send message",
      stop: "Stop generating",
      attach: "Attach files",
      dictation: "Dictate",
      simulated: "Sample reply shown. No message was sent to a service.",
      newChat: "Start a new chat",
      copy: "Copy reply",
      copied: "Reply copied",
      retry: "Retry",
      ...labels,
    };

    useEffect(() => {
      if (!menu) return;
      const close = (event: PointerEvent) => {
        if (!rootRef.current?.contains(event.target as Node)) setMenu(null);
      };
      const menuNode = menu === "attach" ? attachMenuRef.current : modelMenuRef.current;
      const trigger = menu === "attach" ? attachTriggerRef.current : modelTriggerRef.current;
      const frame = requestAnimationFrame(() => {
        menuNode
          ?.querySelector<HTMLButtonElement>('[role^="menuitem"]:not(:disabled)')
          ?.focus();
      });
      const onKeyDown = (event: globalThis.KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault();
          setMenu(null);
          trigger?.focus();
          return;
        }
        if (
          (event.key === "ArrowLeft" || event.key === "ArrowRight") &&
          document.activeElement instanceof HTMLElement
        ) {
          const effortGroup = document.activeElement.closest<HTMLElement>("[data-effort]");
          if (effortGroup) {
            const options = Array.from(
              effortGroup.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"),
            );
            if (!options.length) return;
            event.preventDefault();
            const current = options.indexOf(document.activeElement as HTMLButtonElement);
            const direction = event.key === "ArrowRight" ? 1 : -1;
            options[(current + direction + options.length) % options.length]?.focus();
            return;
          }
        }
        if (!menuNode || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
        const items = Array.from(
          menuNode.querySelectorAll<HTMLButtonElement>('[role^="menuitem"]:not(:disabled)'),
        );
        if (!items.length) return;
        event.preventDefault();
        const current = items.indexOf(document.activeElement as HTMLButtonElement);
        const direction = event.key === "ArrowDown" ? 1 : -1;
        const next = (current + direction + items.length) % items.length;
        items[next]?.focus();
      };
      document.addEventListener("pointerdown", close);
      document.addEventListener("keydown", onKeyDown);
      return () => {
        cancelAnimationFrame(frame);
        document.removeEventListener("pointerdown", close);
        document.removeEventListener("keydown", onKeyDown);
      };
    }, [menu]);

    useEffect(
      () => () => {
        streamRef.current?.controller.abort();
        dictationController.current?.abort();
        for (const controller of uploadControllers.current.values()) {
          controller.abort();
        }
        uploadControllers.current.clear();
        for (const url of previewUrls.current) {
          if (typeof URL.revokeObjectURL === "function") URL.revokeObjectURL(url);
        }
        previewUrls.current.clear();
      },
      [],
    );

    useEffect(() => {
      const thread = threadRef.current;
      if (thread && threadPinned.current) thread.scrollTop = thread.scrollHeight;
    }, [turns]);

    useLayoutEffect(() => {
      const field = textareaRef.current;
      if (!field) return;
      field.style.height = "0px";
      const nextHeight = Math.min(field.scrollHeight, 176);
      field.style.height = `${nextHeight}px`;
      field.style.overflowY = field.scrollHeight > 176 ? "auto" : "hidden";
      if (field.scrollHeight <= 176) field.scrollTop = 0;
    }, [text]);

    useEffect(() => {
      if (streamingId === null) return;
      setAnnouncement("Reply in progress");
    }, [streamingId]);

    function setFieldText(next: string) {
      setText(next);
      const caret = textareaRef.current?.selectionStart ?? next.length;
      const before = next.slice(0, caret);
      const trigger = /(?:^|\s)([/@])([\w-]*)$/.exec(before);
      if (trigger) {
        setPicker({
          type: trigger[1] === "/" ? "command" : "mention",
          start: caret - (trigger[2]?.length ?? 0) - 1,
          query: trigger[2] ?? "",
        });
        setPickerActive(0);
      } else {
        setPicker(null);
      }
    }

    function onChange(event: ChangeEvent<HTMLTextAreaElement>) {
      setFieldText(event.target.value);
    }

    function choosePicker(index: number) {
      const option = pickerOptions[index];
      if (!picker || !option) return;
      const field = textareaRef.current;
      const caret = field?.selectionStart ?? text.length;
      const value = "value" in option ? option.value : "";
      const next = text.slice(0, picker.start) + value + text.slice(caret);
      const nextCaret = picker.start + value.length;
      setText(next);
      setPicker(null);
      requestAnimationFrame(() => {
        field?.focus();
        field?.setSelectionRange(nextCaret, nextCaret);
      });
    }

    function removeRange(start: number, end: number) {
      const next = text.slice(0, start) + text.slice(end);
      setText(next);
      setPicker(null);
      requestAnimationFrame(() => {
        textareaRef.current?.focus();
        textareaRef.current?.setSelectionRange(start, start);
      });
    }

    function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
      if (composingRef.current || event.nativeEvent.isComposing) return;
      if (picker && pickerOptions.length) {
        if (event.key === "ArrowDown") {
          event.preventDefault();
          setPickerActive((current) => (current + 1) % pickerOptions.length);
          return;
        }
        if (event.key === "ArrowUp") {
          event.preventDefault();
          setPickerActive((current) => (current - 1 + pickerOptions.length) % pickerOptions.length);
          return;
        }
        if (event.key === "Tab" || event.key === "Enter") {
          event.preventDefault();
          choosePicker(pickerActive);
          return;
        }
        if (event.key === "Escape") {
          event.preventDefault();
          setPicker(null);
          return;
        }
      }
      if (event.key === "Escape") {
        if (recording) {
          dictationCancelled.current = true;
          recorderRef.current?.stop();
          return;
        }
        if (dictationController.current) {
          dictationController.current.abort();
          dictationController.current = null;
          setAnnouncement("Dictation cancelled");
          return;
        }
        if (streamingId !== null) {
          stopStreaming();
          return;
        }
      }
      const field = event.currentTarget;
      const caret = field.selectionStart;
      const adjacent = tokens.find((token) =>
        event.key === "Backspace"
          ? caret === token.end
          : event.key === "Delete"
            ? caret === token.start
            : false,
      );
      if (adjacent) {
        event.preventDefault();
        removeRange(adjacent.start, adjacent.end);
        return;
      }
      if (event.key === "ArrowLeft") {
        const token = tokens.find((item) => caret === item.end);
        if (token) {
          event.preventDefault();
          field.setSelectionRange(token.start, token.start);
        }
      } else if (event.key === "ArrowRight") {
        const token = tokens.find((item) => caret === item.start);
        if (token) {
          event.preventDefault();
          field.setSelectionRange(token.end, token.end);
        }
      } else if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        if (canSend) void send();
      }
    }

    function clearPreviewUrls() {
      for (const url of previewUrls.current) {
        if (typeof URL.revokeObjectURL === "function") URL.revokeObjectURL(url);
      }
      previewUrls.current.clear();
    }

    async function addFiles(files: File[]) {
      for (const file of files) {
        const id = `${file.name}-${file.size}-${nextId.current++}`;
        const controller = new AbortController();
        uploadControllers.current.set(id, controller);
        const previewUrl =
          file.type.startsWith("image/") && typeof URL.createObjectURL === "function"
            ? URL.createObjectURL(file)
            : undefined;
        if (previewUrl) previewUrls.current.add(previewUrl);
        const item: UploadItem = {
          id,
          name: file.name,
          size: file.size,
          kind: file.type.startsWith("image/") ? "image" : "file",
          file,
          previewUrl,
          status: upload ? "uploading" : "ready",
          progress: upload ? 0 : 1,
        };
        setAttachments((current) => [...current, item]);
        if (!upload) continue;
        try {
          const result = await upload(file, {
            signal: controller.signal,
            onProgress: (progress) => {
              setAttachments((current) =>
                current.map((entry) =>
                  entry.id === id
                    ? { ...entry, progress: Math.min(Math.max(progress, 0), 1) }
                    : entry,
                ),
              );
            },
          });
          if (controller.signal.aborted) continue;
          setAttachments((current) =>
            current.map((entry) =>
              entry.id === id
                ? { ...entry, ...result, status: "ready", progress: 1 }
                : entry,
            ),
          );
          setAnnouncement(`${file.name} uploaded`);
        } catch (reason) {
          if (isAbortError(reason) || controller.signal.aborted) continue;
          setAttachments((current) =>
            current.map((entry) =>
              entry.id === id
                ? {
                    ...entry,
                    status: "error",
                    error: reason instanceof Error ? reason.message : "Upload failed",
                  }
                : entry,
            ),
          );
        } finally {
          uploadControllers.current.delete(id);
        }
      }
    }

    function removeAttachment(id: string) {
      uploadControllers.current.get(id)?.abort();
      const current = attachments.find((item) => item.id === id);
      if (current?.previewUrl) {
        if (typeof URL.revokeObjectURL === "function") URL.revokeObjectURL(current.previewUrl);
        previewUrls.current.delete(current.previewUrl);
      }
      setAttachments((current) => current.filter((item) => item.id !== id));
    }

    function onPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
      const pasted = event.clipboardData.getData("text/plain");
      const files = Array.from(event.clipboardData.files);
      if (files.length) {
        event.preventDefault();
        void addFiles(files);
        return;
      }
      if (pasted.length > 800) {
        event.preventDefault();
        setAnnouncement("Long paste added as an attachment");
        setAttachments((current) => [
          ...current,
          {
            id: `paste-${nextId.current++}`,
            name: "Pasted text",
            size: pasted.length,
            kind: "text",
            text: pasted,
            status: "ready",
            progress: 1,
          },
        ]);
      }
    }

    function onDrop(event: DragEvent<HTMLDivElement>) {
      event.preventDefault();
      setDragging(false);
      const files = Array.from(event.dataTransfer.files);
      if (files.length) void addFiles(files);
    }

    function stopStreaming() {
      const active = streamRef.current;
      if (!active) return;
      active.controller.abort();
      streamRef.current = null;
      setStreamingId(null);
      setStreamProgress(0);
      setTurns((current) =>
        current.map((turn) =>
          turn.id === active.id
            ? { ...turn, status: "stopped", complete: true }
            : turn,
        ),
      );
      setAnnouncement("Reply stopped");
    }

    async function send(retryTurn?: ThreadTurn) {
      if (!retryTurn && !canSend) return;
      if (!model) return;
      const messageText = text.trim();
      const message: ComposerMessage =
        retryTurn?.message ?? {
          text: messageText,
          tokens: tokenize(messageText, commands, mentions),
          attachments: attachments
            .filter((item) => item.status === "ready")
            .map(({
              status: _status,
              progress: _progress,
              error: _error,
              previewUrl: _previewUrl,
              ...item
            }) => item),
          files: attachments
            .map((item) => item.file)
            .filter((file): file is File => Boolean(file)),
          model,
          effort,
          webSearch,
          thinking,
        };
      const id = retryTurn?.id ?? nextId.current++;
      if (retryTurn) {
        setTurns((current) =>
          current.map((turn) =>
            turn.id === id
              ? { ...turn, reply: "", complete: false, status: "streaming", error: undefined }
              : turn,
          ),
        );
      } else {
        setTurns((current) => [
          ...current,
          { id, message, reply: "", complete: false, status: "streaming" },
        ]);
        setText("");
        setAttachments([]);
        clearPreviewUrls();
        setPicker(null);
      }
      setMenu(null);
      streamRef.current?.controller.abort();
      const controller = new AbortController();
      streamRef.current = { controller, id };
      threadPinned.current = true;
      setStreamingId(id);
      setStreamProgress(0.08);
      setAnnouncement("Reply in progress");

      try {
        const result = onSend
          ? onSend(message, { signal: controller.signal })
          : simulatedReply(message, controller.signal);
        const awaited =
          result && "then" in result
            ? await result
            : result;
        if (controller.signal.aborted) return;
        if (
          awaited &&
          typeof awaited === "object" &&
          Symbol.asyncIterator in awaited
        ) {
          for await (const chunk of awaited) {
            if (controller.signal.aborted) return;
            setStreamProgress((current) =>
              Math.min(0.9, current + Math.max(0.04, chunk.length / 420)),
            );
            setTurns((current) =>
              current.map((turn) =>
                turn.id === id ? { ...turn, reply: turn.reply + chunk } : turn,
              ),
            );
          }
        }
        if (controller.signal.aborted) return;
        setStreamProgress(1);
        setTurns((current) =>
          current.map((turn) =>
            turn.id === id
              ? { ...turn, status: "done", complete: true }
              : turn,
          ),
        );
        setAnnouncement(
          onSend ? "Reply finished" : `${copy.simulated} Reply finished.`,
        );
      } catch (reason) {
        if (isAbortError(reason) || controller.signal.aborted) return;
        setTurns((current) =>
          current.map((turn) =>
            turn.id === id
              ? {
                  ...turn,
                  status: "error",
                  complete: true,
                  error: reason instanceof Error ? reason.message : "Reply failed",
                }
              : turn,
          ),
        );
        setAnnouncement("Reply failed");
      } finally {
        if (streamRef.current?.controller === controller) {
          streamRef.current = null;
          setStreamingId(null);
          setStreamProgress(0);
        }
      }
    }

    async function toggleDictation() {
      if (!transcribe) return;
      if (recording) {
        dictationCancelled.current = false;
        recorderRef.current?.stop();
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
        setAnnouncement("Dictation is not available in this browser");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        const chunks: Blob[] = [];
        recorder.ondataavailable = (event) => {
          if (event.data.size) chunks.push(event.data);
        };
        recorder.onstop = async () => {
          for (const track of stream.getTracks()) track.stop();
          setRecording(false);
          if (dictationCancelled.current) {
            dictationCancelled.current = false;
            return;
          }
          dictationController.current?.abort();
          const controller = new AbortController();
          dictationController.current = controller;
          try {
            const transcript = await transcribe(new Blob(chunks, { type: recorder.mimeType }), {
              signal: controller.signal,
            });
            if (transcript) {
              const next = `${text}${text && !text.endsWith(" ") ? " " : ""}${transcript}`;
              setFieldText(next);
              setAnnouncement("Dictation added");
            }
          } catch (reason) {
            if (!isAbortError(reason)) setAnnouncement("Dictation failed");
          } finally {
            if (dictationController.current === controller) {
              dictationController.current = null;
            }
          }
        };
        recorderRef.current = recorder;
        dictationCancelled.current = false;
        recorder.start();
        setRecording(true);
        setAnnouncement("Recording");
      } catch {
        setAnnouncement("Microphone access was not available");
      }
    }

    const mirrorParts: ReactNode[] = [];
    let cursor = 0;
    for (const token of tokens) {
      if (token.start > cursor) mirrorParts.push(text.slice(cursor, token.start));
      mirrorParts.push(
        <mark key={`${token.start}-${token.raw}`} data-token={token.type}>
          {token.raw}
        </mark>,
      );
      cursor = token.end;
    }
    if (cursor < text.length) mirrorParts.push(text.slice(cursor));

    const ratio = maxLength ? Math.min(text.length / maxLength, 1) : 0;
    const currentEffort =
      effortOptions.find((option) => option.value === effort) ?? effortOptions[1];
    const sendLabel = streamingId !== null
      ? copy.stop
      : uploading
        ? "Send after uploads finish"
        : overLimit
          ? "Send with the message over the limit"
          : copy.send;

    async function attachSource(kind: "drive" | "github" | "screenshot") {
      if (!onAttachSource) return;
      const controller = new AbortController();
      setMenu(null);
      try {
        const added = await onAttachSource(kind, { signal: controller.signal });
        setAttachments((current) => [
          ...current,
          ...added.map((item) => ({
            ...item,
            status: "ready" as const,
            progress: 1,
          })),
        ]);
        setAnnouncement(`${added.length} item${added.length === 1 ? "" : "s"} added`);
      } catch (reason) {
        if (!isAbortError(reason)) setAnnouncement("The source could not be added");
      }
      requestAnimationFrame(() => textareaRef.current?.focus());
    }

    function openMentionPicker() {
      setMenu(null);
      const separator = text && !/\s$/.test(text) ? " " : "";
      const next = `${text}${separator}@`;
      const caret = next.length;
      setText(next);
      setPicker({
        type: "mention",
        start: next.length - 1,
        query: "",
      });
      setPickerActive(0);
      requestAnimationFrame(() => {
        textareaRef.current?.focus();
        textareaRef.current?.setSelectionRange(caret, caret);
      });
    }

    function startNewChat() {
      const active = streamRef.current;
      if (active) {
        active.controller.abort();
        streamRef.current = null;
      }
      for (const controller of uploadControllers.current.values()) controller.abort();
      uploadControllers.current.clear();
      if (recording) {
        dictationCancelled.current = true;
        recorderRef.current?.stop();
      }
      clearPreviewUrls();
      threadPinned.current = true;
      setTurns([]);
      setText("");
      setAttachments([]);
      setPicker(null);
      setMenu(null);
      setStreamingId(null);
      setStreamProgress(0);
      setAnnouncement(copy.newChat);
      copyFeedback.reset();
      requestAnimationFrame(() => textareaRef.current?.focus());
    }

    return (
      <div
        {...props}
        ref={(node) => {
          rootRef.current = node;
          if (typeof forwardedRef === "function") forwardedRef(node);
          else if (forwardedRef) forwardedRef.current = node;
        }}
        className={[
          styles.root,
          turns.length ? styles.active : "",
          className,
        ].filter(Boolean).join(" ")}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false);
        }}
        onDrop={onDrop}
        data-dragging={dragging || undefined}
      >
        <AnimatePresence initial={false}>
          {turns.length ? (
            <motion.button
              key="new-chat"
              type="button"
              className={styles.newChat}
              aria-label={copy.newChat}
              title={copy.newChat}
              initial={reduced ? false : { opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.88 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { ...motionTokens.spring.snappy }
              }
              onClick={startNewChat}
            >
              <SquarePen size={16} aria-hidden="true" />
            </motion.button>
          ) : null}
        </AnimatePresence>

        {turns.length === 0 ? (
          <motion.div
            className={styles.greeting}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : {
                    duration: motionTokens.duration.standard,
                    ease: [...motionTokens.ease.enter],
                  }
            }
          >
            <h2>{greeting}</h2>
          </motion.div>
        ) : (
          <ol
            ref={threadRef}
            className={styles.thread}
            onScroll={(event) => {
              const thread = event.currentTarget;
              threadPinned.current =
                thread.scrollHeight - thread.scrollTop - thread.clientHeight < 48;
            }}
          >
            {turns.map((turn) => {
              const replyKey = `reply-${turn.id}`;
              const copied =
                copyFeedback.state === "copied" &&
                copyFeedback.activeKey === replyKey;
              return (
              <motion.li
                key={turn.id}
                className={styles.turn}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { ...motionTokens.spring.snappy }
                }
              >
                <motion.div
                  className={styles.userBubble}
                  initial={reduced ? false : { opacity: 0, y: 7, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { ...motionTokens.spring.snappy }
                  }
                >
                  <p>{turn.message.text || "Shared attachments"}</p>
                  {turn.message.attachments.length ? (
                    <div className={styles.sentFiles}>
                      {turn.message.attachments.map((item) => (
                        <span key={item.id}><Paperclip size={12} />{item.name}</span>
                      ))}
                    </div>
                  ) : null}
                </motion.div>
                <div className={styles.reply} data-status={turn.status}>
                  <div className={styles.replyHead}>
                    <span className={styles.replyMark} aria-hidden="true">
                      {turn.message.model.mark ?? <Sparkles size={14} />}
                    </span>
                    <span>{turn.message.model.name}</span>
                  </div>
                  {turn.reply ? (
                    <ReplyText text={turn.reply} reduced={reduced} />
                  ) : turn.status === "streaming" ? (
                    <p className={styles.replyThinking}>
                      <span data-ai-shimmer="">Thinking</span>
                    </p>
                  ) : null}
                  {turn.status === "stopped" ? (
                    <p className={styles.turnStatus}>Stopped</p>
                  ) : null}
                  {turn.status === "error" ? (
                    <div className={styles.turnError} role="alert">
                      <CircleAlert size={14} aria-hidden="true" />
                      <span>{turn.error}</span>
                    </div>
                  ) : null}
                  {turn.status !== "streaming" ? (
                    <div className={styles.replyActions}>
                      {turn.reply ? (
                        <button
                          type="button"
                          className={styles.copyButton}
                          aria-label={copied ? copy.copied : copy.copy}
                          title={copied ? copy.copied : copy.copy}
                          onClick={() => {
                            void copyFeedback.copy(turn.reply, replyKey).then((ok) => {
                              setAnnouncement(ok ? copy.copied : "Copy failed");
                            });
                          }}
                        >
                          {copied ? (
                            <Check size={14} aria-hidden="true" />
                          ) : (
                            <Copy size={14} aria-hidden="true" />
                          )}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className={styles.retryButton}
                        onClick={() => void send(turn)}
                      >
                        <RotateCcw size={14} aria-hidden="true" />
                        <span>{copy.retry}</span>
                      </button>
                    </div>
                  ) : null}
                </div>
              </motion.li>
              );
            })}
          </ol>
        )}

        <motion.div
          className={styles.dock}
          layout
          transition={
            reduced ? { duration: 0 } : { ...motionTokens.spring.smooth }
          }
        >
        <div className={styles.composer}>
          <AnimatePresence initial={false}>
            {picker && pickerOptions.length ? (
              <motion.div
                key="picker"
                id={`${baseId}-picker`}
                className={styles.picker}
                role="listbox"
                aria-label={picker.type === "command" ? "Commands" : "Files and docs"}
                initial={reduced ? false : { opacity: 0, y: 6, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  reduced
                    ? undefined
                    : {
                        opacity: 0,
                        y: 4,
                        scale: 0.985,
                        transition: {
                          duration: motionTokens.duration.exit,
                          ease: [...motionTokens.ease.exit],
                        },
                      }
                }
                transition={
                  reduced
                    ? { duration: 0 }
                    : { ...motionTokens.spring.smooth }
                }
              >
                {pickerGroups.map((group) => (
                  <div
                    key={group.id}
                    className={styles.pickerGroup}
                    role="group"
                    aria-label={group.label}
                  >
                    {pickerGroups.length > 1 ? (
                      <p className={styles.pickerGroupLabel}>{group.label}</p>
                    ) : null}
                    {group.options.map((option) => {
                      const index = pickerOptions.indexOf(option);
                      const active = index === pickerActive;
                      return (
                        <button
                          key={option.id}
                          id={`${baseId}-pick-${option.id}`}
                          type="button"
                          role="option"
                          aria-selected={active}
                          data-active={active || undefined}
                          onPointerDown={(event) => event.preventDefault()}
                          onPointerMove={() => setPickerActive(index)}
                          onClick={() => choosePicker(index)}
                        >
                          <span className={styles.pickerIcon} aria-hidden="true">
                            {picker.type === "command" ? (
                              commandIcon("icon" in option ? option.icon : undefined)
                            ) : "kind" in option && option.kind === "file" ? (
                              <FileCode size={16} />
                            ) : (
                              <BookOpen size={16} />
                            )}
                          </span>
                          <span className={styles.pickerOptionText}>
                            <strong>
                              {picker.type === "command"
                                ? option.value
                                : option.label}
                            </strong>
                            <small>
                              {option.description ??
                                (picker.type === "mention" ? option.value : "")}
                            </small>
                          </span>
                          {active ? (
                            <Check
                              className={styles.pickerCheck}
                              size={14}
                              aria-hidden="true"
                            />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </motion.div>
            ) : null}
          </AnimatePresence>

          <AnimatePresence initial={false}>
            {menu === "attach" ? (
              <motion.div
                key="attach"
                ref={attachMenuRef}
                className={styles.menu}
                role="menu"
                aria-label="Add context"
                initial={reduced ? false : { opacity: 0, y: 6, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  reduced
                    ? undefined
                    : {
                        opacity: 0,
                        y: 4,
                        scale: 0.985,
                        transition: {
                          duration: motionTokens.duration.exit,
                          ease: [...motionTokens.ease.exit],
                        },
                      }
                }
                transition={
                  reduced
                    ? { duration: 0 }
                    : { ...motionTokens.spring.smooth }
                }
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                    setMenu(null);
                  }
                }}
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenu(null);
                    fileInputRef.current?.click();
                  }}
                >
                  <Upload size={16} aria-hidden="true" />
                  <span>Upload file</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!onAttachSource}
                  onClick={() => void attachSource("drive")}
                >
                  <Cloud size={16} aria-hidden="true" />
                  <span>Add from Google Drive</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!onAttachSource}
                  onClick={() => void attachSource("github")}
                >
                  <GitBranch size={16} aria-hidden="true" />
                  <span>Add from GitHub</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!onAttachSource}
                  onClick={() => void attachSource("screenshot")}
                >
                  <Camera size={16} aria-hidden="true" />
                  <span>Take a screenshot</span>
                </button>
                <div className={styles.menuSeparator} role="separator" />
                <button type="button" role="menuitem" onClick={openMentionPicker}>
                  <AtSign size={16} aria-hidden="true" />
                  <span>Mention a file or doc</span>
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <AnimatePresence initial={false}>
            {menu === "model" && models.length ? (
              <motion.div
                key="model"
                ref={modelMenuRef}
                className={styles.modelMenu}
                role="menu"
                aria-label="Model and effort"
                initial={reduced ? false : { opacity: 0, y: 6, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  reduced
                    ? undefined
                    : {
                        opacity: 0,
                        y: 4,
                        scale: 0.985,
                        transition: {
                          duration: motionTokens.duration.exit,
                          ease: [...motionTokens.ease.exit],
                        },
                      }
                }
                transition={
                  reduced
                    ? { duration: 0 }
                    : { ...motionTokens.spring.smooth }
                }
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                    setMenu(null);
                  }
                }}
              >
                <div className={styles.modelList}>
                  {models.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={item.id === modelId}
                      data-active={item.id === modelId || undefined}
                      onClick={() => {
                        setModelId(item.id);
                        setEffort(item.defaultEffort ?? "medium");
                        setAnnouncement(`${item.name} selected`);
                      }}
                    >
                      <span className={styles.modelMark} aria-hidden="true">
                        {item.mark ?? <Sparkles size={15} />}
                      </span>
                      <span className={styles.modelOptionText}>
                        <strong>{item.name}</strong>
                        <small>{item.note}</small>
                      </span>
                      {item.id === modelId ? (
                        <Check size={14} aria-hidden="true" />
                      ) : null}
                    </button>
                  ))}
                </div>
                <div className={styles.effortHeader}>
                  <span>Effort</span>
                  <small>{currentEffort?.note}</small>
                </div>
                <div
                  className={styles.effort}
                  role="group"
                  aria-label="Effort"
                  data-effort=""
                >
                  {effortOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={effort === option.value}
                      onClick={() => {
                        setEffort(option.value);
                        setAnnouncement(
                          `${model?.name ?? "Model"} effort ${option.label}`,
                        );
                      }}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {attachments.length ? (
            <div className={styles.attachments}>
              {attachments.map((item) => (
                <span key={item.id} className={styles.attachment} data-status={item.status}>
                  <span className={styles.attachmentMedia}>
                    {item.previewUrl ? (
                      <img src={item.previewUrl} alt="" />
                    ) : item.kind === "image" ? (
                      <Image size={16} aria-hidden="true" />
                    ) : (
                      <FileText size={16} aria-hidden="true" />
                    )}
                    <span className={styles.uploadRing} aria-hidden="true">
                      {item.status === "ready" ? (
                        <Check size={10} />
                      ) : item.status === "error" ? (
                        <CircleAlert size={10} />
                      ) : (
                        <svg viewBox="0 0 20 20" aria-hidden="true">
                          <circle cx="10" cy="10" r="7" />
                          <circle
                            cx="10"
                            cy="10"
                            r="7"
                            style={{ strokeDashoffset: 44 - 44 * item.progress }}
                          />
                        </svg>
                      )}
                    </span>
                  </span>
                  <span className={styles.attachmentText}>
                    <strong>{item.name}</strong>
                    <small>
                      {item.status === "uploading"
                        ? `${Math.round(item.progress * 100)}%`
                        : item.status === "error"
                          ? item.error ?? "Upload failed"
                          : item.size
                            ? formatSize(item.size)
                            : "Attached"}
                    </small>
                  </span>
                  <button
                    type="button"
                    aria-label={
                      item.status === "uploading"
                        ? `Cancel upload ${item.name}`
                        : `Remove ${item.name}`
                    }
                    onClick={() => removeAttachment(item.id)}
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}

          <div className={styles.field}>
            <div className={styles.mirror} aria-hidden="true">
              {text ? mirrorParts : <span>{placeholder}</span>}
            </div>
            <textarea
              ref={textareaRef}
              aria-label={copy.message}
              aria-describedby={`${baseId}-hint`}
              aria-controls={picker ? `${baseId}-picker` : undefined}
              aria-activedescendant={
                picker && pickerOptions[pickerActive]
                  ? `${baseId}-pick-${pickerOptions[pickerActive]?.id}`
                  : undefined
              }
              value={text}
              rows={1}
              placeholder=""
              spellCheck
              onChange={onChange}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
              onCompositionStart={() => {
                composingRef.current = true;
              }}
              onCompositionEnd={(event) => {
                composingRef.current = false;
                setFieldText(event.currentTarget.value);
              }}
            />
          </div>

          <div className={styles.toolbar}>
            <div className={styles.toolbarLeft}>
              <button
                ref={attachTriggerRef}
                type="button"
                className={styles.iconButton}
                aria-label={copy.attach}
                aria-haspopup="menu"
                aria-expanded={menu === "attach"}
                onClick={() => setMenu(menu === "attach" ? null : "attach")}
              >
                <Plus size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={styles.toolChip}
                aria-pressed={webSearch}
                aria-label="Web search"
                title="Web search"
                onClick={() => {
                  setWebSearch((current) => !current);
                  setAnnouncement(!webSearch ? "Web search on" : "Web search off");
                }}
              >
                <Globe size={16} aria-hidden="true" />
                <span>Web search</span>
              </button>
              <button
                type="button"
                className={styles.toolChip}
                aria-pressed={thinking}
                aria-label="Extended thinking"
                title="Extended thinking"
                onClick={() => {
                  setThinking((current) => !current);
                  setAnnouncement(!thinking ? "Extended thinking on" : "Extended thinking off");
                }}
              >
                <Lightbulb size={16} aria-hidden="true" />
                <span>Extended thinking</span>
              </button>
            </div>

            <div className={styles.toolbarRight}>
              {ratio >= 0.8 ? (
                <span className={styles.counter} data-warning={ratio >= 0.95 || overLimit || undefined}>
                  <svg viewBox="0 0 20 20" aria-hidden="true">
                    <circle cx="10" cy="10" r="7" />
                    <circle cx="10" cy="10" r="7" style={{ strokeDashoffset: 44 - 44 * ratio }} />
                  </svg>
                  <span>{maxLength - text.length}</span>
                </span>
              ) : null}

              <button
                ref={modelTriggerRef}
                type="button"
                className={styles.modelChip}
                aria-label={`Model: ${model?.name ?? "Model"}, ${currentEffort?.label ?? effort} effort`}
                aria-haspopup="menu"
                aria-expanded={menu === "model"}
                onClick={() => setMenu(menu === "model" ? null : "model")}
              >
                <span className={styles.modelMark} aria-hidden="true">
                  {model?.mark ?? <Sparkles size={15} />}
                </span>
                <motion.span
                  className={styles.modelChipLabel}
                  layout
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { ...motionTokens.spring.morph }
                  }
                >
                  <span className={styles.modelName}>
                    {model?.short ?? model?.name ?? "Model"}
                  </span>
                  <span className={styles.modelEffort}>
                    {currentEffort?.label ?? effort}
                  </span>
                </motion.span>
                <ChevronDown
                  className={styles.modelChevron}
                  size={13}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                className={styles.iconButton}
                aria-label={copy.dictation}
                aria-pressed={recording}
                disabled={!transcribe}
                title={!transcribe ? "Provide a transcription adapter to enable dictation" : undefined}
                onClick={() => void toggleDictation()}
              >
                {recording ? (
                  <Square size={13} aria-hidden="true" />
                ) : (
                  <Mic size={16} aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                className={styles.sendButton}
                data-streaming={streamingId !== null || undefined}
                aria-label={sendLabel}
                aria-disabled={streamingId === null && !canSend}
                onClick={() => {
                  if (streamingId !== null) stopStreaming();
                  else if (canSend) void send();
                }}
              >
                <AnimatePresence initial={false}>
                  <motion.span
                    key={streamingId !== null ? "stop" : "send"}
                    className={styles.sendGlyph}
                    initial={
                      reduced
                        ? false
                        : {
                            opacity: 0,
                            scale: 0.58,
                            y: streamingId !== null ? 5 : -5,
                          }
                    }
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{
                      opacity: 0,
                      scale: 0.58,
                      y: streamingId !== null ? -5 : 5,
                      transition: {
                        duration: reduced ? 0 : motionTokens.duration.exit,
                        ease: [...motionTokens.ease.exit],
                      },
                    }}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { ...motionTokens.spring.snappy }
                    }
                  >
                    {streamingId !== null ? (
                      <Square size={12} fill="currentColor" aria-hidden="true" />
                    ) : (
                      <ArrowUp size={18} strokeWidth={2} aria-hidden="true" />
                    )}
                  </motion.span>
                </AnimatePresence>
                <AnimatePresence initial={false}>
                  {streamingId !== null ? (
                    <motion.svg
                      key="progress"
                      className={styles.progressRing}
                      viewBox="0 0 40 40"
                      initial={reduced ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{
                        opacity: 0,
                        transition: {
                          duration: reduced ? 0 : motionTokens.duration.exit,
                        },
                      }}
                      transition={
                        reduced
                          ? { duration: 0 }
                          : { ...motionTokens.spring.snappy }
                      }
                      aria-hidden="true"
                    >
                      <circle className={styles.progressTrack} cx="20" cy="20" r="17" />
                      <circle
                        className={styles.progressArc}
                        cx="20"
                        cy="20"
                        r="17"
                        pathLength={100}
                        strokeDasharray={100}
                        strokeDashoffset={100 - streamProgress * 100}
                      />
                    </motion.svg>
                  ) : null}
                </AnimatePresence>
              </button>
            </div>
          </div>
        </div>
        </motion.div>

        {turns.length === 0 && suggestions.length ? (
          <div className={styles.suggestions}>
            {suggestions.slice(0, 3).map((suggestion) => (
              <button
                key={suggestion.id}
                type="button"
                onClick={() => {
                  setFieldText(suggestion.prompt);
                  requestAnimationFrame(() => textareaRef.current?.focus());
                }}
              >
                <span className={styles.suggestionIcon} aria-hidden="true">
                  {suggestionIcon(suggestion.icon)}
                </span>
                <span>{suggestion.label}</span>
              </button>
            ))}
          </div>
        ) : null}

        <input
          ref={fileInputRef}
          className={styles.fileInput}
          type="file"
          multiple
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            if (files.length) void addFiles(files);
            setMenu(null);
            requestAnimationFrame(() => textareaRef.current?.focus());
          }}
        />
        <span id={`${baseId}-hint`} className={styles.srOnly}>
          {copy.hint}
        </span>
        <span className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </span>
      </div>
    );
  },
);
