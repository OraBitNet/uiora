"use client";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Copy,
  Database,
  FileText,
  MessageSquarePlus,
  Orbit,
  Paperclip,
  Pencil,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  SquarePen,
  ThumbsDown,
  ThumbsUp,
  Timer,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { HoverCard } from "../../hover-card/hover-card";
import {
  AiMarkdown,
  isAbortError,
  safeExternalUrl,
  useInView,
  usePacedReveal,
} from "../../lib/ai-stream";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./ai-chat.module.css";

export interface ChatModel {
  id: string;
  name: string;
  note?: string;
  mark?: ReactNode;
}

export interface ChatAttachment {
  name: string;
  size?: number;
  type?: string;
  file?: File;
}

export interface ChatSource {
  id: string;
  title: string;
  site?: string;
  domain?: string;
  url?: string;
  date?: string;
  snippet?: string;
  icon?: ReactNode;
}

export interface ChatTool {
  id: string;
  name: string;
  status: "running" | "done" | "error";
  summary?: string;
  sources?: ChatSource[];
  input?: string;
  output?: string;
}

export interface ChatMessage {
  id?: string;
  role: "user" | "assistant";
  content: string;
  attachments?: ChatAttachment[];
  model?: ChatModel;
  reasoning?: string;
  thoughtFor?: number;
  tools?: ChatTool[];
  sources?: ChatSource[];
  status?: "thinking" | "streaming" | "done" | "stopped" | "error";
}

export interface ChatHistoryItem {
  id: string;
  title: string;
  group?: string;
  messages: ChatMessage[];
}

export interface ChatSuggestion {
  label: string;
  prompt?: string;
  icon?: "database" | "timer" | "activity" | "search" | ReactNode;
}

export type ChatStreamEvent =
  | { type: "reasoning"; delta: string }
  | { type: "reasoning-end"; seconds?: number }
  | { type: "tool"; tool: ChatTool }
  | { type: "sources"; sources: ChatSource[] }
  | { type: "text"; delta: string }
  | { type: "error"; message: string };

export type ChatRespond = (
  messages: ChatMessage[],
  options: { signal: AbortSignal; model: ChatModel },
) => AsyncIterable<ChatStreamEvent>;

export interface ChatLabels {
  newChat: string;
  greeting: string;
  placeholder: string;
  send: string;
  stop: string;
  reasoning: string;
  thinking: string;
  retry: string;
  edit: string;
  copy: string;
  simulated: string;
  attachFiles: string;
  jumpLatest: string;
  copyMessage: string;
  good: string;
  bad: string;
  previousVersion: string;
  nextVersion: string;
  stopped: string;
  cancel: string;
  sendEdit: string;
}

export interface AiChatProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onChange"> {
  respond?: ChatRespond;
  models?: ChatModel[];
  defaultModel?: string;
  initialMessages?: ChatMessage[];
  title?: string;
  history?: ChatHistoryItem[];
  suggestions?: ChatSuggestion[];
  greeting?: string;
  placeholder?: string;
  autoPlay?: boolean;
  onFeedback?: (
    message: ChatMessage,
    value: "up" | "down" | null,
  ) => void;
  onModelChange?: (model: ChatModel) => void;
  onNewChat?: () => void;
  onMessagesChange?: (messages: ChatMessage[]) => void;
  labels?: Partial<ChatLabels>;
}

interface ReplyVersion {
  id: number;
  userIndex: number;
  content: string;
  model: ChatModel;
  reasoning: string;
  thoughtFor?: number;
  tools: ChatTool[];
  sources: ChatSource[];
  status: "thinking" | "streaming" | "done" | "stopped" | "error";
  error?: string;
  feedback: "up" | "down" | null;
}

interface ChatTurn {
  id: number;
  userVersions: string[];
  userAttachments: ChatAttachment[][];
  userIndex: number;
  replies: ReplyVersion[];
  replyIndex: number;
  editing: boolean;
}

const defaultModels: ChatModel[] = [
  { id: "atlas", name: "Atlas Pro", note: "Balanced", mark: <Sparkles size={14} /> },
  { id: "atlas-fast", name: "Atlas Fast", note: "Quick answers", mark: <Zap size={14} /> },
  { id: "orbit", name: "Orbit", note: "Deep analysis", mark: <Orbit size={14} /> },
];

const defaultSuggestions: ChatSuggestion[] = [
  {
    label: "Plan a safe rollout for a new feature",
    prompt:
      "Plan a safe rollout for a new `feature flag` without disrupting active sessions.",
    icon: "activity",
  },
  {
    label: "Define rollback thresholds for the launch",
    prompt: "What should trigger an automatic rollback?",
    icon: "timer",
  },
  {
    label: "Review the launch checklist",
    prompt: "Review the launch checklist and call out missing safeguards.",
    icon: "search",
  },
];

const rolloutGuide: ChatSource = {
  id: "guide",
  title: "Rollout guide",
  site: "Product handbook",
  domain: "handbook.example",
  url: "https://handbook.example/rollout",
  snippet: "Start with a small group, verify recovery, then raise access gradually.",
};

const launchReview: ChatSource = {
  id: "review",
  title: "Launch review notes",
  domain: "workspace.example",
  snippet: "Owners agreed on a Friday checkpoint and a Monday review.",
};

const defaultSources: ChatSource[] = [rolloutGuide, launchReview];

const metricSources: ChatSource[] = [
  {
    id: "metrics",
    title: "Launch telemetry",
    site: "Metrics workspace",
    domain: "metrics.example",
    snippet:
      "The canary stayed below 1.5 times the previous error baseline with a p95 of 390 ms.",
  },
  rolloutGuide,
];

const defaultHistory: ChatHistoryItem[] = [
  {
    id: "launch-readiness",
    title: "Launch readiness review",
    group: "This week",
    messages: [
      {
        role: "user",
        content: "Review the launch readiness checklist.",
      },
      {
        role: "assistant",
        content:
          "The checklist covers ownership, monitoring, and the fallback path. Add a clear stop condition for the canary and make the rollback owner visible in the launch channel. [1]",
        model: defaultModels[0],
        reasoning:
          "I compared the checklist with the incident recovery notes and looked for missing decision points.",
        thoughtFor: 3,
        sources: [rolloutGuide],
        status: "done",
      },
    ],
  },
  {
    id: "support-signals",
    title: "Summarize support signals",
    group: "Last week",
    messages: [
      {
        role: "user",
        content: "What changed in customer support this week?",
      },
      {
        role: "assistant",
        content:
          "Billing questions fell after the invoice update, while setup questions clustered around workspace permissions. The clearest next step is to rewrite the permission step and link it from the setup checklist. [2]",
        model: defaultModels[0],
        thoughtFor: 2,
        sources: [launchReview],
        status: "done",
      },
    ],
  },
];

const previewPrompts = [
  "Plan a safe rollout for a new `feature flag` without disrupting active sessions.",
  "What should trigger an automatic rollback?",
] as const;

