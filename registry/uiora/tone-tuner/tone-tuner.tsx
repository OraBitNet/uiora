"use client";

import * as React from "react";
import {
  AlertCircle,
  Check,
  HeartHandshake,
  PenLine,
  RefreshCw,
  Smile,
  Sparkles,
  Zap,
} from "lucide-react";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import { CopyButton } from "../copy-button/copy-button";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import { Slider } from "../slider/slider";
import { Switch } from "../switch/switch";
import styles from "./tone-tuner.module.css";

export type ToneLevel = 0 | 1 | 2;
export type ToneVoice = "neutral" | "friendly" | "confident" | "empathetic";

export interface ToneSettings {
  formality: ToneLevel;
  detail: ToneLevel;
  voice: ToneVoice;
}

export interface TonePreset {
  id: ToneVoice;
  label: string;
  icon?: React.ReactNode;
  settings?: Omit<ToneSettings, "voice">;
}

export interface ToneRecipient {
  name: string;
  avatar?: string;
  subject?: string;
}

export interface ToneRewriteRequest extends ToneSettings {
  text: string;
  instructions: string;
}

export interface ToneTunerProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onCopy" | "defaultValue" | "onChange"> {
  /** Original draft used with rewrite. Blank lines split paragraphs; single line breaks are kept. */
  text?: string;
  /** Calls your model and resolves to plain text. Superseded requests are aborted. */
  rewrite?: (request: ToneRewriteRequest, signal: AbortSignal) => Promise<string>;
  /** Controlled tone settings. */
  value?: ToneSettings;
  /** Starting tone when uncontrolled. */
  defaultValue?: ToneSettings;
  /** Runs whenever a preset or slider changes the tone. */
  onValueChange?: (value: ToneSettings) => void;
  /** Runs when a rewrite lands, with the plain text and settings used. */
  onRewrite?: (text: string, value: ToneSettings) => void;
  /** Runs after Copy succeeds. */
  onCopy?: (text: string) => void;
  /** Who the message is for, shown in the header. */
  recipient?: ToneRecipient;
  /** Model named in the status while a rewrite runs. */
  model?: string;
  /** Voice chips. Selecting one sets its formality and detail; selecting it again returns to neutral. */
  presets?: TonePreset[];
  /** Quiet time after the last change before a rewrite starts. */
  debounceMs?: number;
  /** Controlled change highlighting. Pair with onShowChangesChange. */
  showChanges?: boolean;
  /** Highlights words that differ from the original draft. */
  defaultShowChanges?: boolean;
  /** Runs when the Changes switch flips. */
  onShowChangesChange?: (show: boolean) => void;
  /** Tours presets while the card is visible until the first interaction. Defaults to true for the sample. */
  autoPlay?: boolean;
  className?: string;
}

interface ToneParagraph {
  segments: string[];
  lines?: boolean;
}

type ToneDocument = ToneParagraph[];
type AddedWords = boolean[][][];
type TonePhase = "idle" | "rewriting" | "done" | "error";

const defaultSettings: ToneSettings = { formality: 1, detail: 1, voice: "neutral" };
const defaultRecipient: ToneRecipient = {
  name: "Sofia Ramirez",
  subject: "Re: Duplicate charge",
};
const defaultPresets: TonePreset[] = [
  {
    id: "friendly",
    label: "Friendly",
    icon: <Smile size={14} strokeWidth={1.75} />,
    settings: { formality: 0, detail: 1 },
  },
  {
    id: "confident",
    label: "Confident",
    icon: <Zap size={14} strokeWidth={1.75} />,
    settings: { formality: 1, detail: 0 },
  },
  {
    id: "empathetic",
    label: "Empathetic",
    icon: <HeartHandshake size={14} strokeWidth={1.75} />,
    settings: { formality: 1, detail: 2 },
  },
];

