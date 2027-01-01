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
  type FormEvent,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  CircleAlert,
  Copy,
  Link,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  SquarePen,
  Square,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { HoverCard } from "../../hover-card/hover-card";
import { cx } from "../../lib/cx";
import { errorMessage, formatDuration } from "../../lib/agent-runtime";
import {
  ClaudeMark,
  GitHubMark,
  GoogleMark,
  OktaMark,
} from "../../lib/ai-marks";
import { motionTokens } from "../../lib/motion-tokens";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../../popover/popover";
import { TextShimmer } from "../../text-shimmer/text-shimmer";
import { Tooltip } from "../../tooltip/tooltip";
import styles from "./ai-answer.module.css";

export type AnswerBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string; level?: 2 | 3 }
  | { type: "list"; ordered?: boolean; items: string[] }
  | { type: "table"; columns: string[]; rows: string[][] }
  | { type: "code"; code: string; language?: string; filename?: string };

export interface AnswerSource {
  id: string;
  title: string;
  site: string;
  domain: string;
  url: string;
  date?: string;
  snippet?: string;
  icon?: ReactNode;
}

export interface AnswerModel {
  id: string;
  name: string;
  mark?: ReactNode;
}

export interface AnswerUsage {
  tokens?: number;
  thoughtSeconds?: number;
  seconds?: number;
}

export type AnswerMode =
  | "answer"
  | "retry"
  | "concise"
  | "detailed"
  | "model";

export type AnswerEvent =
  | { type: "reasoning"; text: string }
  | { type: "sources"; sources: AnswerSource[] }
  | { type: "thought"; seconds: number }
  | { type: "text"; text: string }
  | {
      type: "done";
      tokens?: number;
      seconds?: number;
      followUps?: string[];
    };

export interface AnswerRequest {
  question: string;
  mode: AnswerMode;
  model: AnswerModel;
  previous?: AnswerBlock[];
  signal: AbortSignal;
}

export interface AnswerFeedback {
  value: "up" | "down" | null;
  reason?: string;
  question: string;
  answer: string;
  model: string;
  version: number;
}

export interface AiAnswerProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onSubmit"> {
  question?: string;
  answer?: AnswerBlock[];
  sources?: AnswerSource[];
  reasoning?: string;
  usage?: AnswerUsage;
  followUps?: string[];
  suggestions?: string[];
  title?: string;
  model?: AnswerModel;
  models?: AnswerModel[];
  respond?: (
    request: AnswerRequest,
  ) => AsyncIterable<AnswerEvent>;
  onFeedback?: (feedback: AnswerFeedback) => void | Promise<void>;
  onFollowUp?: (question: string) => void | Promise<void>;
  onShare?: (info: {
    question: string;
    answer: string;
    version?: number;
  }) => string | Promise<string>;
  onNewThread?: () => void | Promise<void>;
  loading?: boolean;
}

interface AnswerVersion {
  question: string;
  blocks: AnswerBlock[];
  raw: string;
  sources: AnswerSource[];
  reasoning: string;
  usage: AnswerUsage;
  followUps: string[];
  model: AnswerModel;
}

const defaultModels: AnswerModel[] = [
  { id: "claude-opus", name: "Claude Opus 5.5" },
  { id: "claude-sonnet", name: "Claude Sonnet 5.5" },
  { id: "claude-haiku", name: "Claude Haiku 5.5" },
  { id: "claude-fable", name: "Claude Fable 5.1" },
];

const defaultSources: AnswerSource[] = [
  {
    id: "webdev",
    title: "Sign in with a passkey through form autofill",
    site: "web.dev",
    domain: "web.dev",
    url: "https://web.dev/articles/passkey-form-autofill",
    date: "Sep 24, 2026",
    icon: <GoogleMark size={16} />,
    snippet:
      "Conditional mediation lists passkeys in the browser's autofill menu next to saved passwords.",
  },
  {
    id: "mdn",
    title: "Web Authentication API",
    site: "MDN Web Docs",
    domain: "developer.mozilla.org",
    url: "https://developer.mozilla.org/en-US/docs/Web/API/Web_Authentication_API",
    date: "Aug 12, 2026",
    snippet:
      "WebAuthn lets servers register and authenticate people with public-key credentials.",
  },
  {
    id: "1password",
    title: "Save and sign in with passkeys",
    site: "1Password",
    domain: "1password.com",
    url: "https://1password.com/features/passkeys",
    date: "May 8, 2026",
    snippet:
      "Passkeys can replace passwords while still syncing across a person's trusted devices.",
  },
  {
    id: "apple",
    title: "Passkeys",
    site: "Apple Developer",
    domain: "developer.apple.com",
    url: "https://developer.apple.com/passkeys/",
    date: "Jun 18, 2026",
    snippet:
      "A passkey is a cryptographic credential that uses a device's built-in authenticator.",
  },
  {
    id: "auth0",
    title: "Passkeys",
    site: "Auth0 Docs",
    domain: "auth0.com",
    url: "https://auth0.com/docs/authenticate/passwordless/authentication-methods/passkey",
    date: "Jul 2, 2026",
    snippet:
      "Passkey enrollment should give people a clear path to another sign-in factor.",
  },
  {
    id: "github",
    title: "About passkeys",
    site: "GitHub Docs",
    domain: "docs.github.com",
    url: "https://docs.github.com/en/authentication/authenticating-with-a-passkey/about-passkeys",
    date: "Apr 30, 2026",
    icon: <GitHubMark size={16} />,
    snippet:
      "A passkey lets people sign in with a device they already use instead of typing a password.",
  },
  {
    id: "okta",
    title: "Configure the FIDO2 authenticator",
    site: "Okta Help Center",
    domain: "help.okta.com",
    url: "https://help.okta.com/",
    date: "Mar 21, 2026",
    icon: <OktaMark size={16} />,
    snippet:
      "Organizations can stage WebAuthn enrollment and keep another factor during rollout.",
  },
  {
    id: "wikipedia",
    title: "WebAuthn",
    site: "Wikipedia",
    domain: "en.wikipedia.org",
    url: "https://en.wikipedia.org/wiki/WebAuthn",
    date: "Feb 14, 2026",
    snippet:
      "The Web Authentication specification defines an API for public-key credentials.",
  },
];

const demoText = `Keep passwords available while people try passkeys.

- Invite people to create a passkey after signing in. [6]
- Offer autofill alongside saved passwords. [1] [2]
- Test recovery on a second device before retiring passwords. [4]`;

const detailedDemoText = `A safe rollout gives every person a fallback until they have registered **two passkeys** and recovered an account at least once.

## Roll out in stages

1. Add passkeys as a second sign-in method for a small group.
2. Ask people to register a primary device and a backup.
3. Keep password and recovery-code access available until both recovery paths are verified. [1]

## Protect recovery

Recovery is the part most likely to lock someone out. Verify a separate factor, notify every registered channel, and delay sensitive changes by 24 hours. [2]

| Stage | Audience | Recovery access |
| --- | --- | --- |
| Private | Internal accounts | Password and codes |
| Early | 5% of active users | Password, codes, and support |
| General | Everyone | All previous methods |

After each stage, compare passkey adoption with failed sign-in attempts and support contacts. Pause the rollout when recovery completion falls below the previous cohort. [3]

\`\`\`ts
const rollout = {
  stage: "early",
  audience: 0.05,
  keepFallback: true,
};
\`\`\`

Keep the fallback until the data shows people can recover without support. [3]`;

const demoReasoning =
  "I compared the registration flow, account recovery requirements, and staged rollout data. The main risk is not registration; it is recovery after a device is lost.";

const demoSuggestions = [
  "How do we roll out passkeys without locking anyone out?",
  "How should account recovery work once passwords are optional?",
  "What should we measure before each rollout stage?",
  "How do people sign in on a device without their passkey?",
];

const demoFollowUps = [
  "How should account recovery work once passwords are optional?",
  "What should we measure before each rollout stage?",
  "How do people sign in on a device without their passkey?",
];

function chunkWords(text: string, size = 5) {
  const words = text.match(/\S+\s*/g) ?? [];
  const chunks: string[] = [];
  for (let index = 0; index < words.length; index += size) {
    chunks.push(words.slice(index, index + size).join(""));
  }
  return chunks;
}

