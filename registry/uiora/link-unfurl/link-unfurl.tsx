"use client";

import * as React from "react";
import { ArrowUp, Check, ChevronUp, Globe2, LoaderCircle, X } from "lucide-react";
import { animate } from "motion/react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./link-unfurl.module.css";

export interface LinkUnfurlPreview {
  url: string;
  site: string;
  title: string;
  description?: string;
  image?: string;
  favicon?: string;
}

export interface LinkUnfurlMessage {
  text: string;
  previews: LinkUnfurlPreview[];
}

export interface LinkUnfurlProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange" | "onSubmit"> {
  label?: string;
  placeholder?: string;
  defaultValue?: string;
  samples?: LinkUnfurlPreview[];
  resolve?: (url: string, signal: AbortSignal) => Promise<LinkUnfurlPreview | null>;
  autoExpand?: boolean;
  autoPlay?: boolean;
  speed?: number;
  paused?: boolean;
  accent?: string;
  sendLabel?: string;
  onSend?: (message: LinkUnfurlMessage) => void | Promise<unknown>;
}

type LinkStatus = "loading" | "ready" | "idle" | "error";

interface LinkEntry {
  id: string;
  url: string;
  status: LinkStatus;
  open: boolean;
  closing?: boolean;
  preview?: LinkUnfurlPreview;
}

const DEFAULT_SAMPLES: LinkUnfurlPreview[] = [
  {
    url: "https://example.com/harbor-house",
    site: "Field notes",
    title: "A quiet house by the harbor",
    description: "A short field study of light, stone and the changing tide.",
  },
  {
    url: "https://example.com/table-guide",
    site: "Studio journal",
    title: "The table guide for autumn",
    description: "Materials, makers and small details worth keeping close.",
  },
];

const URL_PATTERN = /https?:\/\/[^\s<>"']+/i;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function normalizeUrl(value: string) {
  try {
    const url = new URL(value);
    url.hash = "";
    return url.toString().replace(/\/$/, "");
  } catch {
    return value.trim().replace(/[.,;:!?]+$/, "");
  }
}

function plainPreview(url: string): LinkUnfurlPreview {
  let host = url;
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {}
  return { url, site: host, title: host, description: "Open the link to read more." };
}

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(resolve, ms);
    const abort = () => {
      window.clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    if (signal.aborted) abort();
    else signal.addEventListener("abort", abort, { once: true });
  });
}

function textParts(editor: HTMLElement) {
  const parts: Array<{ text: string; url?: string }> = [];
  const visit = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      parts.push({ text: node.textContent ?? "" });
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    const url = node.dataset.linkUrl;
    if (url) {
      parts.push({ text: url, url });
      return;
    }
    if (node.tagName === "BR") {
      parts.push({ text: "\n" });
      return;
    }
    for (const child of Array.from(node.childNodes)) visit(child);
    if ((node.tagName === "DIV" || node.tagName === "P") && parts.length > 0) {
      const last = parts.at(-1);
      if (last && !last.text.endsWith("\n")) last.text += "\n";
    }
  };
  for (const child of Array.from(editor.childNodes)) visit(child);
  return parts;
}