const formalityLabels = ["Casual", "Neutral", "Formal"] as const;
const detailLabels = ["Concise", "Balanced", "Detailed"] as const;
const sampleOpeners = ["Hi Sofia,", "Hello Sofia,", "Dear Ms. Ramirez,"];
const sampleBodies: Record<ToneVoice, [string, string, string]> = {
  neutral: [
    "Thanks for flagging the double charge on your October invoice.",
    "Thank you for reporting the duplicate charge on your October invoice.",
    "Thank you for bringing the duplicate charge on invoice INV-20481 to our attention.",
  ],
  friendly: [
    "Thanks so much for the heads up about the double charge, and sorry for the hassle!",
    "Thanks for letting us know about the double charge, and sorry for the hassle.",
    "Thank you kindly for letting us know about the duplicate charge on invoice INV-20481.",
  ],
  confident: [
    "Good catch on the double charge. It's already sorted.",
    "You were right about the duplicate charge, and it is already resolved.",
    "We have confirmed the duplicate charge on invoice INV-20481 and resolved it in full.",
  ],
  empathetic: [
    "I'm really sorry you got charged twice. That's stressful, especially at month end.",
    "I'm sorry you were charged twice. I know how disruptive that is at month end.",
    "Please accept our apologies for the duplicate charge. We understand how disruptive this is at month end.",
  ],
};
const sampleRefunds = [
  "We've refunded the extra $1,240",
  "We have refunded the extra $1,240.00",
  "A full refund of $1,240.00 has been issued to your card ending 4417",
];
const sampleTimings = [
  ", so it should land on your card in 5 to 10 business days",
  ", and it should reach your card within 5 to 10 business days",
  " and should appear on your statement within 5 to 10 business days",
];
const sampleContext = [
  "A payment retry fired twice after a timeout, and we've added a check so it can't happen again.",
  "A payment retry ran twice after a timeout, and we have added a safeguard so it cannot happen again.",
  "The cause was a payment retry that ran twice following a timeout; we have since added a safeguard to prevent any recurrence.",
];
const sampleClosings: Record<ToneVoice, [string, string, string]> = {
  neutral: [
    "Let me know if anything else looks off.",
    "Let me know if anything else looks wrong.",
    "Please let us know if you notice any further discrepancies.",
  ],
  friendly: [
    "Shout if anything else looks off, happy to help!",
    "Just reply here if anything else looks off. Happy to help.",
    "Please do reply if anything else looks amiss; we are always happy to help.",
  ],
  confident: [
    "You're all set.",
    "No action is needed on your side.",
    "No further action is required on your part.",
  ],
  empathetic: [
    "If it caused any trouble on your end, tell me and I'll make it right.",
    "If this caused any trouble on your end, reply here and I will make it right.",
    "Should this have caused any difficulty on your side, please reply and we will make it right.",
  ],
};
const sampleSignoffs = ["Cheers,", "Best,", "Kind regards,"];
const sampleSignatures = ["Jordan", "Jordan", "Jordan Reyes, Billing support"];

function normalizeSettings(value: ToneSettings): ToneSettings {
  const level = (input: number): ToneLevel =>
    Math.min(2, Math.max(0, Math.round(input))) as ToneLevel;
  const voice: ToneVoice =
    value.voice === "friendly" ||
    value.voice === "confident" ||
    value.voice === "empathetic"
      ? value.voice
      : "neutral";
  return {
    formality: level(value.formality),
    detail: level(value.detail),
    voice,
  };
}

function sameSettings(left: ToneSettings, right: ToneSettings) {
  return (
    left.formality === right.formality &&
    left.detail === right.detail &&
    left.voice === right.voice
  );
}

function splitWords(text: string) {
  return text.split(/\s+/).filter(Boolean);
}

function normalizeWord(word: string) {
  return word.toLocaleLowerCase().replace(/[^\p{L}\p{N}$]/gu, "");
}

function buildSampleDocument(settings: ToneSettings): ToneDocument {
  const { formality, detail, voice } = settings;
  return [
    { segments: [sampleOpeners[formality] ?? sampleOpeners[1] ?? ""] },
    {
      segments: [
        sampleBodies[voice][formality],
        `${sampleRefunds[formality]}${detail > 0 ? sampleTimings[formality] : ""}.`,
        detail > 1 ? sampleContext[formality] ?? "" : "",
      ].filter(Boolean),
    },
    { segments: [sampleClosings[voice][formality]] },
    {
      segments: [sampleSignoffs[formality] ?? "", sampleSignatures[formality] ?? ""],
      lines: true,
    },
  ];
}

