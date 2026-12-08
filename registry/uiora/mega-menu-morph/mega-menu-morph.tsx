"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type {
  CSSProperties,
  FocusEvent as ReactFocusEvent,
  KeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from "react";
import { ArrowRight, ChevronDown, Menu as MenuIcon, X } from "lucide-react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import type { MotionValue, Variants } from "motion/react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./mega-menu-morph.module.css";

export interface MegaMenuLink {
  label: string;
  description?: string;
  icon?: ReactNode;
  href?: string;
  badge?: string;
}

export interface MegaMenuGroup {
  title?: string;
  links: MegaMenuLink[];
}

export interface MegaMenuFeature {
  title: string;
  description?: string;
  cta?: string;
  href?: string;
  media?: ReactNode;
}

export interface MegaMenuItem {
  value: string;
  label: string;
  href?: string;
  groups?: MegaMenuGroup[];
  feature?: MegaMenuFeature;
  footer?: ReactNode;
}

export interface MegaMenuAction {
  label: string;
  href?: string;
  onClick?: () => void;
  variant?: "primary" | "quiet";
}

export interface MegaMenuDestination {
  label: string;
  href?: string;
  section?: string;
}

export interface MegaMenuMorphProps {
  items?: MegaMenuItem[];
  brand?: { name: string; mark?: ReactNode; href?: string };
  actions?: MegaMenuAction[];
  /** The open menu, controlled. null keeps every menu closed. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  /** Value of the section that holds the current page. */
  current?: string;
  /** How long in ms the pointer rests on a trigger before the first menu opens. */
  openDelay?: number;
  /** Grace period in ms after the pointer leaves the page head and the menu. */
  closeDelay?: number;
  /** Width in px below which the sections fold into the accordion sheet. "auto" measures the full row. */
  collapseBelow?: number | "auto";
  /** Draws the safe triangle from the pointer to the top corners of the open menu. */
  showSafeArea?: boolean;
  onNavigate?: (destination: MegaMenuDestination) => void;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

const sampleItems: MegaMenuItem[] = [
  {
    value: "products",
    label: "Products",
    groups: [
      {
        title: "Payments",
        links: [
          { label: "Checkout", description: "Hosted pages in 46 currencies", href: "#checkout" },
          { label: "Billing", description: "Subscriptions, usage and invoices", href: "#billing" },
        ],
      },
      {
        title: "Operations",
        links: [{ label: "Reconciliation", description: "Daily payouts and statements", href: "#reports" }],
      },
    ],
    feature: {
      title: "Instant payouts in the EU",
      description: "Sellers now get paid in seconds.",
      cta: "Read the announcement",
      href: "#payouts",
    },
  },
  {
    value: "developers",
    label: "Developers",
    groups: [
      {
        title: "Documentation",
        links: [
          { label: "Quickstart", href: "#quickstart" },
          { label: "API reference", href: "#api" },
        ],
      },
    ],
    footer: "All systems normal",
  },
  { value: "pricing", label: "Pricing", href: "#pricing" },
];

const sampleBrand = { name: "Northwind", href: "#" };
const sampleActions: MegaMenuAction[] = [
  { label: "Sign in", href: "#sign-in", variant: "quiet" },
  { label: "Start now", href: "#start", variant: "primary" },
];

const hasMenu = (item: MegaMenuItem) => Boolean(item.groups?.length || item.feature);

/** Springs restated as stiffness and damping keep their velocity when retargeted mid flight. */
function springTo(value: MotionValue<number>, to: number) {
  animate(value, to, { type: "spring", stiffness: 430, damping: 46 });
}

/** The surface morphs slower and softer than the highlight: a large size change reads best when its last pixels settle quietly. */
function morphTo(value: MotionValue<number>, to: number) {
  animate(value, to, { type: "spring", stiffness: 240, damping: 32 });
}

/** Sign test for the hover triangle that keeps a diagonal move toward the open menu from switching sections. */
function inTriangle(px: number, py: number, ax: number, ay: number, bx: number, by: number, cx2: number, cy: number) {
  const sign = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) =>
    (x1 - x3) * (y2 - y3) - (x2 - x3) * (y1 - y3);
  const d1 = sign(px, py, ax, ay, bx, by);
  const d2 = sign(px, py, bx, by, cx2, cy);
  const d3 = sign(px, py, cx2, cy, ax, ay);
  const negative = d1 < 0 || d2 < 0 || d3 < 0;
  const positive = d1 > 0 || d2 > 0 || d3 > 0;
  return !(negative && positive);
}

