"use client";

import * as React from "react";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionStyle,
  type MotionValue,
} from "motion/react";
import { ArrowDownLeft, ArrowUpRight, ChevronLeft } from "lucide-react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./wallet-stack.module.css";

export type WalletStackCardVariant = "metal" | "black" | "glass" | "color";

export interface WalletStackTransaction {
  id: string;
  merchant: string;
  detail: string;
  amount: number;
  icon?: React.ReactNode;
  avatar?: string;
}

export interface WalletStackCard {
  id: string;
  issuer: string;
  product: string;
  lastFour: string;
  holder: string;
  variant?: WalletStackCardVariant;
  /** Any CSS color for the color variant. */
  tint?: string;
  expires?: string;
  network?: React.ReactNode;
  image?: string;
  balance: number;
  balanceLabel: string;
  transactions: WalletStackTransaction[];
  /** @deprecated Use variant. */
  finish?: "paper" | "graphite" | "clay" | "photo";
}

export interface WalletStackProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "children"> {
  /** Cards in stack order, with the first card in front. */
  cards: WalletStackCard[];
  /** Heading above the stack and accessible name of the wallet. */
  label?: string;
  /** ISO currency code used for balances and activity. */
  currency?: string;
  /** Locale used for number formatting. */
  locale?: string;
  /** Called with an opened card, or null when it returns to the stack. */
  onSelectedChange?: (card: WalletStackCard | null) => void;
}

type DragSample = { t: number; y: number };

interface DragState {
  pointer: number;
  x: number;
  y: number;
  start: number;
  dragging: boolean;
  dismiss: boolean;
  samples: DragSample[];
}

interface WalletMotionValues {
  position: MotionValue<number>;
  open: MotionValue<number>;
  spread: MotionValue<number>;
  width: MotionValue<number>;
  height: MotionValue<number>;
  tick: MotionValue<number>;
  gyro: {
    x: MotionValue<number>;
    y: MotionValue<number>;
    on: MotionValue<number>;
  };
}

const CARD_RATIO = 53.98 / 85.6;
const SPRING_FREQUENCY =
  (2 * Math.PI) / (1.2 * motionTokens.spring.smooth.visualDuration);
const STACK_SPRING = {
  type: "spring" as const,
  stiffness: SPRING_FREQUENCY ** 2,
  damping: 2 * SPRING_FREQUENCY,
  mass: 1,
};
const TILT_SPRING = { stiffness: 180, damping: 27 };
const FINISH_VARIANTS: Record<
  NonNullable<WalletStackCard["finish"]>,
  WalletStackCardVariant
> = {
  paper: "metal",
  graphite: "black",
  clay: "color",
  photo: "color",
};

const FINGERPRINT_PATHS = Array.from({ length: 16 }, (_, line) => {
  const radius = 70 + 19 * line;
  const points: string[] = [];
  for (let step = 0; step <= 240; step++) {
    const angle = (step / 240) * Math.PI * 2;
    const wobble =
      radius +
      9 * Math.sin(11 * angle + 0.42 * line) +
      4 * Math.sin(3 * angle - 0.2 * line);
    points.push(
      `${(640 + wobble * Math.cos(angle)).toFixed(1)} ${(
        250 +
        wobble * Math.sin(angle) * 0.82
      ).toFixed(1)}`,
    );
  }
  return `M${points.join("L")}Z`;
});

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function mix(from: number, to: number, progress: number) {
  return from + (to - from) * progress;
}

function rubberBand(value: number, dimension: number, factor = 0.55) {
  const distance = Math.abs(value);
  return (
    (distance * dimension * factor * Math.sign(value)) /
    (dimension + factor * distance)
  );
}

function projectedDistance(velocity: number) {
  const friction = 0.995;
  return ((velocity / 1000) * friction) / (1 - friction);
}

