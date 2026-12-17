"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { Avatar } from "../../avatar/avatar";
import { Button } from "../../button/button";
import { Kbd } from "../../kbd/kbd";
import { Switch } from "../../switch/switch";
import { cx } from "../../lib/cx";
import { motionTokens } from "../../lib/motion-tokens";
import {
  savedSettings,
  settingDefinitions,
  settingsSections,
  suggestedSettingIds,
  type SettingDefinition,
  type SettingsSection,
} from "./settings-command.data";
import styles from "./settings-command.module.css";

type Value = string | boolean;
type SavePhase = "idle" | "saving" | "error" | "saved";

export interface SettingsCommandProps {
  /** Sections in page order: id, label, and a one line description. */
  sections?: SettingsSection[];
  /** Every setting: id, section, label, description, kind, options, keywords, placeholder, prefix, and required. */
  settings?: SettingDefinition[];
  /** Saved values keyed by setting id. Edits are compared against these to count unsaved changes. */
  defaultValues?: Record<string, string | boolean>;
  /** Setting ids listed in the palette before anything is typed. */
  suggested?: string[];
  /** Persists the draft. Resolve to confirm; reject to keep the bar open with Retry. Without it the save is simulated. */
  onSave?: (values: Record<string, string | boolean>, changedIds: string[]) => void | Promise<void>;
  /** Called on every edit with the full draft. */
  onValuesChange?: (values: Record<string, string | boolean>) => void;
  /** Heading beside the search field. */
  title?: string;
  /** Extra class on the root. */
  className?: string;
}

function searchText(setting: SettingDefinition, sections: SettingsSection[]) {
  const section = sections.find((entry) => entry.id === setting.section)?.label ?? "";
  return [setting.label, setting.description, section, ...(setting.keywords ?? [])].join(" ").toLowerCase();
}