function waitFor(milliseconds: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = window.setTimeout(resolve, milliseconds);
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

function safeUrl(value: string) {
  if (value.startsWith("/") || value.startsWith("#")) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

function parseMarkdownBlocks(source: string): AnswerBlock[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: AnswerBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? "";
    if (!line.trim()) {
      index += 1;
      continue;
    }

    const fence = line.match(/^```([\w-]+)?\s*$/);
    if (fence) {
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index]?.startsWith("```")) {
        code.push(lines[index] ?? "");
        index += 1;
      }
      if (lines[index]?.startsWith("```")) index += 1;
      blocks.push({
        type: "code",
        language: fence[1],
        code: code.join("\n"),
      });
      continue;
    }

    const heading = line.match(/^#{2,3}\s+(.+)$/);
    if (heading?.[1]) {
      blocks.push({
        type: "heading",
        level: line.startsWith("###") ? 3 : 2,
        text: heading[1],
      });
      index += 1;
      continue;
    }

    if (/^\s*[-*]\s+/.test(line) || /^\s*\d+\.\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const items: string[] = [];
      while (
        index < lines.length &&
        (ordered
          ? /^\s*\d+\.\s+/.test(lines[index] ?? "")
          : /^\s*[-*]\s+/.test(lines[index] ?? ""))
      ) {
        items.push((lines[index] ?? "").replace(/^\s*(?:[-*]|\d+\.)\s+/, ""));
        index += 1;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    if (
      line.includes("|") &&
      index + 1 < lines.length &&
      /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[index + 1] ?? "")
    ) {
      const columns = line
        .trim()
        .replace(/^\||\|$/g, "")
        .split("|")
        .map((value) => value.trim());
      index += 2;
      const rows: string[][] = [];
      while (index < lines.length && (lines[index] ?? "").includes("|")) {
        rows.push(
          (lines[index] ?? "")
            .trim()
            .replace(/^\||\|$/g, "")
            .split("|")
            .map((value) => value.trim()),
        );
        index += 1;
      }
      blocks.push({ type: "table", columns, rows });
      continue;
    }

    const paragraph: string[] = [line.trim()];
    index += 1;
    while (
      index < lines.length &&
      lines[index]?.trim() &&
      !/^(?:#{2,3}\s|```|\s*[-*]\s|\s*\d+\.\s)/.test(lines[index] ?? "")
    ) {
      if (
        (lines[index] ?? "").includes("|") &&
        /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[index + 1] ?? "")
      ) {
        break;
      }
      paragraph.push((lines[index] ?? "").trim());
      index += 1;
    }
    blocks.push({ type: "paragraph", text: paragraph.join(" ") });
  }

  return blocks;
}

function textFromBlocks(blocks: AnswerBlock[]) {
  return blocks
    .map((block) => {
      if (block.type === "list") return block.items.join("\n");
      if (block.type === "table") {
        return [block.columns, ...block.rows]
          .map((row) => row.join(" | "))
          .join("\n");
      }
      if (block.type === "code") return block.code;
      return block.text;
    })
    .join("\n\n");
}

function displayTextFromRaw(raw: string) {
  return raw
    .replace(/```[\s\S]*?```/g, "")
    .replace(/[#*_`|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

interface InlineProps {
  text: string;
  sources: AnswerSource[];
  activeCitation: number | null;
  onCitation: (index: number | null) => void;
  onCitationRelease: () => void;
  onCitationKeep: () => void;
  streaming: boolean;
}

function InlineRun({
  text,
  sources,
  activeCitation,
  onCitation,
  onCitationRelease,
  onCitationKeep,
  streaming,
}: InlineProps) {
  const nodes: ReactNode[] = [];
  const pattern =
    /(\*\*[^*]+\*\*|`[^`]+`|\[\d+\]|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let key = 0;
  let wordIndex = 0;
  const wordCount = text.match(/\S+/g)?.length ?? 0;
  const freshFrom = Math.max(0, wordCount - 7);

  function words(value: string, keyPrefix: string) {
    if (!streaming) return [value];
    const parts = value.match(/\S+\s*/g) ?? (value ? [value] : []);
    return parts.map((part, partIndex) => {
      const index = wordIndex;
      wordIndex += 1;
      return (
        <span
          key={`${keyPrefix}-${partIndex}`}
          data-fresh={streaming && index >= freshFrom ? "" : undefined}
        >
          {part}
        </span>
      );
    });
  }

  for (
    let match = pattern.exec(text);
    match;
    match = pattern.exec(text)
  ) {
    if (match.index > last) {
      nodes.push(
        <span key={`text-${key}`}>
          {words(text.slice(last, match.index), `text-${key}`)}
        </span>,
      );
    }
    const token = match[0];
    if (token.startsWith("**")) {
      nodes.push(
        <strong key={key}>
          {words(token.slice(2, -2), `strong-${key}`)}
        </strong>,
      );
    } else if (token.startsWith("`")) {
      nodes.push(
        <code key={key}>{words(token.slice(1, -1), `code-${key}`)}</code>,
      );
    } else if (/^\[\d+\]$/.test(token)) {
      const number = Number(token.slice(1, -1));
      const source = sources[number - 1];
      const href = source ? safeUrl(source.url) : null;
      const label = source
        ? `Source ${number}: ${source.title}, ${source.site}`
        : `Source ${number}`;
      const citation = href ? (
        <a
          className={styles.citation}
          data-active={activeCitation === number || undefined}
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={label}
          onPointerEnter={() => onCitation(number)}
          onPointerLeave={onCitationRelease}
          onFocus={() => onCitation(number)}
          onBlur={onCitationRelease}
        >
          {number}
        </a>
      ) : (
        <span
          className={styles.citation}
          data-active={activeCitation === number || undefined}
          title={label}
        >
          {number}
        </span>
      );
      nodes.push(
        source ? (
          <HoverCard
            key={key}
            content={
              <SourcePreview
                number={number}
                source={source}
                onPointerEnter={onCitationKeep}
                onPointerLeave={onCitationRelease}
              />
            }
            side="top"
            align="start"
            openDelay={180}
            closeDelay={120}
          >
            {citation}
          </HoverCard>
        ) : (
          <span key={key}>{citation}</span>
        ),
      );
    } else {
      const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      const href = link?.[2] ? safeUrl(link[2]) : null;
      nodes.push(
        href ? (
          <a key={key} href={href} target="_blank" rel="noreferrer">
            {words(link?.[1] ?? "", `link-${key}`)}
          </a>
        ) : (
          <span key={key}>
            {words(link?.[1] ?? token, `link-${key}`)}
          </span>
        ),
      );
    }
    last = match.index + token.length;
    key += 1;
  }
  if (last < text.length) {
    nodes.push(
      <span key={`tail-${key}`}>
        {words(text.slice(last), `tail-${key}`)}
      </span>,
    );
  }
  return <>{nodes}</>;
}

function InlineText(props: InlineProps) {
  const sentences = props.text
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);

  return (
    <>
      {sentences.map((sentence, index) => {
        const citations = [...sentence.matchAll(/\[(\d+)\]/g)].map((match) =>
          Number(match[1]),
        );
        const highlighted =
          props.activeCitation !== null &&
          citations.includes(props.activeCitation);
        return (
          <span
            key={index}
            className={highlighted ? styles.highlightedSentence : undefined}
          >
            <InlineRun {...props} text={sentence} />
            {index < sentences.length - 1 ? " " : null}
          </span>
        );
      })}
    </>
  );
}

function codeTokens(line: string) {
  const pattern =
    /(\/\/.*$|#.*$|"(?:\\.|[^"])*"|'(?:\\.|[^'])*'|`(?:\\.|[^`])*`|\b(?:const|let|var|return|function|export|import|from|true|false|null|new|async|await|if|else)\b|\b\d+(?:\.\d+)?\b)/g;
  const result: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (
    let match = pattern.exec(line);
    match;
    match = pattern.exec(line)
  ) {
    if (match.index > last) result.push(line.slice(last, match.index));
    const token = match[0];
    const kind =
      token.startsWith("//") || token.startsWith("#")
        ? "comment"
        : token.startsWith('"') || token.startsWith("'") || token.startsWith("`")
          ? "string"
          : /^\d/.test(token)
            ? "number"
            : "keyword";
    result.push(
      <span key={key} data-token={kind}>
        {token}
      </span>,
    );
    last = match.index + token.length;
    key += 1;
  }
  if (last < line.length) result.push(line.slice(last));
  return result;
}

function CodeAnswer({
  block,
  onCopy,
  streaming,
}: {
  block: Extract<AnswerBlock, { type: "code" }>;
  onCopy: (text: string) => Promise<boolean>;
  streaming: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const lines = block.code.split("\n");

  return (
    <div className={styles.codeBlock}>
      <div className={styles.codeHeader}>
        <span>{block.filename ?? block.language ?? "Code"}</span>
        <button
          type="button"
          aria-label="Copy code"
          onClick={async () => {
            if (await onCopy(block.code)) {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            }
          }}
        >
          {copied ? (
            <Check size={13} aria-hidden="true" />
          ) : (
            <Copy size={13} aria-hidden="true" />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre
        tabIndex={0}
        role="region"
        aria-label={`${block.filename ?? block.language ?? "Code"} example`}
      >
        <code>
          {lines.map((line, index) => (
            <span
              key={index}
              data-fresh={
                streaming && index >= Math.max(0, lines.length - 2)
                  ? ""
                  : undefined
              }
            >
              <i aria-hidden="true">{index + 1}</i>
              <span>{codeTokens(line)}</span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

function AnswerBody({
  blocks,
  sources,
  activeCitation,
  onCitation,
  onCitationRelease,
  onCitationKeep,
  onCopy,
  streaming,
}: {
  blocks: AnswerBlock[];
  sources: AnswerSource[];
  activeCitation: number | null;
  onCitation: (index: number | null) => void;
  onCitationRelease: () => void;
  onCitationKeep: () => void;
  onCopy: (text: string) => Promise<boolean>;
  streaming: boolean;
}) {
  return (
    <div className={styles.article}>
      {blocks.map((block, index) => {
        const key = `${block.type}-${index}`;
        if (block.type === "heading") {
          return block.level === 3 ? (
            <h4 key={key}>
              <InlineText
                text={block.text}
                sources={sources}
                activeCitation={activeCitation}
                onCitation={onCitation}
                onCitationRelease={onCitationRelease}
                onCitationKeep={onCitationKeep}
                streaming={streaming}
              />
            </h4>
          ) : (
            <h3 key={key}>
              <InlineText
                text={block.text}
                sources={sources}
                activeCitation={activeCitation}
                onCitation={onCitation}
                onCitationRelease={onCitationRelease}
                onCitationKeep={onCitationKeep}
                streaming={streaming}
              />
            </h3>
          );
        }
        if (block.type === "list") {
          const List = block.ordered ? "ol" : "ul";
          return (
            <List key={key}>
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>
                  <InlineText
                    text={item}
                    sources={sources}
                    activeCitation={activeCitation}
                    onCitation={onCitation}
                    onCitationRelease={onCitationRelease}
                    onCitationKeep={onCitationKeep}
                    streaming={streaming}
                  />
                </li>
              ))}
            </List>
          );
        }
        if (block.type === "table") {
          return (
            <div
              key={key}
              className={styles.tableWrap}
              tabIndex={0}
              role="region"
              aria-label="Answer table"
            >
              <table>
                <thead>
                  <tr>
                    {block.columns.map((column) => (
                      <th key={column} scope="col">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rowIndex) => (
                    <tr
                      key={rowIndex}
                      data-fresh={
                        streaming && rowIndex === block.rows.length - 1
                          ? ""
                          : undefined
                      }
                    >
                      {row.map((cell, cellIndex) => (
                        <td key={cellIndex}>
                          <InlineText
                            text={cell}
                            sources={sources}
                            activeCitation={activeCitation}
                            onCitation={onCitation}
                            onCitationRelease={onCitationRelease}
                            onCitationKeep={onCitationKeep}
                            streaming={streaming}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (block.type === "code") {
          return (
            <CodeAnswer
              key={key}
              block={block}
              onCopy={onCopy}
              streaming={streaming}
            />
          );
        }
        return (
          <p key={key}>
            <InlineText
              text={block.text}
              sources={sources}
              activeCitation={activeCitation}
              onCitation={onCitation}
              onCitationRelease={onCitationRelease}
              onCitationKeep={onCitationKeep}
              streaming={streaming}
            />
          </p>
        );
      })}
    </div>
  );
}

function SourceMark({
  number,
  source,
}: {
  number: number;
  source: AnswerSource;
}) {
  return (
    <span
      className={styles.sourceMark}
      data-tone={((number - 1) % 5) + 1}
      aria-hidden="true"
    >
      {source.icon ? (
        <span className={styles.customMark}>{source.icon}</span>
      ) : (
        <span className={styles.sourceLetter}>
          {source.site.slice(0, 1).toUpperCase()}
        </span>
      )}
    </span>
  );
}

function SourcePreview({
  number,
  source,
  onPointerEnter,
  onPointerLeave,
}: {
  number: number;
  source: AnswerSource;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
}) {
  return (
    <div
      className={styles.sourcePreview}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <div className={styles.sourcePreviewHead}>
        <SourceMark number={number} source={source} />
        <span>{source.domain}</span>
        <span className={styles.sourcePreviewNumber}>{number}</span>
      </div>
      <strong>{source.title}</strong>
      {source.snippet ? <p>{source.snippet}</p> : null}
      <small>
        {source.site}
        {source.date ? ` · ${source.date}` : ""}
      </small>
    </div>
  );
}

function answerSeconds(value: number) {
  if (value >= 60) return formatDuration(value * 1000);
  const rounded = Math.round(value * 10) / 10;
  return `${rounded}s`;
}

function ModelLine({
  model,
  usage,
}: {
  model: AnswerModel;
  usage: AnswerUsage;
}) {
  const isClaude = model.name.toLowerCase().includes("claude");
  return (
    <div className={styles.modelLine}>
      <span
        className={styles.modelMark}
        data-claude={isClaude || undefined}
        aria-hidden="true"
      >
        {model.mark ?? (isClaude ? <ClaudeMark size={14} /> : null)}
      </span>
      <span>{model.name}</span>
      {usage.tokens != null ? (
        <>
          <span className={styles.modelDot} aria-hidden="true">
            ·
          </span>
          <span>{usage.tokens.toLocaleString("en-US")} tokens</span>
        </>
      ) : null}
      {usage.seconds != null ? (
        <>
          <span className={styles.modelDot} aria-hidden="true">
            ·
          </span>
          <span>{answerSeconds(usage.seconds)}</span>
        </>
      ) : null}
    </div>
  );
}

export const AiAnswer = forwardRef<HTMLDivElement, AiAnswerProps>(
  function AiAnswer(
    {
      question: providedQuestion,
      answer: providedAnswer,
      sources: providedSources,
      reasoning: providedReasoning,
      usage: providedUsage,
      followUps: providedFollowUps,
      suggestions: providedSuggestions,
      title: providedTitle,
      model: providedModel,
      models = defaultModels,
      respond,
      onFeedback,
      onFollowUp,
      onShare,
      onNewThread,
      loading = false,
      className,
      ...props
    },
    ref,
  ) {
    const reducedMotion = Boolean(useReducedMotion());
    const demo =
      providedQuestion === undefined &&
      providedAnswer === undefined &&
      !respond;
    const defaultModel =
      providedModel ??
      models[0] ??
      defaultModels[0] ?? {
        id: "claude-opus",
        name: "Claude Opus 5.5",
      };
    const demoQuestion =
      "How do we roll out passkeys without locking anyone out?";
    const initialSources = providedSources ?? [];
    const initialReasoning = providedReasoning ?? "";
    const initialUsage = providedUsage ?? {};
    const initialFollowUps = providedFollowUps ?? [];
    const initialStaticVersion: AnswerVersion | null = providedAnswer
      ? {
          question: providedQuestion ?? "",
          blocks: providedAnswer,
          raw: textFromBlocks(providedAnswer),
          sources: initialSources,
          reasoning: initialReasoning,
          usage: initialUsage,
          followUps: initialFollowUps,
          model: defaultModel,
        }
      : null;
    const [localQuestion, setLocalQuestion] = useState(
      providedQuestion ?? (demo ? demoQuestion : ""),
    );
    const [draft, setDraft] = useState("");
    const [streaming, setStreaming] = useState(
      demo ||
        Boolean(
          providedQuestion?.trim() &&
            respond &&
            providedAnswer === undefined,
        ),
    );
    const [raw, setRaw] = useState("");
    const [textStarted, setTextStarted] = useState(false);
    const [liveReasoning, setLiveReasoning] = useState(initialReasoning);
    const [thoughtSeconds, setThoughtSeconds] = useState(
      initialUsage.thoughtSeconds ?? 0,
    );
    const [liveSources, setLiveSources] =
      useState<AnswerSource[]>(initialSources);
    const [liveUsage, setLiveUsage] = useState<AnswerUsage>(initialUsage);
    const [liveFollowUps, setLiveFollowUps] =
      useState<string[]>(initialFollowUps);
    const [currentModel, setCurrentModel] = useState(defaultModel);
    const [reasoningOpen, setReasoningOpen] = useState(false);
    const [sourcesOpen, setSourcesOpen] = useState(false);
    const [regenerateOpen, setRegenerateOpen] = useState(false);
    const [modelMenuOpen, setModelMenuOpen] = useState(false);
    const [downOpen, setDownOpen] = useState(false);
    const [feedback, setFeedback] = useState<"up" | "down" | null>(null);
    const [activeCitation, setActiveCitation] = useState<number | null>(null);
    const [versions, setVersions] = useState<AnswerVersion[]>(
      initialStaticVersion ? [initialStaticVersion] : [],
    );
    const [versionIndex, setVersionIndex] = useState(0);
    const [versionDirection, setVersionDirection] = useState<
      "forward" | "backward"
    >("forward");
    const [error, setError] = useState("");
    const [stopped, setStopped] = useState(false);
    const [activityStatus, setActivityStatus] = useState(
      providedAnswer ? "Answer ready" : "",
    );
    const [actionAnnouncement, setActionAnnouncement] = useState("");
    const [copied, setCopied] = useState(false);
    const [sharedThread, setSharedThread] = useState(false);
    const [sharedAnswer, setSharedAnswer] = useState(false);
    const controllerRef = useRef<AbortController | null>(null);
    const streamId = useRef(0);
    const autoQuestionRef = useRef("");
    const versionCountRef = useRef(initialStaticVersion ? 1 : 0);
    const citationReleaseTimer = useRef(0);
    const copyTimer = useRef(0);
    const threadShareTimer = useRef(0);
    const answerShareTimer = useRef(0);
    const focusQuestionRef = useRef(false);
    const scrollerRef = useRef<HTMLDivElement>(null);
    const questionRef = useRef<HTMLHeadingElement>(null);
    const composerRef = useRef<HTMLTextAreaElement>(null);
    const regenerateMenuRef = useRef<HTMLDivElement>(null);
    const sourceRefs = useRef<Array<HTMLAnchorElement | null>>([]);
    const reasoningId = useId();
    const sourcesId = useId();
    const feedbackTitleId = useId();
    const relatedTitleId = useId();
    const questionId = useId();
    const emptyTitleId = useId();

    const staticBlocks = useMemo(
      () =>
        providedAnswer ??
        (raw ? parseMarkdownBlocks(raw) : []),
      [providedAnswer, raw],
    );
    const baseVersion = useMemo<AnswerVersion>(
      () => ({
        question: localQuestion,
        blocks: staticBlocks,
        raw: providedAnswer ? textFromBlocks(providedAnswer) : raw,
        sources: liveSources,
        reasoning: liveReasoning,
        usage: liveUsage,
        followUps: liveFollowUps,
        model: currentModel,
      }),
      [
        currentModel,
        liveFollowUps,
        liveReasoning,
        liveSources,
        liveUsage,
        localQuestion,
        providedAnswer,
        raw,
        staticBlocks,
      ],
    );
    const visibleVersion =
      versions.length > 0 ? versions[versionIndex] ?? baseVersion : baseVersion;
    const blocks = visibleVersion.blocks;
    const displayReasoning = streaming
      ? liveReasoning
      : visibleVersion.reasoning;
    const displaySources = streaming ? liveSources : visibleVersion.sources;
    const displayFollowUps = streaming ? [] : visibleVersion.followUps;
    const displayModel = visibleVersion.model;
    const rawAnswer = visibleVersion.raw || textFromBlocks(blocks);

    useEffect(() => {
      if (providedQuestion !== undefined) setLocalQuestion(providedQuestion);
    }, [providedQuestion]);

    useEffect(() => {
      if (!focusQuestionRef.current) return;
      focusQuestionRef.current = false;
      questionRef.current?.focus();
      scrollerRef.current?.scrollTo?.({
        top: 0,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }, [localQuestion, reducedMotion]);

    useEffect(() => {
      if (!demo) return;
      let index = 0;
      let timer = 0;
      let disposed = false;
      const chunks = chunkWords(demoText, 3);
      setRaw("");
      setLiveReasoning("");
      setLiveSources([]);
      setLiveFollowUps([]);
      setLiveUsage({});
      setThoughtSeconds(0);
      setTextStarted(false);
      setStreaming(true);
      setError("");
      setStopped(false);
      setVersions([]);
      versionCountRef.current = 0;
      setVersionIndex(0);
      setCurrentModel(defaultModel);
      setActivityStatus("Thinking");
      setActionAnnouncement("");
      const sourceTimer = window.setTimeout(() => {
        if (!disposed) setLiveSources(defaultSources);
      }, 360);
      const start = window.setTimeout(() => {
        if (disposed) return;
        setLiveReasoning(demoReasoning);
        setThoughtSeconds(9);
        setTextStarted(true);
        setActivityStatus("Writing the answer");
        timer = window.setInterval(() => {
          if (disposed) return;
          const chunk = chunks[index] ?? "";
          index += 1;
          setRaw((value) => value + chunk);
          if (index >= chunks.length) {
            window.clearInterval(timer);
            setStreaming(false);
            setThoughtSeconds(9);
            setLiveUsage({ tokens: 101, thoughtSeconds: 9, seconds: 10.1 });
            setLiveFollowUps(demoFollowUps);
            setActivityStatus("Answer ready");
            finishVersion({
              question: demoQuestion,
              raw: demoText,
              blocks: parseMarkdownBlocks(demoText),
              sources: defaultSources,
              reasoning: demoReasoning,
              usage: { tokens: 101, thoughtSeconds: 9, seconds: 10.1 },
              followUps: demoFollowUps,
              model: defaultModel,
            });
          }
        }, 130);
      }, 1300);
      return () => {
        disposed = true;
        window.clearTimeout(sourceTimer);
        window.clearTimeout(start);
        window.clearInterval(timer);
        controllerRef.current?.abort();
      };
    }, [demo]);

    useEffect(() => {
      if (
        !respond ||
        providedAnswer !== undefined ||
        !providedQuestion?.trim() ||
        autoQuestionRef.current === providedQuestion
      ) {
        return;
      }
      autoQuestionRef.current = providedQuestion;
      void runAnswer(providedQuestion, "answer");
    }, [providedAnswer, providedQuestion, respond]);

    useEffect(() => {
      if (!sourcesOpen || activeCitation === null) return;
      sourceRefs.current[activeCitation - 1]?.scrollIntoView?.({
        block: "nearest",
        inline: "center",
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }, [activeCitation, reducedMotion, sourcesOpen]);

    useEffect(() => {
      if (!regenerateOpen) return;
      const selector = modelMenuOpen
        ? "[data-model-option]"
        : "[data-menu-root]";
      regenerateMenuRef.current
        ?.querySelector<HTMLButtonElement>(selector)
        ?.focus();
    }, [modelMenuOpen, regenerateOpen]);

    useEffect(() => {
      if (!downOpen) return;
      document
        .getElementById(feedbackTitleId)
        ?.parentElement?.querySelector<HTMLButtonElement>(
          "[data-feedback-reason]",
        )
        ?.focus();
    }, [downOpen, feedbackTitleId]);

    useEffect(
      () => () => {
        controllerRef.current?.abort();
        window.clearTimeout(citationReleaseTimer.current);
        window.clearTimeout(copyTimer.current);
        window.clearTimeout(threadShareTimer.current);
        window.clearTimeout(answerShareTimer.current);
      },
      [],
    );

    async function copyText(text: string, message = "Copied to clipboard") {
      try {
        await navigator.clipboard.writeText(text);
        setActionAnnouncement(message);
        return true;
      } catch {
        setActionAnnouncement("Copy failed. Select the text and try again.");
        return false;
      }
    }

    function finishVersion(version: AnswerVersion) {
      const nextIndex = versionCountRef.current;
      versionCountRef.current += 1;
      setVersionIndex(nextIndex);
      setVersions((items) => [...items, version]);
      setCurrentModel(version.model);
      setLiveSources(version.sources);
      setLiveReasoning(version.reasoning);
      setLiveUsage(version.usage);
      setLiveFollowUps(version.followUps);
      setThoughtSeconds(version.usage.thoughtSeconds ?? 0);
    }

    async function runAnswer(
      nextQuestion: string,
      mode: AnswerMode,
      nextModel = currentModel,
    ) {
      if (!nextQuestion.trim()) return;
      const isNewQuestion = mode === "answer";
      const previousBlocks = isNewQuestion ? undefined : blocks;
      const requestedSources = providedSources ?? [];
      const requestedFollowUps = providedFollowUps ?? [];
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      const id = streamId.current + 1;
      streamId.current = id;
      const startedAt = performance.now();
      let receivedThought = false;
      if (nextQuestion !== localQuestion) focusQuestionRef.current = true;
      setLocalQuestion(nextQuestion);
      setDraft("");
      setLiveReasoning("");
      setLiveSources(requestedSources);
      setLiveFollowUps([]);
      setLiveUsage({});
      setThoughtSeconds(0);
      setTextStarted(false);
      setError("");
      setStopped(false);
      setFeedback(null);
      setActiveCitation(null);
      setReasoningOpen(false);
      setSourcesOpen(false);
      setRegenerateOpen(false);
      setModelMenuOpen(false);
      setDownOpen(false);
      setStreaming(true);
      setActivityStatus("Thinking");
      if (isNewQuestion) {
        setRaw("");
        setVersions([]);
        versionCountRef.current = 0;
        setVersionIndex(0);
        setCurrentModel(nextModel);
      }
      try {
        await onFollowUp?.(nextQuestion);
        if (!respond) {
          const alternate =
            mode === "concise"
              ? "Use a staged rollout, require a backup passkey, and keep password recovery until adoption and recovery completion are stable. [1]"
              : mode === "detailed"
                ? `${detailedDemoText}\n\nRun a recovery drill with support staff before each expansion. Record where people get stuck and remove that step before widening access. [2]`
                : demoText;
          await waitFor(320, controller.signal);
          if (controller.signal.aborted || streamId.current !== id) return;
          setLiveSources(defaultSources);
          await waitFor(580, controller.signal);
          setLiveReasoning(demoReasoning);
          setThoughtSeconds(9);
          setTextStarted(true);
          setActivityStatus("Writing the answer");
          const chunks = chunkWords(alternate, 3);
          for (const chunk of chunks) {
            if (controller.signal.aborted || streamId.current !== id) return;
            await waitFor(70, controller.signal);
            setRaw((value) => value + chunk);
          }
          const usage: AnswerUsage =
            mode === "detailed"
              ? { tokens: 1680, thoughtSeconds: 9, seconds: 18.4 }
              : mode === "concise"
                ? { tokens: 1420, thoughtSeconds: 7, seconds: 12 }
                : { tokens: 1480, thoughtSeconds: 9, seconds: 14 };
          const next: AnswerVersion = {
            question: nextQuestion,
            raw: alternate,
            blocks: parseMarkdownBlocks(alternate),
            sources: defaultSources,
            reasoning: demoReasoning,
            usage,
            followUps: demoFollowUps,
            model: nextModel,
          };
          finishVersion(next);
          setActivityStatus("Answer ready");
          return;
        }

        let accumulatedText = "";
        let accumulatedReasoning = "";
        let accumulatedSources = requestedSources;
        let followUps = requestedFollowUps;
        let usage: AnswerUsage = {};
        for await (const event of respond({
          question: nextQuestion,
          mode,
          model: nextModel,
          previous: previousBlocks,
          signal: controller.signal,
        })) {
          if (controller.signal.aborted || streamId.current !== id) return;
          if (event.type === "reasoning") {
            accumulatedReasoning += event.text;
            setLiveReasoning(accumulatedReasoning);
          } else if (event.type === "sources") {
            accumulatedSources = event.sources;
            setLiveSources(event.sources);
          } else if (event.type === "thought") {
            receivedThought = true;
            setThoughtSeconds(event.seconds);
            usage = { ...usage, thoughtSeconds: event.seconds };
            setLiveUsage(usage);
          } else if (event.type === "text") {
            if (!accumulatedText) {
              setTextStarted(true);
              setActivityStatus("Writing the answer");
              if (!receivedThought) {
                const elapsed = Math.max(
                  1,
                  Math.round((performance.now() - startedAt) / 1000),
                );
                setThoughtSeconds(elapsed);
                usage = { ...usage, thoughtSeconds: elapsed };
                setLiveUsage(usage);
              }
            }
            accumulatedText += event.text;
            setRaw(accumulatedText);
          } else {
            usage = {
              ...usage,
              tokens: event.tokens,
              seconds: event.seconds,
            };
            followUps = event.followUps ?? followUps;
            setLiveUsage(usage);
            setLiveFollowUps(followUps);
          }
        }
        if (controller.signal.aborted || streamId.current !== id) return;
        finishVersion({
          question: nextQuestion,
          raw: accumulatedText,
          blocks: parseMarkdownBlocks(accumulatedText),
          sources: accumulatedSources,
          reasoning: accumulatedReasoning,
          usage,
          followUps,
          model: nextModel,
        });
        setActivityStatus("Answer ready");
      } catch (caught) {
        if (controller.signal.aborted) return;
        const message = errorMessage(
          caught,
          "The answer stopped before it could finish. Try again.",
        );
        setError(message);
        setActivityStatus(message);
      } finally {
        if (streamId.current === id) {
          setStreaming(false);
          controllerRef.current = null;
        }
      }
    }

    function submit(event?: FormEvent) {
      event?.preventDefault();
      void runAnswer(draft.trim(), "answer");
    }

    function stop() {
      streamId.current += 1;
      controllerRef.current?.abort();
      controllerRef.current = null;
      setStreaming(false);
      setStopped(true);
      setActivityStatus("Answer stopped");
    }

    function keepCitation() {
      window.clearTimeout(citationReleaseTimer.current);
    }

    function releaseCitation() {
      window.clearTimeout(citationReleaseTimer.current);
      citationReleaseTimer.current = window.setTimeout(
        () => setActiveCitation(null),
        120,
      );
    }

    async function copyAnswer() {
      if (!(await copyText(rawAnswer, "Answer copied"))) return;
      setCopied(true);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 1600);
    }

    async function share(
      version: number | undefined,
      target: "thread" | "answer",
    ) {
      try {
        const sample = !onShare;
        const link =
          (await onShare?.({
            question: localQuestion,
            answer: rawAnswer,
            version,
          })) ?? "https://ui.orabit.net/answers/demo";
        const copiedLink = await copyText(
          link,
          sample ? "Sample link copied" : "Link copied",
        );
        if (!copiedLink) return;
        if (target === "thread") {
          setSharedThread(true);
          window.clearTimeout(threadShareTimer.current);
          threadShareTimer.current = window.setTimeout(
            () => setSharedThread(false),
            1600,
          );
        } else {
          setSharedAnswer(true);
          window.clearTimeout(answerShareTimer.current);
          answerShareTimer.current = window.setTimeout(
            () => setSharedAnswer(false),
            1600,
          );
        }
      } catch (caught) {
        setActionAnnouncement(
          errorMessage(caught, "The link could not be created."),
        );
      }
    }

    function startNewThread() {
      streamId.current += 1;
      controllerRef.current?.abort();
      controllerRef.current = null;
      setLocalQuestion("");
      setDraft("");
      setStreaming(false);
      setRaw("");
      setTextStarted(false);
      setLiveReasoning("");
      setLiveSources([]);
      setLiveUsage({});
      setLiveFollowUps([]);
      setThoughtSeconds(0);
      setVersions([]);
      versionCountRef.current = 0;
      setVersionIndex(0);
      setError("");
      setStopped(false);
      setFeedback(null);
      setActiveCitation(null);
      setRegenerateOpen(false);
      setModelMenuOpen(false);
      setDownOpen(false);
      setActivityStatus("");
      setActionAnnouncement("New thread");
      if (onNewThread) {
        void onNewThread();
      }
      window.requestAnimationFrame(() => composerRef.current?.focus());
    }

    async function sendFeedback(
      value: "up" | "down" | null,
      reason?: string,
    ) {
      const next =
        value === "down" && reason
          ? "down"
          : feedback === value
            ? null
            : value;
      setFeedback(next);
      try {
        await onFeedback?.({
          value: next,
          reason: next ? reason : undefined,
          question: localQuestion,
          answer: rawAnswer,
          model: displayModel.id,
          version: versionIndex + 1,
        });
        setActionAnnouncement(
          next === "up"
            ? "Feedback sent"
            : next === "down"
              ? "Feedback recorded"
              : "Feedback removed",
        );
      } catch {
        setActionAnnouncement("Feedback could not be saved.");
      } finally {
        setDownOpen(false);
      }
    }

    function handleRegenerateKeyDown(
      event: React.KeyboardEvent<HTMLDivElement>,
    ) {
      if (event.key === "ArrowRight" && !modelMenuOpen) {
        const active = document.activeElement;
        if (
          active instanceof HTMLButtonElement &&
          active.hasAttribute("data-switch-model")
        ) {
          event.preventDefault();
          setModelMenuOpen(true);
        }
        return;
      }
      if (event.key === "ArrowLeft" && modelMenuOpen) {
        event.preventDefault();
        setModelMenuOpen(false);
        return;
      }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      const selector = modelMenuOpen
        ? "[data-model-option]"
        : "[data-menu-root]";
      const items = Array.from(
        regenerateMenuRef.current?.querySelectorAll<HTMLButtonElement>(
          selector,
        ) ?? [],
      );
      if (!items.length) return;
      event.preventDefault();
      const current = items.indexOf(document.activeElement as HTMLButtonElement);
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const next =
        (current + direction + items.length) % items.length;
      items[next]?.focus();
    }

    function handleFeedbackKeyDown(
      event: React.KeyboardEvent<HTMLDivElement>,
    ) {
      if (
        event.key !== "ArrowDown" &&
        event.key !== "ArrowUp" &&
        event.key !== "ArrowLeft" &&
        event.key !== "ArrowRight"
      ) {
        return;
      }
      const items = Array.from(
        event.currentTarget.querySelectorAll<HTMLButtonElement>(
          "[data-feedback-reason]",
        ),
      );
      if (!items.length) return;
      event.preventDefault();
      const current = items.indexOf(document.activeElement as HTMLButtonElement);
      const direction =
        event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1;
      items[(current + direction + items.length) % items.length]?.focus();
    }

    function switchVersion(direction: number) {
      const next = Math.max(
        0,
        Math.min(versions.length - 1, versionIndex + direction),
      );
      if (next === versionIndex) return;
      setVersionDirection(direction > 0 ? "forward" : "backward");
      setVersionIndex(next);
      setFeedback(null);
      setActiveCitation(null);
      setActionAnnouncement(`Version ${next + 1} of ${versions.length}`);
    }

    const displayTitle =
      providedTitle ?? (localQuestion ? localQuestion : "New answer");
    const hasAnswer =
      blocks.length > 0 ||
      streaming ||
      versions.length > 0 ||
      Boolean(error) ||
      stopped;
    const thinking = streaming && !textStarted;
    const reasoningLabel = thinking
      ? "Thinking"
      : thoughtSeconds > 0
        ? `Thought for ${Math.round(thoughtSeconds * 10) / 10}s`
        : streaming
          ? "Writing the answer"
          : "Reasoning";
    const sourceLabel = `${displaySources.length} ${
      displaySources.length === 1 ? "source" : "sources"
    }`;
    const suggestions =
      providedSuggestions ??
      (!respond && providedAnswer === undefined ? demoSuggestions : []);
    const versionKey = `${localQuestion}|${versionIndex}|${displayModel.id}`;
    const isEmpty =
      !localQuestion &&
      !providedAnswer &&
      !loading &&
      !streaming &&
      versions.length === 0;

    return (
      <div
        {...props}
        ref={ref}
        className={cx(styles.root, className)}
        role="region"
        aria-labelledby={localQuestion ? questionId : undefined}
        aria-label={!localQuestion ? "AI answer" : undefined}
        aria-busy={streaming || loading || undefined}
      >
        <div className={styles.topbar}>
          <div className={styles.topbarLead}>
            <Tooltip content="New thread">
              <button
                type="button"
                className={styles.iconButton}
                aria-label="New thread"
                onClick={startNewThread}
              >
                <SquarePen size={16} aria-hidden="true" />
              </button>
            </Tooltip>
            <h2 className={styles.threadTitle} title={displayTitle}>
              {displayTitle}
            </h2>
          </div>
          <button
            type="button"
            className={styles.shareButton}
            aria-label={sharedThread ? "Thread link copied" : "Share thread"}
            onClick={() => void share(undefined, "thread")}
          >
            <span className={styles.swapIcon} aria-hidden="true">
              <span key={sharedThread ? "check" : "link"}>
                {sharedThread ? (
                  <Check size={14} />
                ) : (
                  <Link size={14} />
                )}
              </span>
            </span>
            <span>{sharedThread ? "Copied" : "Share"}</span>
          </button>
        </div>

        <div ref={scrollerRef} className={styles.scroller}>
          <div className={styles.content}>
            {isEmpty ? (
              <section
                className={styles.empty}
                aria-labelledby={emptyTitleId}
              >
                <h2 id={emptyTitleId}>What do you want to know?</h2>
                <p>
                  Answers stream in with their sources, and every citation
                  points to the sentence it supports.
                </p>
                <div className={styles.suggestions}>
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => void runAnswer(suggestion, "answer")}
                    >
                      <span>{suggestion}</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </section>
            ) : (
              <>
                {localQuestion ? (
                  <h2
                    ref={questionRef}
                    id={questionId}
                    className={styles.question}
                    tabIndex={-1}
                  >
                    {localQuestion}
                  </h2>
                ) : null}

                {loading ? (
                  <div
                    className={styles.skeleton}
                    role="status"
                    aria-label="Loading answer"
                  >
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                ) : hasAnswer ? (
                  <>
                    {displayReasoning || streaming || thoughtSeconds > 0 ? (
                      <div className={styles.reasoningRow}>
                        <button
                          type="button"
                          className={styles.disclosure}
                          data-open={reasoningOpen || undefined}
                          aria-expanded={reasoningOpen}
                          aria-controls={reasoningId}
                          disabled={!displayReasoning}
                          onClick={() =>
                            setReasoningOpen((value) => !value)
                          }
                        >
                          <TextShimmer active={thinking}>
                            {reasoningLabel}
                          </TextShimmer>
                          <ChevronDown
                            className={styles.chevron}
                            size={14}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    ) : null}
                    <AnimatePresence initial={false}>
                      {reasoningOpen && displayReasoning ? (
                        <motion.div
                          key="reasoning"
                          id={reasoningId}
                          className={styles.panelReveal}
                          initial={
                            reducedMotion
                              ? false
                              : { height: 0, opacity: 0 }
                          }
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{
                            height: 0,
                            opacity: 0,
                            transition: {
                              duration: reducedMotion
                                ? 0
                                : motionTokens.duration.exit,
                              ease: [...motionTokens.ease.exit],
                            },
                          }}
                          transition={
                            reducedMotion
                              ? { duration: 0 }
                              : motionTokens.spring.smooth
                          }
                        >
                          <div className={styles.reasoning}>
                            {displayReasoning
                              .split(/\n\s*\n/)
                              .map((paragraph) => (
                                <p key={paragraph}>{paragraph}</p>
                              ))}
                          </div>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>

                    {displaySources.length > 0 ? (
                      <div className={styles.sourceBar}>
                        <button
                          type="button"
                          className={styles.disclosure}
                          data-open={sourcesOpen || undefined}
                          aria-expanded={sourcesOpen}
                          aria-controls={sourcesId}
                          onClick={() => setSourcesOpen((value) => !value)}
                        >
                          <span
                            className={styles.sourceStack}
                            aria-hidden="true"
                          >
                            {displaySources
                              .slice(0, 4)
                              .map((source, index) => (
                                <span
                                  key={source.id}
                                  className={styles.sourceChip}
                                  data-index={index}
                                  data-active={
                                    activeCitation === index + 1 ||
                                    undefined
                                  }
                                >
                                  <SourceMark
                                    number={index + 1}
                                    source={source}
                                  />
                                </span>
                              ))}
                          </span>
                          {sourceLabel}
                          <ChevronDown
                            className={styles.chevron}
                            size={14}
                            aria-hidden="true"
                          />
                        </button>
                        <AnimatePresence initial={false}>
                          {sourcesOpen ? (
                            <motion.div
                              key="sources"
                              id={sourcesId}
                              className={styles.panelReveal}
                              initial={
                                reducedMotion
                                  ? false
                                  : { height: 0, opacity: 0 }
                              }
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{
                                height: 0,
                                opacity: 0,
                                transition: {
                                  duration: reducedMotion
                                    ? 0
                                    : motionTokens.duration.exit,
                                  ease: [...motionTokens.ease.exit],
                                },
                              }}
                              transition={
                                reducedMotion
                                  ? { duration: 0 }
                                  : motionTokens.spring.smooth
                              }
                            >
                              <div className={styles.sources}>
                                {displaySources.map((source, index) => {
                                  const href = safeUrl(source.url);
                                  return (
                                    <motion.a
                                      key={source.id}
                                      ref={(node) => {
                                        sourceRefs.current[index] = node;
                                      }}
                                      className={styles.sourceCard}
                                      href={href ?? undefined}
                                      target="_blank"
                                      rel="noreferrer"
                                      aria-label={`Source ${index + 1}: ${source.title}, ${source.site}`}
                                      aria-disabled={!href || undefined}
                                      data-active={
                                        activeCitation === index + 1 ||
                                        undefined
                                      }
                                      initial={
                                        reducedMotion
                                          ? false
                                          : { opacity: 0 }
                                      }
                                      animate={{ opacity: 1 }}
                                      transition={{
                                        duration: reducedMotion
                                          ? 0
                                          : motionTokens.duration.fast,
                                        delay: reducedMotion
                                          ? 0
                                          : Math.min(index, 5) * 0.02,
                                      }}
                                    >
                                      <span
                                        className={styles.sourceCardHead}
                                      >
                                        <SourceMark
                                          number={index + 1}
                                          source={source}
                                        />
                                        <span
                                          className={styles.sourceDomain}
                                        >
                                          {source.domain}
                                        </span>
                                        <span
                                          className={styles.sourceNumber}
                                        >
                                          {index + 1}
                                        </span>
                                      </span>
                                      <strong
                                        className={styles.sourceTitle}
                                      >
                                        {source.title}
                                      </strong>
                                    </motion.a>
                                  );
                                })}
                              </div>
                            </motion.div>
                          ) : null}
                        </AnimatePresence>
                      </div>
                    ) : null}

                    <motion.div
                      layout={!streaming && !reducedMotion}
                      className={styles.versionLayout}
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { layout: motionTokens.spring.smooth }
                      }
                    >
                      <AnimatePresence initial={false} mode="popLayout">
                        <motion.div
                          key={versionKey}
                          className={styles.version}
                          initial={
                            reducedMotion ? false : { opacity: 0 }
                          }
                          animate={{ opacity: 1 }}
                          exit={{
                            opacity: 0,
                            transition: {
                              duration: reducedMotion
                                ? 0
                                : motionTokens.duration.exit,
                              ease: [...motionTokens.ease.exit],
                            },
                          }}
                          transition={{
                            duration: reducedMotion
                              ? 0
                              : motionTokens.duration.standard,
                            ease: [...motionTokens.ease.enter],
                          }}
                        >
                          {blocks.length > 0 ? (
                            <article
                              className={styles.answer}
                              aria-busy={streaming || undefined}
                            >
                              <AnswerBody
                                blocks={blocks}
                                sources={displaySources}
                                activeCitation={activeCitation}
                                onCitation={(index) => {
                                  keepCitation();
                                  setActiveCitation(index);
                                }}
                                onCitationRelease={releaseCitation}
                                onCitationKeep={keepCitation}
                                onCopy={(text) =>
                                  copyText(text, "Code copied")
                                }
                                streaming={streaming}
                              />
                            </article>
                          ) : null}

                          {error || stopped ? (
                            <div
                              className={styles.answerNotice}
                              data-error={error ? true : undefined}
                              role={error ? "alert" : "status"}
                            >
                              <CircleAlert
                                size={16}
                                aria-hidden="true"
                              />
                              <span>
                                {error || "Answer stopped."}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  void runAnswer(localQuestion, "retry")
                                }
                              >
                                Try again
                              </button>
                            </div>
                          ) : null}

                          {!streaming && blocks.length > 0 ? (
                            <>
                              <div className={styles.metaBar}>
                                <div className={styles.actions}>
                                  <Tooltip
                                    content={
                                      copied
                                        ? "Copied"
                                        : "Copy answer"
                                    }
                                  >
                                    <button
                                      type="button"
                                      className={styles.iconButton}
                                      aria-label={
                                        copied
                                          ? "Answer copied"
                                          : "Copy answer"
                                      }
                                      onClick={() => void copyAnswer()}
                                    >
                                      <span
                                        className={styles.swapIcon}
                                        aria-hidden="true"
                                      >
                                        <span
                                          key={
                                            copied
                                              ? "copied"
                                              : "copy"
                                          }
                                        >
                                          {copied ? (
                                            <Check size={15} />
                                          ) : (
                                            <Copy size={15} />
                                          )}
                                        </span>
                                      </span>
                                    </button>
                                  </Tooltip>

                                  <Popover
                                    open={regenerateOpen}
                                    onOpenChange={(open) => {
                                      setRegenerateOpen(open);
                                      if (!open) {
                                        setModelMenuOpen(false);
                                      }
                                    }}
                                  >
                                    <Tooltip content="Regenerate">
                                      <PopoverTrigger asChild>
                                        <button
                                          type="button"
                                          className={styles.iconButton}
                                          aria-label="Regenerate"
                                        >
                                          <RefreshCw
                                            size={15}
                                            aria-hidden="true"
                                          />
                                        </button>
                                      </PopoverTrigger>
                                    </Tooltip>
                                    <PopoverContent
                                      ref={regenerateMenuRef}
                                      className={styles.menuPopover}
                                      align="start"
                                      side="bottom"
                                      sideOffset={6}
                                      onKeyDown={
                                        handleRegenerateKeyDown
                                      }
                                    >
                                      <div
                                        role="menu"
                                        aria-label="Regenerate answer"
                                      >
                                        {modelMenuOpen ? (
                                          <>
                                            <div
                                              className={
                                                styles.menuHeading
                                              }
                                              role="none"
                                            >
                                              <button
                                                type="button"
                                                role="menuitem"
                                                className={
                                                  styles.menuBack
                                                }
                                                aria-label="Back to regenerate options"
                                                onClick={() =>
                                                  setModelMenuOpen(
                                                    false,
                                                  )
                                                }
                                              >
                                                <ChevronLeft
                                                  size={15}
                                                  aria-hidden="true"
                                                />
                                              </button>
                                              <span>
                                                Switch model
                                              </span>
                                            </div>
                                            {models.map((model) => (
                                              <button
                                                key={model.id}
                                                type="button"
                                                role="menuitemradio"
                                                aria-checked={
                                                  model.id ===
                                                  displayModel.id
                                                }
                                                className={
                                                  styles.menuItem
                                                }
                                                data-model-option
                                                data-current={
                                                  model.id ===
                                                    displayModel.id ||
                                                  undefined
                                                }
                                                onClick={() =>
                                                  void runAnswer(
                                                    localQuestion,
                                                    "model",
                                                    model,
                                                  )
                                                }
                                              >
                                                <span
                                                  className={
                                                    styles.modelInitial
                                                  }
                                                  aria-hidden="true"
                                                >
                                                  {model.name.slice(
                                                    0,
                                                    1,
                                                  )}
                                                </span>
                                                <span>
                                                  {model.name}
                                                </span>
                                                {model.id ===
                                                displayModel.id ? (
                                                  <Check
                                                    className={
                                                      styles.menuCheck
                                                    }
                                                    size={14}
                                                    aria-hidden="true"
                                                  />
                                                ) : null}
                                              </button>
                                            ))}
                                          </>
                                        ) : (
                                          <>
                                            <button
                                              type="button"
                                              role="menuitem"
                                              className={
                                                styles.menuItem
                                              }
                                              data-menu-root
                                              onClick={() =>
                                                void runAnswer(
                                                  localQuestion,
                                                  "retry",
                                                )
                                              }
                                            >
                                              <RotateCcw
                                                size={15}
                                                aria-hidden="true"
                                              />
                                              <span>Try again</span>
                                            </button>
                                            <button
                                              type="button"
                                              role="menuitem"
                                              className={
                                                styles.menuItem
                                              }
                                              data-menu-root
                                              onClick={() =>
                                                void runAnswer(
                                                  localQuestion,
                                                  "concise",
                                                )
                                              }
                                            >
                                              <Minimize2
                                                size={15}
                                                aria-hidden="true"
                                              />
                                              <span>
                                                More concise
                                              </span>
                                            </button>
                                            <button
                                              type="button"
                                              role="menuitem"
                                              className={
                                                styles.menuItem
                                              }
                                              data-menu-root
                                              onClick={() =>
                                                void runAnswer(
                                                  localQuestion,
                                                  "detailed",
                                                )
                                              }
                                            >
                                              <Maximize2
                                                size={15}
                                                aria-hidden="true"
                                              />
                                              <span>
                                                More detailed
                                              </span>
                                            </button>
                                            <button
                                              type="button"
                                              role="menuitem"
                                              className={
                                                styles.menuItem
                                              }
                                              data-menu-root
                                              data-switch-model
                                              onClick={() =>
                                                setModelMenuOpen(
                                                  true,
                                                )
                                              }
                                            >
                                              <ChevronsUpDown
                                                size={15}
                                                aria-hidden="true"
                                              />
                                              <span>
                                                Switch model
                                              </span>
                                              <ChevronRight
                                                className={
                                                  styles.menuArrow
                                                }
                                                size={15}
                                                aria-hidden="true"
                                              />
                                            </button>
                                          </>
                                        )}
                                      </div>
                                    </PopoverContent>
                                  </Popover>

                                  <Tooltip content="Good response">
                                    <button
                                      type="button"
                                      className={styles.iconButton}
                                      aria-label="Good response"
                                      aria-pressed={feedback === "up"}
                                      data-active={
                                        feedback === "up" ||
                                        undefined
                                      }
                                      onClick={() =>
                                        void sendFeedback("up")
                                      }
                                    >
                                      <ThumbsUp
                                        size={15}
                                        fill={
                                          feedback === "up"
                                            ? "currentColor"
                                            : "none"
                                        }
                                        aria-hidden="true"
                                      />
                                    </button>
                                  </Tooltip>

                                  <Popover
                                    open={downOpen}
                                    onOpenChange={(open) => {
                                      if (
                                        open &&
                                        feedback === "down"
                                      ) {
                                        void sendFeedback("down");
                                        return;
                                      }
                                      setDownOpen(open);
                                    }}
                                  >
                                    <Tooltip content="Bad response">
                                      <PopoverTrigger asChild>
                                        <button
                                          type="button"
                                          className={styles.iconButton}
                                          aria-label="Bad response"
                                          aria-pressed={
                                            feedback === "down"
                                          }
                                          data-active={
                                            feedback === "down" ||
                                            undefined
                                          }
                                        >
                                          <ThumbsDown
                                            size={15}
                                            fill={
                                              feedback === "down"
                                                ? "currentColor"
                                                : "none"
                                            }
                                            aria-hidden="true"
                                          />
                                        </button>
                                      </PopoverTrigger>
                                    </Tooltip>
                                    <PopoverContent
                                      className={
                                        styles.feedbackPopover
                                      }
                                      align="start"
                                      side="bottom"
                                      sideOffset={6}
                                    >
                                      <div
                                        role="dialog"
                                        aria-labelledby={
                                          feedbackTitleId
                                        }
                                      >
                                        <h3 id={feedbackTitleId}>
                                          What went wrong?
                                        </h3>
                                        <div
                                          className={
                                            styles.feedbackReasons
                                          }
                                          onKeyDown={
                                            handleFeedbackKeyDown
                                          }
                                        >
                                          {[
                                            "Not accurate",
                                            "Out of date",
                                            "Missing a source",
                                            "Too long",
                                            "Did not answer the question",
                                          ].map((reason) => (
                                            <button
                                              key={reason}
                                              type="button"
                                              data-feedback-reason
                                              onClick={() =>
                                                void sendFeedback(
                                                  "down",
                                                  reason,
                                                )
                                              }
                                            >
                                              {reason}
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    </PopoverContent>
                                  </Popover>

                                  <Tooltip
                                    content={
                                      sharedAnswer
                                        ? "Link copied"
                                        : "Copy share link"
                                    }
                                  >
                                    <button
                                      type="button"
                                      className={styles.iconButton}
                                      aria-label={
                                        sharedAnswer
                                          ? "Link copied"
                                          : "Copy share link"
                                      }
                                      onClick={() =>
                                        void share(
                                          versionIndex + 1,
                                          "answer",
                                        )
                                      }
                                    >
                                      <span
                                        className={styles.swapIcon}
                                        aria-hidden="true"
                                      >
                                        <span
                                          key={
                                            sharedAnswer
                                              ? "shared"
                                              : "share"
                                          }
                                        >
                                          {sharedAnswer ? (
                                            <Check size={15} />
                                          ) : (
                                            <Link size={15} />
                                          )}
                                        </span>
                                      </span>
                                    </button>
                                  </Tooltip>

                                  {versions.length > 1 ? (
                                    <div
                                      className={styles.versions}
                                      role="group"
                                      aria-label="Answer versions"
                                    >
                                      <button
                                        type="button"
                                        aria-label="Previous version"
                                        disabled={
                                          versionIndex === 0
                                        }
                                        onClick={() =>
                                          switchVersion(-1)
                                        }
                                      >
                                        <ChevronLeft
                                          size={14}
                                          aria-hidden="true"
                                        />
                                      </button>
                                      <span
                                        key={`${versionIndex}-${versionDirection}`}
                                        className={
                                          styles.versionNumber
                                        }
                                        data-direction={
                                          versionDirection
                                        }
                                      >
                                        {versionIndex + 1} /{" "}
                                        {versions.length}
                                      </span>
                                      <button
                                        type="button"
                                        aria-label="Next version"
                                        disabled={
                                          versionIndex ===
                                          versions.length - 1
                                        }
                                        onClick={() =>
                                          switchVersion(1)
                                        }
                                      >
                                        <ChevronRight
                                          size={14}
                                          aria-hidden="true"
                                        />
                                      </button>
                                    </div>
                                  ) : null}
                                </div>
                                <ModelLine
                                  model={displayModel}
                                  usage={visibleVersion.usage}
                                />
                              </div>

                              {displayFollowUps.length > 0 ? (
                                <section
                                  className={styles.followUps}
                                  aria-labelledby={relatedTitleId}
                                >
                                  <h3 id={relatedTitleId}>
                                    Related
                                  </h3>
                                  <div
                                    className={
                                      styles.followUpList
                                    }
                                  >
                                    {displayFollowUps.map(
                                      (item) => (
                                        <button
                                          key={item}
                                          type="button"
                                          onClick={() =>
                                            void runAnswer(
                                              item,
                                              "answer",
                                            )
                                          }
                                        >
                                          <span>{item}</span>
                                          <ArrowRight
                                            size={15}
                                            aria-hidden="true"
                                          />
                                        </button>
                                      ),
                                    )}
                                  </div>
                                </section>
                              ) : null}
                            </>
                          ) : null}
                        </motion.div>
                      </AnimatePresence>
                    </motion.div>
                  </>
                ) : null}
              </>
            )}
          </div>
        </div>

        <div className={styles.composerDock}>
          <form className={styles.composer} onSubmit={submit}>
            <textarea
              ref={composerRef}
              value={draft}
              aria-label="Ask a follow-up question"
              placeholder={hasAnswer ? "Ask a follow-up" : "Ask anything"}
              rows={1}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  submit();
                }
              }}
            />
            <AnimatePresence initial={false} mode="popLayout">
              {streaming ? (
                <motion.button
                  key="stop"
                  type="button"
                  className={styles.composerButton}
                  aria-label="Stop generating"
                  onClick={stop}
                  initial={
                    reducedMotion
                      ? false
                      : { opacity: 0, scale: 0.86 }
                  }
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.86 }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : motionTokens.spring.snappy
                  }
                >
                  <Square size={12} fill="currentColor" aria-hidden="true" />
                </motion.button>
              ) : (
                <motion.button
                  key="send"
                  type="submit"
                  className={styles.composerButton}
                  aria-label="Send question"
                  disabled={!draft.trim()}
                  initial={
                    reducedMotion
                      ? false
                      : { opacity: 0, scale: 0.86 }
                  }
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.86 }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : motionTokens.spring.snappy
                  }
                >
                  <ArrowUp size={16} strokeWidth={2} aria-hidden="true" />
                </motion.button>
              )}
            </AnimatePresence>
          </form>
        </div>

        <span className={styles.srOnly} role="status" aria-live="polite">
          {activityStatus}
        </span>
        <span className={styles.srOnly} role="status" aria-live="polite">
          {actionAnnouncement}
        </span>
      </div>
    );
  },
);

export function parseAnswerMarkdown(source: string) {
  return parseMarkdownBlocks(source);
}

export function plainAnswerText(blocks: AnswerBlock[]) {
  return textFromBlocks(blocks);
}

export function answerDisplayText(raw: string) {
  return displayTextFromRaw(raw);
}
