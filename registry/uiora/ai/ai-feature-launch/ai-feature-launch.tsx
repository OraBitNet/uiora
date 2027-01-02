"use client";

import { useReducedMotion } from "motion/react";
import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  Asterisk,
  CalendarDays,
  Check,
  CircleAlert,
  CircleDot,
  CircleHelp,
  FileSearch,
  FileText,
  Hash,
  Link2,
  List,
  Lock,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Undo2,
  UserRound,
  WandSparkles,
} from "lucide-react";
import { Button } from "../../button/button";
import { isAbortError, useInView } from "../../lib/ai-stream";
import { Switch } from "../../switch/switch";
import { TextShimmer } from "../../text-shimmer/text-shimmer";
import styles from "./ai-feature-launch.module.css";

export interface LaunchStep {
  id: string;
  title: string;
  description: string;
  benefits: { icon: React.ComponentType<{ size?: number }>; label: string }[];
  demo?: ReactNode | ((time: number) => ReactNode);
  posterTime?: number;
}

export interface FeatureLaunchLabels {
  enable: string;
  tryIt: string;
  learnMore: string;
  adminOnly: string;
  simulated: string;
}

export interface AiFeatureLaunchProps
  extends Omit<HTMLAttributes<HTMLElement>, "onChange"> {
  steps?: LaunchStep[];
  step?: number;
  defaultStep?: number;
  onStepChange?: (index: number) => void;
  autoPlay?: boolean;
  stepDuration?: number;
  workspaceName?: string;
  memberCount?: number;
  canManage?: boolean;
  enabled?: boolean;
  defaultEnabled?: boolean;
  onEnabledChange?: (
    enabled: boolean,
    signal: AbortSignal,
  ) => Promise<void> | void;
  onTry?: (signal: AbortSignal) => Promise<void> | void;
  onLearnMore?: () => void;
  modelName?: string;
  modelMark?: ReactNode;
  enableLabel?: string;
  tryLabel?: string;
  learnMoreLabel?: string;
  labels?: Partial<FeatureLaunchLabels>;
}

function ModelMark({ className }: { className?: string }) {
  return (
    <Asterisk
      aria-hidden="true"
      className={className}
      size={14}
      strokeWidth={1.8}
    />
  );
}

function normalizedProgress(time: number, duration: number) {
  const safeDuration = Math.max(duration, 1);
  return (((time % safeDuration) + safeDuration) % safeDuration) / safeDuration;
}

function StreamingText({
  complete = false,
  elapsed,
  text,
}: {
  complete?: boolean;
  elapsed: number;
  text: string;
}) {
  const groups = text.match(/\S+\s*/g) ?? [];
  const visible = complete
    ? groups.length
    : Math.max(0, Math.min(groups.length, Math.floor(Math.max(elapsed, 0) / 40)));

  return (
    <span className={styles.streamText}>
      {groups.slice(0, visible).map((group, index) => (
        <span
          key={`${index}-${group}`}
          className={styles.streamChunk}
          data-instant={complete || undefined}
        >
          {group}
        </span>
      ))}
    </span>
  );
}

const roughDraft =
  "hey all, pricing page is basically done i think but we still need someone to double check the numbers before friday";
const polishedDraft =
  "The pricing page is nearly done. Could someone double-check the numbers before Friday's launch?";

