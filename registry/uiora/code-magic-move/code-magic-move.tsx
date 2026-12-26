"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, FileCode2, Pause, Play } from "lucide-react";
import { cx } from "../lib/cx";
import styles from "./code-magic-move.module.css";

export interface CodeMagicMoveStep {
  code: string;
  title: string;
  description?: string;
  filename?: string;
}

export interface CodeMagicMoveProps {
  /** The versions of the snippet in order. */
  steps?: CodeMagicMoveStep[];
  language?: string;
  filename?: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (index: number) => void;
  autoPlay?: boolean;
  interval?: number;
  speed?: number;
  paused?: boolean;
  accent?: string;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

type TokenKind = "comment" | "string" | "number" | "keyword" | "type" | "function" | "property" | "tag" | "punctuation";

interface Token {
  text: string;
  kind?: TokenKind;
  line: number;
  key: string;
}

interface Ghost {
  text: string;
  kind?: TokenKind;
  left: number;
  top: number;
  width: number;
  height: number;
  index: number;
}

const DEFAULT_STEPS: CodeMagicMoveStep[] = [
  {
    title: "Start with a label",
    code: `function Save() {\n  return (\n    <Button>Save</Button>\n  )\n}`,
  },
  {
    title: "Handle the click",
    code: `function Save({ save }) {\n  return (\n    <Button onClick={save}>\n      Save\n    </Button>\n  )\n}`,
  },
  {
    title: "Prevent a second save",
    code: `function Save({ save, busy }) {\n  return (\n    <Button\n      onClick={save}\n      disabled={busy}\n    >\n      Save\n    </Button>\n  )\n}`,
  },
  {
    title: "Show progress",
    code: `function Save({ save, busy }) {\n  return (\n    <Button\n      onClick={save}\n      disabled={busy}\n    >\n      {busy ? "Saving" : "Save"}\n    </Button>\n  )\n}`,
  },
];

const keywordPattern = /^(?:abstract|as|async|await|break|case|catch|class|const|continue|default|delete|do|else|enum|export|extends|finally|for|from|function|get|if|implements|import|in|instanceof|interface|let|new|of|private|protected|public|readonly|return|set|static|switch|throw|try|type|typeof|var|void|while|with|yield|SELECT|FROM|WHERE|INSERT|UPDATE|DELETE)$/;
const literalPattern = /^(?:true|false|null|undefined|NaN|Infinity)$/;
const typePattern = /^(?:Array|Boolean|Date|Error|Map|Number|Promise|Record|Set|String|ReactNode|HTMLElement|HTMLButtonElement|Event|unknown|never|void|any|boolean|number|string|object)$/;
const tokenPattern = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|<!--[\s\S]*?-->|`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$-]*\b|[{}[\]();,.<>:=+*/!?|&-]/g;

function tokenKind(value: string, source: string, index: number, language: string): TokenKind | undefined {
  if (value.startsWith("//") || value.startsWith("/*") || value.startsWith("<!--")) return "comment";
  if (value.startsWith("\"") || value.startsWith("'") || value.startsWith("`")) return "string";
  if (/^\d/.test(value)) return "number";
  if (keywordPattern.test(value) || literalPattern.test(value)) return "keyword";
  if (typePattern.test(value)) return "type";
  if (/^[{}[\]();,.<>:=+*/!?|&-]$/.test(value)) return "punctuation";
  const before = source.slice(0, index);
  const after = source.slice(index + value.length);
  if ((language === "tsx" || language === "jsx" || language === "html") && /<\/?$/.test(before)) return "tag";
  if (/^\s*\(/.test(after) && language !== "json") return "function";
  if ((language === "css" || language === "tsx" || language === "jsx") && /^\s*[:=]/.test(after)) return "property";
  return undefined;
}

/** Flatten a source string into measurable, highlightable tokens. */
function tokenize(code: string, language: string): Token[] {
  const tokens: Token[] = [];
  const lines = code.split("\n");
  lines.forEach((line, lineIndex) => {
    let cursor = 0;
    let occurrence = 0;
    for (const match of line.matchAll(tokenPattern)) {
      const value = match[0];
      const index = match.index ?? 0;
      if (cursor < index) {
        tokens.push({ text: line.slice(cursor, index), line: lineIndex, key: `${lineIndex}:${cursor}:space` });
      }
      tokens.push({
        text: value,
        kind: tokenKind(value, line, index, language),
        line: lineIndex,
        key: `${lineIndex}:${index}:${occurrence++}`,
      });
      cursor = index + value.length;
    }
    if (cursor < line.length) tokens.push({ text: line.slice(cursor), line: lineIndex, key: `${lineIndex}:${cursor}:tail` });
  });
  return tokens;
}

/** Longest common subsequence over token text, so moved words keep their identity. */
function pairTokens(previous: Token[], next: Token[]) {
  const a = previous.filter(token => token.text.trim());
  const b = next.filter(token => token.text.trim());
  const rows = a.length + 1;
  const cols = b.length + 1;
  const table: Uint16Array[] = Array.from({ length: rows }, () => new Uint16Array(cols));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i][j] = a[i].text === b[j].text ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const pairs = new Map<number, number>();
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i].text === b[j].text) {
      pairs.set(next.indexOf(b[j]), previous.indexOf(a[i]));
      i++;
      j++;
    } else if (table[i + 1][j] >= table[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

function lineCounts(previous: string, next: string) {
  const before = previous.split("\n");
  const after = next.split("\n");
  const set = new Set(after);
  const previousSet = new Set(before);
  return {
    added: after.filter(line => !previousSet.has(line)).length,
    removed: before.filter(line => !set.has(line)).length,
  };
}

export function CodeMagicMove({
  steps = DEFAULT_STEPS,
  language = "tsx",
  filename = "save-button.tsx",
  value,
  defaultValue = 0,
  onValueChange,
  autoPlay = true,
  interval = 3.2,
  speed = 1,
  paused = false,
  accent,
  label = "Code walkthrough",
  className,
  style,
}: CodeMagicMoveProps) {
  const uid = useId();
  const [internal, setInternal] = useState(defaultValue);
  const step = Math.max(0, Math.min(steps.length - 1, value ?? internal));
  const [hover, setHover] = useState(false);
  const [userStopped, setUserStopped] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [copied, setCopied] = useState(false);
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [moving, setMoving] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef<HTMLDivElement>(null);
  const tokenRefs = useRef(new Map<number, HTMLSpanElement>());
  const previousRect = useRef<{ height: number; tokens: Map<number, { rect: DOMRect; token: Token }>; source: string } | null>(null);
  const drag = useRef<{ startX: number; dx: number } | null>(null);
  const changeRef = useRef(onValueChange);
  useLayoutEffect(() => { changeRef.current = onValueChange; });

  const currentStep = steps[step];
  const languageName = language.toLowerCase().replace(/^\./, "");
  const tokens = useMemo(() => tokenize(currentStep.code.replace(/\t/g, "  "), languageName), [currentStep.code, languageName]);
  const addedTokens = useMemo(() => {
    if (step === 0) return new Set<number>();
    const previousTokens = tokenize(steps[step - 1]?.code.replace(/\t/g, "  ") ?? "", languageName);
    const pairs = pairTokens(previousTokens, tokens);
    return new Set(tokens.map((_, index) => index).filter(index => !pairs.has(index)));
  }, [languageName, step, steps, tokens]);

  useEffect(() => { setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);

  const measure = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return new Map<number, { rect: DOMRect; token: Token }>();
    const base = viewport.getBoundingClientRect();
    const map = new Map<number, { rect: DOMRect; token: Token }>();
    tokens.forEach((token, index) => {
      const element = tokenRefs.current.get(index);
      if (!element) return;
      const rect = element.getBoundingClientRect();
      map.set(index, {
        token,
        rect: new DOMRect(rect.left - base.left, rect.top - base.top, rect.width, rect.height),
      });
    });
    return map;
  }, [tokens]);

  // Measure before and after the step renders, then set every kept token at its old offset so it can glide home.
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const code = codeRef.current;
    if (!viewport || !code) return;
    const previous = previousRect.current;
    // Measure the natural viewport box so its padding is included in the
    // animated height. Measuring only the code content clips the last line
    // while the height transition is running.
    viewport.style.height = "auto";
    const nextTokens = measure();
    const height = viewport.scrollHeight;
    if (previous) {
      const pairs = pairTokens([...previous.tokens.values()].map(item => item.token), tokens);
      const newGhosts: Ghost[] = [];
      previous.tokens.forEach((item, index) => {
        const stillThere = [...pairs.values()].includes(index);
        if (!stillThere) {
          newGhosts.push({ text: item.token.text, kind: item.token.kind, left: item.rect.left, top: item.rect.top, width: item.rect.width, height: item.rect.height, index });
        }
      });
      if (newGhosts.length) {
        setGhosts(newGhosts);
        window.setTimeout(() => setGhosts([]), 900);
      }
      if (!reduced) {
        setMoving(true);
        viewport.style.height = `${previous.height}px`;
        requestAnimationFrame(() => {
          viewport.style.transition = `height ${280 / Math.max(0.25, speed)}ms var(--ease-standard)`;
          viewport.style.height = `${height}px`;
        });
        pairs.forEach((oldIndex, newIndex) => {
          const element = tokenRefs.current.get(newIndex);
          const old = previous.tokens.get(oldIndex)?.rect;
          const now = nextTokens.get(newIndex)?.rect;
          if (!element || !old || !now) return;
          const dx = old.left - now.left;
          const dy = old.top - now.top;
          if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
          element.style.transition = "none";
          element.style.transform = `translate(${dx}px, ${dy}px)`;
          element.style.zIndex = "2";
          requestAnimationFrame(() => {
            element.style.transition = `transform ${380 / Math.max(0.25, speed)}ms var(--ease-spring)`;
            element.style.transform = "";
          });
        });
        const timer = window.setTimeout(() => {
          setMoving(false);
          viewport.style.transition = "";
          viewport.style.height = "auto";
          tokens.forEach((_, index) => {
            const element = tokenRefs.current.get(index);
            if (!element) return;
            element.style.transition = "";
            element.style.transform = "";
            element.style.clipPath = "";
            element.style.opacity = "";
            element.style.zIndex = "";
          });
        }, 900 / Math.max(0.25, speed));
        previousRect.current = { height: nextTokens.size ? height : 0, tokens: nextTokens, source: currentStep.code };
        return () => window.clearTimeout(timer);
      }
    }
    viewport.style.height = "auto";
    previousRect.current = { height, tokens: nextTokens, source: currentStep.code };
    return undefined;
  }, [currentStep.code, measure, reduced, speed, tokens]);

  const goTo = useCallback((next: number) => {
    const target = Math.max(0, Math.min(steps.length - 1, next));
    if (target === step) return;
    setUserStopped(true);
    if (value === undefined) setInternal(target);
    changeRef.current?.(target);
    const counts = lineCounts(currentStep.code, steps[target].code);
    setAnnouncement(`${steps[target].title}. ${counts.added} lines added, ${counts.removed} lines removed.`);
  }, [currentStep.code, step, steps, value]);

  const counts = useMemo(() => {
    const previous = steps[Math.max(0, step - 1)];
    return lineCounts(previous.code, currentStep.code);
  }, [currentStep.code, step, steps]);
  const cycleProgress = autoPlay && !reduced && !userStopped && steps.length > 1;
  const progressPaused = paused || hover;
  const dotStyle = {
    "--dot-duration": `${Math.max(1, interval)}s`,
  } as CSSProperties;

  useEffect(() => {
    if (!autoPlay || paused || reduced || userStopped || hover) return;
    const timer = window.setInterval(() => {
      const next = (step + 1) % steps.length;
      if (value === undefined) setInternal(next);
      changeRef.current?.(next);
      const target = steps[next];
      const delta = lineCounts(currentStep.code, target.code);
      setAnnouncement(`${target.title}. ${delta.added} lines added, ${delta.removed} lines removed.`);
    }, Math.max(1, interval) * 1000);
    return () => window.clearInterval(timer);
  }, [autoPlay, currentStep.code, hover, interval, paused, reduced, step, steps, userStopped, value]);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") { event.preventDefault(); goTo(step + 1); }
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") { event.preventDefault(); goTo(step - 1); }
    else if (event.key === "Home") { event.preventDefault(); goTo(0); }
    else if (event.key === "End") { event.preventDefault(); goTo(steps.length - 1); }
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    drag.current = { startX: event.clientX, dx: 0 };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current.dx = event.clientX - drag.current.startX;
    const code = codeRef.current;
    if (code) {
      const pull = Math.max(-72, Math.min(72, drag.current.dx * 0.35));
      code.style.transform = `translateX(${pull}px)`;
      code.style.transition = "none";
    }
  };
  const onPointerUp = () => {
    const state = drag.current;
    drag.current = null;
    const code = codeRef.current;
    if (code) {
      code.style.transition = `transform ${220 / Math.max(0.25, speed)}ms var(--ease-standard)`;
      code.style.transform = "";
    }
    if (!state) return;
    if (state.dx < -54) goTo(step + 1);
    else if (state.dx > 54) goTo(step - 1);
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(currentStep.code);
      setCopied(true);
      setAnnouncement("Code copied");
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setAnnouncement("Could not copy code");
    }
  };

  const playing = autoPlay && !paused && !reduced && !userStopped;

  const styleVars = accent ? ({ "--code-accent": accent } as CSSProperties) : undefined;

  return (
    <section className={cx(styles.root, className)} style={{ ...styleVars, ...style }} aria-label={label} data-moving={moving || undefined}>
      <header className={styles.header}>
        <div className={styles.file}>
          <FileCode2 size={15} strokeWidth={1.75} aria-hidden="true" />
          <span className={styles.filename}>{currentStep.filename ?? filename}</span>
          <span className={styles.language}>{languageName}</span>
        </div>
        <div className={styles.headerRight}>
          <div className={styles.delta}>
            <span className={styles.srOnly}>{counts.added} lines added, {counts.removed} lines removed</span>
            <span aria-hidden="true" className={styles.deltaInner}>
              {step > 0 ? <><span className={styles.added}>+{counts.added}</span><span className={styles.removed}>−{counts.removed}</span></> : <span className={styles.deltaMuted}>base</span>}
            </span>
          </div>
          {!paused && !reduced ? (
            <button
              type="button"
              className={styles.copy}
              aria-label={playing ? "Pause walkthrough" : "Play walkthrough"}
              onClick={() => setUserStopped(playing)}
            >
              {playing ? <Pause size={15} strokeWidth={1.8} aria-hidden="true" /> : <Play size={15} strokeWidth={1.8} aria-hidden="true" />}
            </button>
          ) : null}
          <button type="button" className={styles.copy} aria-label="Copy code" onClick={() => void copyCode()}>
            {copied ? <Check size={15} strokeWidth={2} aria-hidden="true" /> : <Copy size={15} strokeWidth={1.8} aria-hidden="true" />}
          </button>
        </div>
      </header>
      <div
        ref={viewportRef}
        className={styles.viewport}
        role="group"
        tabIndex={0}
        aria-label={`${label}, step ${step + 1} of ${steps.length}`}
        aria-describedby={`${uid}-source`}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => { setHover(false); if (drag.current) onPointerUp(); }}
      >
        <div ref={codeRef} className={styles.code} aria-hidden="true">
          {Array.from({ length: currentStep.code.split("\n").length }, (_, line) => (
            <div className={styles.line} key={line} data-changed={lineHasChange(currentStep.code, steps[step - 1]?.code, line) || undefined}>
              <span className={styles.lineNumber}>{line + 1}</span>
              <span className={styles.lineCode}>
                {tokens.filter(token => token.line === line).map(token => {
                  const index = tokens.indexOf(token);
                  const typed = addedTokens.has(index);
                  return (
                    <span
                      key={`${token.key}-${step}`}
                      ref={element => { if (element) tokenRefs.current.set(index, element); else tokenRefs.current.delete(index); }}
                      className={token.kind ? styles[token.kind] : styles.token}
                      data-typed={typed || undefined}
                    >
                      {typed
                        ? Array.from(token.text).map((character, characterIndex) => (
                            <span
                              key={`${characterIndex}-${character}`}
                              className={styles.typedChar}
                              style={{ animationDelay: `${Math.min(220, characterIndex * 16) / Math.max(0.25, speed)}ms` }}
                            >
                              {character === " " ? "\u00A0" : character}
                            </span>
                          ))
                        : token.text === " " ? "\u00A0" : token.text}
                    </span>
                  );
                })}
              </span>
            </div>
          ))}
          {ghosts.map(ghost => (
            <span key={`${ghost.index}-${ghost.left}-${step}`} className={cx(styles.ghost, ghost.kind && styles[ghost.kind])}
              style={{ left: ghost.left, top: ghost.top, width: ghost.width, height: ghost.height }}>
              {ghost.text === " " ? "\u00A0" : ghost.text}
            </span>
          ))}
          <span className={styles.caret} data-visible={moving || undefined} />
        </div>
        <pre id={`${uid}-source`} className={styles.srOnly}>{currentStep.code}</pre>
      </div>
      <footer className={styles.footer}>
        <div className={styles.caption}>
          <span className={styles.captionTitle}>{currentStep.title}</span>
          {currentStep.description && <span className={styles.captionBody}>{currentStep.description}</span>}
        </div>
        <div className={styles.controls}>
          <button type="button" className={styles.control} aria-label="Previous step" onClick={() => goTo(step - 1)} disabled={step === 0}>
            <ChevronLeft size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
          <div className={styles.dots} role="group" aria-label="Steps">
            {steps.map((item, index) => (
              <button key={item.title} type="button" className={styles.dot} aria-label={`Step ${index + 1}: ${item.title}`} aria-current={index === step ? "step" : undefined}
                data-active={index === step || undefined} onClick={() => goTo(index)}>
                {index === step ? (
                  <span
                    key={step}
                    className={styles.dotFill}
                    data-cycle={cycleProgress || undefined}
                    data-paused={cycleProgress && progressPaused ? true : undefined}
                    style={dotStyle}
                  />
                ) : null}
              </button>
            ))}
          </div>
          <button type="button" className={styles.control} aria-label="Next step" onClick={() => goTo(step + 1)} disabled={step === steps.length - 1}>
            <ChevronRight size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
      </footer>
      <p className={styles.srOnly} role="status" aria-live="polite">{announcement}</p>
    </section>
  );
}

function lineHasChange(code: string, previous: string | undefined, line: number) {
  if (!previous) return false;
  const currentLine = code.split("\n")[line];
  if (currentLine === undefined || !currentLine.trim()) return false;
  return !new Set(previous.split("\n")).has(currentLine);
}
