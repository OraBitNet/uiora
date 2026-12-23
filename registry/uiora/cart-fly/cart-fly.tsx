"use client";

import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import { motionTokens } from "../lib/motion-tokens";
import { cx } from "../lib/cx";
import styles from "./cart-fly.module.css";

export interface CartFlyItem {
  /** Stable product identity, also read from the nearest `data-cart-fly-item`. */
  id?: string;
  /** Name used in announcements. */
  label?: string;
  /** Image used when no element marked `data-cart-fly-source` is found. */
  image?: string;
}

export interface CartFlyProps extends HTMLAttributes<HTMLDivElement> {
  /** Controlled cart count. */
  count?: number;
  defaultCount?: number;
  onCountChange?: (count: number) => void;
  /** Called after the flying copy lands and the count changes. */
  onAdd?: (item: CartFlyItem) => void;
  /** Reads the count for screen readers. */
  countLabel?: (count: number) => string;
}

export interface CartFlyCartProps extends HTMLAttributes<HTMLDivElement> {
  /** Accessible name for the cart target. */
  label?: string;
  /** Optional custom cart mark. */
  icon?: ReactNode;
}

export interface CartFlyButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
  item?: CartFlyItem;
  addLabel?: string;
  addedLabel?: string;
  /** Selector inside the nearest `data-cart-fly-item` card. */
  sourceSelector?: string;
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
}

interface CartFlyContextValue {
  count: number;
  countLabel: (count: number) => string;
  announcement: string;
  fly: (
    button: HTMLButtonElement,
    item: CartFlyItem,
    sourceSelector: string,
  ) => void;
}

const CartFlyContext = createContext<CartFlyContextValue | null>(null);

function useCartFly() {
  const value = useContext(CartFlyContext);
  if (!value) {
    throw new Error("CartFlyButton and CartFlyCart must be used inside CartFly.");
  }
  return value;
}

function CartMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7 3h10q2 0 2.5 2.5L21 16q.7 5-4 5H7q-4.7 0-4-5L4.5 5.5Q5 3 7 3ZM9 7a3 3 0 0 0 6 0"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function cloneSource(source: Element, rect: DOMRect): HTMLElement {
  if (source instanceof HTMLImageElement) {
    const image = source.cloneNode(true) as HTMLImageElement;
    image.alt = "";
    image.removeAttribute("srcset");
    image.removeAttribute("sizes");
    return image;
  }
  const clone = source.cloneNode(true) as HTMLElement;
  clone.removeAttribute("id");
  clone.removeAttribute("data-cart-fly-item");
  clone.removeAttribute("data-cart-fly-source");
  if (clone instanceof HTMLElement && !clone.style.width) {
    clone.style.width = `${rect.width}px`;
    clone.style.height = `${rect.height}px`;
  }
  return clone;
}

function makeFallback(image: string | undefined, rect: DOMRect): HTMLElement {
  if (image) {
    const img = document.createElement("img");
    img.src = image;
    img.alt = "";
    img.style.objectFit = "cover";
    return img;
  }
  const disc = document.createElement("span");
  disc.style.display = "block";
  disc.style.width = `${Math.max(18, Math.min(rect.width, 44))}px`;
  disc.style.height = `${Math.max(18, Math.min(rect.height, 44))}px`;
  disc.style.borderRadius = "var(--radius-pill)";
  disc.style.background = "var(--accent)";
  return disc;
}

function intersectsViewport(rect: DOMRect): boolean {
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    rect.bottom > 0 &&
    rect.right > 0 &&
    rect.top < window.innerHeight &&
    rect.left < window.innerWidth
  );
}

