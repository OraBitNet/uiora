"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Check, Copy } from "lucide-react";

export type AiTextSource =
  | AsyncIterable<string>
  | Promise<string>
  | string;

export function isAbortError(error: unknown) {
  return (
    error instanceof DOMException && error.name === "AbortError"
  ) || (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    error.name === "AbortError"
  );
}

export async function* readTextSource(
  source: AiTextSource,
): AsyncGenerator<string> {
  if (typeof source === "string") {
    if (source) yield source;
    return;
  }
  if (Symbol.asyncIterator in source) {
    for await (const chunk of source) yield chunk;
    return;
  }
  const text = await source;
  if (text) yield text;
}

export function safeExternalUrl(value: string | undefined) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : undefined;
  } catch {
    return undefined;
  }
}

export function useInView<T extends Element>(enabled = true) {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!enabled || !ref.current || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry?.isIntersecting ?? true),
      { rootMargin: "80px 0px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [enabled]);

  return [ref, visible] as const;
}

let wordSegmenter: Intl.Segmenter | null | undefined;

function getWordSegmenter() {
  if (wordSegmenter !== undefined) return wordSegmenter;
  wordSegmenter =
    typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter(undefined, { granularity: "word" })
      : null;
  return wordSegmenter;
}

function revealEnds(text: string) {
  const segmenter = getWordSegmenter();
  if (segmenter) {
    const ends: number[] = [];
    for (const part of segmenter.segment(text)) {
      ends.push(part.index + part.segment.length);
    }
    return ends;
  }
  const ends: number[] = [];
  const matcher = /\S+\s*/gu;
  let match = matcher.exec(text);
  while (match) {
    ends.push(match.index + match[0].length);
    match = matcher.exec(text);
  }
  if (!ends.length && text) ends.push(text.length);
  return ends;
}

/**
 * Reveals append-only text in small word groups. Settled text stays unchanged
 * and only the newest group is returned as a separate fragment.
 */
export function usePacedReveal(
  text: string,
  reduced: boolean,
  animate = true,
  step = 4,
) {
  const ends = useMemo(() => revealEnds(text), [text]);
  const [shown, setShown] = useState(
    reduced || !animate ? ends.length : 0,
  );
  const [delta, setDelta] = useState("");
  const shownRef = useRef(shown);
  const endRef = useRef(0);
  const previousTextRef = useRef(text);

  useEffect(() => {
    shownRef.current = shown;
  }, [shown]);

  useEffect(() => {
    const previous = previousTextRef.current;
    previousTextRef.current = text;
    const reset =
      previous.length > 0 && !text.startsWith(previous);
    if (reset) {
      const count = reduced || !animate ? ends.length : 0;
      const end = count ? (ends[count - 1] ?? 0) : 0;
      setDelta("");
      endRef.current = end;
      setShown(count);
      shownRef.current = count;
      return;
    }
    if (reduced || !animate) {
      const end = ends.at(-1) ?? 0;
      setDelta("");
      endRef.current = end;
      setShown(ends.length);
      shownRef.current = ends.length;
      return;
    }
    if (shownRef.current >= ends.length) return;

    const timer = window.setTimeout(() => {
      const next = Math.min(shownRef.current + step, ends.length);
      const end = ends[next - 1] ?? 0;
      setDelta(text.slice(endRef.current, end));
      endRef.current = end;
      setShown(next);
    }, 34);
    return () => window.clearTimeout(timer);
  }, [animate, ends, reduced, shown, step, text]);

  const visibleEnd = animate ? (ends[shown - 1] ?? 0) : (ends.at(-1) ?? 0);
  return {
    text: animate ? text.slice(0, visibleEnd) : text,
    delta: animate ? delta : "",
    complete: !animate || shown >= ends.length,
  };
}

export function PacedText({
  text,
  reduced = false,
  className,
}: {
  text: string;
  reduced?: boolean;
  className?: string;
}) {
  const paced = usePacedReveal(text, reduced);
  if (reduced || !paced.delta) {
    return <span className={className}>{paced.text}</span>;
  }
  const settled = paced.text.slice(0, paced.text.length - paced.delta.length);
  return (
    <span className={className}>
      {settled}
      <span data-ai-stream-chunk="">{paced.delta}</span>
    </span>
  );
}

