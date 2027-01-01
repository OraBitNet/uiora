"use client";

import * as React from "react";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock3,
  Pencil,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import {
  ClaudeMark,
  GeminiMark,
  GmailMark,
  GitHubMark,
  LinearMark,
  OpenAIMark,
  PostgreSQLMark,
  SentryMark,
  StripeMark,
  VercelMark,
} from "../../lib/ai-marks";
import { cx } from "../../lib/cx";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./agent-approvals.module.css";

export type ApprovalRisk = "low" | "medium" | "high";
export type ApprovalOutcome = "approved" | "denied" | "allowed";
export type ApprovalProvider = "anthropic" | "openai" | "google" | (string & {});
export type ApprovalBrand =
  | "vercel"
  | "gmail"
  | "postgresql"
  | "linear"
  | "github"
  | "sentry"
  | "stripe"
  | "slack"
  | (string & {});

export interface ApprovalAgent {
  id: string;
  name: string;
  model: string;
  provider?: ApprovalProvider;
}

export interface ApprovalTool {
  id: string;
  name: string;
  action: string;
  brand?: ApprovalBrand;
}

export interface ApprovalArgument {
  key: string;
  label: string;
  value: string;
  editable?: boolean;
  mono?: boolean;
  multiline?: boolean;
}

export interface ApprovalRequest {
  id: string;
  agent: ApprovalAgent;
  tool: ApprovalTool;
  title: string;
  summary: string;
  reason: string;
  args: ApprovalArgument[];
  risk: ApprovalRisk;
  requestedAt: string | Date;
}

export interface ApprovalRule {
  id: string;
  tool: string;
  scope: "agent" | "workspace";
  agent?: { id: string; name: string };
  createdBy?: string;
  createdAt?: string | Date;
}

export interface ResolvedEntry {
  id: string;
  agentName: string;
  tool: string;
  summary: string;
  outcome: ApprovalOutcome;
  edited?: boolean;
  decidedBy: string;
  decidedAt: string | Date;
}

export interface ApprovalDecision {
  requestId: string;
  outcome: ApprovalOutcome;
  args: Record<string, string>;
  edited: boolean;
  ruleId?: string;
  decidedBy: string;
  decidedAt: string;
}

export interface AgentApprovalsProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  /** Pending requests in queue order. Leave unset to use the simulated sample queue. */
  requests?: ApprovalRequest[];
  /** Standing rules that already skip the ask. */
  rules?: ApprovalRule[];
  /** Earlier decisions, newest first. */
  resolved?: ResolvedEntry[];
  /** Person recorded on each decision. */
  reviewer?: string;
  /** Workspace name for workspace-wide rules. */
  workspace?: string;
  /** Card heading. */
  title?: string;
  /** Called for every decision. Return a promise to keep the request in its sending state. */
  onDecision?: (decision: ApprovalDecision) => void | Promise<unknown>;
  /** Called when a rule is added or removed. */
  onRuleChange?: (change: {
    type: "added" | "removed";
    rule: ApprovalRule;
  }) => void;
  className?: string;
}

type EditingTarget = {
  requestId: string;
  key: string;
  caret: number | "all";
};
type PendingDecision = {
  request: ApprovalRequest;
  decision: ApprovalDecision;
  error?: string;
};

const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });

type CaretDocument = Document & {
  caretPositionFromPoint?: (
    x: number,
    y: number,
  ) => { offsetNode: Node; offset: number } | null;
  caretRangeFromPoint?: (x: number, y: number) => Range | null;
};

function caretAtPoint(
  element: HTMLElement,
  value: string,
  clientX: number,
  clientY: number,
) {
  const textNode = element.querySelector("span")?.firstChild;
  if (!textNode || !value) return value.length;
  const doc = document as CaretDocument;
  const position = doc.caretPositionFromPoint?.(clientX, clientY);
  if (position) {
    return position.offsetNode === textNode
      ? Math.min(position.offset, value.length)
      : value.length;
  }
  const range = doc.caretRangeFromPoint?.(clientX, clientY);
  return range && range.startContainer === textNode
    ? Math.min(range.startOffset, value.length)
    : value.length;
}

