"use client";

import {
  useCallback,
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Check,
  CircleAlert,
  Copy,
  FileText,
  LayoutGrid,
  MessageCircle,
  Plus,
  Search,
  Sparkles,
  Sun,
  UserPlus,
  Users,
} from "lucide-react";
import {
  ClaudeMark,
  GitHubMark,
  LinearMark,
  SlackMark,
  StripeMark,
} from "../../lib/ai-marks";
import {
  AiMarkdown,
  isAbortError,
  safeExternalUrl,
  useInView,
  usePacedReveal,
} from "../../lib/ai-stream";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./ai-command.module.css";

export interface AiCommandItem {
  id: string;
  label: string;
  group?: string;
  icon?: ReactNode;
  meta?: string;
  shortcut?: string;
  keywords?: string[];
  suggested?: boolean;
  onSelect?: () => void;
}

export interface AiCommandSource {
  id: string;
  title: string;
  description?: string;
  mark?: ReactNode;
  href?: string;
}

export interface AiCommandAction {
  id: string;
  label: string;
  meta?: string;
  mark?: ReactNode;
  run?: (signal: AbortSignal) => Promise<string | void>;
  runningLabel?: string;
  doneLabel?: string;
  errorLabel?: string;
  doneMeta?: string;
}

export interface AiCommandAnswer {
  text?: string;
  sources?: AiCommandSource[];
  actions?: AiCommandAction[];
}

export interface AiCommandAskContext {
  signal: AbortSignal;
  append: (delta: string) => void;
  setSources: (sources: AiCommandSource[]) => void;
}

export type AiCommandMode = "search" | "ask";

export interface AiCommandProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onSelect"> {
  items?: AiCommandItem[];
  onSelect?: (item: AiCommandItem) => void;
  onAsk?: (
    question: string,
    context: AiCommandAskContext,
  ) => Promise<AiCommandAnswer | void>;
  onAction?: (action: AiCommandAction, result: string) => void;
  onSourceSelect?: (source: AiCommandSource) => void;
  suggestedQuestions?: string[];
  model?: { name: string; mark?: ReactNode };
  defaultMode?: AiCommandMode;
  defaultQuery?: string;
  onModeChange?: (mode: AiCommandMode) => void;
  onClose?: () => void;
  placeholder?: { search?: string; ask?: string };
  thinkingLabel?: string;
  autoPlay?: boolean;
  hotkey?: boolean;
  height?: number;
  elevated?: boolean;
}

type CommandStatus = "idle" | "loading" | "streaming" | "ready" | "error";

type ActionState = {
  state: "running" | "done" | "error";
  label: string;
  meta?: string;
};

const copy = {
  search: "Search",
  ask: "Ask AI",
  searchPlaceholder: "Search",
  askPlaceholder: "Ask a question",
  results: "Results",
  questions: "Questions",
  tryAsking: "Try asking",
  suggestedActions: "Suggested actions",
  navigate: "Navigate",
  open: "Open",
  run: "Run",
  askAction: "Ask",
  retry: "Retry",
  back: "Back",
  answerReady: "Answer ready",
  answerFailed: "Answer failed",
  actionFailed: "Action failed",
  simulated: "Simulated, nothing was sent",
} as const;

const sampleItems: AiCommandItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    group: "Pages",
    icon: <LayoutGrid size={16} strokeWidth={1.6} aria-hidden="true" />,
    shortcut: "G D",
    suggested: true,
  },
  {
    id: "invoices",
    label: "Invoices",
    group: "Pages",
    icon: <FileText size={16} strokeWidth={1.6} aria-hidden="true" />,
    shortcut: "G I",
    suggested: true,
    keywords: ["billing", "payments"],
  },
  {
    id: "customers",
    label: "Customers",
    group: "Pages",
    icon: <Users size={16} strokeWidth={1.6} aria-hidden="true" />,
    shortcut: "G C",
    suggested: true,
  },
  {
    id: "create-invoice",
    label: "Create invoice",
    group: "Actions",
    icon: <Plus size={16} strokeWidth={1.6} aria-hidden="true" />,
    shortcut: "C",
    suggested: true,
  },
  {
    id: "invite",
    label: "Invite teammate",
    group: "Actions",
    icon: <UserPlus size={16} strokeWidth={1.6} aria-hidden="true" />,
    shortcut: "Ctrl Shift I",
    suggested: true,
  },
  {
    id: "theme",
    label: "Switch theme",
    group: "Actions",
    icon: <Sun size={16} strokeWidth={1.6} aria-hidden="true" />,
    shortcut: "Ctrl Shift L",
    suggested: true,
  },
  {
    id: "linear",
    label: "Search Linear issues",
    group: "Connected apps",
    icon: <LinearMark size={16} className={styles.brandLinear} />,
    meta: "Billing team",
    suggested: true,
    keywords: ["issues", "tickets"],
  },
  {
    id: "notion",
    label: "Open Notion",
    group: "Connected apps",
    icon: <FileText size={16} strokeWidth={1.6} aria-hidden="true" />,
    meta: "Acme wiki",
    suggested: true,
  },
  {
    id: "github",
    label: "github",
    group: "Connected apps",
    icon: <GitHubMark size={16} className={styles.brandGitHub} />,
    meta: "acme/billing-api",
    suggested: true,
    keywords: ["repository", "pull requests"],
  },
  {
    id: "slack",
    label: "Slack",
    group: "Connected apps",
    icon: <SlackMark size={16} className={styles.brandSlack} />,
    meta: "#eng-billing",
    suggested: true,
  },
];

const sampleQuestions = [
  "Why did EU invoices fail last night?",
  "Which invoices are overdue?",
  "Who owns the webhooks service?",
];

const sampleAnswer =
  "Stripe declined 212 of 1,348 EU renewals between 02:00 and 02:40 CET, all with `authentication_required` [1]. `billing-api` v4.12 started skipping 3-D Secure for saved cards, which EU issuers still require under SCA, so the nightly retry charged those cards without a challenge [2]. Maya Chen turned the flag off at 08:15 and queued the 212 invoices for another attempt at 14:00 today [3]. Dunning emails are paused, so no customer has been told yet [4].";

