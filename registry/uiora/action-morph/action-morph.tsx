"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
} from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import type { AnimationPlaybackControls, Variants } from "motion/react";
import { ChevronDown, ChevronRight, CircleAlert, LoaderCircle } from "lucide-react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./action-morph.module.css";

/** A field rendered inside the inline composer. */
export interface ActionMorphField {
  name: string;
  label: string;
  type?: "text" | "textarea" | "select";
  placeholder?: string;
  options?: string[];
  required?: boolean;
}

/** One quick action. Actions without fields submit as soon as they are chosen. */
export interface ActionMorphAction {
  id: string;
  label: string;
  icon?: ReactNode;
  description?: string;
  /** Optional single-key hint shown at the end of the menu row. */
  shortcut?: string;
  fields?: ActionMorphField[];
}

/** The value handed to onSubmit. */
export interface ActionMorphSubmission {
  actionId: string;
  values: Record<string, string>;
}

export interface ActionMorphProps {
  /** The actions shown in the quick menu. */
  actions: ActionMorphAction[];
  /** Accessible name of the floating button and title of the menu. */
  label?: string;
  /** Runs when a form is submitted, or when a fieldless action is chosen. */
  onSubmit?: (submission: ActionMorphSubmission) => void | Promise<unknown>;
  /** Which bottom corner the surface grows from. */
  corner?: "end" | "start";
  /** How long the success check stays visible, in milliseconds. */
  resetAfter?: number;
  className?: string;
}

type View = "fab" | "menu" | "form" | "sending" | "done";
type Drafts = Record<string, Record<string, string>>;

const enterEase = [...motionTokens.ease.enter] as [number, number, number, number];
const exitEase = [...motionTokens.ease.exit] as [number, number, number, number];

/** A short, critically damped size change. Shrinking is slightly quicker because there is less distance to inspect. */
const shapeSpring = (growing: boolean) =>
  ({
    type: "spring" as const,
    stiffness: growing ? 420 : 500,
    damping: 46,
    mass: 1,
  });

const faceVariants: Variants = {
  hidden: { opacity: 0, filter: `blur(${motionTokens.blur.subtle}px)` },
  shown: {
    opacity: 1,
    filter: "blur(0px)",
    transition: { duration: motionTokens.duration.standard, ease: enterEase, delay: motionTokens.stagger.item },
  },
  gone: {
    opacity: 0,
    filter: `blur(${motionTokens.blur.subtle}px)`,
    transition: { duration: motionTokens.duration.instant, ease: exitEase },
  },
};

const reducedFace: Variants = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, transition: { duration: motionTokens.duration.instant } },
  gone: { opacity: 0, transition: { duration: motionTokens.duration.instant } },
};

function PlusMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 4v16M4 12h16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function CheckMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 12.5l4.5 4.5L19 7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function defaultValues(action: ActionMorphAction): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of action.fields ?? []) {
    values[field.name] = field.type === "select" ? (field.options?.[0] ?? "") : "";
  }
  return values;
}