interface MarkdownBlock {
  type: "paragraph" | "heading" | "list" | "code";
  text?: string;
  ordered?: boolean;
  items?: string[];
  level?: 2 | 3;
  code?: string;
  language?: string;
}

function parseInline(
  text: string,
  renderCitation?: (index: number) => ReactNode,
  animateFrom?: number,
) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[\d+\])/g);
  let cursor = 0;
  return parts.map((part, index) => {
    const start = cursor;
    const end = start + part.length;
    cursor = end;
    let node: ReactNode = part;
    if (part.startsWith("**") && part.endsWith("**")) {
      node = <strong key={index}>{part.slice(2, -2)}</strong>;
    } else if (part.startsWith("`") && part.endsWith("`")) {
      node = <code key={index}>{part.slice(1, -1)}</code>;
    } else if (/^\[(\d+)\]$/.test(part)) {
      const number = Number(part.slice(1, -1));
      node = (
        <span key={index} data-ai-citation="">
          {renderCitation ? renderCitation(number) : number}
        </span>
      );
    }

    if (animateFrom === undefined || !part || end <= animateFrom) {
      return node;
    }
    if (start >= animateFrom) {
      return (
        <span
          key={`chunk-${animateFrom}-${index}`}
          data-ai-stream-chunk=""
        >
          {node}
        </span>
      );
    }
    if (
      part.startsWith("**") ||
      part.startsWith("`") ||
      /^\[\d+\]$/.test(part)
    ) {
      return node;
    }
    const split = animateFrom - start;
    return (
      <span key={index}>
        {part.slice(0, split)}
        <span data-ai-stream-chunk="">
          {part.slice(split)}
        </span>
      </span>
    );
  });
}

function parseMarkdown(text: string): MarkdownBlock[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    blocks.push({ type: "paragraph", text: paragraph.join(" ") });
    paragraph = [];
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    const fence = /^```([\w-]+)?/.exec(line);
    if (fence) {
      flushParagraph();
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !/^```/.test(lines[index] ?? "")) {
        code.push(lines[index] ?? "");
        index += 1;
      }
      blocks.push({
        type: "code",
        code: code.join("\n"),
        language: fence[1],
      });
      continue;
    }

    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      flushParagraph();
      blocks.push({
        type: "heading",
        text: heading[2],
        level: (heading[1]?.length ?? 2) > 2 ? 3 : 2,
      });
      continue;
    }

    if (/^[-*]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
      const ordered = /^\d+\.\s+/.test(line);
      const items: string[] = [];
      let cursor = index;
      while (cursor < lines.length) {
        const item = ordered
          ? /^\d+\.\s+(.+)$/.exec(lines[cursor] ?? "")
          : /^[-*]\s+(.+)$/.exec(lines[cursor] ?? "");
        if (!item) break;
        items.push(item[1] ?? "");
        cursor += 1;
      }
      if (items.length) {
        flushParagraph();
        index = cursor - 1;
        blocks.push({ type: "list", items, ordered });
        continue;
      }
    }

    if (!line.trim()) {
      flushParagraph();
      continue;
    }
    paragraph.push(line.trim());
  }
  flushParagraph();
  return blocks;
}

function MarkdownCode({
  code,
  language,
  highlight,
}: {
  code: string;
  language?: string;
  highlight?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const labelId = useId();

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1400);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div data-ai-code-block="">
      <div data-ai-code-head="">
        <span id={labelId}>{language || "Text"}</span>
        <button
          type="button"
          aria-label={copied ? "Code copied" : "Copy code"}
          data-copied={copied || undefined}
          onClick={copy}
        >
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <div role="region" aria-labelledby={labelId}>
        <pre>
          <code>
            {highlight
              ? highlightCode(code, language).map((part, index) =>
                  part.kind ? (
                    <span key={index} data-ai-token={part.kind}>
                      {part.value}
                    </span>
                  ) : (
                    part.value
                  ),
                )
              : code}
          </code>
        </pre>
      </div>
    </div>
  );
}