function serializeEditor(editor: HTMLElement) {
  return textParts(editor)
    .map((part) => part.text)
    .join("")
    .replace(/\u00a0/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd();
}

function setCaretAtEnd(editor: HTMLElement) {
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.selectNodeContents(editor);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
}

function createLinkChip(url: string) {
  const chip = document.createElement("span");
  chip.className = styles.inlineLink ?? "";
  chip.contentEditable = "false";
  chip.dataset.linkUrl = url;
  chip.dataset.status = "loading";
  chip.tabIndex = 0;
  chip.setAttribute("role", "link");
  chip.setAttribute("aria-expanded", "false");
  chip.setAttribute("aria-label", `Loading preview for ${url}`);
  chip.textContent = url;
  return chip;
}

function renderChip(chip: HTMLElement, entry: LinkEntry) {
  chip.dataset.status = entry.status;
  chip.setAttribute("aria-expanded", String(entry.open));
  if (entry.preview && (entry.status === "ready" || entry.open)) {
    chip.setAttribute(
      "aria-label",
      `${entry.preview.site}: ${entry.preview.title}${entry.open ? ", preview open" : ", preview ready"}`,
    );
    if (chip.childElementCount && chip.lastElementChild?.textContent === entry.preview.title) return;
    const icon = document.createElement("span");
    icon.className = styles.chipIcon ?? "";
    icon.setAttribute("aria-hidden", "true");
    if (entry.preview.favicon) {
      const image = document.createElement("img");
      image.src = entry.preview.favicon;
      image.alt = "";
      icon.append(image);
    } else {
      icon.textContent = entry.preview.site.slice(0, 1).toUpperCase();
    }
    const label = document.createElement("span");
    label.className = styles.chipLabel ?? "";
    label.textContent = entry.preview.title;
    chip.replaceChildren(icon, label);
    return;
  }
  chip.textContent = entry.url;
  chip.setAttribute("aria-label", entry.status === "error" ? `Retry preview for ${entry.url}` : `Loading preview for ${entry.url}`);
}

function findLinkChip(editor: HTMLElement, url: string) {
  return Array.from(editor.querySelectorAll<HTMLElement>("[data-link-url]")).find(
    (chip) => normalizeUrl(chip.dataset.linkUrl ?? "") === normalizeUrl(url),
  );
}

interface PreviewCardProps {
  entry: LinkEntry & { preview: LinkUnfurlPreview };
  reduced: boolean;
  paused: boolean;
  onClosed: (id: string) => void;
  onCollapse: () => void;
  onRemove: () => void;
}

function PreviewCard({ entry, reduced, paused, onClosed, onCollapse, onRemove }: PreviewCardProps) {
  const cardRef = React.useRef<HTMLElement>(null);
  const laneRef = React.useRef<HTMLDivElement>(null);
  const progress = React.useRef(0);
  const control = React.useRef<ReturnType<typeof animate> | null>(null);
  const dragRef = React.useRef({ pointer: -1, startY: 0, lastY: 0, lastAt: 0, velocity: 0 });

  const paint = React.useCallback((value: number) => {
    const lane = laneRef.current;
    const card = cardRef.current;
    if (!lane || !card) return;
    progress.current = clamp(value, 0, 1);
    lane.style.gridTemplateRows = `${progress.current}fr`;
    card.style.opacity = String(clamp((progress.current - 0.25) / 0.75, 0, 1));
    card.style.transform = `translateY(${(progress.current - 1) * 12}px)`;
  }, []);

  const move = React.useCallback((destination: 0 | 1, onComplete?: () => void) => {
    control.current?.stop();
    if (reduced || paused) {
      paint(destination);
      onComplete?.();
      return;
    }
    control.current = animate(progress.current, destination, {
      ...(destination ? motionTokens.spring.smooth : motionTokens.spring.collapse),
      onUpdate: paint,
      onComplete,
    });
  }, [paint, paused, reduced]);

  React.useLayoutEffect(() => {
    paint(progress.current);
    if (entry.closing) move(0, () => onClosed(entry.id));
    else move(1);
    return () => control.current?.stop();
  }, [entry.closing, entry.id, move, onClosed, paint]);

  const finishDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag.pointer !== event.pointerId) return;
    drag.pointer = -1;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (progress.current < 0.6 || drag.velocity > 0.6) onCollapse();
    else move(1);
  };

  const preview = entry.preview;
  return (
    <div ref={laneRef} className={styles.lane}>
      <div className={styles.reveal}>
        <article
          ref={cardRef}
          className={styles.card}
          aria-label={`${preview.site} link preview`}
          data-collapsing={entry.closing || undefined}
          inert={entry.closing}
          aria-hidden={entry.closing || undefined}
        >
          <div className={styles.cardContent}>
            <div
              className={styles.cardHead}
              onPointerDown={(event) => {
                if (event.button !== 0 && event.pointerType === "mouse") return;
                if (entry.closing) return;
                control.current?.stop();
                event.currentTarget.setPointerCapture(event.pointerId);
                const now = performance.now();
                dragRef.current = {
                  pointer: event.pointerId,
                  startY: event.clientY,
                  lastY: event.clientY,
                  lastAt: now,
                  velocity: 0,
                };
              }}
              onPointerMove={(event) => {
                if (dragRef.current.pointer !== event.pointerId) return;
                const now = performance.now();
                const elapsed = Math.max(1, now - dragRef.current.lastAt);
                dragRef.current.velocity = (dragRef.current.lastY - event.clientY) / elapsed;
                dragRef.current.lastY = event.clientY;
                dragRef.current.lastAt = now;
                const height = Math.max(1, cardRef.current?.offsetHeight ?? 1);
                paint(1 + (event.clientY - dragRef.current.startY) / height);
              }}
              onPointerUp={finishDrag}
              onPointerCancel={(event) => {
                if (dragRef.current.pointer !== event.pointerId) return;
                dragRef.current.pointer = -1;
                move(1);
              }}
            >
              <span className={styles.siteMark} aria-hidden="true">
                {preview.favicon ? <img src={preview.favicon} alt="" /> : <Globe2 size={16} />}
              </span>
              <span className={styles.site}>{preview.site}</span>
              <button
                type="button"
                className={styles.cardAction}
                aria-label={`Collapse preview for ${preview.title}`}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={onCollapse}
              >
                <ChevronUp size={17} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={styles.cardAction}
                aria-label={`Remove ${entry.url}`}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={onRemove}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className={styles.cardBody}>
              <div className={styles.cardCopy}>
                <a className={styles.cardTitle} href={entry.url} target="_blank" rel="noreferrer">
                  {preview.title}
                </a>
                {preview.description && <p>{preview.description}</p>}
              </div>
              {preview.image && (
                <div className={styles.cardMedia}>
                  <img src={preview.image} alt="" decoding="async" />
                </div>
              )}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}