export function CartFly({
  count,
  defaultCount = 0,
  onCountChange,
  onAdd,
  countLabel,
  children,
  className,
  ...props
}: CartFlyProps) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = !!useReducedMotion();
  const [ownCount, setOwnCount] = useState(defaultCount);
  const current = count ?? ownCount;
  const currentRef = useRef(current);
  const [announcement, setAnnouncement] = useState("");
  const labelFor =
    countLabel ??
    ((value: number) =>
      `${value} ${value === 1 ? "item" : "items"} in cart`);

  useEffect(() => {
    currentRef.current = current;
  }, [current]);

  const land = useCallback(
    (item: CartFlyItem) => {
      const next = currentRef.current + 1;
      currentRef.current = next;
      if (count === undefined) setOwnCount(next);
      onCountChange?.(next);
      onAdd?.(item);
      setAnnouncement(
        `${item.label ?? "Item"} added. ${labelFor(next)}.`,
      );
    },
    [count, labelFor, onAdd, onCountChange],
  );

  const fly = useCallback(
    (
      button: HTMLButtonElement,
      item: CartFlyItem,
      sourceSelector: string,
    ) => {
      const target =
        root.current?.querySelector<HTMLElement>("[data-cart-fly-target]") ??
        null;
      if (!target || reduced || typeof document === "undefined") {
        land(item);
        return;
      }
      const card = button.closest<HTMLElement>("[data-cart-fly-item]");
      const source =
        card?.querySelector<HTMLElement>(sourceSelector) ??
        button.querySelector<HTMLElement>(sourceSelector) ??
        null;
      const sourceRect = (source ?? button).getBoundingClientRect();
      const targetRect = (target.querySelector("[data-cart-fly-icon]") ?? target).getBoundingClientRect();
      if (
        !sourceRect ||
        !intersectsViewport(sourceRect) ||
        !intersectsViewport(targetRect) ||
        document.visibilityState === "hidden"
      ) {
        land(item);
        return;
      }

      let clone: HTMLElement;
      try {
        clone = source
          ? cloneSource(source, sourceRect)
          : makeFallback(item.image, sourceRect);
      } catch {
        land(item);
        return;
      }

      const startX = sourceRect.left;
      const startY = sourceRect.top;
      const startCenterX = sourceRect.left + sourceRect.width / 2;
      const startCenterY = sourceRect.top + sourceRect.height / 2;
      const endX = targetRect.left + targetRect.width / 2;
      const endY = targetRect.top + targetRect.height / 2;
      const distance = Math.hypot(endX - startCenterX, endY - startCenterY);
      const lift = Math.min(150, 42 + distance * 0.18);
      const duration = 580 + Math.min(1, distance / 1400) * 280;

      clone.setAttribute("aria-hidden", "true");
      Object.assign(clone.style, {
        position: "fixed",
        left: `${startX}px`,
        top: `${startY}px`,
        width: `${sourceRect.width}px`,
        height: `${sourceRect.height}px`,
        margin: "0",
        zIndex: "9999",
        pointerEvents: "none",
        objectFit: "cover",
        borderRadius: "var(--radius-control)",
        boxShadow: "var(--shadow-floating)",
        willChange: "transform, opacity",
        transformOrigin: "center",
      });
      document.body.appendChild(clone);

      const finish = () => {
        if (!clone.isConnected) return;
        clone.remove();
        if (root.current) land(item);
      };
      try {
        const controls = animate(0, 1, {
          duration: duration / 1000,
          ease: [...motionTokens.ease.inOut],
          onUpdate(progress) {
            const offsetX = (endX - startCenterX) * progress;
            const offsetY = (endY - startCenterY) * progress - lift * 4 * progress * (1 - progress);
            const scale = 0.12 + 0.88 * (1 - progress) ** 2;
            clone.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0) scale(${scale})`;
            clone.style.opacity = String(Math.min(1, (1 - progress) * 8));
          },
        });
        controls.then(finish, finish);
      } catch {
        finish();
      }
    },
    [land, reduced],
  );

  return (
    <CartFlyContext.Provider
      value={{ count: current, countLabel: labelFor, announcement, fly }}
    >
      <div
        ref={root}
        className={cx(styles.root, className)}
        {...props}
      >
        {children}
        <span className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </span>
      </div>
    </CartFlyContext.Provider>
  );
}

export const CartFlyCart = forwardRef<HTMLDivElement, CartFlyCartProps>(
  function CartFlyCart(
    { label = "Cart", icon, children, className, ...props },
    ref,
  ) {
    const { count, countLabel } = useCartFly();
    const local = useRef<HTMLDivElement>(null);
    const badge = useRef<HTMLSpanElement>(null);
    const previous = useRef(count);
    const reduced = !!useReducedMotion();
    useImperativeHandle(ref, () => local.current as HTMLDivElement);

    useEffect(() => {
      if (count <= previous.current) {
        previous.current = count;
        return;
      }
      previous.current = count;
      if (reduced || !local.current || !badge.current) return;
      animate(
        local.current,
        { rotate: [0, -2.6, 2.6, 0] },
        { duration: 0.34, ease: [...motionTokens.ease.inOut] },
      );
      animate(
        badge.current,
        { scale: [1, 1.22, 1] },
        { duration: 0.3, ease: [...motionTokens.ease.inOut] },
      );
    }, [count, reduced]);

    return (
      <div
        ref={local}
        className={cx(styles.cart, className)}
        data-cart-fly-target=""
        role="group"
        aria-label={`${label}, ${countLabel(count)}`}
        {...props}
      >
        <span className={styles.cartMark} data-cart-fly-icon="" aria-hidden="true">
          {icon ?? <CartMark />}
        </span>
        <span
          ref={badge}
          className={styles.badge}
          data-empty={count === 0 || undefined}
          aria-hidden="true"
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={count}
              initial={reduced ? false : { y: 8, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduced ? { opacity: 0 } : { y: -8, opacity: 0 }}
              transition={{
                duration: reduced ? 0 : motionTokens.duration.fast,
                ease: [...motionTokens.ease.enter],
              }}
            >
              {count}
            </motion.span>
          </AnimatePresence>
        </span>
        {children}
      </div>
    );
  },
);

function PlusMark() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M8 2.5v11M2.5 8h11"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CheckMark() {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="m3.6 8.2 2.7 2.7 6.1-6.1"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export const CartFlyButton = forwardRef<HTMLButtonElement, CartFlyButtonProps>(
  function CartFlyButton(
    {
      item,
      addLabel = "Add",
      addedLabel = "Added",
      sourceSelector = "[data-cart-fly-source]",
      onClick,
      className,
      disabled,
      type = "button",
      children,
      ...props
    },
    ref,
  ) {
    const { fly } = useCartFly();
    const local = useRef<HTMLButtonElement>(null);
    const [added, setAdded] = useState(false);
    const [lockedWidth, setLockedWidth] = useState<number | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useImperativeHandle(ref, () => local.current as HTMLButtonElement);

    useEffect(
      () => () => {
        if (timer.current) clearTimeout(timer.current);
      },
      [],
    );

    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
      onClick?.(event);
      if (event.defaultPrevented || disabled) return;
      const button = event.currentTarget;
      setLockedWidth(button.getBoundingClientRect().width);
      setAdded(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        setAdded(false);
        setLockedWidth(null);
      }, 1400);
      const card = button.closest<HTMLElement>("[data-cart-fly-item]");
      const resolved: CartFlyItem = item ?? {
        id: card?.dataset.cartFlyItem,
        label: card?.dataset.cartFlyLabel,
        image: card?.dataset.cartFlyImage,
      };
      fly(button, resolved, sourceSelector);
    };

    return (
      <button
        {...props}
        ref={local}
        type={type}
        className={cx(styles.button, className)}
        data-added={added || undefined}
        disabled={disabled}
        style={lockedWidth ? { ...props.style, width: lockedWidth, maxWidth: "100%" } : props.style}
        onClick={handleClick}
      >
        <span className={styles.buttonContent} aria-hidden="true">
          <span className={styles.buttonIcon}>
            {added ? <CheckMark /> : <PlusMark />}
          </span>
          <span>{added ? addedLabel : addLabel}</span>
        </span>
        {children}
        <span className={styles.srOnly}>
          {added
            ? `${addedLabel}. ${item?.label ?? "Item"} is in your cart.`
            : `${addLabel}${
                item?.label ? ` ${item.label}` : ""
              }${/cart/i.test(addLabel) ? "" : " to cart"}`}
        </span>
      </button>
    );
  },
);