function MiniRewrite({ time, duration }: { time: number; duration: number }) {
  const reduced = useReducedMotion() ?? false;
  const progress = normalizedProgress(time, duration);
  const atLoopStart = progress < 0.18;
  const result = atLoopStart || progress >= 0.6;
  const rewriting = progress >= 0.44 && progress < 0.6;
  const selected = result || progress >= 0.42;
  const roughElapsed = progress >= 0.18 ? (progress - 0.18) * duration : 0;
  const resultElapsed = progress >= 0.6 ? (progress - 0.6) * duration : 0;

  return (
    <div className={styles.panel}>
      <div className={styles.panelHeader}>
        <span className={styles.panelTitleGroup}>
          <FileText aria-hidden="true" className={styles.panelIcon} size={14} />
          <span className={styles.panelTitle}>Q4 launch notes</span>
        </span>
        <span className={styles.panelMeta}>Edited just now</span>
      </div>
      <div className={styles.miniBody}>
        <div className={styles.rewriteText}>
          {result ? (
            <span className={styles.selection}>
              <StreamingText
                complete={reduced || atLoopStart}
                elapsed={resultElapsed}
                text={polishedDraft}
              />
            </span>
          ) : (
            <span className={selected ? styles.selection : undefined}>
              <StreamingText
                complete={reduced}
                elapsed={roughElapsed}
                text={roughDraft}
              />
            </span>
          )}
        </div>

        {result ? (
          <div className={styles.toolbar}>
            <span className={styles.toolbarRow}>
              <span className={styles.toolbarAction} data-action="accept">
                <Check aria-hidden="true" size={14} />
                Accept
              </span>
              <span className={styles.toolbarAction}>Discard</span>
            </span>
          </div>
        ) : rewriting ? (
          <div className={styles.toolbar}>
            <span className={styles.toolbarShimmer}>
              <ModelMark className={styles.modelMark} />
              <TextShimmer active>Rewriting</TextShimmer>
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

const threadMessages = [
  {
    author: "Sofia",
    initials: "S",
    message: "Can we move launch to Tuesday? Pricing still needs a pass.",
  },
  {
    author: "Daniel",
    initials: "D",
    message: "Tuesday works. I'll update the changelog tonight.",
  },
  {
    author: "Chloe",
    initials: "C",
    message: "Are we doing 15% or 20% off annual plans?",
  },
];

function MiniSummary({ time, duration }: { time: number; duration: number }) {
  const reduced = useReducedMotion() ?? false;
  const progress = normalizedProgress(time, duration);
  const initial = progress < 0.1 || progress > 0.93;
  const summarizing = progress >= 0.1 && progress < 0.23;
  const result = progress >= 0.23 && progress <= 0.93;
  const summaryElapsed = result ? (progress - 0.23) * duration : 0;
  const summaryItems = [
    {
      icon: CalendarDays,
      label: "Launch moves to Tuesday, Nov 3",
    },
    {
      icon: UserRound,
      label: "Sofia owns the final pricing check",
    },
    {
      icon: CircleHelp,
      label: "Open: 15% or 20% off annual plans",
    },
  ];

  return (
    <div className={styles.panel}>
      <div className={styles.panelHeader}>
        <span className={styles.panelTitleGroup}>
          <Hash aria-hidden="true" className={styles.panelIcon} size={14} />
          <span className={styles.panelTitle}>launch-q4</span>
          <span className={styles.panelMeta}>42 replies</span>
        </span>
        <span className={styles.actionStack}>
          <span
            className={styles.miniAction}
            data-active={initial || undefined}
          >
            <Sparkles aria-hidden="true" size={14} />
            Summarize
          </span>
          <span
            className={styles.miniAction}
            data-active={summarizing || undefined}
            data-tone="busy"
          >
            <ModelMark className={styles.modelMark} />
            <TextShimmer active={summarizing}>Summarizing</TextShimmer>
          </span>
          <span
            className={styles.miniAction}
            data-active={result || undefined}
            data-tone="success"
          >
            <Check aria-hidden="true" size={14} />
            Summarized
          </span>
        </span>
      </div>

      <div className={styles.miniBody}>
        <div className={styles.summaryBody}>
          <div className={styles.conversationLayer} data-visible={!result || undefined}>
            <div className={styles.conversationList}>
              {threadMessages.map((message, index) => (
                <span key={message.author} className={styles.messageRow}>
                  <span className={styles.avatar} data-tone={index}>
                    {message.initials}
                  </span>
                  <span className={styles.messageAuthor}>{message.author}</span>
                  <span className={styles.messageText}>{message.message}</span>
                </span>
              ))}
            </div>
          </div>

          <div className={styles.resultLayer} data-visible={result || undefined}>
            <ul className={styles.resultList}>
              {summaryItems.map((item, index) => {
                const visible = reduced || summaryElapsed >= index * 120;
                const Icon = item.icon;
                return visible ? (
                  <li key={item.label}>
                    <Icon aria-hidden="true" size={14} />
                    <StreamingText
                      complete={reduced}
                      elapsed={summaryElapsed - index * 120}
                      text={item.label}
                    />
                  </li>
                ) : null;
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

const searchAnswer =
  "Annual plans get 20% off, agreed in Monday's pricing review. It ships with the new pricing page on Tuesday, Nov 3.";
const searchSources = [
  { icon: FileText, label: "Pricing review", tone: "accent" },
  { icon: CircleDot, label: "GRO-412", tone: "neutral" },
  { icon: Hash, label: "#launch-q4", tone: "muted" },
];

function MiniSearch({ time, duration }: { time: number; duration: number }) {
  const reduced = useReducedMotion() ?? false;
  const progress = normalizedProgress(time, duration);
  const initial = progress < 0.07 || progress > 0.94;
  const searching = progress >= 0.07 && progress < 0.2;
  const answering = progress >= 0.2 && !initial;
  const answerElapsed = answering ? (progress - 0.2) * duration : 0;
  const sourcesReady =
    answering && (reduced || answerElapsed >= 520);

  return (
    <div className={styles.panel}>
      <div className={`${styles.miniBody} ${styles.searchBody}`}>
        <span className={styles.queryBubble}>
          What did we decide on annual pricing?
        </span>

        <span className={styles.searchResponse}>
          <span
            className={styles.searchThinking}
            data-visible={searching || undefined}
          >
            <ModelMark className={styles.modelMark} />
            <TextShimmer active={searching}>Searching 3 sources</TextShimmer>
          </span>

          <span className={styles.searchAnswer} data-visible={answering || undefined}>
            <ModelMark className={styles.modelMark} />
            <span className={styles.searchAnswerCopy}>
              <span>
                <StreamingText
                  complete={reduced}
                  elapsed={answerElapsed}
                  text={searchAnswer}
                />
              </span>
              <span className={styles.sources}>
                {searchSources.map((source, index) => {
                  if (!sourcesReady || (!reduced && answerElapsed < 520 + index * 60)) {
                    return null;
                  }
                  const Icon = source.icon;
                  return (
                    <span
                      key={source.label}
                      className={styles.source}
                      data-tone={source.tone}
                    >
                      <Icon aria-hidden="true" size={14} />
                      {source.label}
                    </span>
                  );
                })}
              </span>
            </span>
          </span>
        </span>
      </div>
    </div>
  );
}

function createDefaultSteps(duration: number): LaunchStep[] {
  return [
    {
      id: "rewrite",
      title: "Rewrite anything in place",
      description: "Rewrite selected text in your team's voice.",
      benefits: [
        { icon: WandSparkles, label: "Fixes tone, clarity and grammar" },
        { icon: Link2, label: "Keeps your links and formatting" },
        { icon: Undo2, label: "Undo any change in one keystroke" },
      ],
      demo: (time) => <MiniRewrite duration={duration} time={time} />,
    },
    {
      id: "summarize",
      title: "Catch up on any thread",
      description: "See key decisions and open questions.",
      benefits: [
        { icon: MessageSquareText, label: "Turns 42 replies into three lines" },
        { icon: UserRound, label: "Finds decisions, owners and dates" },
        { icon: List, label: "Every point links to its message" },
      ],
      demo: (time) => <MiniSummary duration={duration} time={time} />,
    },
    {
      id: "ask",
      title: "Ask your whole workspace",
      description: "Search your docs, issues and chats together.",
      benefits: [
        { icon: FileSearch, label: "Answers cite the pages they used" },
        { icon: Lock, label: "Respects every page permission" },
        { icon: ShieldCheck, label: "Never used to train models" },
      ],
      demo: (time) => <MiniSearch duration={duration} time={time} />,
    },
  ];
}

function loopTime(
  active: boolean,
  reduced: boolean,
  duration: number,
  poster: number,
  initialTime: number,
  shouldAdvance: boolean,
  onLoop: () => void,
  setTime: (time: number) => void,
) {
  if (reduced) {
    setTime(poster);
    return;
  }
  if (!active) return;

  const safeDuration = Math.max(duration, 1);
  let frame = 0;
  let lastPaint = 0;
  let started = performance.now() - Math.min(initialTime, safeDuration - 1);

  const tick = (now: number) => {
    const elapsed = now - started;
    if (elapsed >= safeDuration) {
      started = now;
      setTime(0);
      if (shouldAdvance) onLoop();
    } else if (now - lastPaint >= 40) {
      lastPaint = now;
      setTime(elapsed);
    }
    frame = requestAnimationFrame(tick);
  };

  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

export const AiFeatureLaunch = forwardRef<HTMLElement, AiFeatureLaunchProps>(
  function AiFeatureLaunch(
    {
      steps,
      step,
      defaultStep = 0,
      onStepChange,
      autoPlay = true,
      stepDuration = 6400,
      workspaceName = "Northstar",
      memberCount = 48,
      canManage = true,
      enabled,
      defaultEnabled = false,
      onEnabledChange,
      onTry,
      onLearnMore,
      modelName = "UIora analysis",
      modelMark,
      enableLabel = "Enable for my workspace",
      tryLabel = "Try it now",
      learnMoreLabel = "Learn more",
      labels,
      className,
      onPointerEnter,
      onPointerLeave,
      ...props
    },
    forwardedRef,
  ) {
    const reduced = useReducedMotion() ?? false;
    const baseId = useId();
    const [rootRef, visible] = useInView<HTMLElement>();
    const defaultSteps = useMemo(
      () => createDefaultSteps(stepDuration),
      [stepDuration],
    );
    const tourSteps = steps ?? defaultSteps;
    const [internalStep, setInternalStep] = useState(defaultStep);
    const currentStep = Math.min(
      Math.max(step ?? internalStep, 0),
      Math.max(tourSteps.length - 1, 0),
    );
    const activeStep = tourSteps[currentStep] ?? tourSteps[0];
    const [time, setTime] = useState(0);
    const [hovered, setHovered] = useState(false);
    const [interacted, setInteracted] = useState(false);
    const [internalEnabled, setInternalEnabled] = useState(defaultEnabled);
    const [pendingValue, setPendingValue] = useState<boolean | null>(null);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState<"idle" | "on" | "off" | "error">("idle");
    const [trying, setTrying] = useState(false);
    const [announcement, setAnnouncement] = useState("");
    const saveController = useRef<AbortController | null>(null);
    const saveOrigin = useRef<boolean | null>(null);
    const tryController = useRef<AbortController | null>(null);
    const dotRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const previousStep = useRef(currentStep);
    const safeDuration = Math.max(stepDuration, 1);
    const checked = pendingValue ?? enabled ?? internalEnabled;
    const poster = activeStep?.posterTime ?? safeDuration * 0.6;
    const looping = visible && !hovered && !reduced;
    const shouldAdvance =
      looping && autoPlay && !interacted && tourSteps.length > 1;

    const copy: FeatureLaunchLabels = {
      enable: enableLabel,
      tryIt: tryLabel,
      learnMore: learnMoreLabel,
      adminOnly: "Only workspace admins can change this setting.",
      simulated: "Sample action. Nothing was changed.",
      ...labels,
    };

    useEffect(() => {
      if (enabled !== undefined) setInternalEnabled(enabled);
    }, [enabled]);

    useEffect(
      () => () => {
        saveController.current?.abort();
        tryController.current?.abort();
      },
      [],
    );

    useEffect(() => {
      if (previousStep.current === currentStep) return;
      previousStep.current = currentStep;
      setTime(0);
    }, [currentStep]);

    useEffect(() => {
      if (!activeStep) return;
      return loopTime(
        looping,
        reduced,
        safeDuration,
        poster,
        time,
        shouldAdvance,
        () => {
          const next = (currentStep + 1) % tourSteps.length;
          setInternalStep(next);
          onStepChange?.(next);
        },
        setTime,
      );
    }, [
      activeStep,
      currentStep,
      looping,
      onStepChange,
      poster,
      reduced,
      safeDuration,
      shouldAdvance,
      tourSteps.length,
    ]);

    function selectStep(index: number, focus = false) {
      const next = Math.min(Math.max(index, 0), tourSteps.length - 1);
      setInteracted(true);
      if (step === undefined) setInternalStep(next);
      onStepChange?.(next);
      setTime(0);
      if (focus) dotRefs.current[next]?.focus();
    }

    function onDotsKeyDown(event: KeyboardEvent<HTMLDivElement>) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        selectStep(
          currentStep - 1 < 0 ? tourSteps.length - 1 : currentStep - 1,
          true,
        );
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        selectStep((currentStep + 1) % tourSteps.length, true);
      } else if (event.key === "Home") {
        event.preventDefault();
        selectStep(0, true);
      } else if (event.key === "End") {
        event.preventDefault();
        selectStep(tourSteps.length - 1, true);
      }
    }

    async function toggle(enabledNext: boolean) {
      setInteracted(true);
      if (saving && saveController.current) {
        saveController.current.abort();
        saveController.current = null;
        setSaving(false);
        setPendingValue(null);
        setInternalEnabled(saveOrigin.current ?? !enabledNext);
        setSaved("idle");
        setAnnouncement("Save cancelled");
        saveOrigin.current = null;
        return;
      }

      const previous = checked;
      saveOrigin.current = previous;
      setInternalEnabled(enabledNext);
      setPendingValue(enabledNext);
      setSaving(true);
      setSaved("idle");
      setAnnouncement("Saving workspace setting");
      const controller = new AbortController();
      saveController.current = controller;

      try {
        if (onEnabledChange) {
          await onEnabledChange(enabledNext, controller.signal);
        } else {
          await new Promise<void>((resolve, reject) => {
            const timer = window.setTimeout(resolve, reduced ? 0 : 900);
            controller.signal.addEventListener(
              "abort",
              () => {
                window.clearTimeout(timer);
                reject(new DOMException("Aborted", "AbortError"));
              },
              { once: true },
            );
          });
        }
        if (controller.signal.aborted) return;
        setPendingValue(null);
        setSaved(enabledNext ? "on" : "off");
        setAnnouncement(
          onEnabledChange
            ? `${enabledNext ? "On" : "Off"} for ${memberCount} members in ${workspaceName}`
            : `${copy.simulated} ${enabledNext ? "On" : "Off"} for ${memberCount} members.`,
        );
      } catch (reason) {
        if (isAbortError(reason) || controller.signal.aborted) return;
        setPendingValue(null);
        setInternalEnabled(previous);
        setSaved("error");
        setAnnouncement("The workspace setting could not be saved.");
      } finally {
        if (saveController.current === controller) {
          saveController.current = null;
          saveOrigin.current = null;
          setSaving(false);
        }
      }
    }

    async function tryNow() {
      setInteracted(true);
      tryController.current?.abort();
      const controller = new AbortController();
      tryController.current = controller;
      setTrying(true);
      try {
        if (onTry) {
          await onTry(controller.signal);
        } else {
          await new Promise<void>((resolve) => {
            window.setTimeout(resolve, reduced ? 0 : 650);
          });
          setAnnouncement(copy.simulated);
        }
      } catch (reason) {
        if (!isAbortError(reason)) {
          setAnnouncement("The feature could not be opened.");
        }
      } finally {
        if (tryController.current === controller) {
          tryController.current = null;
          setTrying(false);
        }
      }
    }

    if (!activeStep) return null;

    const defaultNote = checked
      ? `On for all ${memberCount} members in ${workspaceName}.`
      : `Admins only. Turns on AI for all ${memberCount} members.`;
    const note = !canManage
      ? copy.adminOnly
      : saved === "error"
        ? "Could not save. Toggle again to retry."
        : saved === "on"
          ? `On for all ${memberCount} members in ${workspaceName}`
          : saved === "off"
            ? `Off for ${workspaceName}. You can still try it.`
            : defaultNote;

    return (
      <section
        {...props}
        ref={(node) => {
          rootRef.current = node;
          if (typeof forwardedRef === "function") forwardedRef(node);
          else if (forwardedRef) forwardedRef.current = node;
        }}
        className={[styles.root, className].filter(Boolean).join(" ")}
        aria-label={activeStep.title}
        onPointerEnter={(event) => {
          onPointerEnter?.(event);
          setHovered(true);
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          setHovered(false);
        }}
      >
        <div className={styles.stageFrame}>
          <div className={styles.stage} aria-hidden="true">
            {tourSteps.map((item, index) => {
              const demo = item.demo;
              return (
                <div
                  key={item.id}
                  className={styles.demoSlide}
                  data-active={index === currentStep || undefined}
                >
                  {typeof demo === "function"
                    ? demo(index === currentStep ? time : 0)
                    : demo}
                </div>
              );
            })}
          </div>

          <div
            className={styles.dots}
            role="group"
            aria-label="Feature tour"
            onKeyDown={onDotsKeyDown}
          >
            {tourSteps.map((item, index) => (
              <button
                key={item.id}
                ref={(node) => {
                  dotRefs.current[index] = node;
                }}
                type="button"
                aria-label={`Step ${index + 1} of ${tourSteps.length}: ${item.title}`}
                aria-current={index === currentStep ? "step" : undefined}
                tabIndex={index === currentStep ? 0 : -1}
                onClick={() => selectStep(index)}
              >
                {index === currentStep ? (
                  <span
                    aria-hidden="true"
                    className={styles.dotFill}
                    style={{
                      transform: `scaleX(${reduced ? 1 : Math.min(time / safeDuration, 1)})`,
                    }}
                  />
                ) : null}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.body}>
          <div className={styles.stepStack}>
            {tourSteps.map((item, index) => (
              <div
                key={item.id}
                className={styles.stepLayer}
                data-active={index === currentStep || undefined}
                aria-hidden={index !== currentStep}
                inert={index !== currentStep}
              >
                <h2>{item.title}</h2>
                <p>{item.description}</p>
                <ul className={styles.benefits}>
                  {item.benefits.slice(0, 3).map((benefit) => {
                    const Icon = benefit.icon;
                    return (
                      <li key={benefit.label}>
                        <span aria-hidden="true" className={styles.benefitIcon}>
                          <Icon size={16} />
                        </span>
                        {benefit.label}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          <div className={styles.setting}>
            <p id={`${baseId}-enable`} className={styles.settingLabel}>
              {copy.enable}
            </p>
            <Switch
              aria-describedby={`${baseId}-note`}
              aria-labelledby={`${baseId}-enable`}
              checked={checked}
              className={styles.settingSwitch}
              disabled={!canManage}
              onCheckedChange={(next) => void toggle(next)}
            />
            <div className={styles.noteArea}>
              <span
                id={`${baseId}-note`}
                className={styles.note}
                data-saving={saving || undefined}
                data-state={saved}
              >
                {saved === "on" && !saving ? (
                  <Check aria-hidden="true" size={13} />
                ) : null}
                {saved === "error" && !saving ? (
                  <CircleAlert aria-hidden="true" size={13} />
                ) : null}
                <span>
                  {saving ? (
                    <TextShimmer active>
                      {`Saving for ${memberCount} members`}
                    </TextShimmer>
                  ) : (
                    note
                  )}
                </span>
              </span>
            </div>
          </div>

          <div className={styles.footer}>
            <div className={styles.meta}>
              <span className={styles.metaItem}>
                {modelMark === undefined ? (
                  <ModelMark className={styles.modelMark} />
                ) : (
                  modelMark
                )}
                <span>{modelName}</span>
              </span>
            </div>

            <div className={styles.actions}>
              <Button
                className={styles.secondaryAction}
                variant="secondary"
                onClick={() => {
                  setInteracted(true);
                  if (onLearnMore) onLearnMore();
                  else setAnnouncement(copy.simulated);
                }}
              >
                {copy.learnMore}
              </Button>
              <Button
                className={styles.primaryAction}
                loading={trying}
                variant="primary"
                onClick={() => void tryNow()}
              >
                {copy.tryIt}
              </Button>
            </div>
          </div>
        </div>

        <span className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </span>
      </section>
    );
  },
);
