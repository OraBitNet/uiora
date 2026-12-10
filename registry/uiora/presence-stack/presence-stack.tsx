"use client";

import * as Popover from "@radix-ui/react-popover";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./presence-stack.module.css";

export type PresenceStatus = "active" | "idle" | "typing";

export interface PresencePerson {
  /** Stable id used to match additions and removals in animations. */
  id: string;
  name: string;
  /** Avatar image; falls back to initials when missing or failed to load. */
  src?: string;
  status?: PresenceStatus;
  /** Second line in the roster, such as "Editing Overview". */
  detail?: string;
}

export interface PresenceStackProps {
  /** Everyone here right now, in display order. */
  people: PresencePerson[];
  /** Number of avatars shown before folding into +N. */
  max?: number;
  /** Avatar diameter: 28 / 36 / 44px. */
  size?: "sm" | "md" | "lg";
  /** Whether the group grows from the left or the right. */
  align?: "start" | "end";
  /** Id of the current user, marked "You" in the label and roster. */
  selfId?: string;
  /** Accessible name for the whole group button. */
  label?: string;
  /** Title of the roster popover. */
  heading?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Make each roster row a button that closes automatically after selection. */
  onPersonSelect?: (person: PresencePerson) => void;
  /** Announce joins and leaves in a polite live region. */
  announce?: boolean;
  className?: string;
  style?: CSSProperties;
}

const SIZES = { sm: 28, md: 36, lg: 44 } as const;

const STATUS_TEXT: Record<PresenceStatus, string> = {
  active: "Active now",
  idle: "Idle",
  typing: "Typing",
};

