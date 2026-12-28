"use client";

import * as React from "react";
import { Check, MoreHorizontal, X } from "lucide-react";
import { cx } from "../lib/cx";
import styles from "./orbit-menu.module.css";

export type OrbitMenuTone = "neutral" | "danger";

export interface OrbitMenuAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  done?: string;
  tone?: OrbitMenuTone;
}

export interface OrbitMenuProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onSelect"> {
  actions: OrbitMenuAction[];
  onAction: (id: string) => void;
  label?: string;
  radius?: number;
  spread?: number;
  direction?: number;
  disabled?: boolean;
  announce?: boolean;
  onOpenChange?: (open: boolean) => void;
}

type PressState = {
  pointerId: number;
  startX: number;
  startY: number;
  startedAt: number;
  moved: boolean;
  openedByHold: boolean;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const normalizeAngle = (value: number) => ((value + 180) % 360 + 360) % 360 - 180;

export const OrbitMenu = React.forwardRef<HTMLDivElement, OrbitMenuProps>(function OrbitMenu(
  {
    actions,
    onAction,
    label = "Actions",
    radius = 104,
    spread = 150,
    direction = -90,
    disabled = false,
    announce = true,
    onOpenChange,
    className,
    style,
    ...props
  },
  ref,
) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const actionRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const pressRef = React.useRef<PressState | null>(null);
  const holdTimerRef = React.useRef<number | null>(null);
  const doneTimerRef = React.useRef<number | null>(null);
  const suppressClickRef = React.useRef(false);
  const [open, setOpenState] = React.useState(false);
  const [targeted, setTargeted] = React.useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);
  const [doneLabel, setDoneLabel] = React.useState<string | null>(null);
  const uid = React.useId();

  React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);

  const geometry = React.useMemo(() => {
    const count = actions.length;
    const safeSpread = count > 1 ? clamp(spread, 20, 350) : 0;
    return actions.map((_, index) => {
      const angle =
        count <= 1
          ? direction
          : direction - safeSpread / 2 + (safeSpread * index) / Math.max(1, count - 1);
      const radians = (angle * Math.PI) / 180;
      return {
        angle,
        x: Math.cos(radians) * radius,
        y: Math.sin(radians) * radius,
      };
    });
  }, [actions, direction, radius, spread]);

  const resetMagnet = React.useCallback(
    (index?: number) => {
      const indices = index === undefined ? actions.map((_, itemIndex) => itemIndex) : [index];
      indices.forEach((itemIndex) => {
        const node = actionRefs.current[itemIndex];
        if (!node) return;
        node.style.setProperty("--magnet-x", "0px");
        node.style.setProperty("--magnet-y", "0px");
        node.style.setProperty("--magnet-rotate", "0deg");
      });
    },
    [actions],
  );

  const updateMagnet = React.useCallback(
    (index: number, clientX: number, clientY: number) => {
      const node = actionRefs.current[index];
      const root = rootRef.current;
      const point = geometry[index];
      if (!node || !root || !point) return;
      const rect = root.getBoundingClientRect();
      const targetX = rect.left + rect.width / 2 + point.x;
      const targetY = rect.top + rect.height / 2 + point.y;
      const deltaX = clamp(clientX - targetX, -13, 13);
      const deltaY = clamp(clientY - targetY, -13, 13);
      node.style.setProperty("--magnet-x", `${deltaX * 0.34}px`);
      node.style.setProperty("--magnet-y", `${deltaY * 0.34}px`);
      node.style.setProperty("--magnet-rotate", `${clamp(deltaX * 0.32, -4.5, 4.5)}deg`);
    },
    [geometry],
  );

  const clearTimers = React.useCallback(() => {
    if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = null;
  }, []);

  const localClose = React.useCallback(
    (restoreFocus = false) => {
      clearTimers();
      setOpenState(false);
      setTargeted(null);
      setDragging(false);
      resetMagnet();
      onOpenChange?.(false);
      if (restoreFocus) {
        triggerRef.current?.focus({ preventScroll: true });
      }
    },
    [clearTimers, onOpenChange, resetMagnet],
  );

  const localOpen = React.useCallback(
    (focusIndex: number | null = null) => {
      if (disabled) return;
      setOpenState(true);
      setDoneLabel(null);
      setTargeted(null);
      setFocusedIndex(focusIndex ?? 0);
      resetMagnet();
      onOpenChange?.(true);
      if (focusIndex !== null) {
        window.requestAnimationFrame(() => actionRefs.current[focusIndex]?.focus({ preventScroll: true }));
      }
    },
    [disabled, onOpenChange, resetMagnet],
  );

  React.useEffect(() => {
    if (disabled && open) localClose(false);
  }, [disabled, localClose, open]);

  React.useEffect(
    () => () => {
      clearTimers();
      if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    },
    [clearTimers],
  );

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) localClose(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [localClose, open]);

  const targetAt = (clientX: number, clientY: number) => {
    const node = rootRef.current;
    if (!node || actions.length === 0) return { index: null, outside: true };
    const rect = node.getBoundingClientRect();
    const x = clientX - (rect.left + rect.width / 2);
    const y = clientY - (rect.top + rect.height / 2);
    const distance = Math.hypot(x, y);
    if (distance < 34) return { index: null, outside: false };
    if (distance < Math.max(24, radius - 48) || distance > radius + 52) {
      return { index: null, outside: true };
    }
    const pointerAngle = (Math.atan2(y, x) * 180) / Math.PI;
    const step = actions.length > 1 ? clamp(spread, 20, 350) / (actions.length - 1) : 360;
    let best: number | null = null;
    let bestDifference = Number.POSITIVE_INFINITY;
    geometry.forEach((item, index) => {
      const difference = Math.abs(normalizeAngle(pointerAngle - item.angle));
      if (difference < bestDifference) {
        bestDifference = difference;
        best = index;
      }
    });
    if (best === null || bestDifference > Math.max(16, step * 0.68)) {
      return { index: null, outside: true };
    }
    return { index: best, outside: false };
  };

  const fire = (index: number) => {
    const action = actions[index];
    if (!action || disabled) return;
    localClose(false);
    const confirmation = action.done ?? action.label;
    setDoneLabel(confirmation);
    try {
      onAction(action.id);
    } finally {
      if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
      doneTimerRef.current = window.setTimeout(() => {
        setDoneLabel(null);
        doneTimerRef.current = null;
      }, 1400);
    }
  };

  const onTriggerPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || event.button !== 0) return;
    const wasOpen = open;
    pressRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startedAt: performance.now(),
      moved: false,
      openedByHold: false,
    };
    setDragging(false);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    clearTimers();
    if (!wasOpen) {
      holdTimerRef.current = window.setTimeout(() => {
        if (!pressRef.current || pressRef.current.moved) return;
        pressRef.current.openedByHold = true;
        pressRef.current.startedAt = performance.now();
        localOpen(null);
      }, 170);
    }
  };

  const onTriggerPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const press = pressRef.current;
    if (!press || press.pointerId !== event.pointerId || disabled) return;
    const distance = Math.hypot(event.clientX - press.startX, event.clientY - press.startY);
    if (!press.moved && distance > 6) {
      press.moved = true;
      clearTimers();
      setDragging(true);
      if (!open) localOpen(null);
    }
    if (press.moved) {
      const next = targetAt(event.clientX, event.clientY);
      setTargeted(next.index);
      resetMagnet();
      if (next.index !== null && event.pointerType !== "touch") {
        updateMagnet(next.index, event.clientX, event.clientY);
      }
      if (next.index !== null) setFocusedIndex(next.index);
    }
  };

  const finishPointer = (event: React.PointerEvent<HTMLButtonElement>, cancelled: boolean) => {
    const press = pressRef.current;
    if (!press || press.pointerId !== event.pointerId) return;
    pressRef.current = null;
    clearTimers();
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (cancelled) {
      suppressClickRef.current = true;
      localClose(false);
      return;
    }
    if (press.moved) {
      suppressClickRef.current = true;
      const next = targetAt(event.clientX, event.clientY);
      if (next.index !== null) fire(next.index);
      else localClose(false);
      return;
    }
    if (press.openedByHold) {
      suppressClickRef.current = true;
      localClose(true);
    }
  };

  const onTriggerClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (disabled) return;
    if (open) localClose(false);
    else localOpen(null);
  };

  const onTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (event.key === "ArrowUp") {
      event.preventDefault();
      localOpen(Math.max(0, actions.length - 1));
    } else if (event.key === "ArrowDown" || event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      localOpen(0);
    } else if (event.key === "Home") {
      event.preventDefault();
      localOpen(0);
    } else if (event.key === "End") {
      event.preventDefault();
      localOpen(Math.max(0, actions.length - 1));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (open) localClose(false);
      else localOpen(0);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      localClose(false);
    }
  };

  const moveFocus = (index: number) => {
    if (actions.length === 0) return;
    const next = (index + actions.length) % actions.length;
    setFocusedIndex(next);
    actionRefs.current[next]?.focus({ preventScroll: true });
  };

  const onActionKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      moveFocus(index + 1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      moveFocus(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      moveFocus(0);
    } else if (event.key === "End") {
      event.preventDefault();
      moveFocus(actions.length - 1);
    } else if (event.key === "Escape") {
      event.preventDefault();
      localClose(true);
    } else if (event.key === "Tab") {
      window.setTimeout(() => localClose(false), 0);
    }
  };

  const activeTarget = targeted !== null ? actions[targeted] : null;
  const pillLabel = doneLabel
    ? doneLabel
    : dragging
      ? activeTarget?.label ?? "Release to cancel"
      : activeTarget?.label ?? label;
  const pillVisible = open || dragging || doneLabel !== null;
  const glyph = doneLabel ? "done" : open || dragging ? "open" : "closed";

  return (
    <div
      ref={rootRef}
      className={cx(styles.root, className)}
      data-open={open || undefined}
      data-dragging={dragging || undefined}
      data-done={doneLabel !== null || undefined}
      data-tone-danger={activeTarget?.tone === "danger" || undefined}
      style={
        {
          ...style,
          "--orbit-radius": `${radius}px`,
          "--menu-size": "56px",
        } as React.CSSProperties
      }
      {...props}
    >
      <div
        id={`${uid}-menu`}
        className={styles.menu}
        role="menu"
        aria-label={label}
        inert={!open ? true : undefined}
      >
        {geometry.length > 1 && (
          <svg className={styles.guide} width="1" height="1" aria-hidden="true">
            <path
              d={`M${geometry[0].x} ${geometry[0].y} A${radius} ${radius} 0 ${spread > 180 ? 1 : 0} 1 ${geometry[geometry.length - 1].x} ${geometry[geometry.length - 1].y}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </svg>
        )}
        {actions.map((action, index) => {
          const point = geometry[index] ?? { x: 0, y: 0 };
          const near = targeted !== null && Math.abs(targeted - index) === 1;
          return (
            <button
              key={action.id}
              ref={(node) => {
                actionRefs.current[index] = node;
              }}
              type="button"
              className={styles.action}
              role="menuitem"
              tabIndex={open && focusedIndex === index ? 0 : -1}
              data-targeted={targeted === index || undefined}
              data-near={near || undefined}
              data-danger={action.tone === "danger" || undefined}
              data-open={open || undefined}
              style={
                {
                  "--x": `${point.x}px`,
                  "--y": `${point.y}px`,
                  "--delay-open": `${index * 35}ms`,
                  "--delay-close": `${(actions.length - 1 - index) * 24}ms`,
                } as React.CSSProperties
              }
              onFocus={() => setFocusedIndex(index)}
              onPointerEnter={(event) => {
                if (event.pointerType !== "touch" && open && !dragging) {
                  setTargeted(index);
                  updateMagnet(index, event.clientX, event.clientY);
                }
              }}
              onPointerLeave={(event) => {
                if (event.pointerType !== "touch" && !dragging) {
                  setTargeted((current) => (current === index ? null : current));
                  resetMagnet(index);
                }
              }}
              onClick={() => fire(index)}
              onKeyDown={(event) => onActionKeyDown(event, index)}
            >
              <span className={styles.actionFace}>
                <span className={styles.actionIcon}>{action.icon}</span>
                <span className={styles.actionText}>{action.label}</span>
              </span>
            </button>
          );
        })}
      </div>

      <span
        className={styles.pill}
        data-placement="above"
        data-visible={pillVisible || undefined}
        data-danger={activeTarget?.tone === "danger" || undefined}
        aria-hidden="true"
      >
        {pillLabel}
      </span>

      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        aria-label={open ? `Close ${label}` : label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${uid}-menu`}
        aria-disabled={disabled || undefined}
        data-glyph={glyph}
        onPointerDown={onTriggerPointerDown}
        onPointerMove={onTriggerPointerMove}
        onPointerUp={(event) => finishPointer(event, false)}
        onPointerCancel={(event) => finishPointer(event, true)}
        onLostPointerCapture={(event) => {
          if (pressRef.current?.pointerId === event.pointerId) finishPointer(event, true);
        }}
        onClick={onTriggerClick}
        onKeyDown={onTriggerKeyDown}
      >
        <span className={styles.glyph} aria-hidden="true">
          <MoreHorizontal data-glyph-icon="closed" />
          <X data-glyph-icon="open" />
          <Check data-glyph-icon="done" />
        </span>
      </button>

      {announce ? (
        <span className={styles.live} role="status" aria-live="polite" aria-atomic="true">
          {doneLabel ?? ""}
        </span>
      ) : null}
    </div>
  );
});