export const ActionMorph = forwardRef<HTMLDivElement, ActionMorphProps>(
  function ActionMorph(
    {
      actions,
      label = "New",
      onSubmit,
      corner = "end",
      resetAfter = 1600,
      className,
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const uid = useId();
    const rootRef = useRef<HTMLDivElement>(null);
    useImperativeHandle(ref, () => rootRef.current as HTMLDivElement);

    const [view, setView] = useState<View>("fab");
    const [activeId, setActiveId] = useState<string | null>(null);
    const [drafts, setDrafts] = useState<Drafts>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [notice, setNotice] = useState("");
    const [announcement, setAnnouncement] = useState("");
    const [hovered, setHovered] = useState<number | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const active = activeId ? (actions.find((action) => action.id === activeId) ?? null) : null;
    const values = activeId ? (drafts[activeId] ?? (active ? defaultValues(active) : {})) : {};
    const faceKey =
      view === "form" ? `form-${activeId ?? "none"}` : view === "sending" ? "sending" : view;

    /* Shape ----------------------------------------------------------------- */
    const width = useMotionValue(56);
    const height = useMotionValue(56);
    const radius = useMotionValue(28);
    const measured = useRef({ w: 56, h: 56 });
    const faceRef = useRef<HTMLDivElement>(null);
    const running = useRef<AnimationPlaybackControls[]>([]);

    const measureFace = useCallback(() => {
      const node = faceRef.current;
      if (!node) return;
      const w = view === "fab" || view === "done" ? 56 : Math.ceil(node.offsetWidth);
      const h = view === "fab" || view === "done" ? 56 : Math.ceil(node.offsetHeight);
      if (w <= 0 || h <= 0) return;
      if (Math.abs(w - measured.current.w) < 1 && Math.abs(h - measured.current.h) < 1) return;
      const growing = w * h > measured.current.w * measured.current.h;
      measured.current = { w, h };
      running.current.forEach((control) => {
        control.stop();
      });
      running.current = [];
      if (reduced) {
        width.jump(w);
        height.jump(h);
        radius.jump(view === "fab" || view === "done" ? 28 : 24);
        return;
      }
      running.current = [
        animate(width, w, shapeSpring(growing)),
        animate(height, h, shapeSpring(growing)),
        animate(radius, view === "fab" || view === "done" ? 28 : 24, {
          duration: motionTokens.duration.standard,
          ease: enterEase,
        }),
      ];
    }, [height, radius, reduced, view, width]);

    useLayoutEffect(() => {
      measureFace();
      const node = faceRef.current;
      if (!node || typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(measureFace);
      observer.observe(node);
      return () => observer.disconnect();
    }, [measureFace]);

    useEffect(
      () => () => {
        running.current.forEach((control) => {
          control.stop();
        });
      },
      [],
    );

    /* Focus and lifecycle --------------------------------------------------- */
    const pendingFocus = useRef<"menu" | "trigger" | "back" | null>(null);
    const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(
      () => () => {
        if (resetTimer.current) clearTimeout(resetTimer.current);
      },
      [],
    );

    useLayoutEffect(() => {
      const request = pendingFocus.current;
      if (!request) return;
      pendingFocus.current = null;
      const frame = requestAnimationFrame(() => {
        if (request === "menu") {
          rootRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
        } else if (request === "back") {
          rootRef.current?.querySelector<HTMLElement>("[data-back]")?.focus();
        } else {
          rootRef.current?.querySelector<HTMLElement>("[data-trigger]")?.focus();
        }
      });
      return () => cancelAnimationFrame(frame);
    }, [view]);

    const close = useCallback((focusTrigger = true) => {
      setView("fab");
      setActiveId(null);
      setErrors({});
      setNotice("");
      setHovered(null);
      pendingFocus.current = focusTrigger ? "trigger" : null;
    }, []);

    const openMenu = () => {
      if (view !== "fab" && view !== "done") return;
      if (resetTimer.current) clearTimeout(resetTimer.current);
      setView("menu");
      setHovered(0);
      setAnnouncement(`${label} menu`);
      pendingFocus.current = "menu";
    };

    const choose = (action: ActionMorphAction) => {
      setActiveId(action.id);
      setErrors({});
      setNotice("");
      if (!action.fields?.length) {
        void submit(action, defaultValues(action));
        return;
      }
      setDrafts((currentDrafts) => ({
        ...currentDrafts,
        [action.id]: currentDrafts[action.id] ?? defaultValues(action),
      }));
      setView("form");
      pendingFocus.current = "back";
      setAnnouncement(`${action.label} form`);
    };

    const setValue = (name: string, value: string) => {
      if (!activeId) return;
      setDrafts((currentDrafts) => ({
        ...currentDrafts,
        [activeId]: { ...(currentDrafts[activeId] ?? {}), [name]: value },
      }));
      setErrors((currentErrors) => {
        if (!currentErrors[name]) return currentErrors;
        const nextErrors = { ...currentErrors };
        delete nextErrors[name];
        return nextErrors;
      });
    };

    async function submit(action: ActionMorphAction, submitted: Record<string, string>) {
      const missing: Record<string, string> = {};
      for (const field of action.fields ?? []) {
        if (field.required && !submitted[field.name]?.trim()) {
          missing[field.name] = `${field.label} is required.`;
        }
      }
      if (Object.keys(missing).length) {
        setErrors(missing);
        setNotice("Check the highlighted fields.");
        setAnnouncement("The form needs attention.");
        return;
      }

      setErrors({});
      setNotice("");
      setView("sending");
      setSubmitting(true);
      setAnnouncement(`Sending ${action.label.toLowerCase()}.`);
      try {
        await onSubmit?.({ actionId: action.id, values: { ...submitted } });
        setView("done");
        setAnnouncement(`${action.label} done.`);
        setDrafts((currentDrafts) => {
          const nextDrafts = { ...currentDrafts };
          delete nextDrafts[action.id];
          return nextDrafts;
        });
        if (resetAfter > 0) {
          resetTimer.current = setTimeout(() => {
            setView("fab");
            setActiveId(null);
          }, resetAfter);
        }
      } catch {
        if (action.fields?.length) {
          setView("form");
          setNotice("Could not send. Your draft is safe — try again.");
          setAnnouncement("Sending failed. Your draft is still here.");
        } else {
          setView("menu");
          setNotice("Could not complete that action. Try again.");
          setAnnouncement("The action failed.");
        }
      } finally {
        setSubmitting(false);
      }
    }

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!active || submitting) return;
      void submit(active, values);
    };

    /* Highlight ------------------------------------------------------------- */
    const highlightY = useMotionValue(0);
    const highlightHeight = useMotionValue(0);
    const highlightOpacity = useMotionValue(0);
    const menuRef = useRef<HTMLDivElement>(null);

    const placeHighlight = useCallback(
      (index: number | null) => {
        const menu = menuRef.current;
        if (!menu || index === null) {
          highlightOpacity.set(0);
          return;
        }
        const item = menu.querySelectorAll<HTMLElement>("[data-item]")[index];
        if (!item) return;
        const y = item.offsetTop;
        const h = item.offsetHeight;
        if (reduced || highlightOpacity.get() === 0) {
          highlightY.jump(y);
          highlightHeight.jump(h);
        } else {
          animate(highlightY, y, motionTokens.spring.snappy);
          animate(highlightHeight, h, motionTokens.spring.snappy);
        }
        highlightOpacity.set(1);
      },
      [highlightHeight, highlightOpacity, highlightY, reduced],
    );

    useEffect(() => {
      if (view === "menu") placeHighlight(hovered);
    }, [hovered, placeHighlight, view]);

    const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Home" && event.key !== "End") {
        return;
      }
      const items = Array.from(
        menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
      );
      if (!items.length) return;
      event.preventDefault();
      const index = items.indexOf(document.activeElement as HTMLElement);
      let next = 0;
      if (event.key === "ArrowDown") next = index < 0 ? 0 : (index + 1) % items.length;
      else if (event.key === "ArrowUp") next = index < 0 ? items.length - 1 : (index - 1 + items.length) % items.length;
      else if (event.key === "End") next = items.length - 1;
      items[next]?.focus();
      setHovered(next);
    };

    const onRootKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.key !== "Escape") return;
      if (view === "form") {
        event.preventDefault();
        setView("menu");
        setHovered(Math.max(0, actions.findIndex((action) => action.id === activeId)));
        pendingFocus.current = "menu";
        setAnnouncement(`${label} menu`);
      } else if (view === "menu") {
        event.preventDefault();
        close();
      } else if (view === "done") {
        event.preventDefault();
        close();
      }
    };

    // A press that lands outside an open menu folds it away, but never discards a draft.
    useEffect(() => {
      if (view !== "menu") return;
      const down = (event: PointerEvent) => {
        if (!rootRef.current?.contains(event.target as Node)) close(false);
      };
      document.addEventListener("pointerdown", down);
      return () => document.removeEventListener("pointerdown", down);
    }, [close, view]);

    /* Faces ----------------------------------------------------------------- */
    const renderFab = () => (
      <button
        type="button"
        className={styles.fab}
        data-trigger
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={view !== "fab" && view !== "done"}
        onClick={openMenu}
      >
        <span className={styles.glyph} aria-hidden="true">
          <PlusMark />
        </span>
      </button>
    );

    const renderMenu = () => (
      <div className={styles.menuFace}>
        <div className={styles.header}>
          <p className={styles.title} id={`${uid}-menu-title`}>
            {label}
          </p>
          <button type="button" className={styles.iconButton} aria-label="Close menu" onClick={() => close()}>
            <PlusMark />
          </button>
        </div>
        <div
          className={styles.menu}
          role="menu"
          aria-labelledby={`${uid}-menu-title`}
          ref={menuRef}
          onKeyDown={onMenuKeyDown}
        >
          {!actions.length ? <p className={styles.emptyMenu}>No actions available yet.</p> : null}
          <motion.span
            aria-hidden="true"
            className={styles.highlight}
            style={{ y: highlightY, height: highlightHeight, opacity: highlightOpacity }}
          />
          {actions.map((action, index) => (
            <button
              key={action.id}
              type="button"
              role="menuitem"
              data-item
              className={styles.item}
              onPointerEnter={() => setHovered(index)}
              onFocus={() => setHovered(index)}
              onClick={() => choose(action)}
            >
              <span className={styles.itemIcon} aria-hidden="true">
                {action.icon ?? <PlusMark />}
              </span>
              <span className={styles.itemText}>
                <span className={styles.itemLabel}>{action.label}</span>
                {action.description ? <span className={styles.itemDescription}>{action.description}</span> : null}
              </span>
              {action.shortcut ? (
                <span className={styles.shortcut} aria-hidden="true">
                  {action.shortcut}
                </span>
              ) : (
                <span className={styles.itemArrow} aria-hidden="true">
                  <ChevronRight />
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    );

    const renderForm = () => {
      if (!active) return null;
      const sending = view === "sending";
      return (
        <div className={styles.formFace}>
          <div className={styles.header}>
            <button
              type="button"
              className={styles.iconButton}
              data-back
              aria-label="Back to actions"
              onClick={() => {
                setView("menu");
                pendingFocus.current = "menu";
              }}
              disabled={sending}
            >
              <ChevronRight className={styles.backGlyph} />
            </button>
            <p className={styles.title}>{active.label}</p>
          </div>
          <form className={styles.form} onSubmit={handleSubmit} aria-busy={sending || undefined}>
            {(active.fields ?? []).map((field) => {
              const fieldId = `${uid}-${field.name}`;
              const errorId = `${fieldId}-error`;
              const value = values[field.name] ?? "";
              const invalid = Boolean(errors[field.name]);
              const shared = {
                id: fieldId,
                name: field.name,
                value,
                required: field.required,
                "aria-invalid": invalid || undefined,
                "aria-describedby": invalid ? errorId : undefined,
                disabled: sending,
                onChange: (
                  event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
                ) => setValue(field.name, event.target.value),
              };
              return (
                <label key={field.name} className={styles.field} htmlFor={fieldId}>
                  <span className={styles.fieldLabel}>
                    {field.label}
                    {field.required ? <span aria-hidden="true"> *</span> : null}
                  </span>
                  {field.type === "textarea" ? (
                    <textarea
                      {...shared}
                      className={styles.input}
                      rows={3}
                      placeholder={field.placeholder}
                    />
                  ) : field.type === "select" ? (
                    <span className={styles.selectWrap}>
                      <select {...shared} className={cx(styles.input, styles.select)}>
                        {!field.options?.length ? <option value="">Select…</option> : null}
                        {(field.options ?? []).map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className={styles.selectChevron} aria-hidden="true" />
                    </span>
                  ) : (
                    <input
                      {...shared}
                      className={styles.input}
                      type="text"
                      placeholder={field.placeholder}
                    />
                  )}
                  {invalid ? (
                    <span id={errorId} className={styles.fieldError}>
                      {errors[field.name]}
                    </span>
                  ) : null}
                </label>
              );
            })}
            <div className={styles.footer}>
                  <span className={styles.status}>
                {notice ? (
                  <span className={styles.error} role="alert">
                    <CircleAlert aria-hidden="true" />
                    {notice}
                  </span>
                ) : null}
              </span>
              <button type="submit" className={styles.submit} aria-disabled={sending || undefined}>
                {sending ? (
                  <>
                    <LoaderCircle className={styles.spinner} aria-hidden="true" />
                    Sending
                  </>
                ) : (
                  <>
                    {active.label}
                    <ChevronRight aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      );
    };

    const renderSending = () => (
      <div className={styles.sendingFace}>
        <LoaderCircle className={styles.spinner} aria-hidden="true" />
        <span>{active ? `Sending ${active.label.toLowerCase()}` : "Sending"}</span>
      </div>
    );

    const renderDone = () => (
      <button
        type="button"
        className={styles.doneFace}
        aria-label={`${label} done. Start again`}
        onClick={() => {
          if (resetTimer.current) clearTimeout(resetTimer.current);
          close();
        }}
      >
        <span className={styles.doneCheck} aria-hidden="true">
          <CheckMark />
        </span>
        <span className={styles.doneText}>{active?.label ?? "Done"}</span>
      </button>
    );

    const face =
      view === "fab"
        ? renderFab()
        : view === "menu"
          ? renderMenu()
          : view === "form"
            ? renderForm()
            : view === "sending"
              ? renderSending()
              : renderDone();

    return (
      <div
        ref={rootRef}
        className={cx(styles.root, className)}
        data-view={view}
        data-corner={corner}
        data-state={view === "done" ? "done" : view === "fab" ? "idle" : "open"}
        onKeyDown={onRootKeyDown}
      >
        <motion.div className={styles.shape} style={{ width, height, borderRadius: radius }}>
          <AnimatePresence initial={false}>
            <motion.div
              key={faceKey}
              ref={faceRef}
              className={styles.face}
              data-face={view}
              variants={reduced ? reducedFace : faceVariants}
              initial="hidden"
              animate="shown"
              exit="gone"
            >
              {face}
            </motion.div>
          </AnimatePresence>
        </motion.div>
        <span className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </span>
      </div>
    );
  },
);

ActionMorph.displayName = "ActionMorph";