const sampleSources: AiCommandSource[] = [
  {
    id: "declines",
    title: "212 declines",
    description:
      "Stripe declined 212 of 1,348 EU renewal charges between 02:00 and 02:40 CET.",
    mark: <StripeMark size={14} className={styles.brandStripe} />,
  },
  {
    id: "billing-api",
    title: "billing-api #1893",
    description:
      "The billing service began skipping 3-D Secure for saved cards in version 4.12.",
    mark: <GitHubMark size={14} className={styles.brandGitHub} />,
  },
  {
    id: "slack-thread",
    title: "#eng-billing",
    description:
      "Maya Chen turned the flag off and queued the invoices for another attempt.",
    mark: <SlackMark size={14} className={styles.brandSlack} />,
  },
  {
    id: "runbook",
    title: "Failed renewals",
    description:
      "The runbook says dunning emails remain paused until an attempt succeeds.",
    mark: <FileText size={14} strokeWidth={1.6} aria-hidden="true" />,
  },
];

const sampleActions: AiCommandAction[] = [
  {
    id: "linear-issue",
    label: "Create issue in Linear",
    meta: "Billing team, links 4 sources",
    mark: <LinearMark size={16} className={styles.brandLinear} />,
    runningLabel: "Creating issue",
    doneLabel: "Created ENG-2481",
    doneMeta: copy.simulated,
    run: async (signal) => {
      await wait(520, signal);
      return "Created ENG-2481";
    },
  },
  {
    id: "notion-doc",
    label: "Open doc in Notion",
    meta: "Failed renewals runbook",
    mark: <FileText size={16} strokeWidth={1.6} aria-hidden="true" />,
    runningLabel: "Opening doc",
    doneLabel: "Opened runbook",
    doneMeta: copy.simulated,
    run: async (signal) => {
      await wait(480, signal);
      return "Opened runbook";
    },
  },
  {
    id: "slack-summary",
    label: "Post summary to #eng-billing",
    meta: "As you, with sources",
    mark: <SlackMark size={16} className={styles.brandSlack} />,
    runningLabel: "Posting summary",
    doneLabel: "Summary posted",
    doneMeta: copy.simulated,
    run: async (signal) => {
      await wait(500, signal);
      return "Summary posted";
    },
  },
];

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    let timer = 0;
    const abort = () => {
      window.clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    timer = window.setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, ms);
    if (signal.aborted) {
      abort();
      return;
    }
    signal.addEventListener("abort", abort, { once: true });
  });
}

async function simulatedAsk(
  _question: string,
  context: AiCommandAskContext,
) {
  await wait(620, context.signal);
  context.setSources(sampleSources);
  await wait(260, context.signal);
  context.append(sampleAnswer);
  return {
    text: sampleAnswer,
    sources: sampleSources,
    actions: sampleActions,
  };
}

function modelUsesClaude(model?: { name: string }) {
  return Boolean(model && /claude|anthropic/i.test(model.name));
}

function ModelMark({
  model,
  size = 16,
}: {
  model?: { name: string; mark?: ReactNode };
  size?: number;
}) {
  if (model?.mark) return <>{model.mark}</>;
  if (modelUsesClaude(model)) {
    return <ClaudeMark size={size} className={styles.brandClaude} />;
  }
  return (
    <Sparkles
      size={size}
      strokeWidth={1.6}
      aria-hidden="true"
    />
  );
}

function DrawnCheck({ className }: { className?: string }) {
  const reduced = useReducedMotion() ?? false;
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <motion.path
        d="M3.25 8.25 6.4 11.4 12.75 5.05"
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{
          duration: reduced ? 0 : motionTokens.duration.fast,
          ease: motionTokens.ease.enter,
        }}
      />
    </svg>
  );
}

function AnimatedSwap({
  swapKey,
  className,
  children,
}: {
  swapKey: string;
  className?: string;
  children: ReactNode;
}) {
  const reduced = useReducedMotion() ?? false;
  return (
    <span
      className={[styles.swap, className].filter(Boolean).join(" ")}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={swapKey}
          className={styles.swapItem}
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: {
              duration: reduced ? 0 : motionTokens.duration.instant,
              ease: motionTokens.ease.exit,
            },
          }}
          transition={{
            duration: reduced ? 0 : motionTokens.duration.fast,
            ease: motionTokens.ease.enter,
          }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Keycaps({ shortcut }: { shortcut: string }) {
  const keys = shortcut.split(/\s+/).filter(Boolean);
  return (
    <span className={styles.keycaps}>
      {keys.map((key, index) => (
        <kbd key={`${key}-${index}`}>{key}</kbd>
      ))}
    </span>
  );
}

function Hint({
  shortcut,
  children,
  className,
}: {
  shortcut: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={[styles.hint, className].filter(Boolean).join(" ")}
    >
      <Keycaps shortcut={shortcut} />
      {children}
    </span>
  );
}

function formatElapsed(ms: number) {
  if (!Number.isFinite(ms) || ms <= 0) return "0.0s";
  return `${(ms / 1000).toFixed(1)}s`;
}

function domKey(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, "_");
}