function OptionSelect({
  id,
  value,
  options,
  onValueChange,
  invalid,
}: {
  id: string;
  value: string;
  options: { value: string; label: string }[];
  onValueChange: (value: string) => void;
  invalid?: boolean;
}) {
  return (
    <span className={styles.selectWrap}>
      <select
        id={id}
        className={styles.select}
        value={value}
        aria-invalid={invalid ? true : undefined}
        onChange={(event) => onValueChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
    </span>
  );
}

export function SettingsCommand({
  sections = settingsSections,
  settings = settingDefinitions,
  defaultValues = savedSettings,
  suggested = suggestedSettingIds,
  onSave,
  onValuesChange,
  title = "Settings",
  className,
}: SettingsCommandProps) {
  const baseId = useId();
  const reduceMotion = useReducedMotion() ?? false;
  const [values, setValues] = useState<Record<string, Value>>(defaultValues);
  const [saved, setSaved] = useState<Record<string, Value>>(defaultValues);
  const [phase, setPhase] = useState<SavePhase>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activeSection, setActiveSection] = useState(sections[0]?.id ?? "");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeResult, setActiveResult] = useState(0);
  const [pulseId, setPulseId] = useState<string | null>(null);
  const rootRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const controlRefs = useRef<Record<string, HTMLElement | null>>({});
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const paletteInputRef = useRef<HTMLInputElement>(null);
  const paletteCloseRef = useRef<HTMLButtonElement>(null);
  const raf = useRef(0);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pulseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dirty = useMemo(
    () => Object.keys(values).filter((key) => values[key] !== saved[key]),
    [values, saved],
  );

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return suggested
        .map((id) => settings.find((setting) => setting.id === id))
        .filter((setting): setting is SettingDefinition => Boolean(setting));
    }
    return settings.filter((setting) => {
      const text = searchText(setting, sections);
      return needle.split(/\s+/).every((part) => text.includes(part));
    });
  }, [query, sections, settings, suggested]);

  useEffect(() => {
    setActiveResult(0);
  }, [query, paletteOpen]);

  useEffect(
    () => () => {
      if (savedTimer.current) clearTimeout(savedTimer.current);
      if (pulseTimer.current) clearTimeout(pulseTimer.current);
      if (raf.current) cancelAnimationFrame(raf.current);
    },
    [],
  );

  const update = useCallback(
    (id: string, value: Value) => {
      setValues((current) => {
        const next = { ...current, [id]: value };
        onValuesChange?.(next);
        return next;
      });
      setErrors((current) => {
        if (!current[id]) return current;
        const next = { ...current };
        delete next[id];
        return next;
      });
      setPhase("idle");
    },
    [onValuesChange],
  );

  const scrollToSection = useCallback((id: string, smooth = true) => {
    const scroller = scrollerRef.current;
    const section = sectionRefs.current[id];
    if (!scroller || !section) return;
    scroller.scrollTo({
      top: section.offsetTop - scroller.offsetTop,
      behavior: smooth && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto",
    });
    setActiveSection(id);
  }, []);

  const onScroll = useCallback(() => {
    if (raf.current) return;
    raf.current = requestAnimationFrame(() => {
      raf.current = 0;
      const scroller = scrollerRef.current;
      if (!scroller) return;
      const line = scroller.scrollTop + 96;
      let current = sections[0]?.id ?? "";
      for (const section of sections) {
        const node = sectionRefs.current[section.id];
        if (node && node.offsetTop - scroller.offsetTop <= line) current = section.id;
      }
      setActiveSection(current);
    });
  }, [sections]);

  function openPalette() {
    setQuery("");
    setPaletteOpen(true);
    requestAnimationFrame(() => paletteInputRef.current?.focus());
  }

  function closePalette(restore = true) {
    setPaletteOpen(false);
    if (restore) requestAnimationFrame(() => searchButtonRef.current?.focus());
  }

  function jumpToSetting(id: string) {
    const setting = settings.find((entry) => entry.id === id);
    if (!setting) return;
    closePalette(false);
    requestAnimationFrame(() => scrollToSection(setting.section));
    setTimeout(() => {
      controlRefs.current[id]?.focus({ preventScroll: true });
      setPulseId(id);
      if (pulseTimer.current) clearTimeout(pulseTimer.current);
      pulseTimer.current = setTimeout(() => setPulseId(null), 1500);
    }, reduceMotion ? 0 : 260);
  }

  function handleSave() {
    if (phase === "saving") return;
    const nextErrors: Record<string, string> = {};
    for (const setting of settings) {
      if (!setting.required) continue;
      const value = values[setting.id];
      if (typeof value === "string" && !value.trim()) {
        nextErrors[setting.id] = setting.kind === "text" && setting.prefix ? "Enter a workspace address." : "This field is required.";
      }
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const first = settings.find((setting) => nextErrors[setting.id]);
      if (first) jumpToSetting(first.id);
      setPhase("error");
      return;
    }
    const changed = Object.keys(values).filter((key) => values[key] !== saved[key]);
    setPhase("saving");
    const finish = () => {
      setSaved(values);
      setPhase("saved");
      if (savedTimer.current) clearTimeout(savedTimer.current);
      savedTimer.current = setTimeout(() => setPhase("idle"), 2200);
    };
    if (!onSave) {
      setTimeout(finish, 480);
      return;
    }
    Promise.resolve(onSave(values, changed)).then(finish).catch(() => setPhase("error"));
  }

  function handleRootKeyDown(event: KeyboardEvent<HTMLElement>) {
    const editable =
      event.target instanceof HTMLElement &&
      (event.target.isContentEditable ||
        event.target.tagName === "INPUT" ||
        event.target.tagName === "TEXTAREA" ||
        event.target.tagName === "SELECT");
    if (!paletteOpen && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openPalette();
      return;
    }
    if (!paletteOpen && event.key === "/" && !editable) {
      event.preventDefault();
      openPalette();
      return;
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      handleSave();
    }
  }

  function handlePaletteKey(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closePalette();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveResult((index) => (results.length ? (index + 1) % results.length : 0));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveResult((index) => (results.length ? (index - 1 + results.length) % results.length : 0));
      return;
    }
    if (event.key === "Enter") {
      const result = results[activeResult];
      if (result) {
        event.preventDefault();
        jumpToSetting(result.id);
      }
      return;
    }
    if (event.key === "Tab" && paletteOpen) {
      const focusables: HTMLElement[] = [];
      if (paletteInputRef.current) focusables.push(paletteInputRef.current);
      if (paletteCloseRef.current) focusables.push(paletteCloseRef.current);
      const currentIndex = focusables.indexOf(document.activeElement as HTMLElement);
      event.preventDefault();
      const next = focusables[(currentIndex + (event.shiftKey ? -1 : 1) + focusables.length) % focusables.length];
      next?.focus();
    }
  }

  function describeValue(setting: SettingDefinition) {
    const value = values[setting.id];
    if (typeof value === "boolean") return value ? "On" : "Off";
    const option = setting.options?.find((entry) => entry.value === value);
    return option?.label ?? String(value ?? "");
  }

  return (
    <section
      ref={rootRef}
      className={cx(styles.root, className)}
      aria-labelledby={`${baseId}-title`}
      onKeyDown={handleRootKeyDown}
    >
      <div className={styles.frame}>
        <header className={styles.header}>
          <h2 id={`${baseId}-title`} className={styles.title}>
            {title}
          </h2>
          <button
            ref={searchButtonRef}
            type="button"
            className={styles.search}
            onClick={openPalette}
            aria-haspopup="dialog"
          >
            <Search size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Search settings</span>
            <Kbd keys="mod+k" size="sm" />
          </button>
          <Avatar name="Maya Chen" size="sm" className={styles.headerAvatar} />
        </header>

        <div className={styles.body}>
          <nav className={styles.sidebar} aria-label="Settings sections">
            <ul className={styles.navList}>
              {sections.map((section) => {
                const sectionDirty = settings
                  .filter((setting) => setting.section === section.id)
                  .some((setting) => dirty.includes(setting.id));
                return (
                  <li key={section.id}>
                    <button
                      type="button"
                      className={styles.navItem}
                      aria-current={activeSection === section.id ? "true" : undefined}
                      onClick={() => scrollToSection(section.id)}
                    >
                      {activeSection === section.id ? (
                        <motion.span
                          layoutId={`${baseId}-nav-highlight`}
                          className={styles.navHighlight}
                          aria-hidden="true"
                          transition={
                            reduceMotion
                              ? { duration: 0 }
                              : { type: "spring", visualDuration: 0.3, bounce: 0.08 }
                          }
                        />
                      ) : null}
                      <span>{section.label}</span>
                      {sectionDirty ? <span className={styles.navDot} aria-hidden="true" /> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div ref={scrollerRef} className={styles.scroller} onScroll={onScroll}>
            {sections.map((section) => {
              const sectionSettings = settings.filter((setting) => setting.section === section.id);
              if (!sectionSettings.length) return null;
              const sectionDirty = sectionSettings.some((setting) => dirty.includes(setting.id));
              return (
                <section
                  key={section.id}
                  ref={(node) => {
                    sectionRefs.current[section.id] = node;
                  }}
                  className={styles.section}
                  aria-labelledby={`${baseId}-${section.id}`}
                  data-section={section.id}
                >
                  <header className={styles.sectionHead}>
                    <h3 id={`${baseId}-${section.id}`} tabIndex={-1}>
                      {section.label}
                      {sectionDirty ? (
                        <>
                          <span className={styles.headDot} aria-hidden="true" />
                          <span className={styles.srOnly}>Edited</span>
                        </>
                      ) : null}
                    </h3>
                    <p>{section.description}</p>
                  </header>
                  <div className={styles.rows}>
                    {sectionSettings.map((setting) => {
                      const controlId = `${baseId}-${setting.id}`;
                      const invalid = Boolean(errors[setting.id]);
                      return (
                        <div
                          key={setting.id}
                          className={cx(styles.row, pulseId === setting.id && styles.pulse)}
                          data-kind={setting.kind}
                          data-dirty={dirty.includes(setting.id) || undefined}
                        >
                          <div className={styles.rowText}>
                            <label htmlFor={controlId}>
                              {setting.label}
                              {dirty.includes(setting.id) ? (
                                <>
                                  <span className={styles.rowDot} aria-hidden="true" />
                                  <span className={styles.srOnly}>Edited</span>
                                </>
                              ) : null}
                            </label>
                            <p>{setting.description}</p>
                            {invalid ? (
                              <p className={styles.error} id={`${controlId}-error`} role="alert">
                                {errors[setting.id]}
                              </p>
                            ) : null}
                          </div>
                          <div className={styles.control}>
                            {setting.kind === "switch" ? (
                              <Switch
                                ref={(node) => {
                                  controlRefs.current[setting.id] = node;
                                }}
                                id={controlId}
                                checked={Boolean(values[setting.id])}
                                onCheckedChange={(checked) => update(setting.id, checked)}
                                aria-label={setting.label}
                              />
                            ) : null}
                            {setting.kind === "text" ? (
                              <span className={styles.textWrap}>
                                {setting.prefix ? (
                                  <span className={styles.prefix} aria-hidden="true">
                                    {setting.prefix}
                                  </span>
                                ) : null}
                                <input
                                  ref={(node) => {
                                    controlRefs.current[setting.id] = node;
                                  }}
                                  id={controlId}
                                  className={styles.input}
                                  value={String(values[setting.id] ?? "")}
                                  placeholder={setting.placeholder}
                                  aria-invalid={invalid ? true : undefined}
                                  aria-describedby={invalid ? `${controlId}-error` : undefined}
                                  onChange={(event) => update(setting.id, event.target.value)}
                                />
                              </span>
                            ) : null}
                            {setting.kind === "select" ? (
                              <OptionSelect
                                id={controlId}
                                value={String(values[setting.id] ?? "")}
                                options={setting.options ?? []}
                                onValueChange={(value) => update(setting.id, value)}
                                invalid={invalid}
                              />
                            ) : null}
                            {setting.kind === "segmented" ? (
                              <span
                                ref={(node) => {
                                  controlRefs.current[setting.id] = node;
                                }}
                                className={styles.segmented}
                                role="group"
                                aria-label={setting.label}
                              >
                                {(setting.options ?? []).map((option) => (
                                  <button
                                    key={option.value}
                                    type="button"
                                    className={styles.segment}
                                    aria-pressed={values[setting.id] === option.value}
                                    onClick={() => update(setting.id, option.value)}
                                  >
                                    {option.label}
                                  </button>
                                ))}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>

        <div className={styles.dock}>
          <AnimatePresence initial={false}>
            {dirty.length > 0 || phase === "saving" || phase === "error" || phase === "saved" ? (
              <motion.div
                className={styles.saveBar}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97 }}
                transition={
                  reduceMotion ? { duration: 0 } : { type: "spring", visualDuration: 0.28, bounce: 0.15 }
                }
              >
                {phase === "saved" && dirty.length === 0 ? (
                  <span className={styles.savedLabel}>
                    <Check size={16} strokeWidth={2} aria-hidden="true" /> Settings saved
                  </span>
                ) : (
                  <>
                    <span className={styles.saveCount}>
                      {phase === "error" ? (
                        <>Couldn’t save. Check the highlighted field.</>
                      ) : (
                        <>
                          {dirty.length} unsaved {dirty.length === 1 ? "change" : "changes"}
                        </>
                      )}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setValues(saved);
                        setErrors({});
                        setPhase("idle");
                      }}
                      disabled={phase === "saving"}
                    >
                      Discard
                    </Button>
                    <Button type="button" size="sm" loading={phase === "saving"} onClick={handleSave}>
                      {phase === "error" ? "Retry" : "Save changes"}
                    </Button>
                  </>
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
        <p className={styles.srOnly} role="status" aria-live="polite">
          {phase === "saving" ? "Saving settings" : null}
          {phase === "saved" ? "Settings saved" : null}
          {phase === "error" ? "Settings could not be saved" : null}
        </p>
      </div>

      <AnimatePresence>
        {paletteOpen ? (
          <motion.div
            className={styles.paletteScrim}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : motionTokens.duration.fast }}
            onPointerDown={(event) => {
              if (event.target === event.currentTarget) closePalette();
            }}
          >
            <motion.div
              className={styles.palette}
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${baseId}-palette-title`}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }}
              transition={
                reduceMotion ? { duration: 0 } : { type: "spring", visualDuration: 0.32, bounce: 0.12 }
              }
              onKeyDown={handlePaletteKey}
            >
              <h3 id={`${baseId}-palette-title`} className={styles.srOnly}>
                Search settings
              </h3>
              <div className={styles.paletteSearch}>
                <Search size={17} strokeWidth={1.75} aria-hidden="true" />
                <input
                  ref={paletteInputRef}
                  role="combobox"
                  aria-expanded="true"
                  aria-controls={`${baseId}-results`}
                  aria-activedescendant={results[activeResult] ? `${baseId}-option-${results[activeResult]!.id}` : undefined}
                  aria-autocomplete="list"
                  placeholder="Search settings"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                <button
                  ref={paletteCloseRef}
                  type="button"
                  className={styles.paletteClose}
                  onClick={() => closePalette()}
                  aria-label="Close search"
                >
                  <X size={16} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
              <div id={`${baseId}-results`} className={styles.results} role="listbox" aria-label="Settings results">
                {results.length === 0 ? (
                  <p className={styles.empty}>No settings match “{query}”.</p>
                ) : (
                  results.map((setting, index) => {
                    const section = sections.find((entry) => entry.id === setting.section);
                    return (
                      <button
                        key={setting.id}
                        id={`${baseId}-option-${setting.id}`}
                        type="button"
                        role="option"
                        aria-selected={index === activeResult}
                        className={styles.result}
                        onPointerEnter={() => setActiveResult(index)}
                        onClick={() => jumpToSetting(setting.id)}
                      >
                        <span className={styles.resultText}>
                          <strong>{setting.label}</strong>
                          <small>{section?.label}</small>
                        </span>
                        <span className={styles.resultValue}>{describeValue(setting)}</span>
                      </button>
                    );
                  })
                )}
              </div>
              <footer className={styles.paletteFooter}>
                <span>
                  <Kbd keys="up" size="sm" /> <Kbd keys="down" size="sm" /> to move
                </span>
                <span>
                  <Kbd keys="enter" size="sm" /> to jump
                </span>
                <span>
                  <Kbd keys="esc" size="sm" /> to close
                </span>
              </footer>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