function suggestionIcon(icon: ChatSuggestion["icon"]) {
  if (icon === "database") return <Database size={15} />;
  if (icon === "timer") return <Timer size={15} />;
  if (icon === "activity") return <Sparkles size={15} />;
  if (icon === "search") return <Search size={15} />;
  return icon ?? <Sparkles size={15} />;
}

function plainTitle(value: string) {
  return value
    .replace(/[`*_#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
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

function scriptedReply(prompt: string) {
  if (/rollback|threshold|automatic/i.test(prompt)) {
    return {
      reasoning:
        "The rollback decision should use signals already visible during a canary window. I will keep the trigger simple enough to act on under pressure.",
      thoughtFor: 2,
      tool: {
        id: "metrics",
        name: "Query metrics",
        summary: "12.5k checks",
        input: "window: 15m\ncohort: 5%",
        output: "12,480 checks · 0.8% failed requests · p95 390 ms",
        sources: metricSources,
      },
      sources: metricSources,
      text:
        "Roll back automatically when either signal stays outside its threshold for five minutes:\n\n- Failed requests are more than **1.5x** the previous week. [2]\n- p95 latency remains above **450 ms**. [1]\n\nUse one config for both the dashboard and the on-call path:\n\n```ts\nexport const rollback = {\n  failedRequestRatio: 1.5,\n  p95Ms: 450,\n  window: \"5m\",\n};\n```\n\nIf a gate fails, keep the current cohort and return traffic to the previous path. Do not wait for the Monday review. [2]",
    };
  }

  return {
    reasoning:
      "A staged rollout needs one owner, measurable checkpoints, and a recovery path before access expands.",
    thoughtFor: 2,
    tool: {
      id: "search",
      name: "Search workspace",
      summary: "2 sources",
      sources: defaultSources,
    },
    sources: defaultSources,
    text:
      "Start with a **staged rollout** behind a small cohort, then expand only after the recovery path is verified. [1]\n\n1. Name one owner for the rollout.\n2. Measure completion and failed requests together.\n3. Keep the previous path available until the Monday review. [2]\n\nPut the gates in one place so every surface reads the same threshold:\n\n```ts\nexport const rolloutGate = {\n  cohort: 0.05,\n  minSamples: 1200,\n  fallback: true,\n};\n```\n\nExpand in two steps. The handbook recommends a Friday checkpoint and a Monday decision. [2]",
  };
}

async function* simulatedChat(
  model: ChatModel,
  signal: AbortSignal,
  prompt = "",
): AsyncGenerator<ChatStreamEvent> {
  const script = scriptedReply(prompt);
  const reasoning = script.reasoning;
  for (let index = 0; index < reasoning.length; index += 18) {
    await wait(42, signal);
    yield { type: "reasoning", delta: reasoning.slice(index, index + 18) };
  }
  yield { type: "reasoning-end", seconds: script.thoughtFor };
  yield {
    type: "tool",
    tool: {
      ...script.tool,
      status: "running",
      summary:
        script.tool.id === "search"
          ? "Looking through launch notes"
          : "Aggregating canary checks",
    },
  };
  await wait(430, signal);
  yield { type: "sources", sources: script.sources };
  yield {
    type: "tool",
    tool: { ...script.tool, status: "done" },
  };
  const text = script.text;
  const words = text.split(/(\s+)/);
  for (let index = 0; index < words.length; index += 4) {
    await wait(52, signal);
    yield { type: "text", delta: words.slice(index, index + 4).join("") };
  }
  yield {
    type: "tool",
    tool: { ...script.tool, status: "done" },
  };
  void model;
}

function normalizeTurns(
  messages: ChatMessage[],
  fallbackModel: ChatModel,
  nextId: { current: number },
): ChatTurn[] {
  const turns: ChatTurn[] = [];
  let pending: ChatTurn | null = null;
  for (const message of messages) {
    if (message.role === "user") {
      pending = {
        id: nextId.current++,
        userVersions: [message.content],
        userAttachments: [message.attachments ?? []],
        userIndex: 0,
        replies: [],
        replyIndex: 0,
        editing: false,
      };
      turns.push(pending);
    }
    if (message.role === "assistant") {
      if (!pending) {
        pending = {
          id: nextId.current++,
          userVersions: [""],
          userAttachments: [[]],
          userIndex: 0,
          replies: [],
          replyIndex: 0,
          editing: false,
        };
        turns.push(pending);
      }
      pending.replies.push({
        id: nextId.current++,
        userIndex: pending.userIndex,
        content: message.content,
        model: message.model ?? fallbackModel,
        reasoning: message.reasoning ?? "",
        thoughtFor: message.thoughtFor,
        tools: message.tools ?? [],
        sources: message.sources ?? [],
        status: message.status ?? "done",
        feedback: null,
      });
      pending.replyIndex = pending.replies.length - 1;
    }
  }
  return turns;
}

function flattenTurns(turns: ChatTurn[]): ChatMessage[] {
  return turns.flatMap((turn) => {
    const userIndex = Math.min(turn.userIndex, turn.userVersions.length - 1);
    const reply = turn.replies[turn.replyIndex];
    const messages: ChatMessage[] = [
      {
        role: "user",
        content: turn.userVersions[userIndex] ?? "",
        attachments: turn.userAttachments[userIndex] ?? [],
      },
    ];
    if (reply) {
      messages.push({
        role: "assistant",
        content: reply.content,
        model: reply.model,
        reasoning: reply.reasoning,
        thoughtFor: reply.thoughtFor,
        tools: reply.tools,
        sources: reply.sources,
        status: reply.status,
      });
    }
    return messages;
  });
}

function AssistantMarkdown({
  content,
  sources,
  reduced,
  streaming,
}: {
  content: string;
  sources: ChatSource[];
  reduced: boolean;
  streaming: boolean;
}) {
  const paced = usePacedReveal(content, reduced, streaming);
  return (
    <AiMarkdown
      className={styles.answer}
      text={paced.text}
      highlightCode
      renderCitation={(number) => {
        const source = sources[number - 1];
        if (!source) return <span className={styles.plainCitation}>{number}</span>;
        const href = safeExternalUrl(source.url);
        const label = `Source ${number}: ${source.title}${source.domain ? `, ${source.domain}` : ""}`;
        const trigger = href ? (
          <a
            className={styles.citation}
            href={href}
            target="_blank"
            rel="noreferrer"
            aria-label={label}
          >
            {number}
          </a>
        ) : (
          <button
            className={styles.citation}
            type="button"
            aria-label={label}
          >
            {number}
          </button>
        );
        return (
          <HoverCard
            side="top"
            align="center"
            content={
              <div className={styles.sourcePreview}>
                <strong>{source.title}</strong>
                <span>{source.domain ?? source.site}</span>
                {source.snippet ? <p>{source.snippet}</p> : null}
                {href ? (
                  <a href={href} target="_blank" rel="noreferrer">
                    Open source <ArrowRight size={12} />
                  </a>
                ) : null}
              </div>
            }
          >
            {trigger}
          </HoverCard>
        );
      }}
    />
  );
}

function UserMessageText({ content }: { content: string }) {
  const parts = content.split(/(`[^`]+`)/g);
  return (
    <p className={styles.bubbleText}>
      {parts.map((part, index) =>
        part.startsWith("`") && part.endsWith("`") ? (
          <code key={index} className={styles.inlineCode}>
            {part.slice(1, -1)}
          </code>
        ) : (
          part
        ),
      )}
    </p>
  );
}

function formatFileSize(size?: number) {
  if (size === undefined) return "";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function ReasoningBlock({
  content,
  thinking,
  thoughtFor,
  labels,
}: {
  content: string;
  thinking: boolean;
  thoughtFor?: number;
  labels: Pick<ChatLabels, "reasoning" | "thinking">;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const canOpen = Boolean(content) && !thinking;
  const label = thinking
    ? labels.thinking
    : thoughtFor !== undefined
      ? `Thought for ${thoughtFor}s`
      : labels.reasoning;

  return (
    <div className={styles.reasoning}>
      <button
        className={styles.thoughtButton}
        type="button"
        disabled={!canOpen}
        aria-expanded={canOpen ? open : undefined}
        aria-controls={canOpen ? panelId : undefined}
        onClick={() => setOpen((current) => !current)}
      >
        <span data-ai-shimmer={thinking ? "" : undefined}>{label}</span>
        {canOpen ? (
          <ChevronRight
            className={styles.thoughtChevron}
            data-open={open || undefined}
            size={14}
            aria-hidden="true"
          />
        ) : null}
      </button>
      {content ? (
        <div
          id={panelId}
          className={styles.reasoningPanel}
          data-open={open || undefined}
          aria-hidden={!open}
        >
          <div className={styles.reasoningInner}>
            <p>{content}</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ToolItem({ tool }: { tool: ChatTool }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const hasDetails = Boolean(
    tool.sources?.length || tool.input || tool.output,
  );
  const statusLabel =
    tool.status === "running"
      ? "Running"
      : tool.status === "error"
        ? "Failed"
        : "Done";

  return (
    <div className={styles.tool}>
      <button
        className={styles.toolChip}
        type="button"
        data-status={tool.status}
        disabled={!hasDetails}
        aria-expanded={hasDetails ? open : undefined}
        aria-controls={hasDetails ? panelId : undefined}
        onClick={() => setOpen((current) => !current)}
      >
        <span className={styles.toolIcon} data-status={tool.status}>
          {tool.status === "running" ? (
            <span className={styles.spinner} />
          ) : tool.status === "error" ? (
            <CircleAlert size={14} aria-hidden="true" />
          ) : (
            <Wrench size={14} aria-hidden="true" />
          )}
        </span>
        <span className={styles.toolName}>{tool.name}</span>
        {tool.summary ? (
          <span className={styles.toolSummary}>{tool.summary}</span>
        ) : null}
        <span className={styles.srOnly}>{statusLabel}</span>
        {hasDetails ? (
          <ChevronRight
            className={styles.toolChevron}
            data-open={open || undefined}
            size={13}
            aria-hidden="true"
          />
        ) : null}
      </button>
      {hasDetails ? (
        <div
          id={panelId}
          className={styles.toolPanel}
          data-open={open || undefined}
          aria-hidden={!open}
        >
          <div className={styles.toolPanelInner}>
            {tool.input ? (
              <div className={styles.toolSection}>
                <span>Input</span>
                <pre className={styles.toolCode}>{tool.input}</pre>
              </div>
            ) : null}
            {tool.output ? (
              <div className={styles.toolSection}>
                <span>Output</span>
                <pre className={styles.toolCode}>{tool.output}</pre>
              </div>
            ) : null}
            {tool.sources?.length ? (
              <ul className={styles.sourceList}>
                {tool.sources.map((source, index) => {
                  const href = safeExternalUrl(source.url);
                  const content = (
                    <>
                      <FileText size={14} aria-hidden="true" />
                      <span className={styles.sourceRowTitle}>
                        {source.title}
                      </span>
                      <span className={styles.sourceRowDomain}>
                        {source.domain ?? source.site}
                      </span>
                    </>
                  );
                  return (
                    <li key={`${source.id}-${index}`}>
                      {href ? (
                        <a
                          className={styles.sourceRow}
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {content}
                        </a>
                      ) : (
                        <span className={styles.sourceRow}>{content}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export const AiChat = forwardRef<HTMLDivElement, AiChatProps>(
  function AiChat(
    {
      respond,
      models = defaultModels,
      defaultModel,
      initialMessages = [],
      title,
      history: historyProp,
      suggestions = defaultSuggestions,
      greeting = "What are we working on?",
      placeholder = "Ask anything",
      autoPlay = !respond && initialMessages.length === 0,
      onFeedback,
      onModelChange,
      onNewChat,
      onMessagesChange,
      labels,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const reduced = useReducedMotion() ?? false;
    const nextId = useRef(1);
    const initialModel = models.find((item) => item.id === defaultModel) ?? models[0];
    const [model, setModel] = useState<ChatModel>(
      initialModel ?? { id: "model", name: "Model" },
    );
    const [rootRef, visible] = useInView<HTMLDivElement>();
    const [turns, setTurns] = useState<ChatTurn[]>(() =>
      normalizeTurns(initialMessages, initialModel ?? { id: "model", name: "Model" }, nextId),
    );
    const [draft, setDraft] = useState("");
    const [draftFiles, setDraftFiles] = useState<ChatAttachment[]>([]);
    const [modelOpen, setModelOpen] = useState(false);
    const [historyOpen, setHistoryOpen] = useState(false);
    const [chatTitle, setChatTitle] = useState(title ?? "");
    const [activeStream, setActiveStream] = useState<number | null>(null);
    const [stick, setStick] = useState(true);
    const [announcement, setAnnouncement] = useState("");
    const [chatKey, setChatKey] = useState("current");
    const controllerRef = useRef<AbortController | null>(null);
    const scrollerRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const fileRef = useRef<HTMLInputElement>(null);
    const historyTriggerRef = useRef<HTMLButtonElement>(null);
    const modelTriggerRef = useRef<HTMLButtonElement>(null);
    const historyMenuRef = useRef<HTMLDivElement>(null);
    const modelMenuRef = useRef<HTMLDivElement>(null);
    const startedInitial = useRef(false);
    const snapshots = useRef(new Map<string, ChatTurn[]>());
    const scrollPositions = useRef(new Map<string, number>());
    const pendingScroll = useRef<number | null>(null);
    const currentChatId = useRef("current");
    const followFrame = useRef<number | null>(null);
    const following = useRef(false);
    const lastScrollTop = useRef(0);
    const autoRun = useRef(autoPlay);
    const disposed = useRef(false);

    const history =
      historyProp ??
      (!respond && initialMessages.length === 0 ? defaultHistory : []);
    const simulated = !respond;

    const copy: ChatLabels = {
      newChat: "New chat",
      greeting,
      placeholder,
      send: "Send message",
      stop: "Stop reply",
      reasoning: "Reasoning",
      thinking: "Thinking",
      retry: "Retry",
      edit: "Edit message",
      copy: "Copy answer",
      simulated: "Sample conversation shown. No model request was sent.",
      attachFiles: "Attach files",
      jumpLatest: "Jump to latest",
      copyMessage: "Copy message",
      good: "Good response",
      bad: "Bad response",
      previousVersion: "Previous version",
      nextVersion: "Next version",
      stopped: "Stopped",
      cancel: "Cancel",
      sendEdit: "Send edit",
      ...labels,
    };

    const visibleMessages = useMemo(() => flattenTurns(turns), [turns]);
    const derivedTitle = plainTitle(
      chatTitle ||
        turns[0]?.userVersions[0] ||
        title ||
        "New conversation",
    );

    useEffect(() => {
      disposed.current = false;
      return () => {
        disposed.current = true;
        if (followFrame.current !== null) {
          window.cancelAnimationFrame(followFrame.current);
        }
        controllerRef.current?.abort();
      };
    }, []);

    useEffect(() => {
      const settling = turns.some((turn) =>
        turn.replies.some(
          (reply) => reply.status === "thinking" || reply.status === "streaming",
        ),
      );
      if (visibleMessages.length && !settling) {
        onMessagesChange?.(visibleMessages);
      }
      // Notify only when the settled visible branch changes.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [turns]);

    useEffect(() => {
      if (!modelOpen && !historyOpen) return;
      const closeOnPointer = (event: PointerEvent) => {
        const target = event.target as Node;
        const inHistory =
          historyMenuRef.current?.contains(target) ||
          historyTriggerRef.current?.contains(target);
        const inModel =
          modelMenuRef.current?.contains(target) ||
          modelTriggerRef.current?.contains(target);

        if (!inHistory) {
          setHistoryOpen(false);
        }
        if (!inModel) {
          setModelOpen(false);
        }
      };
      const closeOnKey = (event: globalThis.KeyboardEvent) => {
        if (event.key === "Escape") {
          setModelOpen(false);
          setHistoryOpen(false);
        }
      };
      document.addEventListener("pointerdown", closeOnPointer);
      document.addEventListener("keydown", closeOnKey);
      return () => {
        document.removeEventListener("pointerdown", closeOnPointer);
        document.removeEventListener("keydown", closeOnKey);
      };
    }, [historyOpen, modelOpen]);

    useEffect(() => {
      const field = textareaRef.current;
      if (!field) return;
      field.style.height = "0px";
      field.style.height = `${Math.min(field.scrollHeight, 160)}px`;
    }, [draft]);

    useEffect(() => {
      const node = scrollerRef.current;
      if (!node) return;
      if (pendingScroll.current !== null) {
        following.current = false;
        if (followFrame.current !== null) {
          window.cancelAnimationFrame(followFrame.current);
          followFrame.current = null;
        }
        const target =
          pendingScroll.current < 0
            ? node.scrollHeight
            : Math.min(pendingScroll.current, node.scrollHeight);
        node.scrollTop = target;
        lastScrollTop.current = node.scrollTop;
        setStick(node.scrollHeight - target - node.clientHeight < 48);
        pendingScroll.current = null;
        return;
      }
      if (!stick) return;
      if (reduced || typeof requestAnimationFrame === "undefined") {
        node.scrollTop = node.scrollHeight;
        lastScrollTop.current = node.scrollTop;
        return;
      }
      if (followFrame.current !== null) return;

      following.current = true;
      const tick = () => {
        const current = scrollerRef.current;
        if (!current || !following.current) {
          followFrame.current = null;
          return;
        }
        const target = Math.max(
          0,
          current.scrollHeight - current.clientHeight,
        );
        const distance = target - current.scrollTop;
        if (distance <= 0.5) {
          current.scrollTop = target;
          following.current = false;
          followFrame.current = null;
          return;
        }
        current.scrollTop += Math.max(1, distance * 0.22);
        followFrame.current = window.requestAnimationFrame(tick);
      };
      followFrame.current = window.requestAnimationFrame(tick);
    }, [reduced, stick, turns]);

    useEffect(() => {
      if (
        !respond &&
        !initialMessages.length &&
        visible &&
        autoPlay &&
        !reduced &&
        !turns.length &&
        !startedInitial.current
      ) {
        startedInitial.current = true;
        autoRun.current = true;
        const timer = window.setTimeout(async () => {
          if (!autoRun.current || disposed.current) return;
          await sendPrompt(previewPrompts[0]);
          if (!autoRun.current || disposed.current) return;
          await new Promise<void>((resolve) => {
            window.setTimeout(resolve, 420);
          });
          if (!autoRun.current || disposed.current) return;
          await sendPrompt(previewPrompts[1]);
        }, 550);
        return () => window.clearTimeout(timer);
      }
      // The sample conversation plays once and yields on the first interaction.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [autoPlay, initialMessages.length, reduced, respond, turns.length, visible]);

    useEffect(() => {
      if (!startedInitial.current && initialMessages.length) {
        const last = turns.at(-1);
        if (last && !last.replies.length) {
          startedInitial.current = true;
          void runReply(
            last.id,
            flattenTurns(turns),
            model,
            "append",
            last.userIndex,
          );
        }
      }
      // A trailing user message is answered when mounted.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    function updateTurn(turnId: number, update: (turn: ChatTurn) => ChatTurn) {
      setTurns((current) =>
        current.map((turn) => (turn.id === turnId ? update(turn) : turn)),
      );
    }

    function stopReply() {
      const active = controllerRef.current;
      if (!active) return;
      active.abort();
      controllerRef.current = null;
      setActiveStream(null);
      setTurns((current) =>
        current.map((turn) => ({
          ...turn,
          replies: turn.replies.map((reply, index) =>
            index === turn.replyIndex && (reply.status === "thinking" || reply.status === "streaming")
              ? { ...reply, status: "stopped" }
              : reply,
          ),
        })),
      );
      setAnnouncement("Reply stopped");
    }

    async function runReply(
      turnId: number,
      messages: ChatMessage[],
      replyModel: ChatModel,
      mode: "append" | "retry" | "fresh",
      explicitUserIndex?: number,
    ) {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      const replyId = nextId.current++;
      const reply: ReplyVersion = {
        id: replyId,
        userIndex:
          explicitUserIndex ??
          turns.find((turn) => turn.id === turnId)?.userIndex ??
          0,
        content: "",
        model: replyModel,
        reasoning: "",
        tools: [],
        sources: [],
        status: "thinking",
        feedback: null,
      };

      setTurns((current) =>
        current.map((turn) => {
          if (turn.id !== turnId) return turn;
          const replies =
            mode === "fresh"
              ? [reply]
              : [...turn.replies, reply];
          return {
            ...turn,
            replies,
            replyIndex: replies.length - 1,
            editing: false,
          };
        }),
      );
      setActiveStream(turnId);
      setStick(true);
      setAnnouncement("Reply started");

      const apply = (update: (item: ReplyVersion) => ReplyVersion) => {
        setTurns((current) =>
          current.map((turn) =>
            turn.id === turnId
              ? {
                  ...turn,
                  replies: turn.replies.map((item) =>
                    item.id === replyId ? update(item) : item,
                  ),
                }
              : turn,
          ),
        );
      };

      try {
        const stream = respond
          ? respond(messages, { signal: controller.signal, model: replyModel })
          : simulatedChat(
              replyModel,
              controller.signal,
              messages.at(-1)?.content ?? "",
            );
        for await (const event of stream) {
          if (controller.signal.aborted) return;
          if (event.type === "reasoning") {
            apply((item) => ({
              ...item,
              reasoning: item.reasoning + event.delta,
              status: "thinking",
            }));
          } else if (event.type === "reasoning-end") {
            apply((item) => ({
              ...item,
              thoughtFor: event.seconds,
              status: item.content ? "streaming" : "thinking",
            }));
          } else if (event.type === "tool") {
            apply((item) => {
              const exists = item.tools.some((tool) => tool.id === event.tool.id);
              return {
                ...item,
                tools: exists
                  ? item.tools.map((tool) =>
                      tool.id === event.tool.id ? event.tool : tool,
                    )
                  : [...item.tools, event.tool],
              };
            });
          } else if (event.type === "sources") {
            apply((item) => ({ ...item, sources: event.sources }));
          } else if (event.type === "text") {
            apply((item) => ({
              ...item,
              content: item.content + event.delta,
              status: "streaming",
            }));
          } else if (event.type === "error") {
            throw new Error(event.message);
          }
        }
        if (controller.signal.aborted) return;
        apply((item) => ({ ...item, status: "done" }));
        setAnnouncement(respond ? "Reply finished" : `${copy.simulated} Reply finished.`);
      } catch (reason) {
        if (isAbortError(reason) || controller.signal.aborted) return;
        apply((item) => ({
          ...item,
          status: "error",
          error: reason instanceof Error ? reason.message : "Reply failed",
        }));
        setAnnouncement("Reply failed");
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null;
          setActiveStream(null);
        }
      }
    }

    async function sendPrompt(prompt = draft) {
      const textValue = prompt.trim();
      if (!textValue || activeStream !== null) return;
      const attachments = draftFiles;
      const userMessage: ChatMessage = {
        role: "user",
        content: textValue,
        attachments,
      };
      const historyMessages = [...flattenTurns(turns), userMessage];
      const turnId = nextId.current++;
      setTurns((current) => [
        ...current,
        {
          id: turnId,
          userVersions: [textValue],
          userAttachments: [attachments],
          userIndex: 0,
          replies: [],
          replyIndex: 0,
          editing: false,
        },
      ]);
      setDraft("");
      setDraftFiles([]);
      await runReply(turnId, historyMessages, model, "fresh", 0);
    }

    async function editTurn(turnId: number, nextText: string) {
      const textValue = nextText.trim();
      if (!textValue || activeStream !== null) return;
      const turn = turns.find((item) => item.id === turnId);
      if (!turn) return;
      const turnIndex = turns.findIndex((item) => item.id === turnId);
      const nextUserIndex = turn.userVersions.length;
      setTurns((current) =>
        current
          .slice(0, turnIndex + 1)
          .map((item) =>
            item.id === turnId
              ? {
                  ...item,
                  userVersions: [...item.userVersions, textValue],
                  userAttachments: [...item.userAttachments, []],
                  userIndex: nextUserIndex,
                  editing: false,
                }
              : item,
          ),
      );
      const branch = [
        ...flattenTurns(turns.slice(0, turnIndex)),
        userMessage(textValue),
      ];
      await runReply(turnId, branch, model, "retry", nextUserIndex);
    }

    function userMessage(content: string): ChatMessage {
      return { role: "user", content };
    }

    async function retryTurn(turnId: number) {
      const turn = turns.find((item) => item.id === turnId);
      if (!turn || activeStream !== null) return;
      const turnIndex = turns.findIndex((item) => item.id === turnId);
      const user = turn.userVersions[turn.userIndex] ?? "";
      await runReply(
        turnId,
        [
          ...flattenTurns(turns.slice(0, turnIndex)),
          userMessage(user),
        ],
        model,
        "retry",
        turn.userIndex,
      );
    }

    function moveVersion(turnId: number, direction: -1 | 1) {
      setTurns((current) =>
        current.map((turn) => {
          if (turn.id !== turnId || turn.replies.length < 2) return turn;
          const replyIndex = Math.min(
            Math.max(turn.replyIndex + direction, 0),
            turn.replies.length - 1,
          );
          const reply = turn.replies[replyIndex];
          return {
            ...turn,
            replyIndex,
            userIndex:
              reply?.userIndex ??
              Math.min(turn.userIndex, turn.userVersions.length - 1),
          };
        }),
      );
    }

    async function copyText(value: string, label: string) {
      try {
        await navigator.clipboard.writeText(value);
        setAnnouncement(label);
      } catch {
        setAnnouncement("Copy failed");
      }
    }

    function rate(turnId: number, replyId: number, value: "up" | "down") {
      const turn = turns.find((item) => item.id === turnId);
      const reply = turn?.replies.find((item) => item.id === replyId);
      if (!reply) return;
      const nextValue: "up" | "down" | null =
        reply.feedback === value ? null : value;
      setTurns((current) =>
        current.map((turn) =>
          turn.id === turnId
            ? {
                ...turn,
                replies: turn.replies.map((reply) => {
                  if (reply.id !== replyId) return reply;
                  return { ...reply, feedback: nextValue };
                }),
              }
            : turn,
        ),
      );
      onFeedback?.(
        {
          role: "assistant",
          content: reply.content,
          model: reply.model,
          reasoning: reply.reasoning,
          thoughtFor: reply.thoughtFor,
          tools: reply.tools,
          sources: reply.sources,
          status: reply.status,
        },
        nextValue,
      );
      const message = nextValue ? "Feedback recorded" : "Feedback cleared";
      setAnnouncement(simulated ? `${copy.simulated} ${message}.` : message);
    }

    function newChat() {
      controllerRef.current?.abort();
      following.current = false;
      setTurns([]);
      setDraft("");
      setDraftFiles([]);
      setChatTitle("");
      setActiveStream(null);
      setChatKey((current) => `${current}-new`);
      currentChatId.current = "current";
      setHistoryOpen(false);
      setModelOpen(false);
      pendingScroll.current = -1;
      onNewChat?.();
      requestAnimationFrame(() => textareaRef.current?.focus());
    }

    function openHistory(item: ChatHistoryItem) {
      snapshots.current.set(currentChatId.current, turns);
      if (scrollerRef.current) {
        scrollPositions.current.set(
          currentChatId.current,
          scrollerRef.current.scrollTop,
        );
      }
      currentChatId.current = item.id;
      controllerRef.current?.abort();
      setActiveStream(null);
      const restored = snapshots.current.get(item.id) ??
        normalizeTurns(item.messages, model, nextId);
      setTurns(restored);
      setChatTitle(item.title);
      setChatKey(item.id);
      pendingScroll.current = scrollPositions.current.get(item.id) ?? -1;
      setStick(false);
      setHistoryOpen(false);
      setAnnouncement(`Opened ${item.title}`);
      requestAnimationFrame(() => historyTriggerRef.current?.focus());
    }

    function onComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
      if (event.nativeEvent.isComposing) return;
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        void sendPrompt();
      } else if (event.key === "Escape" && activeStream !== null) {
        event.preventDefault();
        stopReply();
      }
    }

    function onFiles(event: ChangeEvent<HTMLInputElement>) {
      const files = Array.from(event.target.files ?? []).map((file) => ({
        name: file.name,
        size: file.size,
        type: file.type,
        file,
      }));
      setDraftFiles((current) => [...current, ...files]);
      event.target.value = "";
      requestAnimationFrame(() => textareaRef.current?.focus());
    }

    function onMenuKeyDown(
      event: KeyboardEvent<HTMLDivElement>,
      close: () => void,
      trigger: React.RefObject<HTMLButtonElement | null>,
    ) {
      const items = Array.from(
        event.currentTarget.querySelectorAll<HTMLButtonElement>('[role^="menuitem"]'),
      );
      if (!items.length) return;
      const current = items.indexOf(document.activeElement as HTMLButtonElement);
      if (event.key === "ArrowDown") {
        event.preventDefault();
        items[(current + 1 + items.length) % items.length]?.focus();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        items[(current - 1 + items.length) % items.length]?.focus();
      } else if (event.key === "Home") {
        event.preventDefault();
        items[0]?.focus();
      } else if (event.key === "End") {
        event.preventDefault();
        items.at(-1)?.focus();
      } else if (event.key === "Escape") {
        event.preventDefault();
        close();
        trigger.current?.focus();
      }
    }

    return (
      <div
        {...props}
        ref={(node) => {
          rootRef.current = node;
          if (typeof forwardedRef === "function") forwardedRef(node);
          else if (forwardedRef) forwardedRef.current = node;
        }}
        className={[styles.root, className].filter(Boolean).join(" ")}
        role="region"
        aria-label={derivedTitle}
        onPointerDown={() => {
          startedInitial.current = true;
          autoRun.current = false;
        }}
      >
        <div className={styles.header}>
          <div className={styles.titleArea}>
            <button
              ref={historyTriggerRef}
              type="button"
              className={styles.titleButton}
              data-open={historyOpen || undefined}
              aria-label={`Chats, current: ${derivedTitle}`}
              aria-haspopup="menu"
              aria-expanded={historyOpen}
              onClick={() => {
                const next = !historyOpen;
                setHistoryOpen(next);
                setModelOpen(false);
                if (next) {
                  requestAnimationFrame(() =>
                    historyMenuRef.current?.querySelector<HTMLButtonElement>("button")?.focus(),
                  );
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setHistoryOpen(true);
                  setModelOpen(false);
                  requestAnimationFrame(() =>
                    historyMenuRef.current?.querySelector<HTMLButtonElement>("button")?.focus(),
                  );
                }
              }}
            >
              <span className={styles.titleText}>{derivedTitle}</span>
              <ChevronDown
                className={styles.chipChevron}
                size={14}
                aria-hidden="true"
              />
            </button>
            <AnimatePresence>
              {historyOpen ? (
                <motion.div
                  ref={historyMenuRef}
                  className={`${styles.menu} ${styles.historyMenu}`}
                  role="menu"
                  aria-label="Chats"
                  initial={
                    reduced
                      ? false
                      : { opacity: 0, scale: 0.98, y: -4 }
                  }
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={
                    reduced
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          scale: 0.98,
                          y: -2,
                          transition: {
                            duration: motionTokens.duration.instant,
                            ease: motionTokens.ease.exit,
                          },
                        }
                  }
                  transition={
                    reduced
                      ? { duration: 0 }
                      : {
                          duration: motionTokens.duration.fast,
                          ease: motionTokens.ease.enter,
                        }
                  }
                  onKeyDown={(event) =>
                    onMenuKeyDown(
                      event,
                      () => setHistoryOpen(false),
                      historyTriggerRef,
                    )
                  }
                >
                <button
                  className={styles.menuItem}
                  type="button"
                  role="menuitem"
                  onClick={newChat}
                >
                  <SquarePen size={15} aria-hidden="true" />
                  <span className={styles.menuName}>{copy.newChat}</span>
                </button>
                {history.length ? (
                  <>
                    <div className={styles.menuSeparator} role="separator" />
                    <p className={styles.menuLabel} role="presentation">
                      Recent chats
                    </p>
                    {history.map((item) => (
                      <button
                        key={item.id}
                        className={styles.menuItem}
                        type="button"
                        role="menuitem"
                        aria-label={`${item.title}${item.group ? `, ${item.group}` : ""}`}
                        onClick={() => openHistory(item)}
                      >
                        <MessageSquarePlus size={15} aria-hidden="true" />
                        <span className={styles.menuName}>{item.title}</span>
                        <span className={styles.menuNote}>
                          {item.group ?? `${item.messages.length} messages`}
                        </span>
                      </button>
                    ))}
                  </>
                ) : null}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>

          <span className={styles.spacer} />

          <div className={styles.modelArea}>
            <motion.button
              ref={modelTriggerRef}
              type="button"
              className={styles.modelChip}
              layout={!reduced}
              transition={
                reduced
                  ? { duration: 0 }
                  : motionTokens.spring.smooth
              }
              data-open={modelOpen || undefined}
              aria-label={`Model: ${model.name}`}
              aria-haspopup="menu"
              aria-expanded={modelOpen}
              onClick={() => {
                const next = !modelOpen;
                setModelOpen(next);
                setHistoryOpen(false);
                if (next) {
                  requestAnimationFrame(() =>
                    modelMenuRef.current?.querySelector<HTMLButtonElement>("button")?.focus(),
                  );
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setModelOpen(true);
                  setHistoryOpen(false);
                  requestAnimationFrame(() =>
                    modelMenuRef.current?.querySelector<HTMLButtonElement>("button")?.focus(),
                  );
                }
              }}
            >
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  key={model.id}
                  className={styles.modelValue}
                  initial={
                    reduced ? false : { opacity: 0, y: 2 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    reduced
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          y: -2,
                          transition: {
                            duration: motionTokens.duration.instant,
                            ease: "linear",
                          },
                        }
                  }
                  transition={
                    reduced
                      ? { duration: 0 }
                      : {
                          duration: motionTokens.duration.fast,
                          ease: motionTokens.ease.enter,
                        }
                  }
                >
                  <span className={styles.modelMark}>
                    {model.mark ?? (
                      <Sparkles size={14} aria-hidden="true" />
                    )}
                  </span>
                  <span className={styles.modelName}>{model.name}</span>
                </motion.span>
              </AnimatePresence>
              <ChevronDown
                className={styles.chipChevron}
                size={14}
                aria-hidden="true"
              />
            </motion.button>
            <AnimatePresence>
              {modelOpen ? (
                <motion.div
                  ref={modelMenuRef}
                  className={`${styles.menu} ${styles.modelMenu}`}
                  role="menu"
                  aria-label="Model"
                  initial={
                    reduced
                      ? false
                      : { opacity: 0, scale: 0.98, y: -4 }
                  }
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={
                    reduced
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          scale: 0.98,
                          y: -2,
                          transition: {
                            duration: motionTokens.duration.instant,
                            ease: motionTokens.ease.exit,
                          },
                        }
                  }
                  transition={
                    reduced
                      ? { duration: 0 }
                      : {
                          duration: motionTokens.duration.fast,
                          ease: motionTokens.ease.enter,
                        }
                  }
                  onKeyDown={(event) =>
                    onMenuKeyDown(
                      event,
                      () => setModelOpen(false),
                      modelTriggerRef,
                    )
                  }
                >
                <p className={styles.menuLabel} role="presentation">
                  Models
                </p>
                {models.map((item) => (
                  <button
                    key={item.id}
                    className={styles.menuItem}
                    type="button"
                    role="menuitemradio"
                    aria-checked={item.id === model.id}
                    aria-label={`${item.name}${item.note ? `, ${item.note}` : ""}`}
                    onClick={() => {
                      setModel(item);
                      setModelOpen(false);
                      onModelChange?.(item);
                      setAnnouncement(`${item.name} selected`);
                      requestAnimationFrame(() => modelTriggerRef.current?.focus());
                    }}
                  >
                    <span className={styles.modelMark}>
                      {item.mark ?? <Sparkles size={14} aria-hidden="true" />}
                    </span>
                    <span className={styles.menuName}>{item.name}</span>
                    {item.note ? (
                      <span className={styles.menuNote}>{item.note}</span>
                    ) : null}
                    {item.id === model.id ? (
                      <span className={styles.menuCheck}>
                        <Check size={14} aria-hidden="true" />
                      </span>
                    ) : null}
                  </button>
                ))}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
          <button
            type="button"
            className={styles.newButton}
            aria-label={copy.newChat}
            title={copy.newChat}
            onClick={newChat}
          >
            <SquarePen size={18} aria-hidden="true" />
          </button>
        </div>

        <div className={styles.body}>
          <div
            ref={scrollerRef}
            className={styles.scroller}
            onScroll={(event) => {
              const node = event.currentTarget;
              const nearBottom =
                node.scrollHeight - node.scrollTop - node.clientHeight < 48;
              if (following.current) {
                if (node.scrollTop < lastScrollTop.current - 2) {
                  following.current = false;
                  if (followFrame.current !== null) {
                    window.cancelAnimationFrame(followFrame.current);
                    followFrame.current = null;
                  }
                  setStick(false);
                }
              } else {
                setStick(nearBottom);
              }
              lastScrollTop.current = node.scrollTop;
            }}
          >
            <div className={styles.content}>
            {!turns.length ? (
              <div className={styles.empty}>
                <h2>{copy.greeting}</h2>
                <ul className={styles.suggestions}>
                  {suggestions.slice(0, 3).map((suggestion) => (
                    <li key={suggestion.label}>
                      <button
                        className={styles.suggestion}
                        type="button"
                        onClick={() => {
                          startedInitial.current = true;
                          autoRun.current = false;
                          void sendPrompt(
                            suggestion.prompt ?? suggestion.label,
                          );
                        }}
                      >
                        {suggestionIcon(suggestion.icon)}
                        <span>{suggestion.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div key={chatKey} className={styles.thread}>
                {turns.map((turn, turnIndex) => {
                const user = turn.userVersions[turn.userIndex] ?? "";
                const reply = turn.replies[turn.replyIndex];
                const busy =
                  reply?.status === "thinking" || reply?.status === "streaming";
                return (
                  <article
                    key={turn.id}
                    className={styles.turn}
                    data-last={
                      turnIndex === turns.length - 1 || undefined
                    }
                    aria-busy={busy}
                  >
                    <div className={styles.turnBody}>
                      <div className={styles.userRow}>
                        {!turn.editing ? (
                          <div className={styles.userActions}>
                            <button
                              className={styles.action}
                              type="button"
                              aria-label={copy.copyMessage}
                              title={copy.copyMessage}
                              onClick={() =>
                                void copyText(user, "Message copied")
                              }
                            >
                              <Copy size={14} aria-hidden="true" />
                            </button>
                            <button
                              className={styles.action}
                              type="button"
                              aria-label={copy.edit}
                              title={copy.edit}
                              onClick={() =>
                                updateTurn(turn.id, (item) => ({
                                  ...item,
                                  editing: true,
                                }))
                              }
                            >
                              <Pencil size={14} aria-hidden="true" />
                            </button>
                          </div>
                        ) : null}
                      {turn.editing ? (
                        <form
                          className={styles.editor}
                          onSubmit={(event) => {
                            event.preventDefault();
                            const form = new FormData(event.currentTarget);
                            void editTurn(turn.id, String(form.get("edit") ?? ""));
                          }}
                        >
                          <textarea
                            name="edit"
                            defaultValue={user}
                            className={styles.editorInput}
                            aria-label={copy.edit}
                            onKeyDown={(event) => {
                              if (event.key === "Escape") {
                                event.preventDefault();
                                updateTurn(turn.id, (item) => ({
                                  ...item,
                                  editing: false,
                                }));
                              } else if (event.key === "Enter" && !event.shiftKey) {
                                event.preventDefault();
                                void editTurn(turn.id, event.currentTarget.value);
                              }
                            }}
                          />
                          <div className={styles.editorBar}>
                            <button
                              className={styles.editorButton}
                              type="button"
                              onClick={() =>
                                updateTurn(turn.id, (item) => ({
                                  ...item,
                                  editing: false,
                                }))
                              }
                            >
                              {copy.cancel}
                            </button>
                            <button
                              className={`${styles.editorButton} ${styles.editorPrimary}`}
                              type="submit"
                            >
                              {copy.sendEdit}
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className={styles.userBubble}>
                          {turn.userAttachments[turn.userIndex]?.length ? (
                            <ul className={styles.bubbleFiles}>
                              {turn.userAttachments[turn.userIndex]?.map((file, fileIndex) => (
                                <li key={`${file.name}-${fileIndex}`}>
                                  <Paperclip size={12} aria-hidden="true" />
                                  <span>{file.name}</span>
                                  <small>{formatFileSize(file.size)}</small>
                                </li>
                              ))}
                            </ul>
                          ) : null}
                          <UserMessageText content={user} />
                        </div>
                      )}
                      </div>
                    </div>

                    {reply ? (
                      <div className={styles.reply} data-status={reply.status}>
                        <div className={styles.replyHead}>
                          <span className={styles.replyMark}>
                            {reply.model.mark ?? (
                              <Sparkles size={14} aria-hidden="true" />
                            )}
                          </span>
                          {reply.reasoning || reply.status === "thinking" ? (
                            <ReasoningBlock
                              content={reply.reasoning}
                              thinking={
                                reply.status === "thinking" &&
                                reply.thoughtFor === undefined
                              }
                              thoughtFor={reply.thoughtFor}
                              labels={copy}
                            />
                          ) : null}
                        </div>

                        {reply.tools.length ? (
                          <div className={styles.tools}>
                            {reply.tools.map((tool) => (
                              <ToolItem key={tool.id} tool={tool} />
                            ))}
                          </div>
                        ) : null}

                        {reply.content ? (
                          <AssistantMarkdown
                            key={reply.id}
                            content={reply.content}
                            sources={reply.sources}
                            reduced={reduced}
                            streaming={reply.status === "streaming"}
                          />
                        ) : reply.status === "error" ? null : (
                          <p className={styles.statusLine}>
                            <span data-ai-shimmer="">{copy.thinking}</span>
                          </p>
                        )}

                        {reply.status === "stopped" ? (
                          <p className={styles.statusLine}>{copy.stopped}</p>
                        ) : null}
                        {reply.status === "error" ? (
                          <div className={styles.error} role="alert">
                            <CircleAlert size={16} aria-hidden="true" />
                            <span className={styles.errorText}>
                              <strong>Reply failed</strong>
                              <span>{reply.error}</span>
                            </span>
                            <button
                              className={styles.retryButton}
                              type="button"
                              onClick={() => void retryTurn(turn.id)}
                            >
                              {copy.retry}
                            </button>
                          </div>
                        ) : null}

                        {reply.status === "done" || reply.status === "stopped" ? (
                          <div className={styles.replyActions}>
                            <button
                              className={styles.action}
                              type="button"
                              aria-label={copy.copy}
                              title={copy.copy}
                              onClick={() => void copyText(reply.content, "Answer copied")}
                            >
                              <Copy size={14} aria-hidden="true" />
                            </button>
                            <button
                              className={styles.action}
                              type="button"
                              aria-label={copy.retry}
                              title={copy.retry}
                              onClick={() => void retryTurn(turn.id)}
                            >
                              <RotateCcw size={14} aria-hidden="true" />
                            </button>
                            <button
                              className={styles.action}
                              type="button"
                              aria-label={copy.good}
                              title={copy.good}
                              aria-pressed={reply.feedback === "up"}
                              onClick={() => rate(turn.id, reply.id, "up")}
                            >
                              <ThumbsUp size={14} aria-hidden="true" />
                            </button>
                            <button
                              className={styles.action}
                              type="button"
                              aria-label={copy.bad}
                              title={copy.bad}
                              aria-pressed={reply.feedback === "down"}
                              onClick={() => rate(turn.id, reply.id, "down")}
                            >
                              <ThumbsDown size={14} aria-hidden="true" />
                            </button>
                            {turn.replies.length > 1 ? (
                              <span className={styles.versions} role="group" aria-label={`Version ${turn.replyIndex + 1} of ${turn.replies.length}`}>
                                <button
                                  className={styles.versionButton}
                                  type="button"
                                  aria-label={copy.previousVersion}
                                  disabled={turn.replyIndex === 0}
                                  onClick={() => moveVersion(turn.id, -1)}
                                >
                                  <ChevronLeft size={14} aria-hidden="true" />
                                </button>
                                <span className={styles.versionCount}>
                                  {turn.replyIndex + 1} / {turn.replies.length}
                                </span>
                                <button
                                  className={styles.versionButton}
                                  type="button"
                                  aria-label={copy.nextVersion}
                                  disabled={turn.replyIndex === turn.replies.length - 1}
                                  onClick={() => moveVersion(turn.id, 1)}
                                >
                                  <ChevronRight size={14} aria-hidden="true" />
                                </button>
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <p className={styles.statusLine}>
                        <span data-ai-shimmer="">{copy.thinking}</span>
                      </p>
                    )}
                  </article>
                );
                })}
              </div>
            )}
          </div>
        </div>

        {!stick && turns.length ? (
          <button
            type="button"
            className={styles.jumpLatest}
            aria-label={copy.jumpLatest}
            title={copy.jumpLatest}
            onClick={() => {
              setStick(true);
            }}
          >
            <ArrowDown size={15} aria-hidden="true" />
          </button>
        ) : null}
        </div>

        <div className={styles.composerDock}>
          <form
            className={styles.composer}
            onSubmit={(event) => {
              event.preventDefault();
              if (activeStream === null) void sendPrompt();
            }}
          >
            {draftFiles.length ? (
              <ul className={styles.attachRow}>
                {draftFiles.map((file, fileIndex) => (
                  <li
                    className={styles.attachChip}
                    key={`${file.name}-${fileIndex}`}
                  >
                    <FileText size={14} aria-hidden="true" />
                    <span className={styles.attachName}>{file.name}</span>
                    <span className={styles.attachSize}>
                      {formatFileSize(file.size)}
                    </span>
                    <button
                      className={styles.attachRemove}
                      type="button"
                      aria-label={`Remove ${file.name}`}
                      onClick={() =>
                        setDraftFiles((current) => current.filter((item) => item !== file))
                      }
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className={styles.composerRow}>
              <button
                className={styles.roundButton}
                type="button"
                aria-label={copy.attachFiles}
                title={copy.attachFiles}
                onClick={() => fileRef.current?.click()}
              >
                <Paperclip size={18} aria-hidden="true" />
              </button>
              <input
                ref={fileRef}
                type="file"
                multiple
                hidden
                tabIndex={-1}
                aria-hidden="true"
                onChange={onFiles}
              />
              <div className={styles.field}>
                <textarea
                  ref={textareaRef}
                  className={styles.composerInput}
                  value={draft}
                  aria-label={copy.placeholder}
                  placeholder={copy.placeholder}
                  rows={1}
                  onChange={(event) => {
                    startedInitial.current = true;
                    autoRun.current = false;
                    setDraft(event.target.value);
                  }}
                  onKeyDown={onComposerKeyDown}
                />
              </div>
              <button
                type={activeStream !== null ? "button" : "submit"}
                className={styles.sendButton}
                data-active={
                  Boolean(draft.trim()) || activeStream !== null || undefined
                }
                aria-label={activeStream !== null ? copy.stop : copy.send}
                aria-disabled={activeStream === null && !draft.trim()}
                onClick={activeStream !== null ? stopReply : undefined}
              >
                {activeStream !== null ? (
                  <Square size={13} aria-hidden="true" />
                ) : (
                  <ArrowUp size={18} aria-hidden="true" />
                )}
              </button>
            </div>
          </form>
        </div>

        <span className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </span>
      </div>
    );
  },
);