function releaseVelocity(samples: DragSample[], timeStamp: number) {
  const last = samples[samples.length - 1];
  if (!last || timeStamp - last.t > 80) return 0;
  const first = samples.find((sample) => last.t - sample.t <= 100) ?? last;
  const elapsed = Math.max(16, last.t - first.t);
  return clamp(((last.y - first.y) / elapsed) * 1000, -2400, 2400);
}

function variantOf(card: WalletStackCard): WalletStackCardVariant {
  return card.variant ?? (card.finish ? FINISH_VARIANTS[card.finish] : "metal");
}

function moneyFormatter(currency: string, locale: string) {
  const create = (code: string) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: code,
      currencyDisplay: "narrowSymbol",
    });
  try {
    return create(currency);
  } catch {
    try {
      return create("USD");
    } catch {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        currencyDisplay: "narrowSymbol",
      });
    }
  }
}

function stackGeometry(
  width: number,
  height: number,
  count: number,
  spread: number,
) {
  const cardHeight = Math.max(1, width) * CARD_RATIO;
  const available = Math.max(0, height - 30 - 12);
  const visibleBehind = Math.min(Math.max(0, count - 1), 3);
  const maxPeek = Math.max(
    4,
    (available - cardHeight - 12) / Math.max(1, visibleBehind),
  );
  const peek = Math.min(
    mix(0.06 * cardHeight, 0.22 * cardHeight, spread),
    maxPeek,
  );
  const front = (available - cardHeight + visibleBehind * peek) / 2;
  return {
    peek,
    front,
    travel: Math.max(80, height - 30 - front),
  };
}

function springTo(
  value: MotionValue<number>,
  target: number,
  reduced: boolean,
  velocity = value.getVelocity(),
) {
  if (reduced) {
    value.set(target);
    return;
  }
  const delta = target - value.get();
  const nextVelocity =
    Math.sign(velocity) === Math.sign(delta)
      ? Math.sign(velocity) *
        Math.min(Math.abs(velocity), SPRING_FREQUENCY * Math.abs(delta))
      : velocity;
  animate(value, target, { ...STACK_SPRING, velocity: nextVelocity });
}

function Chip({ id, tone }: { id: string; tone: "gold" | "silver" }) {
  return (
    <svg
      className={cx(
        styles.chip,
        tone === "gold" ? styles.chipGold : styles.chipSilver,
      )}
      viewBox="0 0 50 38"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}-a`} x1="0" y1="0" x2="1" y2="1">
          {[1, 2, 3, 4, 5].map((step) => (
            <stop
              key={step}
              offset={(step - 1) / 4}
              stopColor={`var(--chip-${step})`}
            />
          ))}
        </linearGradient>
        <linearGradient id={`${id}-b`} x1="1" y1="0" x2="0" y2="1">
          {[1, 2, 3, 4, 5].map((step) => (
            <stop
              key={step}
              offset={(step - 1) / 4}
              stopColor={`var(--chip-${step})`}
            />
          ))}
        </linearGradient>
        <linearGradient id={`${id}-c`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="white" stopOpacity=".55" />
          <stop offset=".45" stopColor="white" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect
        x=".5"
        y=".5"
        width="49"
        height="37"
        rx="7"
        fill={`url(#${id}-a)`}
      />
      <rect
        x="16"
        y="8"
        width="18"
        height="22"
        rx="3.5"
        fill={`url(#${id}-b)`}
      />
      <path
        d="M0 12.5h16M0 25.5h16M34 12.5h16M34 25.5h16M16 8v22M34 8v22M25 0v8M25 30v8M16 19h-3M34 19h3"
        fill="none"
        stroke="oklch(0% 0 0 / .32)"
        strokeWidth=".7"
      />
      <rect
        x="16"
        y="8"
        width="18"
        height="22"
        rx="3.5"
        fill="none"
        stroke="oklch(0% 0 0 / .32)"
        strokeWidth=".7"
      />
      <rect
        x=".5"
        y=".5"
        width="49"
        height="37"
        rx="7"
        fill={`url(#${id}-c)`}
        stroke="oklch(0% 0 0 / .28)"
        strokeWidth=".7"
      />
    </svg>
  );
}