function useOptionHighlight(
  active: number,
  rowsKey: string,
  listRef: RefObject<HTMLDivElement | null>,
  highlightRef: RefObject<HTMLSpanElement | null>,
  listVersion: number,
) {
  const previousRowsKey = useRef("");

  useEffect(() => {
    const list = listRef.current;
    const highlight =
      highlightRef.current ??
      list?.querySelector<HTMLElement>("[data-ai-command-highlight]");
    if (!list || !highlight) return;
    const row = list.querySelectorAll<HTMLElement>(
      "[data-ai-command-row]",
    )[active];
    if (!row) {
      highlight.style.opacity = "0";
      previousRowsKey.current = rowsKey;
      return;
    }

    const changedList = previousRowsKey.current !== rowsKey;
    if (changedList) highlight.dataset.instant = "true";

    const listRect = list.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    highlight.style.transform = `translateY(${rowRect.top - listRect.top}px)`;
    highlight.style.height = `${rowRect.height}px`;
    highlight.style.opacity = "1";
    previousRowsKey.current = rowsKey;

    if (changedList) {
      void highlight.offsetWidth;
      delete highlight.dataset.instant;
    }

    const viewport = list.closest<HTMLElement>("[data-ai-command-view]");
    if (!viewport) return;
    const viewportRect = viewport.getBoundingClientRect();
    if (rowRect.top < viewportRect.top) {
      viewport.scrollTop -= viewportRect.top - rowRect.top + 4;
    } else if (rowRect.bottom > viewportRect.bottom) {
      viewport.scrollTop += rowRect.bottom - viewportRect.bottom + 4;
    }
  }, [active, highlightRef, listRef, listVersion, rowsKey]);
}

function preventPointerFocus(event: { preventDefault: () => void }) {
  event.preventDefault();
}