function isoMinutesAgo(minutes: number) {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

function sampleRequests(): ApprovalRequest[] {
  return [
    {
      id: "req-deploy-web",
      agent: {
        id: "deploy",
        name: "Deploy agent",
        model: "Claude Opus 5.5",
        provider: "anthropic",
      },
      tool: {
        id: "vercel.deploy",
        name: "Vercel",
        action: "Deploy to production",
        brand: "vercel",
      },
      title: "Run `vercel deploy --prod`",
      summary: "Deploy northwind-web to production",
      reason: "All 214 checks passed. The release window is open.",
      args: [
        {
          key: "project",
          label: "Project",
          value: "northwind-web",
          mono: true,
        },
        {
          key: "commit",
          label: "Commit",
          value: "8f3c2a1 Ship pricing v3",
          mono: true,
          editable: false,
        },
        {
          key: "target",
          label: "Target",
          value: "production",
          mono: true,
        },
        {
          key: "regions",
          label: "Regions",
          value: "fra1, iad1",
          mono: true,
          editable: false,
        },
      ],
      risk: "high",
      requestedAt: isoMinutesAgo(2),
    },
    {
      id: "req-refund-email",
      agent: {
        id: "support",
        name: "Support agent",
        model: "Claude Sonnet 5.5",
        provider: "anthropic",
      },
      tool: {
        id: "gmail.send",
        name: "Gmail",
        action: "Send an email",
        brand: "gmail",
      },
      title: "Email Dana about her refund",
      summary: "Email Dana about her refund",
      reason: "The duplicate charge was confirmed and the refund is ready.",
      args: [
        { key: "to", label: "To", value: "dana@harbor.studio" },
        {
          key: "body",
          label: "Message",
          value:
            "Hi Dana, we found the duplicate charge and sent the refund. It should arrive in three business days.",
          multiline: true,
        },
      ],
      risk: "medium",
      requestedAt: isoMinutesAgo(4),
    },
    {
      id: "req-move-plans",
      agent: {
        id: "data",
        name: "Data agent",
        model: "Gemini 3.8 Flash",
        provider: "google",
      },
      tool: {
        id: "postgres.update",
        name: "PostgreSQL",
        action: "Update plan records",
        brand: "postgresql",
      },
      title: "Move 1,284 legacy plans to team",
      summary: "Move 1,284 legacy plans to team",
      reason: "The legacy plan is retired and all accounts are already migrated.",
      args: [
        {
          key: "from",
          label: "From",
          value: "legacy",
          mono: true,
          editable: false,
        },
        { key: "to", label: "To", value: "team", mono: true },
        {
          key: "rows",
          label: "Rows",
          value: "1,284",
          mono: true,
          editable: false,
        },
      ],
      risk: "high",
      requestedAt: isoMinutesAgo(7),
    },
    {
      id: "req-publish-docs",
      agent: {
        id: "deploy",
        name: "Deploy agent",
        model: "Claude Opus 5.5",
        provider: "anthropic",
      },
      tool: {
        id: "vercel.deploy",
        name: "Vercel",
        action: "Deploy to production",
        brand: "vercel",
      },
      title: "Publish northwind-docs",
      summary: "Publish northwind-docs",
      reason: "The search and redirect checks passed on the preview.",
      args: [
        {
          key: "project",
          label: "Project",
          value: "northwind-docs",
          mono: true,
        },
        { key: "target", label: "Target", value: "production", mono: true },
      ],
      risk: "medium",
      requestedAt: isoMinutesAgo(11),
    },
    {
      id: "req-close-duplicates",
      agent: {
        id: "triage",
        name: "Triage agent",
        model: "GPT-6 Luna",
        provider: "openai",
      },
      tool: {
        id: "linear.issue.update",
        name: "Linear",
        action: "Close issues",
        brand: "linear",
      },
      title: "Close 6 duplicates of WEB-398",
      summary: "Close 6 duplicates of WEB-398",
      reason: "All six reports contain the same reproduction and stack trace.",
      args: [
        { key: "parent", label: "Parent", value: "WEB-398", mono: true },
        {
          key: "issues",
          label: "Issues",
          value: "WEB-402, WEB-405, WEB-409, WEB-411, WEB-417, WEB-421",
          multiline: true,
          mono: true,
        },
      ],
      risk: "low",
      requestedAt: isoMinutesAgo(14),
    },
  ];
}

const sampleRules: ApprovalRule[] = [
  {
    id: "rule-deploy-preview",
    tool: "vercel.preview",
    scope: "agent",
    agent: { id: "deploy", name: "Deploy agent" },
    createdBy: "Emma Collins",
    createdAt: isoMinutesAgo(60 * 24 * 4),
  },
  {
    id: "rule-linear-comment",
    tool: "linear.comment.create",
    scope: "workspace",
    createdBy: "Marcus Johnson",
    createdAt: isoMinutesAgo(60 * 24 * 9),
  },
];

const sampleResolved: ResolvedEntry[] = [
  {
    id: "resolved-1",
    agentName: "Research agent",
    tool: "web.search",
    summary: "Search competitor pricing pages",
    outcome: "allowed",
    decidedBy: "Emma Collins",
    decidedAt: isoMinutesAgo(18),
  },
  {
    id: "resolved-2",
    agentName: "Support agent",
    tool: "gmail.send",
    summary: "Send renewal reminder",
    outcome: "approved",
    edited: true,
    decidedBy: "Emma Collins",
    decidedAt: isoMinutesAgo(37),
  },
  {
    id: "resolved-3",
    agentName: "Data agent",
    tool: "postgres.update",
    summary: "Backfill workspace regions",
    outcome: "denied",
    decidedBy: "Marcus Johnson",
    decidedAt: isoMinutesAgo(52),
  },
  {
    id: "resolved-4",
    agentName: "Triage agent",
    tool: "linear.issue.close",
    summary: "Close stale support issues",
    outcome: "allowed",
    decidedBy: "Workspace rule",
    decidedAt: isoMinutesAgo(79),
  },
  {
    id: "resolved-5",
    agentName: "Docs agent",
    tool: "github.merge",
    summary: "Merge API reference changes",
    outcome: "approved",
    edited: false,
    decidedBy: "Emma Collins",
    decidedAt: isoMinutesAgo(105),
  },
  {
    id: "resolved-6",
    agentName: "Cleanup agent",
    tool: "stripe.refund",
    summary: "Refund duplicate test charge",
    outcome: "denied",
    decidedBy: "Emma Collins",
    decidedAt: isoMinutesAgo(146),
  },
];

function cloneRequests(requests: ApprovalRequest[]) {
  return requests.map((request) => ({
    ...request,
    args: request.args.map((argument) => ({ ...argument })),
  }));
}

function AgentProviderMark({
  provider,
  className,
}: {
  provider?: ApprovalProvider;
  className?: string;
}) {
  const props = { size: 16, className };
  if (provider === "anthropic") return <ClaudeMark {...props} />;
  if (provider === "openai") return <OpenAIMark {...props} />;
  if (provider === "google") return <GeminiMark {...props} />;
  return <Bot {...props} aria-hidden="true" />;
}

function ToolBrandMark({ brand }: { brand?: ApprovalBrand }) {
  switch (brand) {
    case "vercel":
      return <VercelMark size={17} />;
    case "gmail":
      return <GmailMark size={17} />;
    case "postgresql":
      return <PostgreSQLMark size={17} />;
    case "linear":
      return <LinearMark size={17} />;
    case "github":
      return <GitHubMark size={17} />;
    case "sentry":
      return <SentryMark size={17} />;
    case "stripe":
      return <StripeMark size={17} />;
    case "slack":
      return <Sparkles size={17} aria-hidden="true" />;
    default:
      return <Bot size={17} aria-hidden="true" />;
  }
}

function CallTitle({ title }: { title: string }) {
  const pieces = title.split(/(`[^`]+`)/g).filter(Boolean);
  return (
    <>
      {pieces.map((piece, index) =>
        piece.startsWith("`") && piece.endsWith("`") ? (
          <code key={`${piece}-${index}`} className={styles.callCode}>
            {piece.slice(1, -1)}
          </code>
        ) : (
          <React.Fragment key={`${piece}-${index}`}>{piece}</React.Fragment>
        ),
      )}
    </>
  );
}

function relativeTime(value: string | Date, now: number | null) {
  if (now === null) return "just now";
  const timestamp =
    typeof value === "string" ? Date.parse(value) : value.getTime();
  if (!Number.isFinite(timestamp)) return "just now";
  const seconds = Math.max(0, Math.round((now - timestamp) / 1000));
  if (seconds < 20) return "just now";
  if (seconds < 60) return `${seconds} sec ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "1 day ago" : `${days} days ago`;
}

function decisionTime(value: string | Date, now: number | null) {
  if (now === null) return "";
  const timestamp =
    typeof value === "string" ? Date.parse(value) : value.getTime();
  if (!Number.isFinite(timestamp)) return "";
  const date = new Date(timestamp);
  const today = new Date(now);
  return new Intl.DateTimeFormat(undefined, {
    ...(date.toDateString() === today.toDateString()
      ? {}
      : { month: "short" as const, day: "numeric" as const }),
    hour: "2-digit" as const,
    hour12: false,
    minute: "2-digit" as const,
  }).format(date);
}

function RiskBadge({
  risk,
  compact = false,
}: {
  risk: ApprovalRisk;
  compact?: boolean;
}) {
  const label = risk === "high" ? "High" : risk === "medium" ? "Medium" : "Low";
  const Icon =
    risk === "high" ? ShieldX : risk === "medium" ? ShieldAlert : ShieldCheck;
  return (
    <span
      className={cx(styles.risk, compact && styles.riskCompact)}
      data-risk={risk}
    >
      <Icon size={compact ? 13 : 14} strokeWidth={1.8} aria-hidden="true" />
      <span>{label}</span>
      {!compact ? <span className={styles.riskWord}> risk</span> : null}
    </span>
  );
}

function OutcomeBadge({ outcome }: { outcome: ApprovalOutcome }) {
  const content =
    outcome === "approved"
      ? { label: "Approved", Icon: CircleCheck }
      : outcome === "denied"
        ? { label: "Denied", Icon: CircleX }
        : { label: "Allowed by rule", Icon: ShieldCheck };
  return (
    <span className={styles.outcome} data-outcome={outcome}>
      <content.Icon size={14} strokeWidth={1.8} aria-hidden="true" />
      {content.label}
    </span>
  );
}

function RollingCount({ value }: { value: number }) {
  const reduced = useReducedMotion();
  return (
    <span className={styles.count}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={reduced ? false : { opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -5 }}
          transition={
            reduced
              ? { duration: 0 }
              : { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }
          }
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function matchesRule(request: ApprovalRequest, rule: ApprovalRule) {
  if (request.tool.id !== rule.tool) return false;
  return rule.scope === "workspace" || rule.agent?.id === request.agent.id;
}

const ruleMeta: Record<
  string,
  { label: string; brand?: ApprovalBrand }
> = {
  "vercel.preview": { label: "Open pull requests", brand: "github" },
  "linear.comment.create": { label: "Read issues", brand: "linear" },
};

function ruleBrand(tool: string): ApprovalBrand | undefined {
  const known = ruleMeta[tool]?.brand;
  if (known) return known;
  if (tool.startsWith("vercel.")) return "vercel";
  if (tool.startsWith("gmail.")) return "gmail";
  if (tool.startsWith("linear.")) return "linear";
  if (tool.startsWith("github.")) return "github";
  if (tool.startsWith("stripe.")) return "stripe";
  if (tool.startsWith("postgres")) return "postgresql";
  return undefined;
}

function decisionArgs(
  request: ApprovalRequest,
  edited: Record<string, string> | undefined,
) {
  return Object.fromEntries(
    request.args.map((argument) => [
      argument.key,
      edited?.[argument.key] ?? argument.value,
    ]),
  );
}

export const AgentApprovals = React.forwardRef<HTMLElement, AgentApprovalsProps>(
  function AgentApprovals(
    {
      requests,
      rules,
      resolved,
      reviewer = "Emma Collins",
      workspace = "Northwind",
      title = "Approvals",
      onDecision,
      onRuleChange,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const reduced = useReducedMotion() ?? false;
    const editHintId = React.useId();
    const rootRef = React.useRef<HTMLElement>(null);
    const editorRef = React.useRef<HTMLInputElement | HTMLTextAreaElement>(null);
    const mountedRef = React.useRef(true);
    const autoResolvedRef = React.useRef(new Set<string>());
    const sampleRequestData = React.useMemo(sampleRequests, []);
    const sourceRequests = requests ?? sampleRequestData;
    const sourceRules = rules ?? sampleRules;
    const sourceResolved = resolved ?? sampleResolved;
    const [queue, setQueue] = React.useState(() =>
      cloneRequests(sourceRequests),
    );
    const [currentRules, setCurrentRules] = React.useState<ApprovalRule[]>(() => [
      ...sourceRules,
    ]);
    const [newResolved, setNewResolved] = React.useState<ResolvedEntry[]>([]);
    const [focusedId, setFocusedId] = React.useState(
      () => sourceRequests[0]?.id ?? null,
    );
    const [edits, setEdits] = React.useState<
      Record<string, Record<string, string>>
    >({});
    const [editing, setEditing] = React.useState<EditingTarget | null>(null);
    const [draft, setDraft] = React.useState("");
    const [pending, setPending] = React.useState<PendingDecision | null>(null);
    const [rulesOpen, setRulesOpen] = React.useState(false);
    const [resolvedOpen, setResolvedOpen] = React.useState(false);
    const [armed, setArmed] = React.useState(false);
    const [now, setNow] = React.useState<number | null>(null);
    const [status, setStatus] = React.useState(
      requests === undefined
        ? "Sample approvals loaded. Decisions stay in this preview."
        : "Ready for review.",
    );
    const [ruleFlash, setRuleFlash] = React.useState(0);

    const setRootRef = React.useCallback(
      (node: HTMLElement | null) => {
        rootRef.current = node;
        if (typeof forwardedRef === "function") forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef],
    );

    const focusedRequest =
      queue.find((request) => request.id === focusedId) ?? queue[0] ?? null;
    const focusedArgs = focusedRequest
      ? decisionArgs(focusedRequest, edits[focusedRequest.id])
      : {};
    const resolvedLog = React.useMemo(
      () =>
        [...newResolved, ...sourceResolved].sort(
          (left, right) =>
            Date.parse(String(right.decidedAt)) -
            Date.parse(String(left.decidedAt)),
        ),
      [newResolved, sourceResolved],
    );

    React.useEffect(() => {
      mountedRef.current = true;
      setNow(Date.now());
      const timer = window.setInterval(() => setNow(Date.now()), 15_000);
      return () => {
        mountedRef.current = false;
        window.clearInterval(timer);
      };
    }, []);

    React.useEffect(() => {
      setQueue((current) => {
        const incoming = new Map(sourceRequests.map((request) => [request.id, request]));
        const retained = current
          .filter((request) => incoming.has(request.id))
          .map((request) => {
            const next = incoming.get(request.id);
            return next
              ? {
                  ...next,
                  args: next.args.map((argument) => ({ ...argument })),
                }
              : request;
          });
        const currentIds = new Set(retained.map((request) => request.id));
        const added = cloneRequests(
          sourceRequests.filter((request) => !currentIds.has(request.id)),
        );
        return [...retained, ...added];
      });
      setFocusedId((current) => current ?? sourceRequests[0]?.id ?? null);
    }, [requests, sourceRequests]);

    React.useEffect(() => {
      setCurrentRules((current) => {
        const incoming = new Map(sourceRules.map((rule) => [rule.id, rule]));
        const retained = current
          .filter((rule) => incoming.has(rule.id))
          .map((rule) => incoming.get(rule.id) ?? rule);
        const existing = new Set(retained.map((rule) => rule.id));
        return [...retained, ...sourceRules.filter((rule) => !existing.has(rule.id))];
      });
    }, [rules, sourceRules]);

    React.useEffect(() => {
      setFocusedId((current) => {
        if (current && queue.some((request) => request.id === current)) return current;
        return queue[0]?.id ?? null;
      });
    }, [queue]);

    React.useEffect(() => {
      const onPointerDown = (event: PointerEvent) => {
        const root = rootRef.current;
        setArmed(Boolean(root?.contains(event.target as Node)));
      };
      const onFocusIn = (event: FocusEvent) => {
        const root = rootRef.current;
        if (root?.contains(event.target as Node)) setArmed(true);
      };
      document.addEventListener("pointerdown", onPointerDown, true);
      document.addEventListener("focusin", onFocusIn);
      return () => {
        document.removeEventListener("pointerdown", onPointerDown, true);
        document.removeEventListener("focusin", onFocusIn);
      };
    }, []);

    React.useLayoutEffect(() => {
      if (!editing) return;
      const node = editorRef.current;
      if (!node) return;
      node.focus({ preventScroll: true });
      if (editing.caret === "all") {
        node.select();
        return;
      }
      const caret = Math.min(editing.caret, node.value.length);
      node.setSelectionRange(caret, caret);
    }, [editing]);

    const focusCard = () => {
      rootRef.current?.focus({ preventScroll: true });
    };

    const moveFocus = React.useCallback(
      (direction: 1 | -1) => {
        setQueue((current) => {
          if (current.length < 2) return current;
          const currentId = focusedId ?? current[0]?.id;
          const index = current.findIndex((request) => request.id === currentId);
          const from = Math.max(index, 0);
          const next = (from + direction + current.length) % current.length;
          const reordered = [...current];
          const [moved] = reordered.splice(from, 1);
          if (!moved) return current;
          reordered.splice(next, 0, moved);
          setFocusedId(moved.id);
          return reordered;
        });
      },
      [focusedId],
    );

    const addResolved = React.useCallback((decision: ApprovalDecision, request: ApprovalRequest) => {
      setNewResolved((current) => [
        {
          id: `resolved-${decision.requestId}-${decision.decidedAt}`,
          agentName: request.agent.name,
          tool: request.tool.name,
          summary: request.summary,
          outcome: decision.outcome,
          edited: decision.edited,
          decidedBy: decision.decidedBy,
          decidedAt: decision.decidedAt,
        },
        ...current,
      ]);
    }, []);

    const completeDecision = React.useCallback(
      (decision: ApprovalDecision, request: ApprovalRequest) => {
        setQueue((current) =>
          current.filter((entry) => entry.id !== request.id),
        );
        setEdits((current) => {
          const next = { ...current };
          delete next[request.id];
          return next;
        });
        setPending(null);
        addResolved(decision, request);
        const label =
          decision.outcome === "approved"
            ? "Approved"
            : decision.outcome === "denied"
              ? "Denied"
              : "Allowed by rule";
        setStatus(`${label}: ${request.summary}.`);
        window.requestAnimationFrame(focusCard);
      },
      [addResolved],
    );

    const decide = React.useCallback(
      async (
        request: ApprovalRequest,
        outcome: ApprovalOutcome,
        rule?: ApprovalRule,
      ): Promise<void> => {
        if (pending && pending.request.id === request.id && !pending.error) return;
        const decision: ApprovalDecision = {
          requestId: request.id,
          outcome,
          args: decisionArgs(request, edits[request.id]),
          edited: Object.keys(edits[request.id] ?? {}).length > 0,
          ruleId: rule?.id,
          decidedBy: reviewer,
          decidedAt: new Date().toISOString(),
        };
        setPending({ request, decision });
        setStatus(
          onDecision
            ? "Sending the decision to the agent."
            : "Applying the decision in this preview.",
        );
        try {
          if (onDecision) await onDecision(decision);
          else await wait(420);
          if (!mountedRef.current) return;
          completeDecision(decision, request);
        } catch (error) {
          if (!mountedRef.current) return;
          const message =
            error instanceof Error && error.message.trim()
              ? error.message
              : "The agent did not receive your decision. Nothing ran.";
          setPending({ request, decision, error: message });
          setStatus(`Decision not sent. ${message}`);
        }
      },
      [completeDecision, edits, onDecision, pending, reviewer],
    );

    const resolveByRule = React.useCallback(
      async (request: ApprovalRequest, rule: ApprovalRule) => {
        if (autoResolvedRef.current.has(request.id)) return;
        autoResolvedRef.current.add(request.id);
        const decision: ApprovalDecision = {
          requestId: request.id,
          outcome: "allowed",
          args: decisionArgs(request, edits[request.id]),
          edited: false,
          ruleId: rule.id,
          decidedBy: reviewer,
          decidedAt: new Date().toISOString(),
        };
        try {
          if (onDecision) await onDecision(decision);
          else await wait(260);
          if (!mountedRef.current) return;
          setQueue((current) =>
            current.filter((entry) => entry.id !== request.id),
          );
          addResolved(decision, request);
        } catch {
          autoResolvedRef.current.delete(request.id);
        }
      },
      [addResolved, edits, onDecision, reviewer],
    );

    const addRule = React.useCallback(
      (scope: "agent" | "workspace") => {
        const request = focusedRequest;
        if (!request) return;
        const rule: ApprovalRule = {
          id: `rule-${request.id}-${Date.now().toString(36)}`,
          tool: request.tool.id,
          scope,
          ...(scope === "agent"
            ? { agent: { id: request.agent.id, name: request.agent.name } }
            : {}),
          createdBy: reviewer,
          createdAt: new Date().toISOString(),
        };
        setCurrentRules((current) => [rule, ...current]);
        setRuleFlash((current) => current + 1);
        onRuleChange?.({ type: "added", rule });
        const covered = queue.filter(
          (entry) => entry.id !== request.id && matchesRule(entry, rule),
        );
        void decide(request, "allowed", rule);
        covered.forEach((entry) => {
          void resolveByRule(entry, rule);
        });
      },
      [decide, focusedRequest, onRuleChange, queue, resolveByRule, reviewer],
    );

    const removeRule = React.useCallback(
      (rule: ApprovalRule) => {
        setCurrentRules((current) =>
          current.filter((entry) => entry.id !== rule.id),
        );
        autoResolvedRef.current.clear();
        onRuleChange?.({ type: "removed", rule });
        setStatus(`Removed the rule for ${rule.tool}.`);
      },
      [onRuleChange],
    );

    const saveEdit = React.useCallback(
      (request: ApprovalRequest, argument: ApprovalArgument, nextValue: string) => {
        setEdits((current) => ({
          ...current,
          [request.id]: {
            ...(current[request.id] ?? {}),
            [argument.key]: nextValue,
          },
        }));
        setEditing(null);
        window.requestAnimationFrame(() => {
          rootRef.current
            ?.querySelector<HTMLElement>(
              `[data-arg-value="${CSS.escape(request.id)}:${CSS.escape(argument.key)}"]`,
            )
            ?.focus({ preventScroll: true });
        });
        setStatus(`Edited ${argument.label} for ${request.summary}.`);
      },
      [],
    );

    const cancelEdit = React.useCallback(
      (request: ApprovalRequest, argument: ApprovalArgument, value: string) => {
        setEditing(null);
        setDraft(value);
        setStatus(`Cancelled editing ${argument.label}.`);
        window.requestAnimationFrame(() => {
          rootRef.current
            ?.querySelector<HTMLElement>(
              `[data-arg-value="${CSS.escape(request.id)}:${CSS.escape(argument.key)}"]`,
            )
            ?.focus({ preventScroll: true });
        });
      },
      [],
    );

    const restoreEdit = React.useCallback(
      (request: ApprovalRequest, argument: ApprovalArgument) => {
        setEdits((current) => {
          const requestEdits = { ...(current[request.id] ?? {}) };
          delete requestEdits[argument.key];
          const next = { ...current };
          if (Object.keys(requestEdits).length) next[request.id] = requestEdits;
          else delete next[request.id];
          return next;
        });
        setStatus(`Restored ${argument.label}.`);
      },
      [],
    );

    React.useEffect(() => {
      if (!armed) return;
      const onKeyDown = (event: KeyboardEvent) => {
        const target = event.target;
        if (!(target instanceof HTMLElement)) return;
        if (
          target.closest(
            "input, textarea, select, [contenteditable='true'], [role='menu'], [data-radix-popper-content-wrapper]",
          )
        ) {
          return;
        }
        if (!focusedRequest) return;
        const key = event.key.toLowerCase();
        if (key === "j") {
          event.preventDefault();
          moveFocus(1);
          focusCard();
          return;
        }
        if (key === "k") {
          event.preventDefault();
          moveFocus(-1);
          focusCard();
          return;
        }
        if (key === "d") {
          event.preventDefault();
          void decide(focusedRequest, "denied");
          return;
        }
        if (
          key === "a" ||
          (event.key === "Enter" &&
            !target.closest("button, a, [role='button'], [role='menuitem']"))
        ) {
          event.preventDefault();
          void decide(focusedRequest, "approved");
        }
      };
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }, [armed, decide, focusedRequest, moveFocus]);

    const sending = pending?.request.id === focusedRequest?.id;
    const showPendingError = sending && Boolean(pending?.error);

    return (
      <section
        {...props}
        ref={setRootRef}
        className={cx(styles.frame, className)}
        aria-label={title}
        aria-busy={sending || undefined}
        tabIndex={-1}
        data-reduced={reduced || undefined}
      >
        <div className={styles.card}>
          <header className={styles.header}>
            <div className={styles.heading}>
              <h2 className={styles.title}>{title}</h2>
              <span className={styles.pendingBadge}>
                <RollingCount value={queue.length} /> pending
              </span>
            </div>
            <div className={styles.headerActions}>
              <PopoverPrimitive.Root open={rulesOpen} onOpenChange={setRulesOpen}>
                <PopoverPrimitive.Trigger asChild>
                  <button
                    type="button"
                    className={cx(styles.rulesButton, ruleFlash > 0 && styles.rulesFlash)}
                    key={ruleFlash}
                    aria-label={`Rules, ${currentRules.length} active`}
                  >
                    Rules
                    <span className={styles.dot} aria-hidden="true">·</span>
                    <RollingCount value={currentRules.length} />
                  </button>
                </PopoverPrimitive.Trigger>
                <PopoverPrimitive.Portal>
                  <PopoverPrimitive.Content
                    className={styles.rulesPopover}
                    sideOffset={7}
                    align="end"
                    collisionPadding={10}
                  >
                    <div className={styles.popoverHead}>
                      <strong>Always allowed</strong>
                    </div>
                    {currentRules.length ? (
                      <ul className={styles.ruleList}>
                        {currentRules.map((rule) => (
                          <li key={rule.id} className={styles.ruleRow}>
                            <span className={styles.ruleMark} aria-hidden="true">
                              <ToolBrandMark brand={ruleBrand(rule.tool)} />
                            </span>
                            <span className={styles.ruleCopy}>
                              <strong>{ruleMeta[rule.tool]?.label ?? rule.tool}</strong>
                              <span>
                                {rule.scope === "workspace"
                                  ? `Any agent in ${workspace}`
                                  : `${rule.agent?.name ?? "This agent"} only`}
                              </span>
                            </span>
                            <button
                              type="button"
                              className={styles.removeRule}
                              aria-label={`Remove rule for ${rule.tool}`}
                              onClick={() => removeRule(rule)}
                            >
                              <X size={15} strokeWidth={1.7} aria-hidden="true" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className={styles.ruleEmpty}>No standing rules yet.</p>
                    )}
                  </PopoverPrimitive.Content>
                </PopoverPrimitive.Portal>
              </PopoverPrimitive.Root>
            </div>
          </header>

          <div
            className={styles.focusRegion}
            role="group"
            aria-label={focusedRequest ? focusedRequest.title : "No pending approvals"}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {focusedRequest ? (
                <motion.div
                  key={focusedRequest.id}
                  className={styles.request}
                  initial={reduced ? false : { opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: -3 }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }
                  }
                >
                  <div className={styles.requestMeta}>
                    <span className={styles.agentLine}>
                      <span
                        className={styles.agentMark}
                        data-provider={focusedRequest.agent.provider}
                      >
                        <AgentProviderMark provider={focusedRequest.agent.provider} />
                      </span>
                      <strong>{focusedRequest.agent.name}</strong>
                      <span className={styles.model}>{focusedRequest.agent.model}</span>
                      <span className={styles.dot} aria-hidden="true">·</span>
                      <span className={styles.time}>
                        <Clock3 size={12} strokeWidth={1.7} aria-hidden="true" />
                        {relativeTime(focusedRequest.requestedAt, now)}
                      </span>
                    </span>
                    <RiskBadge risk={focusedRequest.risk} />
                  </div>

                  <div className={styles.callRow}>
                    <span className={styles.toolMark} data-brand={focusedRequest.tool.brand}>
                      <ToolBrandMark brand={focusedRequest.tool.brand} />
                    </span>
                    <h3 className={styles.callTitle}>
                      <CallTitle title={focusedRequest.title} />
                    </h3>
                  </div>
                  <p className={styles.reason}>{focusedRequest.reason}</p>

                  <dl className={styles.arguments}>
                    {focusedRequest.args.map((argument) => {
                      const value = focusedArgs[argument.key] ?? argument.value;
                      const isEditing =
                        editing?.requestId === focusedRequest.id &&
                        editing.key === argument.key;
                      const isEdited = edits[focusedRequest.id]?.[argument.key] !== undefined;
                      const canEdit = argument.editable !== false;
                      return (
                        <div key={argument.key} className={styles.argumentRow}>
                          <dt>{argument.label}</dt>
                          <dd>
                            {isEditing ? (
                              <div
                                className={styles.argumentEditorShell}
                                onBlur={(event) => {
                                  const next = event.relatedTarget as Node | null;
                                  if (next && event.currentTarget.contains(next)) return;
                                  saveEdit(
                                    focusedRequest,
                                    argument,
                                    draft.trim() || argument.value,
                                  );
                                }}
                              >
                                {argument.multiline ? (
                                  <textarea
                                    ref={editorRef as React.RefObject<HTMLTextAreaElement>}
                                    className={cx(
                                      styles.argumentEditor,
                                      styles.argumentTextarea,
                                      argument.mono && styles.mono,
                                    )}
                                    aria-label={`Edit ${argument.label}`}
                                    aria-describedby={editHintId}
                                    value={draft}
                                    rows={3}
                                    onChange={(event) => setDraft(event.target.value)}
                                    onKeyDown={(event) => {
                                      if (event.key === "Escape") {
                                        event.preventDefault();
                                        cancelEdit(focusedRequest, argument, value);
                                        return;
                                      }
                                      if (
                                        event.key === "Enter" &&
                                        !event.nativeEvent.isComposing
                                      ) {
                                        if (event.shiftKey) return;
                                        event.preventDefault();
                                        saveEdit(
                                          focusedRequest,
                                          argument,
                                          event.currentTarget.value.trim() || argument.value,
                                        );
                                      }
                                    }}
                                  />
                                ) : (
                                  <input
                                    ref={editorRef as React.RefObject<HTMLInputElement>}
                                    className={cx(
                                      styles.argumentEditor,
                                      argument.mono && styles.mono,
                                    )}
                                    aria-label={`Edit ${argument.label}`}
                                    aria-describedby={editHintId}
                                    value={draft}
                                    onChange={(event) => setDraft(event.target.value)}
                                    onKeyDown={(event) => {
                                      if (event.key === "Escape") {
                                        event.preventDefault();
                                        cancelEdit(focusedRequest, argument, value);
                                        return;
                                      }
                                      if (
                                        event.key === "Enter" &&
                                        !event.nativeEvent.isComposing
                                      ) {
                                        event.preventDefault();
                                        saveEdit(
                                          focusedRequest,
                                          argument,
                                          event.currentTarget.value.trim() || argument.value,
                                        );
                                      }
                                    }}
                                  />
                                )}
                                <span className={styles.argumentEditorActions}>
                                  <button
                                    type="button"
                                    className={styles.editorSave}
                                    aria-label={`Save ${argument.label}`}
                                    onPointerDown={(event) => event.preventDefault()}
                                    onClick={() =>
                                      saveEdit(
                                        focusedRequest,
                                        argument,
                                        draft.trim() || argument.value,
                                      )
                                    }
                                  >
                                    <Check size={14} strokeWidth={2} aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    className={styles.editorCancel}
                                    aria-label={`Cancel editing ${argument.label}`}
                                    onPointerDown={(event) => event.preventDefault()}
                                    onClick={() =>
                                      cancelEdit(focusedRequest, argument, value)
                                    }
                                  >
                                    <X size={14} strokeWidth={1.8} aria-hidden="true" />
                                  </button>
                                </span>
                                <span id={editHintId} className={styles.srOnly}>
                                  {argument.multiline
                                    ? "Enter saves, Shift+Enter adds a line break, Escape cancels."
                                    : "Enter saves, Escape cancels."}
                                </span>
                              </div>
                            ) : canEdit ? (
                              <button
                                type="button"
                                className={cx(styles.argumentValue, argument.mono && styles.mono)}
                                data-arg-value={`${focusedRequest.id}:${argument.key}`}
                                aria-label={`${argument.label}, ${value}. Edit`}
                                onClick={(event) => {
                                  setDraft(value);
                                  setEditing({
                                    requestId: focusedRequest.id,
                                    key: argument.key,
                                    caret:
                                      event.detail === 0
                                        ? "all"
                                        : caretAtPoint(
                                            event.currentTarget,
                                            value,
                                            event.clientX,
                                            event.clientY,
                                          ),
                                  });
                                }}
                              >
                                <span>{value}</span>
                                <Pencil size={14} strokeWidth={1.7} aria-hidden="true" />
                                {isEdited ? <span className={styles.srOnly}>edited</span> : null}
                              </button>
                            ) : (
                              <span className={cx(styles.staticValue, argument.mono && styles.mono)}>
                                {value}
                              </span>
                            )}
                            {isEdited ? (
                              <button
                                type="button"
                                className={styles.restore}
                                aria-label={`Restore ${argument.label}`}
                                onClick={() => restoreEdit(focusedRequest, argument)}
                              >
                                <RotateCcw size={12} strokeWidth={1.8} aria-hidden="true" />
                              </button>
                            ) : null}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>

                  <div className={styles.actionRow}>
                    <button
                      type="button"
                      className={styles.denyButton}
                      disabled={sending}
                      onClick={() => void decide(focusedRequest, "denied")}
                    >
                      Deny
                    </button>
                    <div className={styles.actionGroup}>
                      <DropdownMenuPrimitive.Root>
                        <DropdownMenuPrimitive.Trigger asChild>
                          <button
                            type="button"
                            className={styles.allowButton}
                            disabled={sending}
                          >
                            Always allow
                            <ChevronDown size={14} strokeWidth={1.8} aria-hidden="true" />
                          </button>
                        </DropdownMenuPrimitive.Trigger>
                        <DropdownMenuPrimitive.Portal>
                          <DropdownMenuPrimitive.Content
                            className={styles.allowMenu}
                            sideOffset={6}
                            align="end"
                            collisionPadding={10}
                          >
                            <DropdownMenuPrimitive.Item
                              className={styles.menuItem}
                              onSelect={() => addRule("agent")}
                            >
                              <UserRound size={15} strokeWidth={1.7} aria-hidden="true" />
                              <span>For {focusedRequest.agent.name}</span>
                            </DropdownMenuPrimitive.Item>
                            <DropdownMenuPrimitive.Item
                              className={styles.menuItem}
                              onSelect={() => addRule("workspace")}
                            >
                              <span className={styles.menuAgentMark} aria-hidden="true">
                                <AgentProviderMark provider={focusedRequest.agent.provider} />
                              </span>
                              <span>For any agent in {workspace}</span>
                            </DropdownMenuPrimitive.Item>
                          </DropdownMenuPrimitive.Content>
                        </DropdownMenuPrimitive.Portal>
                      </DropdownMenuPrimitive.Root>
                      <button
                        type="button"
                        className={styles.approveButton}
                        disabled={sending}
                        onClick={() => void decide(focusedRequest, "approved")}
                      >
                        {sending ? (
                          <>
                            <span className={styles.sendingDot} aria-hidden="true" />
                            Sending
                          </>
                        ) : (
                          <>
                            Approve
                            <kbd className={styles.approveKey}>Enter</kbd>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {showPendingError ? (
                    <div className={styles.errorRow} role="alert">
                      <CircleAlert size={15} strokeWidth={1.8} aria-hidden="true" />
                      <span>{pending?.error}</span>
                      <button
                        type="button"
                        onClick={() => void decide(focusedRequest, pending?.decision.outcome ?? "approved")}
                      >
                        Retry
                      </button>
                      <button
                        type="button"
                        onClick={() => void decide(focusedRequest, "denied")}
                      >
                        Deny
                      </button>
                    </div>
                  ) : null}
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  className={styles.empty}
                  initial={reduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <CircleCheck size={20} strokeWidth={1.6} aria-hidden="true" />
                  <div>
                    <strong>No approvals waiting</strong>
                    <span>New tool calls will appear here.</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {queue.length > 1 ? (
            <div
              className={styles.queue}
              role="group"
              aria-label="Other pending approvals"
            >
              <AnimatePresence initial={false} mode="popLayout">
                {queue
                  .filter((request) => request.id !== focusedRequest?.id)
                  .map((request) => {
                    const coveringRule = currentRules.find((rule) =>
                      matchesRule(request, rule),
                    );
                    return (
                      <motion.div
                        key={request.id}
                        layout={!reduced}
                        initial={reduced ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={
                          reduced
                            ? { duration: 0 }
                            : motionTokens.spring.smooth
                        }
                      >
                        <button
                          type="button"
                          className={styles.queueRow}
                          aria-label={`${request.agent.name}, ${request.summary}, ${
                            coveringRule ? "allowed by rule" : `${request.risk} risk`
                          }`}
                          data-covered={coveringRule ? "" : undefined}
                          onClick={() => {
                            setQueue((current) => {
                              const next = [...current];
                              const index = next.findIndex((entry) => entry.id === request.id);
                              if (index > 0) {
                                const [moved] = next.splice(index, 1);
                                if (moved) next.unshift(moved);
                              }
                              return next;
                            });
                            setFocusedId(request.id);
                          }}
                        >
                          <span className={styles.queueMarks}>
                            <span
                              className={styles.queueMark}
                              data-provider={request.agent.provider}
                            >
                              <AgentProviderMark
                                provider={request.agent.provider}
                                className={styles.queueAgentMark}
                              />
                            </span>
                            <span className={styles.queueMark} data-brand={request.tool.brand}>
                              <ToolBrandMark brand={request.tool.brand} />
                            </span>
                          </span>
                          <span className={styles.queueCopy}>
                            <span className={styles.queueSummary}>{request.summary}</span>
                            <span className={styles.queueAgent}>{request.agent.name}</span>
                          </span>
                          <AnimatePresence mode="wait" initial={false}>
                            <motion.span
                              key={coveringRule ? "covered" : request.risk}
                              className={styles.queueState}
                              initial={reduced ? false : { opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={reduced ? { opacity: 0 } : { opacity: 0 }}
                              transition={{ duration: reduced ? 0 : motionTokens.duration.fast }}
                            >
                              {coveringRule ? (
                                <span className={styles.queueCovered}>
                                  <ShieldCheck size={13} strokeWidth={1.8} aria-hidden="true" />
                                  Allowed by rule
                                </span>
                              ) : (
                                <RiskBadge risk={request.risk} compact />
                              )}
                            </motion.span>
                          </AnimatePresence>
                        </button>
                      </motion.div>
                    );
                  })}
              </AnimatePresence>
            </div>
          ) : null}

          <footer className={styles.footer}>
            <button
              type="button"
              className={styles.resolvedToggle}
              aria-expanded={resolvedOpen}
              aria-controls="agent-approvals-resolved"
              onClick={() => setResolvedOpen((current) => !current)}
            >
              <ChevronRight
                size={14}
                strokeWidth={1.8}
                aria-hidden="true"
                className={styles.resolvedChevron}
              />
              Resolved
              <span className={styles.dot} aria-hidden="true">·</span>
              <RollingCount value={resolvedLog.length} />
            </button>
            <span className={styles.shortcuts} aria-hidden="true">
              <kbd>J</kbd>
              <kbd>K</kbd>
              <span>Move</span>
              <kbd>A</kbd>
              <span>Approve</span>
              <kbd>D</kbd>
              <span>Deny</span>
            </span>
          </footer>

          <AnimatePresence initial={false}>
            {resolvedOpen ? (
              <motion.div
                id="agent-approvals-resolved"
                className={styles.resolvedPanel}
                initial={reduced ? false : { height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                transition={
                  reduced ? { duration: 0 } : motionTokens.spring.smooth
                }
                style={{ overflow: "hidden" }}
              >
                <ul className={styles.resolvedList}>
                  {resolvedLog.slice(0, 8).map((entry) => (
                    <li key={entry.id} className={styles.resolvedRow}>
                      <span className={styles.resolvedMark} aria-hidden="true">
                        <ToolBrandMark brand={ruleBrand(entry.tool)} />
                      </span>
                      <span className={styles.resolvedCopy}>
                        <strong title={entry.summary}>{entry.summary}</strong>
                        <span className={styles.resolvedDetail}>
                          <OutcomeBadge outcome={entry.outcome} />
                          <span>
                            by {entry.decidedBy}
                            {entry.edited ? " · edited" : ""}
                          </span>
                          <span className={styles.srOnly}>
                            {entry.agentName}, {entry.tool}
                          </span>
                        </span>
                      </span>
                      <time
                        className={styles.resolvedTime}
                        dateTime={
                          typeof entry.decidedAt === "string"
                            ? entry.decidedAt
                            : entry.decidedAt.toISOString()
                        }
                      >
                        {decisionTime(entry.decidedAt, now)}
                      </time>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        <span className={styles.srOnly} role="status" aria-live="polite">
          {status}
          {requests === undefined ? " Simulated, nothing was sent to an agent." : ""}
        </span>
      </section>
    );
  },
);

AgentApprovals.displayName = "AgentApprovals";