type CodePartKind = "comment" | "keyword" | "number" | "string";

interface CodePart {
  value: string;
  kind?: CodePartKind;
}

const codeLanguagePattern =
  /^(sql|ts|tsx|typescript|js|jsx|javascript|json|bash|sh|shell|css|scss|html)$/i;

const codeKeywords = new Set([
  "add",
  "alter",
  "and",
  "as",
  "async",
  "await",
  "begin",
  "case",
  "check",
  "column",
  "commit",
  "concurrently",
  "const",
  "constraint",
  "create",
  "default",
  "delete",
  "do",
  "drop",
  "else",
  "end",
  "export",
  "false",
  "for",
  "from",
  "function",
  "if",
  "import",
  "in",
  "index",
  "insert",
  "into",
  "let",
  "not",
  "nothing",
  "null",
  "on",
  "or",
  "return",
  "select",
  "set",
  "table",
  "then",
  "true",
  "update",
  "validate",
  "values",
  "var",
  "when",
  "where",
  "with",
]);

function highlightCode(code: string, language?: string): CodePart[] {
  if (language && !codeLanguagePattern.test(language)) {
    return [{ value: code }];
  }

  const parts: CodePart[] = [];
  const pattern =
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|--[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:[.,]\d+)?\b|\b[A-Za-z_$][\w$]*\b)/g;
  let cursor = 0;
  let match = pattern.exec(code);

  while (match) {
    if (match.index > cursor) {
      parts.push({ value: code.slice(cursor, match.index) });
    }

    const value = match[0];
    let kind: CodePartKind | undefined;
    if (
      value.startsWith("//") ||
      value.startsWith("/*") ||
      value.startsWith("--") ||
      value.startsWith("#")
    ) {
      kind = "comment";
    } else if (
      value.startsWith('"') ||
      value.startsWith("'") ||
      value.startsWith("`")
    ) {
      kind = "string";
    } else if (/^\d/.test(value)) {
      kind = "number";
    } else if (codeKeywords.has(value.toLowerCase())) {
      kind = "keyword";
    }

    parts.push({ value, kind });
    cursor = match.index + value.length;
    match = pattern.exec(code);
  }

  if (cursor < code.length) {
    parts.push({ value: code.slice(cursor) });
  }
  return parts.length ? parts : [{ value: code }];
}

export function AiMarkdown({
  text,
  className,
  renderCitation,
  animateFrom,
  highlightCode: shouldHighlightCode = false,
}: {
  text: string;
  className?: string;
  renderCitation?: (index: number) => ReactNode;
  animateFrom?: number;
  highlightCode?: boolean;
}) {
  const blocks = useMemo(() => parseMarkdown(text), [text]);
  return (
    <div className={className} data-ai-markdown="">
      {blocks.map((block, index) => {
        if (block.type === "code") {
          return (
            <MarkdownCode
              key={index}
              code={block.code ?? ""}
              language={block.language}
              highlight={shouldHighlightCode}
            />
          );
        }
        if (block.type === "heading") {
          const Tag = block.level === 3 ? "h3" : "h2";
          return (
            <Tag key={index} data-ai-md-heading="">
              {parseInline(
                block.text ?? "",
                renderCitation,
                animateFrom,
              )}
            </Tag>
          );
        }
        if (block.type === "list") {
          const Tag = block.ordered ? "ol" : "ul";
          return (
            <Tag key={index} data-ai-md-list="">
              {(block.items ?? []).map((item, itemIndex) => (
                <li key={itemIndex}>
                  {parseInline(
                    item,
                    renderCitation,
                    animateFrom,
                  )}
                </li>
              ))}
            </Tag>
          );
        }
        return (
          <p key={index} data-ai-md-paragraph="">
            {parseInline(
              block.text ?? "",
              renderCitation,
              animateFrom,
            )}
          </p>
        );
      })}
    </div>
  );
}