function parseDocument(text: string): ToneDocument {
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => {
      if (paragraph.includes("\n")) {
        return {
          segments: paragraph
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
          lines: true,
        };
      }
      return {
        segments: (paragraph.match(/[^.!?]+(?:[.!?]+["')\]]*|$)/g) ?? [paragraph])
          .map((sentence) => sentence.trim())
          .filter(Boolean),
      };
    });
}

function documentText(document: ToneDocument) {
  return document
    .map((paragraph) =>
      paragraph.segments
        .filter(Boolean)
        .join(paragraph.lines ? "\n" : " "),
    )
    .filter(Boolean)
    .join("\n\n");
}

function wordCount(document: ToneDocument) {
  return document.reduce(
    (total, paragraph) =>
      total +
      paragraph.segments.reduce(
        (sum, segment) => sum + splitWords(segment).length,
        0,
      ),
    0,
  );
}

function longestSampleDocument(formality: ToneLevel, detail: ToneLevel) {
  const voices: ToneVoice[] = ["neutral", "friendly", "confident", "empathetic"];
  return voices
    .map((voice) => buildSampleDocument({ formality, detail, voice }))
    .reduce((longest, document) =>
      documentText(document).length > documentText(longest).length
        ? document
        : longest,
    );
}

function simulateText(text: string, settings: ToneSettings) {
  let next = text;
  if (settings.formality === 0) {
    next = next.replace("Hello Sofia,", "Hi Sofia,");
  } else if (settings.formality === 2) {
    next = next.replace("Hello Sofia,", "Dear Sofia,");
  }

  if (settings.voice === "friendly") {
    next = next
      .replace("Thank you for reporting", "Thanks so much for flagging")
      .replace(
        "Let me know if anything else looks wrong.",
        "If anything else feels off, just reply and I’ll take a look.",
      );
  } else if (settings.voice === "confident") {
    next = next
      .replace("We have refunded", "I have refunded")
      .replace("it should reach your card", "it will reach your card")
      .replace(
        "Let me know if anything else looks wrong.",
        "Reply if you spot anything else, and I’ll handle it.",
      );
  } else if (settings.voice === "empathetic") {
    next = next
      .replace("Thank you for reporting", "I’m sorry you had to flag")
      .replace(
        "Let me know if anything else looks wrong.",
        "I know duplicate charges are frustrating. If anything else feels wrong, please tell me and I’ll stay with it until it’s resolved.",
      );
  }

  if (settings.detail === 0) {
    next = next
      .replace(
        /, and it should reach your card within 5 to 10 business days\./g,
        ".",
      )
      .replace(/\n\nBest,\nJordan/g, "\n\nJordan");
  } else if (settings.detail === 2) {
    next = next.replace(
      "Best,\nJordan",
      "I’ve also noted the refund reference on your account so the next review has the full context.\n\nBest,\nJordan",
    );
  }
  return next;
}

function addedWordFlags(source: ToneDocument, target: ToneDocument): AddedWords {
  const sourceWords = source
    .flatMap((paragraph) => paragraph.segments.flatMap(splitWords))
    .map(normalizeWord);
  const targetWords = target.map((paragraph) =>
    paragraph.segments.map((segment) => splitWords(segment)),
  );
  const flatTarget = targetWords
    .flatMap((paragraph) => paragraph.flat())
    .map(normalizeWord);
  const sourceLength = sourceWords.length + 1;
  const targetLength = flatTarget.length + 1;
  const table = new Uint16Array(sourceLength * targetLength);

  for (let sourceIndex = sourceWords.length - 1; sourceIndex >= 0; sourceIndex -= 1) {
    for (let targetIndex = flatTarget.length - 1; targetIndex >= 0; targetIndex -= 1) {
      table[sourceIndex * targetLength + targetIndex] =
        sourceWords[sourceIndex] === flatTarget[targetIndex]
          ? (table[(sourceIndex + 1) * targetLength + targetIndex + 1] ?? 0) + 1
          : Math.max(
              table[(sourceIndex + 1) * targetLength + targetIndex] ?? 0,
              table[sourceIndex * targetLength + targetIndex + 1] ?? 0,
            );
    }
  }

  const flags = Array.from({ length: flatTarget.length }, () => true);
  let sourceIndex = 0;
  let targetIndex = 0;
  while (sourceIndex < sourceWords.length && targetIndex < flatTarget.length) {
    if (sourceWords[sourceIndex] === flatTarget[targetIndex]) {
      flags[targetIndex] = false;
      sourceIndex += 1;
      targetIndex += 1;
    } else if (
      (table[(sourceIndex + 1) * targetLength + targetIndex] ?? 0) >=
      (table[sourceIndex * targetLength + targetIndex + 1] ?? 0)
    ) {
      sourceIndex += 1;
    } else {
      targetIndex += 1;
    }
  }

  let wordIndex = 0;
  return targetWords.map((paragraph) =>
    paragraph.map((segment) =>
      segment.map(() => {
        const added = flags[wordIndex] ?? false;
        wordIndex += 1;
        return added;
      }),
    ),
  );
}

function rewriteInstructions(settings: ToneSettings) {
  const formality = [
    "casual and conversational",
    "neutral and plain",
    "formal and polished",
  ][settings.formality];
  const detail = [
    "as short as possible",
    "about the same length",
    "more detailed, adding useful context",
  ][settings.detail];
  const voice =
    settings.voice === "neutral" ? "" : ` Use a ${settings.voice} voice.`;
  return `Rewrite this message. Make it ${formality}, ${detail}.${voice} Keep every fact, number and name. Return plain text with the same paragraph breaks.`;
}

function statusMeta(settings: ToneSettings) {
  const voice =
    settings.voice === "neutral" ? "neutral voice" : `${settings.voice} voice`;
  return `${voice}, ${formalityLabels[settings.formality].toLowerCase()}, ${detailLabels[
    settings.detail
  ].toLowerCase()}`;
}

function wordRuns(text: string, added: boolean[]) {
  const runs: { text: string; added: boolean }[] = [];
  splitWords(text).forEach((word, index) => {
    const isAdded = added[index] ?? false;
    const previous = runs[runs.length - 1];
    if (index === 0) {
      runs.push({ text: word, added: isAdded });
      return;
    }
    if (previous && previous.added === isAdded) {
      previous.text += ` ${word}`;
    } else {
      runs.push({ text: " ", added: false });
      runs.push({ text: word, added: isAdded });
    }
  });
  return runs;
}

function AnimatedSegment({
  text,
  added,
  lead,
  block,
  reduced,
}: {
  text: string;
  added: boolean[];
  lead: boolean;
  block: boolean;
  reduced: boolean;
}) {
  const addedKey = added.map((value) => (value ? "1" : "0")).join("");
  const targetKey = `${text}\u0000${addedKey}`;
  const shownKey = React.useRef(targetKey);
  const [shownText, setShownText] = React.useState(text);
  const [shownAdded, setShownAdded] = React.useState(added);
  const [swapping, setSwapping] = React.useState(false);

  React.useEffect(() => {
    if (shownKey.current === targetKey) return;
    if (reduced) {
      shownKey.current = targetKey;
      setShownText(text);
      setShownAdded(added);
      setSwapping(false);
      return;
    }
    setSwapping(true);
    const timer = window.setTimeout(() => {
      shownKey.current = targetKey;
      setShownText(text);
      setShownAdded(added);
      setSwapping(false);
    }, motionTokens.duration.instant * 1000);
    return () => window.clearTimeout(timer);
  }, [added, reduced, targetKey, text]);

  return (
    <span
      className={cx(styles.segment, block && styles.line)}
      data-swapping={swapping || undefined}
    >
      {lead && shownText ? " " : null}
      {wordRuns(shownText, shownAdded).map((run, index) =>
        run.added ? (
          <mark className={styles.ins} key={`${run.text}-${index}`}>
            {run.text}
          </mark>
        ) : (
          <React.Fragment key={`${run.text}-${index}`}>{run.text}</React.Fragment>
        ),
      )}
    </span>
  );
}

function DocumentBody({
  document,
  flags,
  reduced,
  animateSegments,
}: {
  document: ToneDocument;
  flags?: AddedWords;
  reduced: boolean;
  animateSegments: boolean;
}) {
  return (
    <>
      {document.map((paragraph, paragraphIndex) => (
        <p className={styles.paragraph} key={paragraphIndex}>
          {paragraph.segments.map((segment, segmentIndex) =>
            animateSegments ? (
              <AnimatedSegment
                key={segmentIndex}
                text={segment}
                added={flags?.[paragraphIndex]?.[segmentIndex] ?? []}
                lead={!paragraph.lines && segmentIndex > 0}
                block={paragraph.lines ?? false}
                reduced={reduced}
              />
            ) : (
              <span
                className={paragraph.lines ? styles.line : undefined}
                key={segmentIndex}
              >
                {!paragraph.lines && segmentIndex > 0 && segment ? " " : null}
                {segment}
              </span>
            ),
          )}
        </p>
      ))}
    </>
  );
}

function useMeasuredHeight(reduced: boolean) {
  const outer = React.useRef<HTMLDivElement>(null);
  const inner = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const outerNode = outer.current;
    const innerNode = inner.current;
    if (!outerNode || !innerNode || typeof ResizeObserver === "undefined") {
      return;
    }
    let controls: ReturnType<typeof animate> | undefined;
    let previousHeight = innerNode.offsetHeight;
    let previousWidth = innerNode.offsetWidth;
    const reset = () => {
      outerNode.style.height = "";
      outerNode.style.overflow = "";
      controls = undefined;
    };
    const observer = new ResizeObserver(() => {
      const nextHeight = innerNode.offsetHeight;
      const nextWidth = innerNode.offsetWidth;
      const widthChanged = nextWidth !== previousWidth;
      previousWidth = nextWidth;
      if (nextHeight === previousHeight) return;
      const from = controls
        ? outerNode.getBoundingClientRect().height
        : previousHeight;
      previousHeight = nextHeight;
      controls?.stop();
      if (reduced || widthChanged) {
        reset();
        return;
      }
      outerNode.style.overflow = "hidden";
      controls = animate(
        outerNode,
        { height: [from, nextHeight] },
        {
          ...motionTokens.spring.smooth,
          onComplete: reset,
        },
      );
    });
    observer.observe(innerNode);
    return () => {
      observer.disconnect();
      controls?.stop();
    };
  }, [reduced]);

  return { outer, inner };
}

function FadeItem({
  itemKey,
  className,
  reduced,
  children,
}: {
  itemKey: string;
  className?: string;
  reduced: boolean;
  children: React.ReactNode;
}) {
  return (
    <span className={cx(styles.fadeStack, className)}>
      <AnimatePresence initial={false}>
        <motion.span
          key={itemKey}
          className={styles.fadeItem}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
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

export const ToneTuner = React.forwardRef<HTMLDivElement, ToneTunerProps>(
  function ToneTuner(
    {
      text: textProp,
      rewrite,
      value: valueProp,
      defaultValue = defaultSettings,
      onValueChange,
      onRewrite,
      onCopy,
      recipient = defaultRecipient,
      model = "Claude Sonnet 5.5",
      presets = defaultPresets,
      debounceMs = 220,
      showChanges: showChangesProp,
      defaultShowChanges = true,
      onShowChangesChange,
      autoPlay,
      className,
      onPointerDownCapture,
      onFocusCapture,
      "aria-labelledby": ariaLabelledBy,
      ...props
    },
    forwardedRef,
  ) {
    const reduced = useReducedMotion() ?? false;
    const custom = rewrite !== undefined || textProp !== undefined;
    const initialSettings = normalizeSettings(valueProp ?? defaultValue);
    const [internalValue, setInternalValue] = React.useState(initialSettings);
    const [retry, setRetry] = React.useState(0);
    const rootNode = React.useRef<HTMLDivElement>(null);
    const titleId = React.useId();
    const settings = normalizeSettings(valueProp ?? internalValue);
    const settingsKey = `${settings.formality}:${settings.detail}:${settings.voice}`;
    const originalDocument = React.useMemo(
      () =>
        custom
          ? parseDocument(textProp ?? "")
          : buildSampleDocument(defaultSettings),
      [custom, textProp],
    );
    const [displayDocument, setDisplayDocument] = React.useState<ToneDocument>(
      () => (custom ? originalDocument : buildSampleDocument(initialSettings)),
    );
    const [displaySettings, setDisplaySettings] =
      React.useState<ToneSettings>(initialSettings);
    const [phase, setPhase] = React.useState<TonePhase>(() =>
      custom || sameSettings(initialSettings, defaultSettings) ? "idle" : "done",
    );
    const [error, setError] = React.useState("");
    const [showChangesInternal, setShowChangesInternal] =
      React.useState(defaultShowChanges);
    const showChanges = showChangesProp ?? showChangesInternal;
    const empty = custom && originalDocument.length === 0;
    const latest = React.useRef({
      rewrite,
      onRewrite,
      originalDocument,
      settings,
      custom,
    });
    latest.current = {
      rewrite,
      onRewrite,
      originalDocument,
      settings,
      custom,
    };
    const handledRequest = React.useRef({ key: settingsKey, retry: 0 });
    React.useEffect(() => {
      const handled = handledRequest.current;
      if (handled.key === settingsKey && handled.retry === retry) return;
      handledRequest.current = { key: settingsKey, retry };
      if (empty) return;
      setPhase("rewriting");
      setError("");
      const controller = new AbortController();
      const timer = window.setTimeout(async () => {
        const request = latest.current;
        try {
          let nextDocument: ToneDocument;
          if (request.rewrite) {
            const source = documentText(request.originalDocument);
            const result = await request.rewrite(
              {
                ...request.settings,
                text: source,
                instructions: rewriteInstructions(request.settings),
              },
              controller.signal,
            );
            nextDocument = parseDocument(result);
          } else if (request.custom) {
            nextDocument = parseDocument(
              simulateText(documentText(request.originalDocument), request.settings),
            );
          } else {
            await new Promise<void>((resolve, reject) => {
              const simulation = window.setTimeout(resolve, 340);
              controller.signal.addEventListener(
                "abort",
                () => {
                  window.clearTimeout(simulation);
                  reject(new DOMException("Aborted", "AbortError"));
                },
                { once: true },
              );
            });
            nextDocument = buildSampleDocument(request.settings);
          }
          if (controller.signal.aborted) return;
          const rewritten = documentText(nextDocument);
          setDisplayDocument(nextDocument);
          setDisplaySettings(request.settings);
          setPhase(
            rewritten === documentText(request.originalDocument) &&
              sameSettings(request.settings, defaultSettings)
              ? "idle"
              : "done",
          );
          request.onRewrite?.(rewritten, request.settings);
        } catch (reason) {
          if (controller.signal.aborted) return;
          setError(
            reason instanceof Error && reason.message
              ? reason.message
              : "The model did not respond.",
          );
          setPhase("error");
        }
      }, Math.max(0, debounceMs));
      return () => {
        window.clearTimeout(timer);
        controller.abort();
      };
    }, [debounceMs, empty, retry, settingsKey]);

    const flags = React.useMemo(
      () => addedWordFlags(originalDocument, displayDocument),
      [displayDocument, originalDocument],
    );
    const changedWords = flags.flat(2).filter(Boolean).length;
    const displayedText = documentText(displayDocument);
    const displayedWords = wordCount(displayDocument);
    const sizerDocument = React.useMemo(() => {
      if (!custom) {
        return longestSampleDocument(settings.formality, settings.detail);
      }
      return documentText(displayDocument).length >
        documentText(originalDocument).length
        ? displayDocument
        : originalDocument;
    }, [custom, displayDocument, originalDocument, settings.detail, settings.formality]);
    const { outer: heightOuter, inner: heightInner } = useMeasuredHeight(reduced);

    const [tourStopped, setTourStopped] = React.useState(false);
    const [inView, setInView] = React.useState(false);
    const tourIndex = React.useRef(0);
    const tourEnabled = autoPlay ?? (!custom);
    const tourActive = tourEnabled && !tourStopped && !reduced;
    const tourSettings = React.useMemo(() => {
      const presetSteps = presets.map((preset) => ({
        ...(preset.settings ?? defaultSettings),
        voice: preset.id,
      }));
      return [
        ...presetSteps,
        { formality: 2 as const, detail: 2 as const, voice: "empathetic" as const },
        defaultSettings,
      ];
    }, [presets]);
    const updateRef = React.useRef<(value: ToneSettings) => void>(() => undefined);

    function applySettings(next: ToneSettings) {
      const normalized = normalizeSettings(next);
      if (valueProp === undefined) setInternalValue(normalized);
      onValueChange?.(normalized);
    }

    function changeSettings(next: ToneSettings) {
      setTourStopped(true);
      applySettings(next);
    }

    updateRef.current = applySettings;

    React.useEffect(() => {
      if (!tourEnabled || !rootNode.current || typeof IntersectionObserver === "undefined") {
        return;
      }
      const observer = new IntersectionObserver(
        ([entry]) => setInView(entry?.isIntersecting ?? false),
        { threshold: 0.4 },
      );
      observer.observe(rootNode.current);
      return () => observer.disconnect();
    }, [tourEnabled]);

    React.useEffect(() => {
      if (!tourActive || !inView || empty) return;
      let timer = 0;
      const tick = () => {
        const next =
          tourSettings[tourIndex.current % tourSettings.length] ?? defaultSettings;
        updateRef.current(next);
        tourIndex.current += 1;
        timer = window.setTimeout(tick, 2600);
      };
      timer = window.setTimeout(tick, tourIndex.current === 0 ? 1400 : 2600);
      return () => window.clearTimeout(timer);
    }, [empty, inView, tourActive, tourSettings]);

    function selectPreset(preset: TonePreset) {
      if (settings.voice === preset.id) {
        changeSettings({ ...settings, voice: "neutral" });
        return;
      }
      changeSettings({
        ...(preset.settings ?? {
          formality: settings.formality,
          detail: settings.detail,
        }),
        voice: preset.id,
      });
    }

    function setLevel(axis: "formality" | "detail", next: number) {
      changeSettings({
        ...settings,
        [axis]: Math.min(2, Math.max(0, Math.round(next))) as ToneLevel,
      });
    }

    function toggleChanges() {
      const next = !showChanges;
      if (showChangesProp === undefined) setShowChangesInternal(next);
      onShowChangesChange?.(next);
    }

    const setRefs = React.useCallback(
      (node: HTMLDivElement | null) => {
        rootNode.current = node;
        if (typeof forwardedRef === "function") {
          forwardedRef(node);
        } else if (forwardedRef) {
          forwardedRef.current = node;
        }
      },
      [forwardedRef],
    );

    const pending = phase === "rewriting";
    const controlsDisabled = pending || empty;
    const meta = statusMeta(displaySettings);
    const status =
      phase === "rewriting"
        ? {
            icon: "rewriting" as const,
            label: `Rewriting with ${model}`,
            meta: "",
            glyph: <Sparkles size={14} strokeWidth={1.8} />,
          }
        : phase === "error"
          ? {
              icon: "error" as const,
              label: "Couldn't rewrite",
              meta: "",
              glyph: <AlertCircle size={14} strokeWidth={1.8} />,
            }
          : phase === "done"
            ? {
                icon: "done" as const,
                label: "Rewritten",
                meta,
                glyph: <Check size={14} strokeWidth={2} />,
              }
            : {
                icon: "idle" as const,
                label: empty ? "No draft yet" : "Original draft",
                meta: "",
                glyph: <PenLine size={14} strokeWidth={1.8} />,
              };
    const announcement =
      phase === "done"
        ? `Rewritten: ${meta}.${rewrite ? "" : " Simulated, nothing was sent."}`
        : phase === "error"
          ? `Couldn't rewrite. ${error}`
          : phase === "rewriting"
            ? `Rewriting with ${model}.`
            : empty
              ? "No draft yet."
              : "Showing the original draft.";

    return (
      <div
        {...props}
        ref={setRefs}
        className={cx(styles.root, className)}
        role="region"
        aria-labelledby={ariaLabelledBy ?? titleId}
        aria-busy={pending || undefined}
        data-changes={showChanges || undefined}
        data-phase={phase}
        onPointerDownCapture={(event) => {
          setTourStopped(true);
          onPointerDownCapture?.(event);
        }}
        onFocusCapture={(event) => {
          setTourStopped(true);
          onFocusCapture?.(event);
        }}
      >
        <div className={styles.head}>
          <span className={styles.avatar} aria-hidden="true">
            {recipient.avatar ? <img src={recipient.avatar} alt="" /> : <i />}
          </span>
          <span className={styles.who}>
            <strong className={styles.name} id={titleId}>
              {recipient.name}
            </strong>
            {recipient.subject ? (
              <span className={styles.subject}>{recipient.subject}</span>
            ) : null}
          </span>
          <span className={styles.counts} aria-hidden="true">
            <span
              className={styles.changed}
              data-on={showChanges && changedWords > 0 ? "" : undefined}
            >
              <i className={styles.swatch} />
              <span className={styles.num}>{changedWords}</span> changed
            </span>
            <span>
              <span className={styles.num}>{displayedWords}</span> words
            </span>
          </span>
        </div>

        <div className={styles.bodyClip} ref={heightOuter}>
          <div className={styles.body} ref={heightInner}>
            {empty ? (
              <p className={styles.empty}>Add a draft to tune its tone.</p>
            ) : (
              <div className={styles.stack}>
                <div className={styles.sizer} aria-hidden="true">
                  <DocumentBody
                    document={sizerDocument}
                    reduced={reduced}
                    animateSegments={false}
                  />
                </div>
                <div className={styles.text} role="group" aria-label="Message">
                  <DocumentBody
                    document={displayDocument}
                    flags={flags}
                    reduced={reduced}
                    animateSegments
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className={styles.controls}>
          <div className={styles.presets} role="group" aria-label="Voice">
            {presets.map((preset) => {
              const pressed = settings.voice === preset.id;
              return (
                <button
                  type="button"
                  className={styles.chip}
                  aria-pressed={pressed}
                  disabled={controlsDisabled}
                  key={preset.id}
                  onClick={() => selectPreset(preset)}
                >
                  {preset.icon ? (
                    <span className={styles.chipIcon} aria-hidden="true">
                      {preset.icon}
                    </span>
                  ) : null}
                  <span className={styles.chipLabel}>{preset.label}</span>
                </button>
              );
            })}
          </div>
          <div className={styles.sliders}>
            <Slider
              label="Formality"
              value={settings.formality}
              min={0}
              max={2}
              step={1}
              showValue={false}
              disabled={controlsDisabled}
              marks={formalityLabels.map((label, value) => ({ value, label }))}
              format={(value) => formalityLabels[value] ?? ""}
              onValueChange={(next) => setLevel("formality", next)}
            />
            <Slider
              label="Detail"
              value={settings.detail}
              min={0}
              max={2}
              step={1}
              showValue={false}
              disabled={controlsDisabled}
              marks={detailLabels.map((label, value) => ({ value, label }))}
              format={(value) => detailLabels[value] ?? ""}
              onValueChange={(next) => setLevel("detail", next)}
            />
          </div>
        </div>

        <div className={styles.foot}>
          <div className={styles.status} data-icon={status.icon}>
            <FadeItem
              itemKey={status.icon}
              className={styles.statusIcon}
              reduced={reduced}
            >
              {status.glyph}
            </FadeItem>
            <FadeItem
              itemKey={`${status.label}${status.meta}`}
              className={styles.statusText}
              reduced={reduced}
            >
              <span className={styles.statusLabel}>
                {status.label}
                {status.meta ? (
                  <span className={styles.statusMeta}>{status.meta}</span>
                ) : null}
              </span>
            </FadeItem>
            {phase === "error" ? (
              <button
                type="button"
                className={styles.retry}
                onClick={() => setRetry((count) => count + 1)}
              >
                <RefreshCw size={13} strokeWidth={1.8} aria-hidden="true" />
                Retry
              </button>
            ) : null}
          </div>
          <div className={styles.actions}>
            <Switch
              label="Changes"
              aria-label="Highlight changes"
              checked={showChanges}
              disabled={controlsDisabled}
              className={styles.switch}
              onCheckedChange={toggleChanges}
            />
            <CopyButton
              value={displayedText}
              label="Copy"
              disabled={controlsDisabled}
              className={styles.copy}
              onCopied={() => onCopy?.(displayedText)}
            />
          </div>
        </div>
        <span className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </span>
      </div>
    );
  },
);

export default ToneTuner;