export const LinkUnfurl = React.forwardRef<HTMLDivElement, LinkUnfurlProps>(function LinkUnfurl(
  {
    label = "Message #lisbon-offsite",
    placeholder = "Message #lisbon-offsite",
    defaultValue = "Found a place for the offsite, take a look",
    samples = DEFAULT_SAMPLES,
    resolve,
    autoExpand = true,
    autoPlay = true,
    speed = 1,
    paused = false,
    accent,
    sendLabel = "Send message",
    onSend,
    className,
    style,
    ...props
  },
  ref,
) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const editorRef = React.useRef<HTMLDivElement>(null);
  const controllers = React.useRef(new Map<string, AbortController>());
  const linkSequence = React.useRef(0);
  const interacted = React.useRef(false);
  const playing = React.useRef(false);
  const reduced = React.useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia("(prefers-reduced-motion: reduce)");
      media.addEventListener("change", notify);
      return () => media.removeEventListener("change", notify);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
  const [links, setLinks] = React.useState<LinkEntry[]>([]);
  const [empty, setEmpty] = React.useState(!defaultValue);
  const [sendState, setSendState] = React.useState<"idle" | "sending" | "sent" | "error">("idle");
  const [sendError, setSendError] = React.useState("");
  const [announcement, setAnnouncement] = React.useState("");
  const hintId = React.useId();
  const linksRef = React.useRef(links);
  linksRef.current = links;

  React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);

  const updateLink = React.useCallback((id: string, patch: Partial<LinkEntry>) => {
    setLinks((current) => current.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)));
  }, []);

  const finishClose = React.useCallback((id: string) => {
    setLinks((current) => current.map((entry) =>
      entry.id === id && entry.closing ? { ...entry, closing: false } : entry,
    ));
  }, []);

  const provider = React.useCallback(
    async (url: string, signal: AbortSignal) => {
      if (resolve) return resolve(url, signal);
      const sample = samples.find((entry) => normalizeUrl(entry.url) === normalizeUrl(url));
      if (sample) {
        await wait(Math.max(120, 520 / Math.max(0.25, speed)), signal);
        return sample;
      }
      await wait(Math.max(160, 1150 / Math.max(0.25, speed)), signal);
      return plainPreview(url);
    },
    [resolve, samples, speed],
  );

  const loadPreview = React.useCallback(
    async (id: string, url: string) => {
      controllers.current.get(id)?.abort();
      const controller = new AbortController();
      controllers.current.set(id, controller);
      updateLink(id, { status: "loading" });
      setAnnouncement(`${url} is loading a preview`);
      try {
        const preview = await provider(url, controller.signal);
        if (controller.signal.aborted) return;
        if (!preview) {
          updateLink(id, { status: "idle" });
          setAnnouncement(`${url} has no preview`);
          return;
        }
        if (preview.image && typeof Image !== "undefined") {
          const media = new Image();
          media.src = preview.image;
          if (typeof media.decode === "function") await media.decode().catch(() => undefined);
          if (controller.signal.aborted) return;
        }
        updateLink(id, { status: "ready", preview, open: autoExpand && !paused });
        setAnnouncement(
          autoExpand && !paused
            ? `${preview.site}: ${preview.title} preview opened`
            : `${preview.site}: ${preview.title} preview ready`,
        );
      } catch {
        if (controller.signal.aborted) return;
        updateLink(id, { status: "error" });
        setAnnouncement(`Could not load a preview for ${url}`);
      } finally {
        controllers.current.delete(id);
      }
    },
    [autoExpand, paused, provider, updateLink],
  );

  const ensureLink = React.useCallback(
    (url: string, preview?: LinkUnfurlPreview) => {
      const normalized = normalizeUrl(url);
      const existing = linksRef.current.find((entry) => normalizeUrl(entry.url) === normalized);
      if (existing) {
        if (preview && existing.status !== "ready") {
          updateLink(existing.id, { status: "ready", preview, open: autoExpand && !paused });
        }
        return existing.id;
      }
      linkSequence.current += 1;
      const id = `link-${linkSequence.current}`;
      const entry: LinkEntry = {
        id,
        url: normalized,
        status: preview ? "ready" : "loading",
        open: !!preview && autoExpand && !paused,
        preview,
      };
      linksRef.current = [...linksRef.current, entry];
      setLinks((current) => [...current, entry]);
      if (preview) {
        setAnnouncement(`${preview.site}: ${preview.title} preview opened`);
      } else {
        void loadPreview(id, normalized);
      }
      return id;
    },
    [autoExpand, loadPreview, paused, updateLink],
  );

  const tokenizePlainUrls = React.useCallback(
    (requireBoundary = false) => {
      const editor = editorRef.current;
      if (!editor) return;
      const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
      const nodes: Text[] = [];
      while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        if (!node.parentElement?.closest("[data-link-url]")) nodes.push(node);
      }
      for (const node of nodes) {
        const value = node.textContent ?? "";
        let match = URL_PATTERN.exec(value);
        let rest = value;
        const fragment = document.createDocumentFragment();
        let changed = false;
        while (match) {
          const start = match.index;
          const raw = match[0];
          if (requireBoundary && start + raw.length === rest.length && !/\s$/.test(raw)) {
            match = null;
            break;
          }
          const trailing = raw.match(/[.,;:!?]+$/)?.[0] ?? "";
          const url = raw.slice(0, raw.length - trailing.length);
          if (start > 0) fragment.append(document.createTextNode(rest.slice(0, start)));
          fragment.append(createLinkChip(normalizeUrl(url)));
          if (trailing) fragment.append(document.createTextNode(trailing));
          rest = rest.slice(start + raw.length);
          changed = true;
          match = URL_PATTERN.exec(rest);
        }
        if (!changed) continue;
        if (rest) fragment.append(document.createTextNode(rest));
        node.replaceWith(fragment);
      }
      const urls = Array.from(editor.querySelectorAll<HTMLElement>("[data-link-url]"))
        .map((node) => node.dataset.linkUrl)
        .filter((url): url is string => !!url);
      for (const url of urls) {
        if (!linksRef.current.some((entry) => normalizeUrl(entry.url) === normalizeUrl(url))) ensureLink(url);
      }
      setEmpty(!editor.textContent?.trim() && !urls.length);
    },
    [ensureLink],
  );

  React.useLayoutEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.textContent = defaultValue;
    setEmpty(!defaultValue);
    tokenizePlainUrls();
    return () => {
      for (const controller of controllers.current.values()) controller.abort();
      controllers.current.clear();
    };
  }, []);

  React.useEffect(() => {
    const root = rootRef.current;
    const editor = editorRef.current;
    if (!root || !editor || !autoPlay || paused || interacted.current || samples.length === 0) return;
    const play = () => {
      if (playing.current || interacted.current || paused) return;
      playing.current = true;
      const sample = samples[0];
      if (!sample) return;
      tokenizePlainUrls();
      if (!findLinkChip(editor, sample.url)) {
        editor.append(document.createTextNode(`${editor.textContent ? " " : ""}${sample.url} `));
        tokenizePlainUrls();
        setCaretAtEnd(editor);
      }
    };
    if (typeof IntersectionObserver === "undefined") {
      play();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          play();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, [autoPlay, paused, samples, tokenizePlainUrls]);

  React.useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    for (const link of links) {
      const chip = findLinkChip(editor, link.url);
      if (chip) renderChip(chip, link);
    }
  }, [links]);

  const insertText = (value: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    interacted.current = true;
    editor.focus();
    if (typeof document.execCommand === "function") document.execCommand("insertText", false, value);
    else editor.append(document.createTextNode(value));
    tokenizePlainUrls();
  };

  const focusChip = (url: string) => {
    window.requestAnimationFrame(() => {
      const editor = editorRef.current;
      if (editor) findLinkChip(editor, url)?.focus({ preventScroll: true });
    });
  };

  const removeLink = (id: string) => {
    const entry = links.find((link) => link.id === id);
    if (!entry) return;
    controllers.current.get(id)?.abort();
    controllers.current.delete(id);
    const editor = editorRef.current;
    if (editor) findLinkChip(editor, entry.url)?.remove();
    setLinks((current) => current.filter((link) => link.id !== id));
    setAnnouncement(`${entry.url} removed`);
    window.requestAnimationFrame(() => editor?.focus());
  };

  const send = async () => {
    const editor = editorRef.current;
    if (!editor || sendState === "sending") return;
    interacted.current = true;
    const text = serializeEditor(editor);
    const previews = linksRef.current
      .filter((link) => link.preview)
      .map((link) => link.preview as LinkUnfurlPreview);
    if (!text.trim()) return;
    setSendState("sending");
    setSendError("");
    try {
      await onSend?.({ text, previews });
      for (const controller of controllers.current.values()) controller.abort();
      controllers.current.clear();
      editor.textContent = "";
      setLinks([]);
      setEmpty(true);
      setSendState("sent");
      setAnnouncement("Message sent");
      window.setTimeout(() => setSendState("idle"), 1400);
    } catch (error) {
      setSendState("error");
      setSendError(error instanceof Error ? error.message : "Could not send message");
    }
  };

  const toggleLink = (entry: LinkEntry, focusAfter = false) => {
    interacted.current = true;
    if (entry.status === "idle" || entry.status === "error") {
      void loadPreview(entry.id, entry.url);
      return;
    }
    const next = !entry.open;
    updateLink(entry.id, { open: next, closing: !next && !reduced && !paused });
    setAnnouncement(
      next
        ? `${entry.preview?.title ?? entry.url} preview opened`
        : `${entry.preview?.title ?? entry.url} preview collapsed`,
    );
    if (focusAfter) focusChip(entry.url);
  };

  const insertSample = (sample: LinkUnfurlPreview) => {
    interacted.current = true;
    const normalized = normalizeUrl(sample.url);
    const existing = linksRef.current.find((entry) => normalizeUrl(entry.url) === normalized);
    if (existing) {
      toggleLink(existing, true);
      return;
    }
    const editor = editorRef.current;
    if (!editor) return;
    const prefix = editor.textContent?.trim() ? " " : "";
    editor.append(document.createTextNode(`${prefix}${normalized} `));
    tokenizePlainUrls();
    setCaretAtEnd(editor);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const editor = editorRef.current;
    if (!editor) return;
    const target = (event.target as HTMLElement).closest<HTMLElement>("[data-link-url]");
    if (target && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      const entry = links.find((link) => normalizeUrl(link.url) === normalizeUrl(target.dataset.linkUrl ?? ""));
      if (entry) toggleLink(entry);
      return;
    }
    if (event.key === "Enter" && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      void send();
      return;
    }
    if (event.key === "Enter" && event.shiftKey) {
      event.preventDefault();
      insertText("\n");
      return;
    }
    if (event.key === "Enter" && event.altKey) {
      event.preventDefault();
      const selection = window.getSelection();
      const node = selection?.anchorNode;
      const element = node instanceof HTMLElement ? node : node?.parentElement;
      const chip = element?.closest<HTMLElement>("[data-link-url]");
      const entry = chip
        ? links.find((link) => normalizeUrl(link.url) === normalizeUrl(chip.dataset.linkUrl ?? ""))
        : undefined;
      if (entry) toggleLink(entry);
    }
  };

  const opened = links.filter(
    (entry): entry is LinkEntry & { preview: LinkUnfurlPreview } =>
      (entry.open || entry.closing === true) && entry.status === "ready" && !!entry.preview,
  );

  return (
    <div
      ref={rootRef}
      className={cx(styles.root, className)}
      style={{ ...style, "--link-accent": accent ?? "var(--accent)" } as React.CSSProperties}
      data-paused={paused || undefined}
      {...props}
    >
      <div className={styles.composer}>
        <div
          ref={editorRef}
          className={styles.editor}
          role="textbox"
          aria-label={label}
          aria-multiline="true"
          aria-describedby={hintId}
          aria-placeholder={placeholder}
          data-placeholder={placeholder}
          contentEditable
          suppressContentEditableWarning
          tabIndex={0}
          onFocus={() => {
            interacted.current = true;
          }}
          onInput={() => {
            interacted.current = true;
            setSendState("idle");
            tokenizePlainUrls(true);
          }}
          onKeyDown={onKeyDown}
          onPaste={(event) => {
            event.preventDefault();
            insertText(event.clipboardData.getData("text/plain"));
          }}
          onClick={(event) => {
            const target = event.target as HTMLElement;
            const chip = target.closest<HTMLElement>("[data-link-url]");
            if (!chip) return;
            const entry = links.find(
              (link) => normalizeUrl(link.url) === normalizeUrl(chip.dataset.linkUrl ?? ""),
            );
            if (entry) toggleLink(entry);
          }}
        />

        {opened.map((entry) => (
          <PreviewCard
            key={entry.id}
            entry={entry}
            reduced={reduced}
            paused={paused}
            onClosed={finishClose}
            onCollapse={() => toggleLink(entry, true)}
            onRemove={() => removeLink(entry.id)}
          />
        ))}

        <div className={styles.toolbar}>
          <div className={styles.samples} role="group" aria-label="Example links">
            <span className={styles.tryLabel} aria-hidden="true">
              Try
            </span>
            {samples.map((sample) => {
              const entry = links.find((link) => normalizeUrl(link.url) === normalizeUrl(sample.url));
              const action = !entry
                ? `Paste ${sample.site} link`
                : entry.open
                  ? `Collapse ${sample.site} preview`
                  : entry.status === "ready"
                    ? `Show ${sample.site} preview`
                    : `Show ${sample.site} link preview`;
              return (
                <button
                  key={sample.url}
                  type="button"
                  className={styles.sample}
                  aria-pressed={!!entry?.open}
                  aria-label={action}
                  onClick={() => insertSample(sample)}
                >
                  <span className={styles.sampleMark} aria-hidden="true">
                    {sample.favicon ? <img src={sample.favicon} alt="" /> : <Globe2 size={13} />}
                  </span>
                  <span className={styles.sampleName}>{sample.site}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className={styles.send}
            aria-label={sendLabel}
            aria-busy={sendState === "sending"}
            disabled={empty || sendState === "sending"}
            onClick={() => void send()}
          >
            {sendState === "sending" ? (
              <LoaderCircle size={17} className={styles.spin} aria-hidden="true" />
            ) : sendState === "sent" ? (
              <Check size={17} aria-hidden="true" />
            ) : (
              <ArrowUp size={18} strokeWidth={2.2} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <p id={hintId} className={styles.hint}>
        Paste a link. Nothing is sent.
      </p>
      {sendState === "error" && (
        <p className={styles.sendError} role="alert">
          {sendError}
        </p>
      )}
      <div className={styles.srOnly} aria-live="polite">
        {announcement}
      </div>
    </div>
  );
});