export const AiCommand = forwardRef<HTMLDivElement, AiCommandProps>(
  function AiCommand(
    {
      items: itemsProp,
      onSelect,
      onAsk,
      onAction,
      onSourceSelect,
      suggestedQuestions = sampleQuestions,
      model = { name: "Claude Sonnet 5.5" },
      defaultMode = "search",
      defaultQuery = "",
      onModeChange,
      onClose,
      placeholder,
      thinkingLabel = "Searching your workspace",
      autoPlay,
      hotkey = false,
      height = 392,
      elevated = false,
      "aria-label": ariaLabel = "Command palette",
      className,
      style,
      onPointerDown,
      onKeyDownCapture,
      ...props
    },
    forwardedRef,
  ) {
    const reduced = useReducedMotion() ?? false;
    const baseId = useId();
    const items = itemsProp ?? sampleItems;
    const shouldAutoPlay = autoPlay ?? (!itemsProp && !onAsk);
    const usesSampleEngine = !itemsProp && !onAsk;
    const [rootRef, visible] = useInView<HTMLDivElement>();
    const inputRef = useRef<HTMLInputElement>(null);
    const viewRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const highlightRef = useRef<HTMLSpanElement>(null);
    const askController = useRef<AbortController | null>(null);
    const actionController = useRef<AbortController | null>(null);
    const requestId = useRef(0);
    const startedAt = useRef<number | null>(null);
    const userScrolledUp = useRef(false);
    const [mode, setMode] = useState<AiCommandMode>(defaultMode);
    const [query, setQuery] = useState(defaultQuery);
    const [askedQuestion, setAskedQuestion] = useState("");
    const [status, setStatus] = useState<CommandStatus>("idle");
    const [answerText, setAnswerText] = useState("");
    const [answerSources, setAnswerSources] = useState<
      AiCommandSource[]
    >([]);
    const [answerActions, setAnswerActions] = useState<
      AiCommandAction[]
    >([]);
    const [actionState, setActionState] = useState<
      Record<string, ActionState>
    >({});
    const [runningAction, setRunningAction] = useState<string | null>(null);
    const [error, setError] = useState("");
    const [elapsedMs, setElapsedMs] = useState(0);
    const [copied, setCopied] = useState(false);
    const [highlightedSource, setHighlightedSource] = useState<
      string | null
    >(null);
    const [active, setActive] = useState(0);
    const [interacted, setInteracted] = useState(false);
    const [announcement, setAnnouncement] = useState("");
    const [listVersion, setListVersion] = useState(0);
    const statusRef = useRef<CommandStatus>("idle");
    statusRef.current = status;
    const pacedAnswer = usePacedReveal(
      answerText,
      reduced,
      true,
      8,
    );

    const results = useMemo(() => {
      const needle = query.trim().toLocaleLowerCase();
      if (!needle) return items.filter((item) => item.suggested);
      return items.filter((item) => {
        const haystack = [
          item.label,
          item.meta,
          item.group,
          item.shortcut,
          ...(item.keywords ?? []),
        ]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase();
        return needle
          .split(/\s+/)
          .every((word) => haystack.includes(word));
      });
    }, [items, query]);

    const groupedResults = useMemo(() => {
      const groups = new Map<string, AiCommandItem[]>();
      for (const item of results) {
        const group = item.group?.trim() ?? "";
        const current = groups.get(group);
        if (current) current.push(item);
        else groups.set(group, [item]);
      }
      return Array.from(groups, ([name, groupItems]) => ({
        name,
        items: groupItems,
      }));
    }, [results]);

    const orderedResults = useMemo(
      () => groupedResults.flatMap((group) => group.items),
      [groupedResults],
    );

    const idleQuestions =
      mode === "ask" && status === "idle" && !query.trim()
        ? suggestedQuestions
        : [];
    const rowKeys = useMemo(() => {
      if (mode === "search") {
        return orderedResults.length
          ? orderedResults.map((item) => `item:${item.id}`)
          : ["ask"];
      }
      if (status === "idle") {
        if (query.trim()) return ["ask-current"];
        return suggestedQuestions.map(
          (_question, index) => `question:${index}`,
        );
      }
      if (status === "ready") {
        return answerActions.map((action) => `action:${action.id}`);
      }
      return [];
    }, [
      answerActions,
      mode,
      orderedResults,
      query,
      status,
      suggestedQuestions,
    ]);
    const rowsKey = rowKeys.join("\u001e");
    const rowIndex = useMemo(
      () =>
        new Map(
          rowKeys.map((key, index) => [key, index] as const),
        ),
      [rowKeys],
    );
    const activeRowKey = rowKeys[active];
    const activeId = activeRowKey
      ? `${baseId}-row-${domKey(activeRowKey)}`
      : undefined;
    const listId =
      rowKeys.length > 0 ? `${baseId}-list` : undefined;
    const viewKey =
      mode === "search" ? "search" : status === "idle" ? "ask" : "answer";
    const actionListId =
      mode === "ask" && status === "ready" && answerActions.length
        ? listId
        : undefined;
    const busy =
      mode === "ask" && (status === "loading" || status === "streaming");
    const hintKey =
      mode === "search"
        ? "search"
        : status === "idle"
          ? "ask"
          : status === "error"
            ? "error"
            : "answer";
    const answerStatusKey =
      status === "ready"
        ? "ready"
        : status === "error"
          ? "error"
          : "thinking";
    const answerStatusLabel =
      status === "ready"
        ? answerSources.length
          ? `Answered from ${answerSources.length} ${
              answerSources.length === 1 ? "source" : "sources"
            }`
          : copy.answerReady
        : status === "error"
          ? copy.answerFailed
          : answerSources.length
            ? `Reading ${answerSources.length} ${
                answerSources.length === 1 ? "source" : "sources"
              }`
            : thinkingLabel;

    const attachListRef = useCallback((node: HTMLDivElement | null) => {
      listRef.current = node;
      if (node) setListVersion((current) => current + 1);
    }, []);

    useOptionHighlight(
      active,
      rowsKey,
      listRef,
      highlightRef,
      listVersion,
    );

    useEffect(() => {
      setActive(0);
    }, [rowsKey]);

    useEffect(
      () => () => {
        askController.current?.abort();
        actionController.current?.abort();
      },
      [],
    );

    useEffect(() => {
      if (!hotkey) return;
      const handler = (event: globalThis.KeyboardEvent) => {
        if (
          (event.metaKey || event.ctrlKey) &&
          event.key.toLocaleLowerCase() === "k"
        ) {
          event.preventDefault();
          setInteracted(true);
          inputRef.current?.focus();
          inputRef.current?.select();
        }
      };
      window.addEventListener("keydown", handler);
      return () => window.removeEventListener("keydown", handler);
    }, [hotkey]);

    useEffect(() => {
      if (status !== "streaming" || !pacedAnswer.complete) return;
      setStatus("ready");
      const start = startedAt.current;
      if (start !== null) {
        setElapsedMs(performance.now() - start);
      }
      const actionPart = answerActions.length
        ? `, ${answerActions.length} suggested ${
            answerActions.length === 1 ? "action" : "actions"
          }`
        : "";
      setAnnouncement(
        `Answer ready${actionPart}.${answerText ? ` ${answerText}` : ""}`,
      );
    }, [
      answerActions.length,
      answerText,
      pacedAnswer.complete,
      status,
    ]);

    useEffect(() => {
      if (!copied) return;
      const timer = window.setTimeout(() => setCopied(false), 1400);
      return () => window.clearTimeout(timer);
    }, [copied]);

    useEffect(() => {
      if (mode !== "ask" || status === "idle") return;
      if (userScrolledUp.current) return;
      const node = viewRef.current;
      if (node) node.scrollTop = node.scrollHeight;
    }, [pacedAnswer.text, mode, status]);

    useEffect(() => {
      if (
        !shouldAutoPlay ||
        !usesSampleEngine ||
        interacted ||
        reduced
      ) {
        return;
      }
      if (
        !visible &&
        (status !== "idle" || mode !== "search" || query)
      ) {
        abortWork();
        clearAnswerState();
        setMode("search");
        setQuery("");
        setActive(0);
      }
    });

    useEffect(() => {
      if (
        !shouldAutoPlay ||
        !usesSampleEngine ||
        !visible ||
        reduced ||
        interacted ||
        defaultMode !== "search" ||
        defaultQuery
      ) {
        return;
      }
      let cancelled = false;
      const pause = (ms: number) =>
        new Promise<void>((resolve) => {
          window.setTimeout(resolve, ms);
        });

      async function walkthrough() {
        await pause(950);
        while (!cancelled) {
          clearAnswerState();
          setMode("search");
          setQuery("");
          setActive(0);
          await pause(120);
          if (cancelled) return;
          setQuery("in");
          await pause(160);
          if (cancelled) return;
          setQuery("inv");
          await pause(1400);
          if (cancelled) return;
          setQuery("");
          await pause(340);
          if (cancelled) return;

          const question = sampleQuestions[0] ?? "";
          const stepSizes = [2, 4, 5, 5, 6, 6, 6, 6, 7, 7];
          let cursor = 0;
          let step = 0;
          while (cursor < question.length) {
            cursor = Math.min(
              question.length,
              cursor + (stepSizes[step % stepSizes.length] ?? 4),
            );
            setQuery(question.slice(0, cursor));
            step += 1;
            await pause(180);
            if (cancelled) return;
          }

          await pause(240);
          if (cancelled) return;
          await runAsk(question, true);
          while (
            !cancelled &&
            statusRef.current !== "ready" &&
            statusRef.current !== "error"
          ) {
            await pause(40);
          }
          if (cancelled || statusRef.current === "error") return;
          await pause(1400);
          if (cancelled) return;
          switchMode("search", question);
          await pause(250);
          if (cancelled) return;
          setQuery("");
          await pause(900);
        }
      }

      void walkthrough();
      return () => {
        cancelled = true;
      };
    }, [
      defaultMode,
      defaultQuery,
      interacted,
      reduced,
      shouldAutoPlay,
      usesSampleEngine,
      visible,
    ]);

    function abortWork() {
      askController.current?.abort();
      askController.current = null;
      actionController.current?.abort();
      actionController.current = null;
      setRunningAction(null);
    }

    function clearAnswerState() {
      setStatus("idle");
      setAskedQuestion("");
      setAnswerText("");
      setAnswerSources([]);
      setAnswerActions([]);
      setActionState({});
      setError("");
      setElapsedMs(0);
      setCopied(false);
      setHighlightedSource(null);
      userScrolledUp.current = false;
    }

    function switchMode(nextMode: AiCommandMode, nextQuery = query) {
      if (nextMode === mode && nextQuery === query) {
        inputRef.current?.focus();
        return;
      }
      abortWork();
      clearAnswerState();
      setMode(nextMode);
      setQuery(nextQuery);
      setActive(0);
      onModeChange?.(nextMode);
      setAnnouncement(
        `${nextMode === "ask" ? copy.ask : copy.search} mode`,
      );
      window.requestAnimationFrame(() => inputRef.current?.focus());
    }

    async function runAsk(question = query, automatic = false) {
      const trimmed = question.trim();
      if (!trimmed) return;
      if (!automatic) setInteracted(true);
      abortWork();
      const controller = new AbortController();
      askController.current = controller;
      const request = requestId.current + 1;
      requestId.current = request;
      startedAt.current = performance.now();
      userScrolledUp.current = false;
      setAskedQuestion(trimmed);
      setMode("ask");
      setQuery(trimmed);
      setStatus("loading");
      setAnswerText("");
      setAnswerSources([]);
      setAnswerActions([]);
      setActionState({});
      setError("");
      setElapsedMs(0);
      setCopied(false);
      setHighlightedSource(null);
      setActive(0);
      setAnnouncement(`Asking: ${trimmed}`);
      if (mode !== "ask") onModeChange?.("ask");

      let finalText = "";
      let finalSources: AiCommandSource[] = [];
      const append = (delta: string) => {
        if (
          !delta ||
          controller.signal.aborted ||
          request !== requestId.current
        ) {
          return;
        }
        finalText += delta;
        setAnswerText(finalText);
      };
      const setSources = (sources: AiCommandSource[]) => {
        if (
          controller.signal.aborted ||
          request !== requestId.current
        ) {
          return;
        }
        finalSources = sources;
        setAnswerSources(sources);
      };

      try {
        const context: AiCommandAskContext = {
          signal: controller.signal,
          append,
          setSources,
        };
        const result = onAsk
          ? await onAsk(trimmed, context)
          : await simulatedAsk(trimmed, context);
        if (
          controller.signal.aborted ||
          request !== requestId.current
        ) {
          return;
        }
        finalText = result?.text ?? finalText;
        finalSources = result?.sources ?? finalSources;
        setAnswerText(finalText);
        setAnswerSources(finalSources);
        setAnswerActions(result?.actions ?? []);
        setStatus("streaming");
      } catch (reason) {
        if (request !== requestId.current || isAbortError(reason)) return;
        setError(
          reason instanceof Error
            ? reason.message
            : "The answer could not be loaded.",
        );
        setStatus("error");
        setAnnouncement(copy.answerFailed);
      } finally {
        if (askController.current === controller) {
          askController.current = null;
        }
      }
    }

    async function runAction(action: AiCommandAction) {
      if (runningAction) return;
      actionController.current?.abort();
      const controller = new AbortController();
      actionController.current = controller;
      setRunningAction(action.id);
      setActionState((current) => ({
        ...current,
        [action.id]: {
          state: "running",
          label: action.runningLabel ?? action.label,
          meta: action.meta,
        },
      }));
      setAnnouncement(action.runningLabel ?? action.label);

      try {
        const raw = action.run
          ? await action.run(controller.signal)
          : await wait(520, controller.signal);
        if (controller.signal.aborted) return;
        const label = raw || action.doneLabel || action.label;
        setActionState((current) => ({
          ...current,
          [action.id]: {
            state: "done",
            label,
            meta: action.doneMeta,
          },
        }));
        onAction?.(action, label);
        setAnnouncement(
          action.doneMeta ? `${label}. ${action.doneMeta}` : label,
        );
      } catch (reason) {
        if (isAbortError(reason)) return;
        setActionState((current) => ({
          ...current,
          [action.id]: {
            state: "error",
            label: action.errorLabel ?? copy.actionFailed,
            meta:
              reason instanceof Error ? reason.message : undefined,
          },
        }));
        setAnnouncement(action.errorLabel ?? copy.actionFailed);
      } finally {
        if (actionController.current === controller) {
          actionController.current = null;
          setRunningAction(null);
        }
      }
    }

    function chooseItem(item: AiCommandItem) {
      setInteracted(true);
      if (onSelect) onSelect(item);
      else item.onSelect?.();
      setAnnouncement(`${item.label} selected`);
    }

    function openAskFallback() {
      if (query.trim()) void runAsk(query);
      else switchMode("ask");
    }

    async function copyAnswer() {
      if (!navigator.clipboard?.writeText) return;
      try {
        await navigator.clipboard.writeText(answerText);
        setCopied(true);
        setAnnouncement("Answer copied");
      } catch {
        setCopied(false);
      }
    }

    function selectSource(source: AiCommandSource, index: number) {
      setHighlightedSource(source.id);
      onSourceSelect?.(source);
      setAnnouncement(
        `Selected source ${index + 1}: ${source.title}`,
      );
    }

    function moveActive(offset: number) {
      if (!rowKeys.length) return;
      setActive(
        (current) =>
          (current + offset + rowKeys.length) % rowKeys.length,
      );
    }

    function onInputKeyDown(
      event: KeyboardEvent<HTMLInputElement>,
    ) {
      setInteracted(true);
      if (event.key === "ArrowDown") {
        event.preventDefault();
        moveActive(1);
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        moveActive(-1);
        return;
      }
      if (event.key === "Tab" && !event.shiftKey) {
        event.preventDefault();
        if (mode === "search") {
          if (query.trim()) void runAsk(query);
          else switchMode("ask");
        } else {
          switchMode("search");
        }
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        if (mode === "ask") {
          switchMode("search");
        } else if (query) {
          setQuery("");
          setActive(0);
        } else {
          onClose?.();
        }
        return;
      }
      if (event.key !== "Enter") return;
      event.preventDefault();

      if (mode === "search") {
        if (orderedResults.length) {
          const item = orderedResults[active];
          if (item) chooseItem(item);
        } else {
          openAskFallback();
        }
        return;
      }

      if (status === "error") {
        void runAsk(askedQuestion);
        return;
      }
      if (status === "ready") {
        const action = answerActions[active];
        if (action) void runAction(action);
        return;
      }
      if (status !== "idle") return;
      if (query.trim()) {
        void runAsk(query);
      } else {
        const question = suggestedQuestions[active];
        if (question) void runAsk(question);
      }
    }

    function rowEvents(key: string, index: number) {
      return {
        id: `${baseId}-row-${domKey(key)}`,
        role: "option" as const,
        "aria-selected": index === active,
        "data-ai-command-row": "",
        "data-active": index === active || undefined,
        tabIndex: -1,
        onPointerMove: (event: { pointerType: string }) => {
          if (event.pointerType === "mouse") setActive(index);
        },
        onPointerDown: preventPointerFocus,
      };
    }

    const rootStyle = {
      ...style,
      "--ai-command-height": `${height}px`,
    } as CSSProperties;

    return (
      <div
        {...props}
        ref={(node) => {
          rootRef.current = node;
          if (typeof forwardedRef === "function") {
            forwardedRef(node);
          } else if (forwardedRef) {
            forwardedRef.current = node;
          }
        }}
        role="search"
        aria-label={ariaLabel}
        data-mode={mode}
        data-status={status}
        className={[
          styles.root,
          elevated ? styles.elevated : "",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        style={rootStyle}
        onPointerDown={(event) => {
          setInteracted(true);
          onPointerDown?.(event);
        }}
        onKeyDownCapture={(event) => {
          setInteracted(true);
          onKeyDownCapture?.(event);
        }}
      >
        <div className={styles.bar}>
          <AnimatedSwap swapKey={mode} className={styles.barIcon}>
            {mode === "ask" ? (
              <ModelMark model={model} size={16} />
            ) : (
              <Search
                size={16}
                strokeWidth={1.6}
                aria-hidden="true"
              />
            )}
          </AnimatedSwap>
          <input
            ref={inputRef}
            role="combobox"
            aria-label={mode === "ask" ? "Ask AI" : "Search or ask"}
            aria-expanded={rowKeys.length > 0}
            aria-controls={listId ?? `${baseId}-view`}
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            value={query}
            placeholder={
              mode === "ask"
                ? placeholder?.ask ?? copy.askPlaceholder
                : placeholder?.search ?? copy.searchPlaceholder
            }
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            onChange={(event) => {
              const nextQuery = event.target.value;
              setQuery(nextQuery);
              setActive(0);
              if (mode === "ask") {
                abortWork();
                clearAnswerState();
              }
            }}
            onKeyDown={onInputKeyDown}
          />
          <div
            className={styles.modes}
            role="group"
            aria-label="Mode"
            data-mode={mode}
          >
            <span className={styles.modePill} aria-hidden="true" />
            <button
              type="button"
              aria-pressed={mode === "search"}
              onPointerDown={preventPointerFocus}
              onClick={() => switchMode("search")}
            >
              {copy.search}
            </button>
            <button
              type="button"
              aria-pressed={mode === "ask"}
              onPointerDown={preventPointerFocus}
              onClick={() => switchMode("ask")}
            >
              {copy.ask}
            </button>
          </div>
        </div>

        <div className={styles.body}>
          <AnimatePresence initial={false} mode="wait">
            <motion.div
              key={viewKey}
              ref={viewRef}
              id={`${baseId}-view`}
              className={styles.view}
              data-ai-command-view=""
              aria-busy={busy || undefined}
              initial={reduced ? false : { opacity: 0, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{
                opacity: 0,
                transition: {
                  duration: reduced
                    ? 0
                    : motionTokens.duration.instant,
                  ease: motionTokens.ease.exit,
                },
              }}
              transition={{
                duration: reduced ? 0 : motionTokens.duration.fast,
                ease: motionTokens.ease.enter,
              }}
              onScroll={(event) => {
                const node = event.currentTarget;
                userScrolledUp.current =
                  node.scrollTop + node.clientHeight <
                  node.scrollHeight - 16;
              }}
            >
              {mode === "search" ? (
                <div
                  ref={attachListRef}
                  id={`${baseId}-list`}
                  className={styles.list}
                  role="listbox"
                  aria-label={copy.results}
                >
                  <span
                    ref={highlightRef}
                    className={styles.highlight}
                    aria-hidden="true"
                    data-ai-command-highlight=""
                  />
                  {orderedResults.length ? (
                    groupedResults.map((group) => (
                      <div
                        key={group.name || "__ungrouped"}
                        className={styles.group}
                        role="group"
                        aria-label={group.name || undefined}
                      >
                        {group.name ? (
                          <div
                            className={styles.groupHead}
                            aria-hidden="true"
                          >
                            {group.name}
                          </div>
                        ) : null}
                        {group.items.map((item) => {
                          const key = `item:${item.id}`;
                          const index = rowIndex.get(key) ?? 0;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              className={styles.row}
                              {...rowEvents(key, index)}
                              onClick={() => chooseItem(item)}
                            >
                              <span
                                className={styles.rowIcon}
                                aria-hidden="true"
                              >
                                {item.icon ?? (
                                  <Search
                                    size={16}
                                    strokeWidth={1.6}
                                  />
                                )}
                              </span>
                              <span className={styles.rowLabel}>
                                {item.label}
                              </span>
                              {item.meta ? (
                                <span className={styles.rowMeta}>
                                  {item.meta}
                                </span>
                              ) : null}
                              {item.shortcut ? (
                                <span className={styles.rowEnd}>
                                  <Keycaps shortcut={item.shortcut} />
                                </span>
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    ))
                  ) : (
                    <div
                      className={styles.group}
                      role="group"
                      aria-label={copy.ask}
                    >
                      <div
                        className={styles.groupHead}
                        aria-hidden="true"
                      >
                        {copy.ask}
                      </div>
                      <button
                        type="button"
                        className={styles.row}
                        {...rowEvents("ask", 0)}
                        onClick={openAskFallback}
                      >
                        <span
                          className={styles.rowIcon}
                          aria-hidden="true"
                        >
                          <ModelMark model={model} size={16} />
                        </span>
                        <span className={styles.rowLabel}>
                          {query.trim()
                            ? `Ask “${query.trim()}”`
                            : copy.ask}
                        </span>
                        <span className={styles.rowEnd}>
                          <Keycaps shortcut="Tab" />
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              ) : status === "idle" ? (
                rowKeys.length ? (
                  <div
                    ref={attachListRef}
                    id={`${baseId}-list`}
                    className={styles.list}
                    role="listbox"
                    aria-label={copy.questions}
                  >
                    <span
                      ref={highlightRef}
                      className={styles.highlight}
                      aria-hidden="true"
                      data-ai-command-highlight=""
                    />
                    <div
                      className={styles.group}
                      role="group"
                      aria-label={
                        query.trim() ? copy.ask : copy.tryAsking
                      }
                    >
                      <div
                        className={styles.groupHead}
                        aria-hidden="true"
                      >
                        {query.trim() ? copy.ask : copy.tryAsking}
                      </div>
                      {query.trim() ? (
                        <button
                          type="button"
                          className={styles.row}
                          {...rowEvents("ask-current", 0)}
                          onClick={() => void runAsk(query)}
                        >
                          <span
                            className={styles.rowIcon}
                            aria-hidden="true"
                          >
                            <ModelMark model={model} size={16} />
                          </span>
                          <span className={styles.rowLabel}>
                            Ask “{query.trim()}”
                          </span>
                          <span className={styles.rowEnd}>
                            <Keycaps shortcut="Enter" />
                          </span>
                        </button>
                      ) : (
                        idleQuestions.map((question, index) => (
                          <button
                            key={question}
                            type="button"
                            className={styles.row}
                            {...rowEvents(
                              `question:${index}`,
                              index,
                            )}
                            onClick={() => void runAsk(question)}
                          >
                            <span
                              className={styles.rowIcon}
                              aria-hidden="true"
                            >
                              <MessageCircle
                                size={16}
                                strokeWidth={1.6}
                              />
                            </span>
                            <span className={styles.rowLabel}>
                              {question}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                ) : (
                  <div className={styles.promptEmpty}>
                    Type a question to search your workspace.
                  </div>
                )
              ) : (
                <>
                  <div className={styles.answer}>
                    <div className={styles.status}>
                      <span
                        className={styles.statusIcon}
                        aria-hidden="true"
                      >
                        <ModelMark model={model} size={16} />
                      </span>
                      <AnimatedSwap
                        swapKey={answerStatusKey}
                        className={styles.statusLabel}
                      >
                        <span
                          className={
                            status === "loading" ||
                            status === "streaming"
                              ? styles.thinking
                              : undefined
                          }
                        >
                          {answerStatusLabel}
                        </span>
                      </AnimatedSwap>
                      <span className={styles.statusEnd}>
                        {status === "ready" ? (
                          <>
                            <span className={styles.elapsed}>
                              {formatElapsed(elapsedMs)}
                            </span>
                            <button
                              type="button"
                              className={styles.copyButton}
                              aria-label={
                                copied ? "Answer copied" : "Copy answer"
                              }
                              onPointerDown={preventPointerFocus}
                              onClick={() => void copyAnswer()}
                            >
                              <AnimatedSwap
                                swapKey={copied ? "copied" : "copy"}
                                className={styles.copyIcon}
                              >
                                {copied ? (
                                  <Check
                                    size={16}
                                    strokeWidth={1.6}
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Copy
                                    size={16}
                                    strokeWidth={1.6}
                                    aria-hidden="true"
                                  />
                                )}
                              </AnimatedSwap>
                            </button>
                          </>
                        ) : null}
                      </span>
                    </div>

                    {answerSources.length ? (
                      <div className={styles.sources}>
                        {answerSources.map((source, index) => {
                          const href = safeExternalUrl(source.href);
                          const label = `${index + 1}. ${source.title}${
                            source.description
                              ? `. ${source.description}`
                              : ""
                          }`;
                          const activeSource =
                            highlightedSource === source.id;
                          const content = (
                            <>
                              <span className={styles.sourceNumber}>
                                {index + 1}
                              </span>
                              <span
                                className={styles.sourceMark}
                                aria-hidden="true"
                              >
                                {source.mark ?? (
                                  <FileText
                                    size={14}
                                    strokeWidth={1.6}
                                  />
                                )}
                              </span>
                              <span className={styles.sourceTitle}>
                                {source.title}
                              </span>
                            </>
                          );
                          const events = {
                            title: source.description,
                            "aria-label": label,
                            "data-source-active":
                              activeSource || undefined,
                            onPointerDown: preventPointerFocus,
                            onPointerEnter: () =>
                              setHighlightedSource(source.id),
                            onPointerLeave: () =>
                              setHighlightedSource((current) =>
                                current === source.id ? null : current,
                              ),
                            onFocus: () =>
                              setHighlightedSource(source.id),
                            onBlur: () =>
                              setHighlightedSource((current) =>
                                current === source.id ? null : current,
                              ),
                          };
                          return href ? (
                            <a
                              key={source.id}
                              href={href}
                              target="_blank"
                              rel="noreferrer"
                              className={styles.source}
                              {...events}
                            >
                              {content}
                            </a>
                          ) : (
                            <button
                              key={source.id}
                              type="button"
                              className={styles.source}
                              {...events}
                              onClick={() =>
                                selectSource(source, index)
                              }
                            >
                              {content}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}

                    {pacedAnswer.text ? (
                      <AiMarkdown
                        className={styles.answerText}
                        text={pacedAnswer.text}
                        animateFrom={
                          pacedAnswer.delta
                            ? pacedAnswer.text.length -
                              pacedAnswer.delta.length
                            : undefined
                        }
                        renderCitation={(number) => {
                          const source = answerSources[number - 1];
                          if (!source) {
                            return (
                              <span className={styles.citation}>
                                {number}
                              </span>
                            );
                          }
                          const activeSource =
                            highlightedSource === source.id;
                          const label = `Source ${number}: ${
                            source.title
                          }${
                            source.description
                              ? `. ${source.description}`
                              : ""
                          }`;
                          const href = safeExternalUrl(source.href);
                          const events = {
                            "aria-label": label,
                            "data-source-active":
                              activeSource || undefined,
                            onPointerDown: preventPointerFocus,
                            onPointerEnter: () =>
                              setHighlightedSource(source.id),
                            onPointerLeave: () =>
                              setHighlightedSource((current) =>
                                current === source.id ? null : current,
                              ),
                            onFocus: () =>
                              setHighlightedSource(source.id),
                            onBlur: () =>
                              setHighlightedSource((current) =>
                                current === source.id ? null : current,
                              ),
                          };
                          return href ? (
                            <a
                              href={href}
                              target="_blank"
                              rel="noreferrer"
                              className={styles.citation}
                              {...events}
                            >
                              {number}
                            </a>
                          ) : (
                            <button
                              type="button"
                              className={styles.citation}
                              {...events}
                              onClick={() =>
                                selectSource(source, number - 1)
                              }
                            >
                              {number}
                            </button>
                          );
                        }}
                      />
                    ) : null}

                    {status === "error" ? (
                      <div className={styles.error} role="alert">
                        <CircleAlert
                          size={16}
                          strokeWidth={1.6}
                          aria-hidden="true"
                        />
                        <span>{error}</span>
                        <button
                          type="button"
                          onPointerDown={preventPointerFocus}
                          onClick={() =>
                            void runAsk(askedQuestion)
                          }
                        >
                          {copy.retry}
                        </button>
                      </div>
                    ) : null}
                  </div>

                  {status === "ready" && answerActions.length ? (
                    <div className={styles.actions}>
                      <div
                        ref={attachListRef}
                        id={actionListId}
                        className={styles.list}
                        role="listbox"
                        aria-label={copy.suggestedActions}
                      >
                        <span
                          ref={highlightRef}
                          className={styles.highlight}
                          aria-hidden="true"
                          data-ai-command-highlight=""
                        />
                        <div
                          className={styles.group}
                          role="group"
                          aria-label={copy.suggestedActions}
                        >
                          <div
                            className={styles.groupHead}
                            aria-hidden="true"
                          >
                            {copy.suggestedActions}
                          </div>
                          {answerActions.map((action) => {
                            const key = `action:${action.id}`;
                            const index = rowIndex.get(key) ?? 0;
                            const result = actionState[action.id];
                            const running =
                              runningAction === action.id;
                            const done =
                              result?.state === "done";
                            const failed =
                              result?.state === "error" && !running;
                            return (
                              <button
                                key={action.id}
                                type="button"
                                className={styles.row}
                                {...rowEvents(key, index)}
                                aria-disabled={
                                  runningAction !== null || undefined
                                }
                                onClick={() => {
                                  if (!runningAction) {
                                    void runAction(action);
                                  }
                                }}
                              >
                                <span
                                  className={styles.rowIcon}
                                  aria-hidden="true"
                                >
                                  {action.mark ?? (
                                    <Plus
                                      size={16}
                                      strokeWidth={1.6}
                                    />
                                  )}
                                </span>
                                <span className={styles.rowLabel}>
                                  {result?.label ?? action.label}
                                </span>
                                {result?.meta ?? action.meta ? (
                                  <span className={styles.rowMeta}>
                                    {result?.meta ?? action.meta}
                                  </span>
                                ) : null}
                                <span className={styles.rowEnd}>
                                  {running ? (
                                    <span
                                      className={styles.spinner}
                                      aria-hidden="true"
                                    />
                                  ) : done ? (
                                    <DrawnCheck
                                      className={styles.doneIcon}
                                    />
                                  ) : failed ? (
                                    <CircleAlert
                                      className={styles.failedIcon}
                                      size={16}
                                      strokeWidth={1.6}
                                      aria-hidden="true"
                                    />
                                  ) : null}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className={styles.footer}>
          <span className={styles.footerModel}>
            <span className={styles.footerMark} aria-hidden="true">
              <ModelMark model={model} size={16} />
            </span>
            <span className={styles.footerName}>{model.name}</span>
          </span>
          <AnimatedSwap swapKey={hintKey} className={styles.hints}>
            <span className={styles.hintRow}>
              {hintKey === "search" ? (
                <>
                  <Hint
                    shortcut="↑ ↓"
                    className={styles.hintNav}
                  >
                    {copy.navigate}
                  </Hint>
                  <Hint shortcut="Enter">{copy.open}</Hint>
                  <Hint shortcut="Tab">{copy.ask}</Hint>
                </>
              ) : hintKey === "ask" ? (
                <>
                  <Hint
                    shortcut="↑ ↓"
                    className={styles.hintNav}
                  >
                    {copy.navigate}
                  </Hint>
                  <Hint shortcut="Enter">{copy.askAction}</Hint>
                  <Hint shortcut="Esc">{copy.back}</Hint>
                </>
              ) : hintKey === "error" ? (
                <>
                  <Hint shortcut="Enter">{copy.retry}</Hint>
                  <Hint shortcut="Esc">{copy.back}</Hint>
                </>
              ) : (
                <>
                  <Hint
                    shortcut="↑ ↓"
                    className={styles.hintNav}
                  >
                    {copy.navigate}
                  </Hint>
                  <Hint shortcut="Enter">{copy.run}</Hint>
                  <Hint shortcut="Esc">{copy.back}</Hint>
                </>
              )}
            </span>
          </AnimatedSwap>
        </div>

        <span
          className={styles.srOnly}
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {announcement}
        </span>
      </div>
    );
  },
);