function cx(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

function initialsOf(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function Dots({ className }: { className?: string }) {
  return (
    <span className={cx(styles.dots, className)} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

function Portrait({ name, src }: { name: string; src?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const visibleSrc = src && src !== failed ? src : null;

  return (
    <span className={styles.face}>
      <span className={styles.initials}>{initialsOf(name)}</span>
      {visibleSrc ? (
        <img
          className={styles.photo}
          src={visibleSrc}
          alt=""
          aria-hidden="true"
          onError={() => setFailed(visibleSrc)}
        />
      ) : null}
    </span>
  );
}

function Status({ status = "active" }: { status?: PresenceStatus }) {
  return (
    <span className={styles.mark} aria-hidden="true">
      <AnimatePresence mode="popLayout" initial={false}>
        {status === "typing" ? (
          <motion.span
            key="typing"
            className={styles.typingMark}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={motionTokens.spring.snappy}
          >
            <Dots />
          </motion.span>
        ) : (
          <motion.span
            key="dot"
            className={cx(styles.dot, status === "idle" && styles.dotIdle)}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            transition={motionTokens.spring.snappy}
          />
        )}
      </AnimatePresence>
    </span>
  );
}

function Count({ value }: { value: number }) {
  const previous = useRef(value);
  const direction = value >= previous.current ? 1 : -1;

  useEffect(() => {
    previous.current = value;
  }, [value]);

  return (
    <span
      role="status"
      className={styles.panelCount}
      aria-label={`${value} ${value === 1 ? "person" : "people"}`}
    >
      <AnimatePresence mode="popLayout" initial={false} custom={direction}>
        <motion.span
          key={value}
          custom={direction}
          initial={{ y: direction * 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: direction * -10, opacity: 0 }}
          transition={motionTokens.spring.snappy}
          aria-hidden="true"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function PresenceStack({
  people,
  max = 4,
  size = "md",
  align = "start",
  selfId,
  label = "People here now",
  heading = "Here now",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onPersonSelect,
  announce = true,
  className,
  style,
}: PresenceStackProps) {
  const reduced = useReducedMotion();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [openProp, onOpenChange],
  );

  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [pointerActive, setPointerActive] = useState(false);
  const [focusVisible, setFocusVisible] = useState(false);
  const [dragging, setDragging] = useState(false);
  const hideTimer = useRef<number | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const diameter = SIZES[size];
  const overflowDirection = useRef(0);
  const step = Math.round(0.68 * diameter);
  const slots = Math.max(1, Math.floor(max));
  const visiblePeople = people.length > slots ? people.slice(0, slots) : people;
  const overflowCount = people.length > slots ? people.length - slots : 0;
  const faceCount = visiblePeople.length + (overflowCount > 0 ? 1 : 0);
  const stackWidth = slots * step + diameter;
  const usedWidth = faceCount > 0 ? (faceCount - 1) * step + diameter : 0;
  const originX = align === "end" ? stackWidth - usedWidth : 0;

  const labelVisible = (pointerActive || focusVisible) && !open;
  const activeSlot =
    activeIndex !== null && activeIndex < faceCount ? activeIndex : null;

  const activePerson =
    activeSlot !== null && activeSlot < visiblePeople.length
      ? visiblePeople[activeSlot]
      : null;
  const activeOverflow = activeSlot !== null && activeSlot >= visiblePeople.length;
  const activeName = activeOverflow
    ? `${overflowCount} more`
    : activePerson
      ? `${activePerson.name}${activePerson.id === selfId ? " (you)" : ""}`
      : null;
  const activeDetail = activeOverflow
    ? "Show everyone"
    : activePerson
      ? activePerson.detail ??
        STATUS_TEXT[activePerson.status ?? "active"]
      : null;

  const previousOverflow = useRef(overflowCount);
  useEffect(() => {
    overflowDirection.current = overflowCount >= previousOverflow.current ? 1 : -1;
    previousOverflow.current = overflowCount;
  }, [overflowCount]);

  const previousPeople = useRef(people);

  const labelX = useMotionValue(0);
  const labelWidth = useMotionValue(0);
  const measureRef = useRef<HTMLSpanElement | null>(null);
  const labelShown = useRef(false);

  const labelTargetX =
    activeSlot !== null ? originX + activeSlot * step + diameter / 2 : 0;

  useEffect(() => {
    if (dragging || reduced) {
      labelX.set(labelTargetX);
      return;
    }
    const controls = animate(labelX, labelTargetX, motionTokens.spring.morph);
    return () => controls.stop();
  }, [labelTargetX, dragging, reduced, labelX]);

  useEffect(() => {
    const node = measureRef.current;
    if (!node) return;
    const width = node.offsetWidth + 1;
    const shown = activeName !== null;
    if (shown && !labelShown.current && labelWidth.get() > 0 && !reduced) {
      const controls = animate(labelWidth, width, motionTokens.spring.morph);
      labelShown.current = shown;
      return () => controls.stop();
    }
    labelWidth.set(width);
    labelShown.current = shown;
  }, [activeName, activeDetail, reduced, labelWidth, size]);

  useEffect(() => {
    const before = new Map(previousPeople.current.map((person) => [person.id, person.name]));
    const after = new Map(people.map((person) => [person.id, person.name]));
    const parts: string[] = [];
    if (announce) {
      for (const person of people) {
        if (!before.has(person.id)) parts.push(`${person.name} joined`);
      }
      for (const [id, name] of before) {
        if (!after.has(id)) parts.push(`${name} left`);
      }
      if (parts.length > 0) setAnnouncement(parts.join(". "));
    }
    previousPeople.current = people;
  }, [people, announce]);

  useEffect(() => {
    return () => {
      if (hideTimer.current !== null) window.clearTimeout(hideTimer.current);
    };
  }, []);

  const showLabel = (index: number) => {
    if (hideTimer.current !== null) {
      window.clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
    setPointerActive(true);
    setActiveIndex(index);
    setDragging(false);
  };

  const scheduleHide = () => {
    if (hideTimer.current !== null) window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      setPointerActive(false);
      setActiveIndex(null);
      hideTimer.current = null;
    }, 90);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (faceCount === 0) return;
    event.preventDefault();
    event.stopPropagation();
    setDragging(true);
    setFocusVisible(true);
    setActiveIndex((current) => {
      if (current === null) return 0;
      const next = event.key === "ArrowRight" ? current + 1 : current - 1;
      return (next + faceCount) % faceCount;
    });
  };

  const rootStyle = {
    ...style,
    "--size": `${diameter}px`,
  } as CSSProperties;

  return (
    <div
      className={cx(styles.root, styles[size], align === "end" && styles.end, className)}
      data-align={align}
      style={rootStyle}
    >
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button
            type="button"
            className={styles.trigger}
            style={{ width: stackWidth, height: diameter }}
            aria-label={`${label}, ${people.length} ${
              people.length === 1 ? "person" : "people"
            }`}
            onKeyDown={handleKeyDown}
            onFocus={(event) => {
              if (event.currentTarget.matches(":focus-visible")) setFocusVisible(true);
            }}
            onBlur={() => {
              setFocusVisible(false);
              setActiveIndex(null);
            }}
          >
            <AnimatePresence initial={false}>
              {visiblePeople.map((person, index) => {
                const isIdle = person.status === "idle";
                const lifted = labelVisible && activeSlot === index;
                return (
                  <motion.span
                    key={person.id}
                    className={cx(styles.avatar, isIdle && styles.idle)}
                    style={{ zIndex: faceCount - index }}
                    initial={
                      reduced
                        ? false
                        : { x: originX + index * step, opacity: 0, scale: 0.7 }
                    }
                    animate={{
                      x: originX + index * step,
                      y: lifted ? -2 : 0,
                      opacity: 1,
                      scale: 1,
                    }}
                    exit={
                      reduced
                        ? { opacity: 0 }
                        : { x: originX + index * step, opacity: 0, scale: 0.7 }
                    }
                    transition={motionTokens.spring.gentle}
                    onPointerEnter={() => showLabel(index)}
                    onPointerLeave={scheduleHide}
                  >
                    <Portrait name={person.name} src={person.src} />
                    <Status status={person.status} />
                  </motion.span>
                );
              })}
              {overflowCount > 0 ? (
                <motion.span
                  key="overflow"
                  className={styles.avatar}
                  style={{ zIndex: faceCount - visiblePeople.length }}
                  initial={
                    reduced
                      ? false
                      : {
                          x: originX + visiblePeople.length * step,
                          opacity: 0,
                          scale: 0.7,
                        }
                  }
                  animate={{
                    x: originX + visiblePeople.length * step,
                    y:
                      labelVisible && activeSlot === visiblePeople.length ? -2 : 0,
                    opacity: 1,
                    scale: 1,
                  }}
                  exit={
                    reduced
                      ? { opacity: 0 }
                      : {
                          x: originX + visiblePeople.length * step,
                          opacity: 0,
                          scale: 0.7,
                        }
                  }
                  transition={motionTokens.spring.gentle}
                  onPointerEnter={() => showLabel(visiblePeople.length)}
                  onPointerLeave={scheduleHide}
                >
                  <span className={styles.overflow}>
                    <motion.span
                      className={styles.countShift}
                      animate={{ x: (diameter - step) / 2 }}
                      transition={motionTokens.spring.snappy}
                    >
                      <AnimatePresence
                        mode="popLayout"
                        initial={false}
                        custom={overflowDirection.current}
                      >
                        <motion.span
                          key={overflowCount}
                          className={styles.count}
                          initial={{
                            y: overflowDirection.current * 10,
                            opacity: 0,
                          }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{
                            y: overflowDirection.current * -10,
                            opacity: 0,
                          }}
                          transition={motionTokens.spring.snappy}
                        >
                          +{overflowCount}
                        </motion.span>
                      </AnimatePresence>
                    </motion.span>
                  </span>
                </motion.span>
              ) : null}
            </AnimatePresence>

            <motion.span
              className={styles.labelTrack}
              style={{ x: labelX, width: labelWidth }}
              aria-hidden="true"
            >
              <motion.span
                className={styles.label}
                animate={{ opacity: labelVisible && activeName ? 1 : 0 }}
                transition={{ duration: motionTokens.duration.instant }}
              >
                <AnimatePresence initial={false} mode="wait">
                  {activeName ? (
                    <motion.span
                      key={activeName}
                      className={styles.labelInner}
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: motionTokens.duration.fast }}
                    >
                      <span className={styles.labelName}>{activeName}</span>
                      {activeDetail ? (
                        <span className={styles.labelSub}>
                          {activePerson?.status === "typing" ? (
                            <Dots className={styles.labelDots} />
                          ) : null}
                          {activeDetail}
                        </span>
                      ) : null}
                    </motion.span>
                  ) : null}
                </AnimatePresence>
              </motion.span>
            </motion.span>
            <span
              ref={measureRef}
              className={cx(styles.label, styles.measure)}
              aria-hidden="true"
            >
              <span className={styles.labelInner}>
                <span className={styles.labelName}>{activeName ?? ""}</span>
                {activeDetail ? (
                  <span className={styles.labelSub}>{activeDetail}</span>
                ) : null}
              </span>
            </span>
          </button>
        </Popover.Trigger>

        <AnimatePresence>
          {open ? (
            <Popover.Portal forceMount>
              <Popover.Content
                forceMount
                align={align}
                sideOffset={10}
                collisionPadding={12}
                aria-label={heading}
                className={styles.position}
              >
                <motion.div
                  className={styles.panel}
                  initial={{ opacity: 0, scale: 0.96, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -4 }}
                  transition={motionTokens.spring.smooth}
                >
                  <div className={styles.panelHead}>
                    <span className={styles.panelTitle}>{heading}</span>
                    <Count value={people.length} />
                  </div>
                  {people.length > 0 ? (
                    <ul className={styles.list}>
                      <AnimatePresence initial={false}>
                        {people.map((person) => {
                          const status = person.status ?? "active";
                          const detail = person.detail ?? STATUS_TEXT[status];
                          const you = person.id === selfId;
                          const labelText = `${person.name}${you ? " (you)" : ""}, ${detail}`;
                          const onClick = onPersonSelect
                            ? () => {
                                onPersonSelect(person);
                                setOpen(false);
                              }
                            : undefined;
                          return (
                            <motion.li
                              key={person.id}
                              className={styles.rowWrap}
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={motionTokens.spring.smooth}
                            >
                              {onClick ? (
                                <button
                                  type="button"
                                  className={cx(styles.row, styles.rowButton)}
                                  aria-label={labelText}
                                  onClick={onClick}
                                >
                                  <span className={styles.rowAvatar}>
                                    <Portrait name={person.name} src={person.src} />
                                    <Status status={person.status} />
                                  </span>
                                  <span className={styles.rowText}>
                                    <span className={styles.rowName}>
                                      {person.name}
                                      {you ? (
                                        <span className={styles.you}> (you)</span>
                                      ) : null}
                                    </span>
                                    <span className={styles.rowDetail}>
                                      <span className={styles.rowDetailText}>
                                        {detail}
                                      </span>
                                      {status === "typing" ? (
                                        <Dots className={styles.rowDots} />
                                      ) : null}
                                    </span>
                                  </span>
                                </button>
                              ) : (
                                <div className={styles.row}>
                                  <span className={styles.rowAvatar}>
                                    <Portrait name={person.name} src={person.src} />
                                    <Status status={person.status} />
                                  </span>
                                  <span className={styles.rowText}>
                                    <span className={styles.rowName}>
                                      {person.name}
                                      {you ? (
                                        <span className={styles.you}> (you)</span>
                                      ) : null}
                                    </span>
                                    <span className={styles.rowDetail}>
                                      <span className={styles.rowDetailText}>
                                        {detail}
                                      </span>
                                      {status === "typing" ? (
                                        <Dots className={styles.rowDots} />
                                      ) : null}
                                    </span>
                                  </span>
                                </div>
                              )}
                            </motion.li>
                          );
                        })}
                      </AnimatePresence>
                    </ul>
                  ) : (
                    <div className={styles.empty}>No one else is here right now</div>
                  )}
                </motion.div>
              </Popover.Content>
            </Popover.Portal>
          ) : null}
        </AnimatePresence>
      </Popover.Root>

      <span className={styles.srOnly} role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}

PresenceStack.displayName = "PresenceStack";