function Contactless() {
  return (
    <svg
      className={styles.contactless}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M5.5 9a4.5 4.5 0 0 1 0 6" />
      <path d="M9 6.5a8 8 0 0 1 0 11" />
      <path d="M12.5 4a11.5 11.5 0 0 1 0 16" />
      <path d="M16 1.5a15 15 0 0 1 0 21" />
    </svg>
  );
}

function NetworkMark({ network }: { network?: React.ReactNode }) {
  if (network === null) return null;
  if (network !== undefined) {
    return <span className={styles.network}>{network}</span>;
  }
  return (
    <span className={styles.network} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M17.6 7.4A7.5 7.5 0 1 1 12 4.5"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="17.4" cy="4.9" r="2.1" fill="currentColor" />
      </svg>
      <span>halo</span>
    </span>
  );
}

interface WalletCardProps {
  card: WalletStackCard;
  index: number;
  count: number;
  front: boolean;
  expanded: boolean;
  tabbable: boolean;
  tilt: boolean;
  balanceText: string;
  selectedAbove: number;
  motionValues: WalletMotionValues;
  onSelect: () => void;
  slotRef: (node: HTMLDivElement | null) => void;
  buttonRef: (node: HTMLButtonElement | null) => void;
}

const WalletCard = React.memo(function WalletCard({
  card,
  index,
  count,
  front,
  expanded,
  tabbable,
  tilt,
  balanceText,
  selectedAbove,
  motionValues,
  onSelect,
  slotRef,
  buttonRef,
}: WalletCardProps) {
  const { position, open, spread, width, height, tick, gyro } = motionValues;
  const selected = useMotionValue(front ? 1 : 0);
  const chipId = React.useId().replace(/:/g, "");
  const variant = variantOf(card);

  React.useEffect(() => {
    springTo(selected, expanded ? 1 : 0, !tilt);
  }, [expanded, selected, tilt]);

  const transformed = useTransform(() => {
    tick.get();
    const { peek, front: frontY } = stackGeometry(
      width.get(),
      height.get(),
      count,
      spread.get(),
    );
    const pocket = height.get() - 30;
    const distance = index - position.get();
    let y: number;
    let scale: number;

    if (distance >= 0) {
      const depth = Math.min(distance, 3.5);
      y = frontY - depth * peek;
      scale = 1 - 0.05 * depth;
    } else {
      const depth = -distance;
      if (depth < 1) {
        y = mix(frontY, pocket, depth);
        scale = mix(1, 0.9, depth);
      } else {
        y = pocket + 7 * Math.min(depth - 1, 2);
        scale = 0.9 + 0.02 * Math.min(depth - 1, 3);
      }
    }

    const openY = mix(
      pocket + 6 * Math.min(selectedAbove, 2),
      0,
      selected.get(),
    );
    const openScale = mix(
      0.9 + 0.02 * Math.min(selectedAbove, 3),
      0.88,
      selected.get(),
    );
    const lift =
      clamp(1 - Math.abs(distance), 0, 1) * 0.45 + (distance > 0 ? 0.15 : 0);
    return {
      y: mix(y, openY, open.get()),
      scale: mix(scale, openScale, open.get()),
      lift: mix(lift, open.get(), selected.get()),
    };
  });
  const y = useTransform(transformed, (value) => value.y);
  const scale = useTransform(transformed, (value) => value.scale);
  const shadowOpacity = useTransform(transformed, (value) =>
    clamp(value.lift, 0, 1),
  );

  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);
  const pointerInside = useMotionValue(0);
  const lightXSource = useTransform(() => {
    if (pointerInside.get()) return pointerX.get();
    if (front && gyro.on.get()) return gyro.x.get();
    return 0.5;
  });
  const lightYSource = useTransform(() => {
    if (pointerInside.get()) return pointerY.get();
    if (front && gyro.on.get()) return gyro.y.get();
    return 0.5;
  });
  const rotateY = useSpring(
    useTransform(lightXSource, (value) => (tilt ? value - 0.5 : 0) * 10),
    TILT_SPRING,
  );
  const rotateX = useSpring(
    useTransform(lightYSource, (value) => (tilt ? 0.5 - value : 0) * 10),
    TILT_SPRING,
  );
  const sheenX = useSpring(
    useTransform(lightXSource, (value) => `${(value - 0.5) * 50}%`),
    TILT_SPRING,
  );
  const sheenY = useSpring(
    useTransform(lightYSource, (value) => `${(value - 0.5) * 50}%`),
    TILT_SPRING,
  );
  const sheenAmount = useSpring(
    useTransform(() => Math.max(pointerInside.get(), front ? gyro.on.get() : 0)),
    TILT_SPRING,
  );
  const sheenOpacity = useTransform(sheenAmount, (value) => 0.25 + 0.75 * value);

  return (
    <motion.div
      ref={slotRef}
      className={styles.cardSlot}
      style={{ y, scale, zIndex: count - index + 1 }}
    >
      <motion.span
        className={styles.shadow}
        style={{ opacity: shadowOpacity }}
        aria-hidden="true"
      />
      <motion.button
        ref={buttonRef}
        type="button"
        className={styles.card}
        data-variant={variant}
        data-front={front || undefined}
        aria-label={`${card.issuer} ${card.product} ending in ${card.lastFour}, ${index + 1} of ${count}, ${card.balanceLabel.toLowerCase()} ${balanceText}`}
        aria-expanded={expanded}
        tabIndex={tabbable ? 0 : -1}
        onClick={onSelect}
        onPointerMove={(event) => {
          if (!tilt || event.pointerType !== "mouse") return;
          const bounds = event.currentTarget.getBoundingClientRect();
          pointerX.set(clamp((event.clientX - bounds.left) / bounds.width, 0, 1));
          pointerY.set(clamp((event.clientY - bounds.top) / bounds.height, 0, 1));
          pointerInside.set(1);
        }}
        onPointerLeave={() => {
          pointerInside.set(0);
          pointerX.set(0.5);
          pointerY.set(0.5);
        }}
        style={
          {
            rotateX,
            rotateY,
            transformPerspective: 900,
            "--card-tint": card.tint,
          } as MotionStyle
        }
      >
        <span className={styles.material} aria-hidden="true" />
        {card.image ? (
          <img
            className={styles.art}
            src={card.image}
            alt=""
            draggable="false"
            decoding="async"
          />
        ) : null}
        <span className={styles.texture} aria-hidden="true">
          {variant === "black" ? (
            <svg
              viewBox="0 0 856 540"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
            >
              {FINGERPRINT_PATHS.map((path) => (
                <path key={path} d={path} />
              ))}
            </svg>
          ) : null}
        </span>
        <span className={styles.sweep} aria-hidden="true" />
        <span className={styles.issuer}>{card.issuer}</span>
        <span className={styles.product}>{card.product}</span>
        <Chip
          id={chipId}
          tone={variant === "black" || variant === "glass" ? "silver" : "gold"}
        />
        <Contactless />
        <span className={styles.number}>
          <span className={styles.mask} aria-hidden="true">
            •••• •••• ••••
          </span>{" "}
          {card.lastFour}
        </span>
        <span className={styles.holder}>{card.holder}</span>
        {card.expires ? (
          <span className={styles.expiry}>
            <span className={styles.expiryLabel}>Valid thru</span>
            {card.expires}
          </span>
        ) : null}
        <NetworkMark network={card.network} />
        {tilt ? (
          <motion.span
            className={styles.sheen}
            style={{ x: sheenX, y: sheenY, opacity: sheenOpacity }}
            aria-hidden="true"
          />
        ) : null}
        <span className={styles.edge} aria-hidden="true" />
      </motion.button>
    </motion.div>
  );
});

