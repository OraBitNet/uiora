"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { motionTokens } from "../lib/motion-tokens";
import { cx } from "../lib/cx";
import styles from "./gooey-menu.module.css";

export type GooeyMenuDirection = "up" | "down" | "left" | "right";
export type GooeyMenuLabelSide = "start" | "end";

export interface GooeyMenuItem {
  label: string;
  icon: React.ReactNode;
  onSelect?: () => void;
  disabled?: boolean;
}

export interface GooeyMenuProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onSelect"> {
  /** Actions with label, icon, onSelect, and optional disabled. The first sits nearest the button. */
  items: GooeyMenuItem[];
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when the menu opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Where the bubbles travel. */
  direction?: GooeyMenuDirection;
  /** Side of the labels when bubbles travel up or down. */
  labelSide?: GooeyMenuLabelSide;
  /** Accessible name of the trigger and the menu. */
  label?: string;
  /** Trigger icon. Turns 45 degrees when open, so a plus becomes a close mark. */
  icon?: React.ReactNode;
  /** Trigger diameter in px. Items are 80% of it. */
  size?: number;
  /** Space between bubbles in px. */
  gap?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const GooeyMenu = React.forwardRef<HTMLDivElement, GooeyMenuProps>(
  function GooeyMenu(
    {
      items,
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      direction = "up",
      labelSide = "start",
      label = "Create",
      icon,
      size = 56,
      gap = 14,
      className,
      style,
      ...props
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const rootRef = React.useRef<HTMLDivElement>(null);
    const triggerRef = React.useRef<HTMLButtonElement>(null);
    const itemRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
    const keyboardOpen = React.useRef(false);
    const [ownOpen, setOwnOpen] = React.useState(defaultOpen);
    const [hovered, setHovered] = React.useState<number | null>(null);
    const uid = React.useId();
    const open = controlledOpen ?? ownOpen;
    const bubbleSize = size * 0.8;
    const step = bubbleSize + gap;
    const firstDistance = size / 2 + gap + bubbleSize / 2;

    React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);

    const setOpen = React.useCallback((next: boolean) => {
      if (controlledOpen === undefined) setOwnOpen(next);
      onOpenChange?.(next);
    }, [controlledOpen, onOpenChange]);

    React.useEffect(() => {
      if (!open) return;
      const onPointerDown = (event: PointerEvent) => {
        if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
      };
      document.addEventListener("pointerdown", onPointerDown);
      return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [open, setOpen]);

    React.useEffect(() => {
      if (!open || !keyboardOpen.current) return;
      keyboardOpen.current = false;
      const frame = window.requestAnimationFrame(() => {
        const first = itemRefs.current.find((item) => item && !item.disabled);
        first?.focus({ preventScroll: true });
      });
      return () => window.cancelAnimationFrame(frame);
    }, [open]);

    const close = React.useCallback((restoreFocus = true) => {
      setOpen(false);
      if (restoreFocus) {
        window.requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
      }
    }, [setOpen]);

    const itemPosition = (index: number) => {
      const distance = firstDistance + index * step;
      if (direction === "up") return { x: 0, y: -distance };
      if (direction === "down") return { x: 0, y: distance };
      if (direction === "left") return { x: -distance, y: 0 };
      return { x: distance, y: 0 };
    };

    const activate = (item: GooeyMenuItem) => {
      if (item.disabled) return;
      item.onSelect?.();
      close();
    };

    const onItemKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      const enabled = items.map((item, itemIndex) => (item.disabled ? -1 : itemIndex)).filter((item) => item >= 0);
      if (enabled.length === 0) return;
      const current = enabled.indexOf(index);
      let next: number | null = null;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") next = enabled[(current + 1) % enabled.length] ?? null;
      else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = enabled[(current - 1 + enabled.length) % enabled.length] ?? null;
      else if (event.key === "Home") next = enabled[0] ?? null;
      else if (event.key === "End") next = enabled[enabled.length - 1] ?? null;
      else if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      } else if (event.key === "Tab") {
        close(false);
        return;
      }
      if (next === null) return;
      event.preventDefault();
      itemRefs.current[next]?.focus();
    };

    return (
      <div
        ref={rootRef}
        className={cx(styles.root, className)}
        data-open={open || undefined}
        data-direction={direction}
        data-label-side={labelSide}
        data-reduced={reduced || undefined}
        style={{
          ...style,
          width: size,
          height: size,
          "--goo-size": `${size}px`,
          "--goo-bubble": `${bubbleSize}px`,
        } as React.CSSProperties}
        {...props}
      >
        <svg className={styles.filterDefs} width="0" height="0" aria-hidden="true" focusable="false">
          <defs>
            <filter id={`${uid}-goo`} x="-120%" y="-120%" width="340%" height="340%" colorInterpolationFilters="sRGB">
              <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -9"
                result="goo"
              />
              <feBlend in="SourceGraphic" in2="goo" />
            </filter>
          </defs>
        </svg>

        <span className={styles.liquid} style={{ filter: reduced ? "none" : `url(#${uid}-goo)` }} aria-hidden="true">
          <span
            className={styles.liquidTrigger}
            data-hovered={hovered === null ? undefined : true}
          />
          {items.map((item, index) => {
            const position = itemPosition(index);
            return (
              <span
                key={`${item.label}-${index}`}
                className={styles.liquidBubble}
                data-hovered={hovered === index || undefined}
                style={{
                  "--x": `${position.x}px`,
                  "--y": `${position.y}px`,
                  "--delay-open": `${index * 40}ms`,
                  "--delay-close": `${(items.length - 1 - index) * 30}ms`,
                } as React.CSSProperties}
              />
            );
          })}
        </span>

        <button
          ref={triggerRef}
          type="button"
          className={styles.trigger}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={`${uid}-menu`}
          aria-label={label}
          onClick={() => {
            keyboardOpen.current = false;
            setOpen(!open);
          }}
          onKeyDown={(event) => {
            if ((event.key === "ArrowUp" || event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") && !open) {
              event.preventDefault();
              keyboardOpen.current = true;
              setOpen(true);
            } else if (event.key === "Escape" && open) {
              event.preventDefault();
              close();
            }
          }}
        >
          <motion.span
            className={styles.triggerIcon}
            animate={{ rotate: open ? 45 : 0 }}
            transition={reduced ? { duration: 0 } : motionTokens.spring.snappy}
            aria-hidden="true"
          >
            {icon ?? <Plus size={size * 0.38} strokeWidth={1.9} />}
          </motion.span>
        </button>

        <div
          id={`${uid}-menu`}
          className={styles.menu}
          role="menu"
          aria-label={label}
          inert={!open ? true : undefined}
        >
          {items.map((item, index) => {
            const position = itemPosition(index);
            return (
              <div
                key={`${item.label}-${index}`}
                className={styles.item}
                data-disabled={item.disabled || undefined}
                style={{
                  "--x": `${position.x}px`,
                  "--y": `${position.y}px`,
                  "--delay-open": `${index * 40}ms`,
                  "--delay-close": `${(items.length - 1 - index) * 30}ms`,
                } as React.CSSProperties}
                onPointerEnter={() => setHovered(index)}
                onPointerLeave={() => setHovered((current) => (current === index ? null : current))}
              >
                <button
                  ref={(node) => {
                    itemRefs.current[index] = node;
                  }}
                  type="button"
                  role="menuitem"
                  className={styles.itemButton}
                  tabIndex={open ? 0 : -1}
                  aria-label={item.label}
                  disabled={item.disabled}
                  onClick={() => activate(item)}
                  onKeyDown={(event) => onItemKeyDown(event, index)}
                  onFocus={() => setHovered(index)}
                  onBlur={() => setHovered(null)}
                >
                  <span className={styles.itemIcon} aria-hidden="true">{item.icon}</span>
                </button>
                <span className={styles.itemLabel} aria-hidden="true">{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  },
);

export default GooeyMenu;