const faceMotion: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction * 36,
    filter: `blur(${motionTokens.blur.subtle}px)`,
  }),
  center: {
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
    transition: {
      x: motionTokens.spring.morph,
      opacity: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] },
      filter: { duration: motionTokens.duration.fast },
    },
  },
  // The outgoing face leaves quickly while the surface is still morphing. A short fade plus a small slide
  // and blur reads as a crossfade; anything longer would leave the previous section visible as a ghost.
  exit: (direction: number) => ({
    opacity: 0,
    x: direction * -22,
    filter: `blur(${motionTokens.blur.subtle}px)`,
    transition: {
      duration: motionTokens.duration.exit,
      ease: [...motionTokens.ease.exit],
    },
  }),
};

const faceFade: Variants = {
  enter: { opacity: 0, x: 0 },
  center: { opacity: 1, x: 0, transition: { duration: motionTokens.duration.instant } },
  exit: { opacity: 0, x: 0, transition: { duration: motionTokens.duration.exit } },
};

export function MegaMenuMorph({
  items = sampleItems,
  brand = sampleBrand,
  actions = sampleActions,
  value,
  defaultValue = null,
  onValueChange,
  current,
  openDelay = 90,
  closeDelay = 240,
  collapseBelow = "auto",
  showSafeArea = false,
  onNavigate,
  label = "Main",
  className,
  style,
}: MegaMenuMorphProps) {
  const reduced = useReducedMotion() ?? false;
  const base = useId();
  const panelId = `${base}-panel`;
  const sheetId = `${base}-sheet`;

  const [internal, setInternal] = useState<string | null>(defaultValue);
  const open = value !== undefined ? value : internal;
  const [hovered, setHovered] = useState<string | null>(null);
  const [folded, setFolded] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetSection, setSheetSection] = useState<string | null>(null);
  const [direction, setDirection] = useState(1);
  const [aiming, setAiming] = useState(false);
  const [ready, setReady] = useState(false);
  const [safeBox, setSafeBox] = useState<{ left: number; top: number; right: number } | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const openTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);

  const panelX = useMotionValue(0);
  const panelWidth = useMotionValue(0);
  const panelHeight = useMotionValue(0);
  const caretX = useMotionValue(0);
  const bandHeight = useMotionValue(0);
  const highlightX = useMotionValue(0);
  const highlightWidth = useMotionValue(0);
  const highlightOpacity = useMotionValue(0);

  const setOpen = useCallback(
    (next: string | null) => {
      if (value === undefined) setInternal(next);
      onValueChange?.(next);
    },
    [onValueChange, value],
  );

  // Remember where the pointer came from, so a diagonal move into the open menu can hold the section.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const track = (event: globalThis.PointerEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY };
      const panel = panelRef.current;
      if (!panel || !open) {
        setAiming(false);
        return;
      }
      const rect = panel.getBoundingClientRect();
      const inside =
        event.clientX > rect.left - 12 &&
        event.clientX < rect.right + 12 &&
        event.clientY > rect.top - 12 &&
        event.clientY < rect.bottom + 12;
      setAiming(inside);
    };
    root.addEventListener("pointermove", track, { passive: true });
    return () => root.removeEventListener("pointermove", track);
  }, [open]);

  // Fold the row exactly when it stops fitting.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const measure = measureRef.current;
    if (!root || !measure) return;
    const evaluate = () => {
      const natural = measure.scrollWidth + 8;
      const limit = typeof collapseBelow === "number" ? collapseBelow : natural;
      setFolded(root.clientWidth > 0 && root.clientWidth < limit);
    };
    evaluate();
    const observer = new ResizeObserver(evaluate);
    observer.observe(root);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [collapseBelow]);

  // The open menu is measured after it mounts; the shared surface springs to its size and sits under its trigger.
  useLayoutEffect(() => {
    if (!open || folded) {
      setReady(false);
      return;
    }
    const root = rootRef.current;
    const bar = barRef.current;
    const panel = panelRef.current;
    if (!root || !bar || !panel) return;

    // Read the face that belongs to the section currently open, so a face that is still fading out never
    // becomes the thing we measure between one section and the next.
    const findFace = () => panel.querySelector<HTMLElement>(`[data-mm-face="${CSS.escape(open)}"]`);

    const place = (instant: boolean) => {
      const face = findFace();
      if (!face) return;
      const trigger = bar.querySelector<HTMLElement>(`[data-mm-trigger="${CSS.escape(open)}"]`);
      const triggerRect = trigger?.getBoundingClientRect();
      const rootRect = root.getBoundingClientRect();
      const width = face.offsetWidth;
      const height = face.offsetHeight;
      const inset = 8;
      const maxX = Math.max(inset, rootRect.width - width - inset);
      const centre = triggerRect ? triggerRect.left - rootRect.left + triggerRect.width / 2 : rootRect.width / 2;
      const nextX = Math.min(Math.max(inset, centre - width / 2), maxX);
      const nextCaret = Math.min(Math.max(6, centre - nextX - 0), Math.max(6, width - 18));
      // The surface springs to the new size and anchor instead of snapping, and the face inside it
      // crossfades. A wider face is clipped while the surface catches up, which is what makes the section
      // change read as one continuous morph rather than a jump to a new panel.
      if (instant || reduced) {
        panelX.jump(nextX);
        caretX.jump(nextCaret);
        panelWidth.jump(width);
        panelHeight.jump(height);
      } else {
        morphTo(panelX, nextX);
        morphTo(caretX, nextCaret);
        morphTo(panelWidth, width);
        morphTo(panelHeight, height);
      }
      const panelRect = panelRef.current?.getBoundingClientRect();
      if (panelRect) setSafeBox({ left: panelRect.left, top: panelRect.top, right: panelRect.right });
      // Read the footer of the face that is open now; a face that is still fading out keeps its own footer.
      const footer = face.querySelector<HTMLElement>("[data-mm-footer]");
      const band = footer ? footer.offsetHeight : 0;
      if (instant || reduced) bandHeight.jump(band);
      else morphTo(bandHeight, band);
    };

    place(!ready);
    setReady(true);

    let last = "";
    const observer = new ResizeObserver(() => {
      const face = findFace();
      if (!face) return;
      const next = `${face.offsetWidth}x${face.offsetHeight}`;
      if (next === last) return;
      last = next;
      // Re-place instead of only resizing: content that grows sideways must also re-anchor, or the wider
      // panel pokes past the container edge.
      place(false);
    });
    let frame = 0;
    const initial = findFace();
    if (initial) {
      last = `${initial.offsetWidth}x${initial.offsetHeight}`;
      observer.observe(initial);
    } else {
      // A face can be a frame late during very fast section changes; without this the panel keeps the
      // previous section's size and looks stuck.
      frame = requestAnimationFrame(() => {
        const face = findFace();
        if (!face) return;
        last = `${face.offsetWidth}x${face.offsetHeight}`;
        observer.observe(face);
        place(false);
      });
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [open, folded, reduced, ready, panelX, panelWidth, panelHeight, caretX, bandHeight, items]);

  // Outside presses and Escape close the menu and the sheet from anywhere on the page.
  useEffect(() => {
    const onPointerDown = (event: globalThis.PointerEvent) => {
      const root = rootRef.current;
      if (root && event.target instanceof Node && !root.contains(event.target)) {
        setOpen(null);
        setSheetOpen(false);
        setSheetSection(null);
      }
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (open) {
        const trigger = barRef.current?.querySelector<HTMLElement>(`[data-mm-trigger="${CSS.escape(open)}"]`);
        setOpen(null);
        trigger?.focus();
      }
      if (sheetOpen) setSheetOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, sheetOpen, setOpen]);

  useEffect(
    () => () => {
      window.clearTimeout(openTimer.current);
      window.clearTimeout(closeTimer.current);
    },
    [],
  );

  const moveHighlight = (target: HTMLElement | null) => {
    const track = trackRef.current;
    if (!target || !track) {
      highlightOpacity.set(0);
      return;
    }
    const trackRect = track.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    const x = rect.left - trackRect.left;
    if (highlightOpacity.get() === 0 || reduced) {
      highlightX.jump(x);
      highlightWidth.jump(rect.width);
    } else {
      springTo(highlightX, x);
      springTo(highlightWidth, rect.width);
    }
    highlightOpacity.set(1);
  };

  const switchTo = (next: string) => {
    const from = items.findIndex((item) => item.value === open);
    const to = items.findIndex((item) => item.value === next);
    setDirection(to >= from ? 1 : -1);
    setOpen(next);
  };

  const itemEnter = (event: ReactPointerEvent<HTMLElement>, item: MegaMenuItem) => {
    setHovered(item.value);
    moveHighlight(event.currentTarget);
    if (!hasMenu(item)) return;
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
    if (!open) {
      openTimer.current = window.setTimeout(() => setOpen(item.value), openDelay);
      return;
    }
    if (open === item.value) return;
    const panel = panelRef.current;
    const previous = pointer.current;
    // Only a diagonal move that started in the bar and is heading into the open panel holds this section.
    if (panel && previous && previous.y < panel.getBoundingClientRect().top - 12) {
      const rect = panel.getBoundingClientRect();
      if (
        inTriangle(event.clientX, event.clientY, previous.x, previous.y, rect.left, rect.top, rect.right, rect.top)
      ) {
        // If the pointer stops on the trigger instead of entering the panel, switch anyway.
        openTimer.current = window.setTimeout(() => switchTo(item.value), Math.max(openDelay, 260));
        return;
      }
    }
    switchTo(item.value);
  };

  const rowEnter = () => {
    window.clearTimeout(closeTimer.current);
  };

  const panelEnter = () => {
    window.clearTimeout(closeTimer.current);
    window.clearTimeout(openTimer.current);
  };

  const rootLeave = () => {
    window.clearTimeout(closeTimer.current);
    window.clearTimeout(openTimer.current);
    setHovered(null);
    highlightOpacity.set(0);
    closeTimer.current = window.setTimeout(() => {
      setOpen(null);
    }, closeDelay);
  };

  const rowBlur = (event: ReactFocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget;
    if (next instanceof Node && rootRef.current?.contains(next)) return;
    setOpen(null);
  };

  const navigate = (destination: MegaMenuDestination, event: ReactMouseEvent) => {
    if (open) setOpen(null);
    if (sheetOpen) setSheetOpen(false);
    if (!onNavigate) return;
    event.preventDefault();
    onNavigate(destination);
  };

  // The row behaves like one menu bar, and an open menu follows focus.
  const rowKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const bar = barRef.current;
    if (!bar) return;
    const row = Array.from(bar.querySelectorAll<HTMLElement>("[data-mm-row]"));
    const index = row.indexOf(document.activeElement as HTMLElement);
    if (index < 0) return;
    const last = row.length - 1;
    const move = (next: number) => {
      event.preventDefault();
      const target = row[next];
      target?.focus();
      const section = target?.dataset.mmTrigger;
      if (section && open) switchTo(section);
    };
    if (event.key === "ArrowRight") move(index === last ? 0 : index + 1);
    else if (event.key === "ArrowLeft") move(index === 0 ? last : index - 1);
    else if (event.key === "Home") move(0);
    else if (event.key === "End") move(last);
    else if (event.key === "ArrowDown") {
      const section = (document.activeElement as HTMLElement | null)?.dataset.mmTrigger;
      if (!section) return;
      event.preventDefault();
      setOpen(section);
      window.requestAnimationFrame(() => {
        panelRef.current?.querySelector<HTMLElement>("a")?.focus();
      });
    }
  };

  const panelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const menuItems = items.filter(hasMenu);
      const index = menuItems.findIndex((item) => item.value === open);
      if (index < 0) return;
      event.preventDefault();
      const step = event.key === "ArrowRight" ? 1 : menuItems.length - 1;
      const next = menuItems[(index + step) % menuItems.length];
      setDirection(step === 1 ? 1 : -1);
      setOpen(next.value);
      window.requestAnimationFrame(() => {
        panelRef.current?.querySelector<HTMLElement>("a")?.focus();
      });
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const links = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("a, button"));
    const index = links.indexOf(document.activeElement as HTMLElement);
    if (index < 0) return;
    event.preventDefault();
    const next = event.key === "ArrowDown" ? Math.min(links.length - 1, index + 1) : Math.max(0, index - 1);
    links[next]?.focus();
  };

  const openMenu = items.find((item) => item.value === open && hasMenu(item)) ?? null;
  const safePrevious = pointer.current;

  return (
    <div
      ref={rootRef}
      className={cx(styles.root, className)}
      style={style}
      onPointerLeave={rootLeave}
      onBlur={rowBlur}
      data-folded={folded || undefined}
    >
      <nav className={styles.bar} aria-label={label} ref={barRef} onPointerEnter={rowEnter}>
        <a
          className={styles.brand}
          href={brand.href ?? "#"}
          onClick={(event) => navigate({ label: brand.name, href: brand.href }, event)}
        >
          {brand.mark ? (
            <span className={styles.brandMark} aria-hidden="true">
              {brand.mark}
            </span>
          ) : null}
          <span className={styles.brandName}>{brand.name}</span>
        </a>

        {folded ? null : (
          <div className={styles.track} ref={trackRef}>
            <motion.span
              className={styles.highlight}
              aria-hidden="true"
              style={{ width: highlightWidth, x: highlightX, opacity: highlightOpacity }}
            />
            <ul className={styles.items}>
              {items.map((item) => {
                const menu = hasMenu(item);
                const isOpen = open === item.value;
                return (
                  <li key={item.value}>
                    {menu ? (
                      <button
                        type="button"
                        data-mm-row=""
                        data-mm-trigger={item.value}
                        data-hot={hovered === item.value || isOpen || undefined}
                        data-current={current === item.value || undefined}
                        className={styles.item}
                        aria-expanded={isOpen}
                        aria-controls={isOpen ? panelId : undefined}
                        onPointerEnter={(event) => itemEnter(event, item)}
                        onFocus={(event) => moveHighlight(event.currentTarget)}
                        onClick={() => {
                          if (isOpen) setOpen(null);
                          else setOpen(item.value);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            if (isOpen) setOpen(null);
                            else setOpen(item.value);
                            return;
                          }
                          rowKeyDown(event);
                        }}
                      >
                        {item.label}
                        <ChevronDown size={14} strokeWidth={2} className={styles.chevron} aria-hidden="true" />
                      </button>
                    ) : (
                      <a
                        href={item.href ?? "#"}
                        data-mm-row=""
                        data-hot={hovered === item.value || undefined}
                        data-current={current === item.value || undefined}
                        className={styles.item}
                        aria-current={current === item.value ? "page" : undefined}
                        onPointerEnter={(event) => itemEnter(event, item)}
                        onFocus={(event) => moveHighlight(event.currentTarget)}
                        onKeyDown={rowKeyDown}
                        onClick={(event) => navigate({ label: item.label, href: item.href, section: item.value }, event)}
                      >
                        {item.label}
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className={styles.actions}>
          {(folded ? actions.filter((action) => action.variant === "primary") : actions).map((action) => (
            <a
              key={action.label}
              href={action.href ?? "#"}
              className={action.variant === "quiet" ? styles.quiet : styles.primary}
              onClick={(event) => {
                action.onClick?.();
                navigate({ label: action.label, href: action.href }, event);
              }}
            >
              {action.label}
            </a>
          ))}
          {folded ? (
            <button
              type="button"
              className={styles.toggle}
              aria-expanded={sheetOpen}
              aria-controls={sheetId}
              aria-label={sheetOpen ? "Close menu" : "Open menu"}
              onClick={() => {
                setSheetOpen((previous) => !previous);
                setSheetSection(null);
              }}
            >
              {sheetOpen ? (
                <X size={20} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <MenuIcon size={20} strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          ) : null}
        </div>
      </nav>

      {/* Measuring copy: the natural width of the full row decides when the header folds. */}
      <div ref={measureRef} className={styles.measure} aria-hidden="true" inert>
        <span className={styles.brand}>
          {brand.mark ? <span className={styles.brandMark}>{brand.mark}</span> : null}
          <span className={styles.brandName}>{brand.name}</span>
        </span>
        <ul className={styles.items}>
          {items.map((item) => (
            <li key={item.value}>
              <span className={styles.item}>
                {item.label}
                {hasMenu(item) ? <ChevronDown size={14} strokeWidth={2} className={styles.chevron} /> : null}
              </span>
            </li>
          ))}
        </ul>
        <div className={styles.actions}>
          {actions.map((action) => (
            <span key={action.label} className={action.variant === "quiet" ? styles.quiet : styles.primary}>
              {action.label}
            </span>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {openMenu && !folded ? (
          <motion.div
            key="panel"
            ref={panelRef}
            id={panelId}
            className={styles.panel}
            style={{ x: panelX, width: panelWidth, height: panelHeight }}
            initial={{ opacity: 0, y: reduced ? 0 : 4 }}
            animate={{ opacity: ready ? 1 : 0, y: 0 }}
            exit={{ opacity: 0, y: reduced ? 0 : -4 }}
            transition={{ duration: reduced ? 0 : motionTokens.duration.exit, ease: [...motionTokens.ease.exit] }}
            onKeyDown={panelKeyDown}
          >
            <div className={styles.surface} aria-hidden="true" />
            <motion.div className={styles.band} style={{ height: bandHeight }} aria-hidden="true" />
            <motion.span className={styles.caret} style={{ x: caretX }} aria-hidden="true" />
            <div className={styles.clip} onPointerEnter={panelEnter}>
              <AnimatePresence initial={false} custom={direction}>
                <motion.div
                  key={openMenu.value}
                  data-mm-face={openMenu.value}
                  className={styles.face}
                  custom={direction}
                  variants={reduced ? faceFade : faceMotion}
                  initial="enter"
                  animate="center"
                  exit="exit"
                >
                  <div className={styles.faceBody}>
                    {openMenu.groups?.map((group) => (
                      <div key={group.title ?? group.links[0]?.label} className={styles.group}>
                        {group.title ? <p className={styles.groupTitle}>{group.title}</p> : null}
                        <ul className={styles.links} data-dense={!group.title || undefined}>
                          {group.links.map((link) => (
                            <li key={link.label}>
                              <a
                                href={link.href ?? "#"}
                                className={styles.link}
                                onClick={(event) =>
                                  navigate({ label: link.label, href: link.href, section: openMenu.value }, event)
                                }
                              >
                                {link.icon ? (
                                  <span className={styles.linkIcon} aria-hidden="true">
                                    {link.icon}
                                  </span>
                                ) : null}
                                <span className={styles.linkText}>
                                  <span className={styles.linkLabel}>
                                    {link.label}
                                    {link.badge ? <span className={styles.badge}>{link.badge}</span> : null}
                                  </span>
                                  {link.description ? (
                                    <span className={styles.linkDescription}>{link.description}</span>
                                  ) : null}
                                </span>
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                    {openMenu.feature ? (
                      <a
                        className={styles.feature}
                        href={openMenu.feature.href ?? "#"}
                        onClick={(event) =>
                          navigate(
                            {
                              label: openMenu.feature?.title ?? "",
                              href: openMenu.feature?.href,
                              section: openMenu.value,
                            },
                            event,
                          )
                        }
                      >
                        {openMenu.feature.media ? (
                          <span className={styles.featureMedia}>{openMenu.feature.media}</span>
                        ) : (
                          <span className={styles.featureArt} aria-hidden="true">
                            <span />
                            <span />
                            <span />
                          </span>
                        )}
                        <span className={styles.featureTitle}>{openMenu.feature.title}</span>
                        {openMenu.feature.description ? (
                          <span className={styles.featureDescription}>{openMenu.feature.description}</span>
                        ) : null}
                        {openMenu.feature.cta ? (
                          <span className={styles.featureCta}>
                            {openMenu.feature.cta}
                            <ArrowRight aria-hidden="true" />
                          </span>
                        ) : null}
                      </a>
                    ) : null}
                  </div>
                  {openMenu.footer ? (
                    <div data-mm-footer="" className={styles.faceFooter}>
                      {openMenu.footer}
                    </div>
                  ) : null}
                </motion.div>
              </AnimatePresence>
            </div>
            {showSafeArea && safeBox && safePrevious ? (
              <svg className={styles.safeArea} aria-hidden="true">
                <polygon
                  data-aiming={aiming || undefined}
                  points={`${safePrevious.x},${safePrevious.y} ${safeBox.left},${safeBox.top} ${safeBox.right},${safeBox.top}`}
                />
              </svg>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>

      {folded && sheetOpen ? (
        <motion.div
          id={sheetId}
          className={styles.sheet}
          initial={reduced ? false : { height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
        >
          <ul className={styles.sheetList}>
            {items.map((item) => (
              <li key={item.value} className={styles.sheetItem}>
                {hasMenu(item) ? (
                  <>
                    <button
                      type="button"
                      className={styles.sheetRow}
                      data-current={current === item.value || undefined}
                      aria-expanded={sheetSection === item.value}
                      aria-controls={`${sheetId}-${item.value}`}
                      onClick={() => setSheetSection((previous) => (previous === item.value ? null : item.value))}
                    >
                      {item.label}
                      <ChevronDown size={16} strokeWidth={1.75} className={styles.chevron} aria-hidden="true" />
                    </button>
                    <motion.div
                      id={`${sheetId}-${item.value}`}
                      className={styles.sheetBody}
                      initial={false}
                      animate={{ height: sheetSection === item.value ? "auto" : 0 }}
                      transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
                    >
                      <div className={styles.sheetGroups}>
                        {item.groups?.map((group) => (
                          <div key={group.title ?? group.links[0]?.label} className={styles.sheetGroup}>
                            {group.title ? <p className={styles.groupTitle}>{group.title}</p> : null}
                            <ul className={styles.sheetLinks}>
                              {group.links.map((link) => (
                                <li key={link.label}>
                                  <a
                                    className={styles.sheetLink}
                                    href={link.href ?? "#"}
                                    onClick={(event) =>
                                      navigate({ label: link.label, href: link.href, section: item.value }, event)
                                    }
                                  >
                                    {link.icon ? (
                                      <span className={styles.linkIcon} aria-hidden="true">
                                        {link.icon}
                                      </span>
                                    ) : null}
                                    <span className={styles.linkLabel}>{link.label}</span>
                                  </a>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                        {item.feature ? (
                          <a
                            className={styles.sheetFeature}
                            href={item.feature.href ?? "#"}
                            onClick={(event) =>
                              navigate(
                                { label: item.feature?.title ?? "", href: item.feature?.href, section: item.value },
                                event,
                              )
                            }
                          >
                            <span className={styles.featureTitle}>{item.feature.title}</span>
                            {item.feature.cta ? (
                              <span className={styles.featureCta}>
                                {item.feature.cta}
                                <ArrowRight aria-hidden="true" />
                              </span>
                            ) : null}
                          </a>
                        ) : null}
                      </div>
                    </motion.div>
                  </>
                ) : (
                  <a
                    className={styles.sheetRow}
                    data-current={current === item.value || undefined}
                    href={item.href ?? "#"}
                    onClick={(event) => navigate({ label: item.label, href: item.href, section: item.value }, event)}
                  >
                    {item.label}
                  </a>
                )}
              </li>
            ))}
          </ul>
          {actions.some((action) => action.variant !== "primary") ? (
            <div className={styles.sheetActions}>
              {actions
                .filter((action) => action.variant !== "primary")
                .map((action) => (
                  <a
                    key={action.label}
                    className={styles.quiet}
                    href={action.href ?? "#"}
                    onClick={(event) => {
                      action.onClick?.();
                      navigate({ label: action.label, href: action.href }, event);
                    }}
                  >
                    {action.label}
                  </a>
                ))}
            </div>
          ) : null}
        </motion.div>
      ) : null}
    </div>
  );
}