function BalanceValue({
  value,
  currency,
  locale,
  reduced,
}: {
  value: number;
  currency: string;
  locale: string;
  reduced: boolean;
}) {
  const amount = useMotionValue(reduced ? value : 0);
  const formatter = React.useMemo(
    () => moneyFormatter(currency, locale),
    [currency, locale],
  );
  const label = useTransform(amount, (current) => formatter.format(current));

  React.useEffect(() => {
    if (reduced) {
      amount.set(value);
      return;
    }
    const controls = animate(amount, value, {
      duration: 1.4 * motionTokens.duration.considered,
      ease: [...motionTokens.ease.enter],
    });
    return () => controls.stop();
  }, [amount, reduced, value]);

  return <motion.span className={styles.money}>{label}</motion.span>;
}

export const WalletStack = React.forwardRef<HTMLElement, WalletStackProps>(
  function WalletStack(
    {
      cards,
      label = "Wallet",
      currency = "USD",
      locale = "en-US",
      onSelectedChange,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const reduced = useReducedMotion() ?? false;
    const headingId = React.useId();
    const hintId = React.useId();
    const count = cards.length;
    const stageRef = React.useRef<HTMLDivElement>(null);
    const slotRefs = React.useRef<Array<HTMLDivElement | null>>([]);
    const buttonRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
    const dragRef = React.useRef<DragState | null>(null);
    const suppressClickRef = React.useRef(false);
    const hoverRef = React.useRef(false);
    const frontRef = React.useRef(0);
    const openRef = React.useRef(false);
    const [frontIndex, setFrontIndex] = React.useState(0);
    const [open, setOpen] = React.useState(false);

    const position = useMotionValue(0);
    const openMotion = useMotionValue(0);
    const spread = useMotionValue(0);
    const width = useMotionValue(296);
    const height = useMotionValue(383);
    const tick = useMotionValue(0);
    const gyro = {
      x: useMotionValue(0.5),
      y: useMotionValue(0.5),
      on: useMotionValue(0),
    };
    const motionValues: WalletMotionValues = {
      position,
      open: openMotion,
      spread,
      width,
      height,
      tick,
      gyro,
    };
    const detailOpacity = useTransform(openMotion, (value) =>
      clamp((value - 0.4) / 0.6, 0, 1),
    );
    const detailY = useTransform(openMotion, (value) => (1 - value) * 16);
    const formatter = React.useMemo(
      () => moneyFormatter(currency, locale),
      [currency, locale],
    );
    const currentIndex = count ? Math.min(frontIndex, count - 1) : 0;
    const activeCard = cards[currentIndex] ?? null;

    React.useLayoutEffect(() => {
      const stage = stageRef.current;
      if (!stage) return;
      let frame = 0;
      const measure = () => {
        width.set(stage.clientWidth - 24);
        height.set(stage.clientHeight - 12);
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => tick.set(tick.get() + 1));
      };
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(stage);
      return () => {
        observer.disconnect();
        cancelAnimationFrame(frame);
      };
    }, [height, tick, width]);

    React.useEffect(() => {
      if (
        reduced ||
        !window.matchMedia("(hover: none) and (pointer: coarse)").matches
      ) {
        return;
      }
      const onOrientation = (event: DeviceOrientationEvent) => {
        if (event.beta === null || event.gamma === null) return;
        gyro.x.set(clamp(0.5 + event.gamma / 40, 0, 1));
        gyro.y.set(clamp(0.5 + (event.beta - 50) / 40, 0, 1));
        gyro.on.set(1);
      };
      window.addEventListener("deviceorientation", onOrientation);
      return () =>
        window.removeEventListener("deviceorientation", onOrientation);
    }, [gyro.on, gyro.x, gyro.y, reduced]);

    React.useEffect(() => {
      if (count === 0) {
        frontRef.current = 0;
        openRef.current = false;
        setFrontIndex(0);
        setOpen(false);
        position.set(0);
        openMotion.set(0);
        return;
      }
      if (frontRef.current <= count - 1) return;
      const next = Math.max(0, count - 1);
      frontRef.current = next;
      position.set(next);
      queueMicrotask(() => setFrontIndex(next));
    }, [count, openMotion, position]);

    const focusCard = (index: number) => {
      requestAnimationFrame(() =>
        buttonRefs.current[index]?.focus({ preventScroll: true }),
      );
    };

    function commit(
      index: number,
      nextOpen: boolean,
      velocity?: number,
      openVelocity?: number,
    ) {
      const wasOpen = openRef.current;
      const previousIndex = frontRef.current;
      const nextIndex =
        wasOpen && !nextOpen
          ? 0
          : clamp(index, 0, Math.max(0, count - 1));
      frontRef.current = nextIndex;
      openRef.current = nextOpen;
      setFrontIndex(nextIndex);
      setOpen(nextOpen);
      springTo(position, nextIndex, reduced, velocity);
      if (nextOpen !== wasOpen || openVelocity !== undefined) {
        springTo(openMotion, nextOpen ? 1 : 0, reduced, openVelocity);
      }
      if (nextOpen !== wasOpen) {
        springTo(spread, !nextOpen && hoverRef.current ? 1 : 0, reduced);
      }
      if (nextOpen && (!wasOpen || previousIndex !== nextIndex)) {
        onSelectedChange?.(cards[nextIndex] ?? null);
      } else if (!nextOpen && wasOpen) {
        onSelectedChange?.(null);
      }
    }

    const closeOpen = () => {
      commit(frontRef.current, false);
      focusCard(0);
    };

    const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 || count === 0 || dragRef.current?.dragging) return;
      if (openRef.current) {
        const target = event.target;
        if (
          !(target instanceof Node) ||
          !slotRefs.current[frontRef.current]?.contains(target)
        ) {
          return;
        }
      }
      dragRef.current = {
        pointer: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        start: 0,
        dragging: false,
        dismiss: openRef.current,
        samples: [],
      };
    };

    const finishDrag = (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      dragRef.current = null;
      if (!drag || drag.pointer !== event.pointerId || !drag.dragging) return;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      suppressClickRef.current = true;
      requestAnimationFrame(() => {
        suppressClickRef.current = false;
      });
      const velocity =
        event.type === "pointerup"
          ? releaseVelocity(drag.samples, event.timeStamp)
          : 0;

      if (drag.dismiss) {
        const threshold = Math.max(120, 0.55 * height.get());
        const next = openMotion.get() - projectedDistance(velocity) / threshold;
        if (next < 0.5) {
          commit(0, false, undefined, -velocity / threshold);
          focusCard(0);
        } else {
          springTo(openMotion, 1, reduced, -velocity / threshold);
        }
        return;
      }

      const { travel } = stackGeometry(
        width.get(),
        height.get(),
        count,
        spread.get(),
      );
      const projected = position.get() + projectedDistance(velocity) / travel;
      const start = Math.round(drag.start);
      commit(
        clamp(Math.round(projected), start - 1, start + 1),
        false,
        velocity / travel,
      );
    };

    const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointer !== event.pointerId) return;
      if (!drag.dragging) {
        const deltaX = event.clientX - drag.x;
        const deltaY = event.clientY - drag.y;
        if (Math.abs(deltaX) > 10 && Math.abs(deltaX) > Math.abs(deltaY)) {
          dragRef.current = null;
          return;
        }
        if (Math.abs(deltaY) < 8) return;
        drag.dragging = true;
        drag.y = event.clientY;
        const source = drag.dismiss ? openMotion : position;
        source.stop();
        drag.start = source.get();
        drag.samples = [{ t: event.timeStamp, y: event.clientY }];
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Pointer capture can fail when the pointer is already released.
        }
        return;
      }

      drag.samples.push({ t: event.timeStamp, y: event.clientY });
      if (drag.samples.length > 12) drag.samples.shift();
      const deltaY = event.clientY - drag.y;

      if (drag.dismiss) {
        const threshold = Math.max(120, 0.55 * height.get());
        const next = drag.start - deltaY / threshold;
        openMotion.set(
          next > 1
            ? 1 + rubberBand((next - 1) * threshold, threshold, 0.3) / threshold
            : Math.max(0, next),
        );
        return;
      }

      const { travel } = stackGeometry(
        width.get(),
        height.get(),
        count,
        spread.get(),
      );
      const next = drag.start + deltaY / travel;
      const last = count - 1;
      position.set(
        next < 0
          ? rubberBand(next * travel, travel) / travel
          : next > last
            ? last + rubberBand((next - last) * travel, travel) / travel
            : next,
      );
    };

    const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      const index = frontRef.current;
      const delta =
        event.key === "ArrowDown" || event.key === "ArrowRight"
          ? 1
          : event.key === "ArrowUp" || event.key === "ArrowLeft"
            ? -1
            : 0;
      const target = delta
        ? index + delta
        : event.key === "Home"
          ? 0
          : event.key === "End"
            ? count - 1
            : null;
      if (target !== null) {
        event.preventDefault();
        const next = clamp(target, 0, Math.max(0, count - 1));
        if (next !== index) {
          commit(next, openRef.current);
          focusCard(next);
        }
        return;
      }
      if (event.key === "Escape" && openRef.current) {
        event.preventDefault();
        closeOpen();
      }
    };

    const setRootRef = (node: HTMLDivElement | null) => {
      if (typeof forwardedRef === "function") forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    };

    return (
      <MotionConfig reducedMotion="user">
        <div
          ref={setRootRef}
          className={cx(styles.root, className)}
          {...props}
        >
          <div className={styles.header}>
            <h3 id={headingId} className={styles.title}>
              {label}
            </h3>
            <AnimatePresence mode="popLayout" initial={false}>
              {open ? (
                <motion.button
                  key="all"
                  type="button"
                  className={styles.headerButton}
                  onClick={closeOpen}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{
                    opacity: 0,
                    scale: 0.96,
                    transition: {
                      duration: 0.6 * motionTokens.duration.instant,
                    },
                  }}
                  transition={{
                    duration: motionTokens.duration.fast,
                    delay: 0.04,
                  }}
                >
                  <ChevronLeft size={16} strokeWidth={1.7} aria-hidden="true" />
                  All cards
                </motion.button>
              ) : count > 1 ? (
                <motion.span
                  key="count"
                  className={styles.count}
                  aria-hidden="true"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{
                    opacity: 0,
                    scale: 0.96,
                    transition: {
                      duration: 0.6 * motionTokens.duration.instant,
                    },
                  }}
                  transition={{
                    duration: motionTokens.duration.fast,
                    delay: 0.04,
                  }}
                >
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={currentIndex}
                      className={styles.countValue}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={
                        reduced
                          ? { duration: 0 }
                          : motionTokens.spring.smooth
                      }
                    >
                      {currentIndex + 1}
                    </motion.span>
                  </AnimatePresence>
                  <span> of {count}</span>
                </motion.span>
              ) : null}
            </AnimatePresence>
          </div>

          {count === 0 ? (
            <div className={styles.emptyWallet}>No cards added.</div>
          ) : (
            <div
              ref={stageRef}
              className={styles.stage}
              role="group"
              aria-labelledby={headingId}
              aria-describedby={hintId}
              data-open={open || undefined}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={finishDrag}
              onPointerCancel={finishDrag}
              onLostPointerCapture={(event) => {
                if (event.target === event.currentTarget) finishDrag(event);
              }}
              onPointerEnter={(event) => {
                if (event.pointerType !== "mouse") return;
                hoverRef.current = true;
                if (!openRef.current) springTo(spread, 1, reduced);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType !== "mouse") return;
                hoverRef.current = false;
                springTo(spread, 0, reduced);
              }}
              onKeyDown={onKeyDown}
            >
              {cards.map((card, index) => (
                <WalletCard
                  key={card.id}
                  card={card}
                  index={index}
                  count={count}
                  front={index === currentIndex}
                  expanded={open && index === currentIndex}
                  tabbable={index === currentIndex}
                  tilt={!reduced}
                  balanceText={formatter.format(card.balance)}
                  selectedAbove={open ? Math.max(0, count - 1 - index) : 0}
                  motionValues={motionValues}
                  onSelect={() => {
                    if (suppressClickRef.current) {
                      suppressClickRef.current = false;
                      return;
                    }
                    if (openRef.current && index === frontRef.current) {
                      closeOpen();
                    } else {
                      commit(index, true);
                    }
                  }}
                  slotRef={(node) => {
                    slotRefs.current[index] = node;
                  }}
                  buttonRef={(node) => {
                    buttonRefs.current[index] = node;
                  }}
                />
              ))}

              <motion.section
                className={styles.detail}
                style={{ opacity: detailOpacity, y: detailY }}
                aria-label={
                  activeCard ? `${activeCard.issuer} activity` : undefined
                }
                inert={!open || undefined}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  {activeCard && open ? (
                    <motion.div
                      key={activeCard.id}
                      className={styles.detailBody}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{
                        opacity: 0,
                        transition: { duration: motionTokens.duration.exit },
                      }}
                    >
                      <div className={styles.balance}>
                        <span className={styles.balanceLabel}>
                          {activeCard.balanceLabel}
                        </span>
                        <BalanceValue
                          value={activeCard.balance}
                          currency={currency}
                          locale={locale}
                          reduced={reduced}
                        />
                      </div>
                      {activeCard.transactions.length ? (
                        <ul
                          className={styles.activity}
                          aria-label={`Recent activity on ${activeCard.issuer}`}
                        >
                          {activeCard.transactions.map((transaction, index) => {
                            const incoming = transaction.amount > 0;
                            return (
                              <motion.li
                                key={transaction.id}
                                className={styles.transaction}
                                initial={
                                  reduced ? false : { opacity: 0, y: 4 }
                                }
                                animate={{ opacity: 1, y: 0 }}
                                transition={
                                  reduced
                                    ? { duration: 0 }
                                    : {
                                        ...motionTokens.spring.snappy,
                                        delay:
                                          index * motionTokens.stagger.item,
                                      }
                                }
                              >
                                <span
                                  className={styles.txIcon}
                                  aria-hidden="true"
                                >
                                  {transaction.avatar ? (
                                    <img
                                      src={transaction.avatar}
                                      alt=""
                                      width={32}
                                      height={32}
                                      draggable="false"
                                    />
                                  ) : (
                                    (transaction.icon ??
                                    (incoming ? (
                                      <ArrowDownLeft
                                        size={16}
                                        strokeWidth={1.6}
                                      />
                                    ) : (
                                      <ArrowUpRight
                                        size={16}
                                        strokeWidth={1.6}
                                      />
                                    )))
                                  )}
                                </span>
                                <span className={styles.txText}>
                                  <span className={styles.txMerchant}>
                                    {transaction.merchant}
                                  </span>
                                  <span className={styles.txDetail}>
                                    {transaction.detail}
                                  </span>
                                </span>
                                <span
                                  className={styles.txAmount}
                                  data-positive={incoming || undefined}
                                >
                                  {incoming ? "+" : "−"}
                                  {formatter.format(
                                    Math.abs(transaction.amount),
                                  )}
                                </span>
                              </motion.li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className={styles.noActivity}>No recent activity.</p>
                      )}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </motion.section>
            </div>
          )}

          <p id={hintId} className={styles.srOnly}>
            Arrow keys switch cards. Enter opens a card and Escape puts it back.
          </p>
          <p className={styles.srOnly} aria-live="polite">
            {activeCard
              ? open
                ? `${activeCard.issuer} ${activeCard.product} open`
                : `${activeCard.issuer} ${activeCard.product} in front, ${currentIndex + 1} of ${count}`
              : ""}
          </p>
        </div>
      </MotionConfig>
    );
  },
);
