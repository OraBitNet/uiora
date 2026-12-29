"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, X } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./sheet-stack.module.css";

export interface SheetStackProps {
  children: React.ReactNode;
  stack?: string[];
  defaultStack?: string[];
  onStackChange?: (stack: string[]) => void;
  mode?: "auto" | "dialog" | "sheet";
  breakpoint?: number;
  contained?: boolean;
}
export interface SheetProps {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  backLabel?: string;
  dismissible?: boolean;
  className?: string;
}
export interface SheetTriggerProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  sheet: string;
}
export interface SheetStackApi {
  stack: string[];
  push: (id: string) => void;
  pop: () => void;
  popTo: (id: string) => void;
  close: () => void;
}
const StackContext = React.createContext<SheetStackApi | null>(null);
export function useSheetStack() {
  const stack = React.useContext(StackContext);
  if (!stack) throw new Error("Sheet controls require a SheetStack parent.");
  return stack;
}
const LayerContext = React.createContext<{
  layer: HTMLDivElement | null;
  dialog: boolean;
  labels: Map<string, string>;
  height: number;
  setHeight: (height: number) => void;
  drag: ReturnType<typeof useMotionValue<number>>;
} | null>(null);
let lockedLayers = 0;
let originalOverflow = "";
function lockPage() {
  if (lockedLayers === 0) {
    originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  lockedLayers++;
  return () => {
    lockedLayers--;
    if (!lockedLayers) document.body.style.overflow = originalOverflow;
  };
}
const focusable =
  'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';

export const SheetStack = React.forwardRef<HTMLDivElement, SheetStackProps>(function SheetStack(
  {
    children,
    stack: controlled,
    defaultStack = [],
    onStackChange,
    mode = "auto",
    breakpoint = 640,
    contained = false,
  },
  ref,
) {
  const [local, setLocal] = React.useState(defaultStack);
  const stack = controlled ?? local;
  const [layer, setLayer] = React.useState<HTMLDivElement | null>(null);
  const [width, setWidth] = React.useState(0);
  const [height, setHeight] = React.useState(0);
  const [mounted, setMounted] = React.useState(false);
  const labels = React.useRef(new Map<string, string>()).current;
  const drag = useMotionValue(0);
  const reduced = useReducedMotion();
  const dialog = mode === "dialog" || (mode === "auto" && width >= breakpoint);
  const active = stack.length > 0;
  const history = React.useRef<HTMLElement[]>([]);
  const previous = React.useRef<string[]>([]);
  const current = stack.at(-1);
  const root = React.useRef<HTMLDivElement>(null);
  React.useImperativeHandle(ref, () => root.current!, []);
  React.useLayoutEffect(() => {
    setMounted(true);
  }, []);
  React.useLayoutEffect(() => {
    if (!layer) return;
    const measure = () => setWidth(layer.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(layer);
    return () => observer.disconnect();
  }, [layer]);
  React.useLayoutEffect(() => {
    if (contained || !active) return;
    return lockPage();
  }, [active, contained]);
  React.useLayoutEffect(() => {
    if (!layer) return;
    const prev = previous.current;
    previous.current = stack;
    drag.jump(0);
    if (stack.length > prev.length && document.activeElement instanceof HTMLElement) {
      history.current[prev.length] = document.activeElement;
    }
    const restore = stack.length < prev.length ? history.current[stack.length] : null;
    history.current.length = stack.length;
    // Exiting layers stay mounted until their animation finishes.
    const sheets = layer.querySelectorAll<HTMLElement>("[data-sheet-id]");
    for (const el of sheets) {
      el.inert = el.dataset.sheetId !== current;
      if (el.inert) el.removeAttribute("aria-modal");
      else el.setAttribute("aria-modal", "true");
    }
    const frame = requestAnimationFrame(() => {
      const activeSheet = Array.from(sheets).find((el) => el.dataset.sheetId === current);
      const destination = restore?.isConnected && !restore.closest("[inert]") ? restore : activeSheet;
      destination?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [current, stack.length, layer]);
  function change(next: string[]) {
    if (controlled === undefined) setLocal(next);
    onStackChange?.(next);
  }
  function popTo(id: string) {
    const position = stack.indexOf(id);
    if (position !== -1 && position < stack.length - 1) change(stack.slice(0, position + 1));
  }
  function pop() {
    if (active) change(stack.slice(0, -1));
  }
  const api: SheetStackApi = {
    stack,
    pop,
    popTo,
    close: () => change([]),
    push: (id) => {
      if (stack.includes(id)) popTo(id);
      else if (labels.has(id)) change([...stack, id]);
    },
  };
  const host = (
    <div
      ref={setLayer}
      className={styles.layer}
      data-contained={contained || undefined}
      data-mode={dialog ? "dialog" : "sheet"}
      data-open={active || undefined}
    >
      <AnimatePresence>
        {active && (
          <motion.button
            type="button"
            className={styles.scrim}
            tabIndex={-1}
            aria-label="Go back"
            onClick={pop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : motionTokens.duration.fast }}
          />
        )}
      </AnimatePresence>
    </div>
  );
  return (
    <StackContext.Provider value={api}>
      <LayerContext.Provider value={{ layer, dialog, labels, height, setHeight, drag }}>
        <div className={styles.root} ref={root} inert={active}>
          {children}
        </div>
        {contained ? host : mounted && createPortal(host, document.body)}
      </LayerContext.Provider>
    </StackContext.Provider>
  );
});

export const SheetTrigger = React.forwardRef<HTMLButtonElement, SheetTriggerProps>(function SheetTrigger(
  { sheet, onClick, ...props },
  ref,
) {
  const { push } = useSheetStack();
  return (
    <button
      type="button"
      {...props}
      ref={ref}
      aria-haspopup="dialog"
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) push(sheet);
      }}
    />
  );
});

export const Sheet = React.forwardRef<HTMLDivElement, SheetProps>(function Sheet(
  { id, title, backLabel, description, dismissible = true, footer, className, children },
  ref,
) {
  const { stack, pop, close } = useSheetStack();
  const context = React.useContext(LayerContext)!;
  const { layer, labels, dialog, height, setHeight, drag } = context;
  const uid = React.useId();
  const reduced = useReducedMotion();
  const index = stack.indexOf(id);
  const depth = stack.length - index - 1;
  const top = depth === 0 && index >= 0;
  const panel = React.useRef<HTMLDivElement>(null);
  const body = React.useRef<HTMLDivElement>(null);
  const pull = React.useRef<{ y: number; time: number; pointer: number } | null>(null);
  const spring = reduced ? { duration: 0 } : motionTokens.spring.smooth;
  const peek = dialog ? 14 : 10;
  const progress = useTransform(drag, (y) => Math.min(1, Math.max(0, y / Math.max(height, 1))));
  const restore = useTransform(progress, (t) => (top || reduced ? 1 : 1 + t * 0.05));
  const lift = useTransform(progress, (t) => (top || reduced ? 0 : t * peek));
  React.useLayoutEffect(() => {
    labels.set(id, backLabel ?? title);
    return () => {
      labels.delete(id);
    };
  }, [id, title, backLabel, labels]);
  React.useLayoutEffect(() => {
    if (!panel.current || !top) return;
    const el = panel.current;
    const measure = () => setHeight(el.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [top, layer, dialog]);
  function keyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!top || e.defaultPrevented) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      pop();
    }
    if (e.key !== "Tab") return;
    const nodes = [...e.currentTarget.querySelectorAll<HTMLElement>(focusable)].filter(
      (n) => n.tabIndex >= 0 && !n.closest("[inert],[hidden]") && getComputedStyle(n).display !== "none",
    );
    const last = nodes.at(-1);
    const first = nodes[0];
    if (e.shiftKey && (e.target === first || e.target === e.currentTarget)) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && e.target === last) {
      e.preventDefault();
      first?.focus();
    }
  }
  function start(e: React.PointerEvent<HTMLDivElement>) {
    if (!top || !dismissible || e.button || !e.isPrimary) return;
    const target = e.target as HTMLElement;
    if (target.closest("button,input,select,textarea,a,[data-sheet-no-drag]")) return;
    if (body.current?.contains(target) && body.current.scrollTop > 0) return;
    drag.stop();
    pull.current = { y: e.clientY, time: e.timeStamp, pointer: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function release(e: React.PointerEvent<HTMLDivElement>) {
    if (pull.current?.pointer !== e.pointerId) return;
    const distance = e.clientY - pull.current.y;
    const speed = distance / Math.max(1, e.timeStamp - pull.current.time);
    pull.current = null;
    if (e.type === "pointerup" && distance > 5 && (distance > height * 0.35 || speed > 0.45)) pop();
    else animate(drag, 0, spring);
  }
  if (!layer) return null;
  const offset = reduced || top ? 0 : -Math.min(3, depth) * (peek + height * (dialog ? 0.025 : 0.05));
  return createPortal(
    <AnimatePresence>
      {index >= 0 && (
        <motion.div
          key={id}
          className={styles.position}
          style={{ zIndex: index + 1 }}
          initial={{ opacity: 0, y: reduced ? 0 : dialog ? 24 : "100%" }}
          animate={{ opacity: 1, y: offset, scale: reduced ? 1 : 1 - Math.min(depth, 3) * 0.05 }}
          exit={{ opacity: 0, y: reduced ? 0 : dialog ? 24 : "100%" }}
          transition={spring}
        >
          <motion.div className={styles.shell} style={{ y: top ? drag : lift, scale: restore }}>
            <motion.div
              ref={(node) => {
                panel.current = node;
                if (typeof ref === "function") ref(node);
                else if (ref) ref.current = node;
              }}
              role="dialog"
              aria-modal={top || undefined}
              aria-labelledby={uid}
              aria-describedby={description ? `${uid}-desc` : undefined}
              data-sheet-id={id}
              data-top={top}
              inert={!top}
              tabIndex={-1}
              className={cx(styles.panel, className)}
              layout={!reduced}
              transition={spring}
              style={{
                height: !top && height ? height : undefined,
                maxHeight: `calc(100% - ${index * peek}px)`,
              }}
              onKeyDown={keyDown}
              onPointerDown={start}
              onPointerCancel={release}
              onPointerUp={release}
              onPointerMove={(e) => {
                if (pull.current?.pointer !== e.pointerId || reduced) return;
                const dy = e.clientY - pull.current.y;
                drag.set(dy < 0 ? dy * 0.12 : dy);
              }}
            >
              <div className={styles.head}>
                {index > 0 && (
                  <button type="button" onClick={pop}>
                    <ChevronLeft size={15} />
                    {labels.get(stack[index - 1])}
                  </button>
                )}
                <h2 id={uid}>{title}</h2>
                <button type="button" aria-label={index ? "Close all" : "Close"} onClick={close}>
                  <X size={18} />
                </button>
              </div>
              <div className={styles.body} ref={body}>
                {description && <p id={`${uid}-desc`}>{description}</p>}
                {children}
              </div>
              {footer && <div className={styles.footer}>{footer}</div>}
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    layer,
  );
});
