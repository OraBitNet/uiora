"use client";

import * as React from "react";
import { EyeClosed } from "lucide-react";
import { cx } from "../lib/cx";
import styles from "./spoiler-dust.module.css";

export interface SpoilerDustProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  children?: React.ReactNode;
  density?: number;
  speed?: number;
  paused?: boolean;
  accent?: string;
}

export interface SpoilerProps
  extends Omit<
    React.HTMLAttributes<HTMLSpanElement>,
    "children" | "onClick" | "onKeyDown" | "role" | "tabIndex"
  > {
  children: React.ReactNode;
  revealed?: boolean;
  defaultRevealed?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
  media?: boolean;
  label?: string;
}

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface Point {
  x: number;
  y: number;
}

interface Grain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  rate: number;
  size: number;
  alpha: number;
  box: number;
  offsetX: number;
  offsetY: number;
  offsetVX: number;
  offsetVY: number;
  release: number;
}

interface DustSet {
  id: string;
  node: HTMLElement;
  boxes: Box[];
  grains: Grain[];
  revealed: boolean;
  color: string;
}

interface Wave {
  id: string;
  point: Point;
  start: number;
  revealing: boolean;
  grains: Grain[];
  color: string;
}

interface ScopeApi {
  register: (id: string, node: HTMLElement) => () => void;
  burst: (
    id: string,
    node: HTMLElement,
    revealing: boolean,
    point?: Point,
  ) => void;
  announce: (label: string, revealed: boolean) => void;
}

const ScopeContext = React.createContext<ScopeApi | null>(null);
const WAVE_MS = 640;
const FLY_MS = 460;
const POINTER_REACH = 30;

function seedFromString(seed: string) {
  let value = 2166136261;
  for (const char of seed) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

function makeRandom(seed: number) {
  let state = seed;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function boxesFor(node: HTMLElement, scope: DOMRect): Box[] {
  const rects = node.hasAttribute("data-media")
    ? [node.getBoundingClientRect()]
    : Array.from(node.getClientRects());
  return rects
    .filter((rect) => rect.width > 0 && rect.height > 0)
    .map((rect) => ({
      left: rect.left - scope.left,
      top: rect.top - scope.top,
      right: rect.right - scope.left,
      bottom: rect.bottom - scope.top,
    }));
}

function makeGrains(boxes: Box[], seed: string, density: number, media: boolean) {
  const grains: Grain[] = [];
  const random = makeRandom(seedFromString(seed));
  const areas = boxes.map(
    (box) => Math.max(1, box.right - box.left) * Math.max(1, box.bottom - box.top),
  );
  const area = areas.reduce((total, value) => total + value, 0);
  const rate = media ? 0.024 : 0.21;
  const total = clamp(
    Math.round(area * rate * clamp(density, 0.4, 1.6)),
    media ? 300 : 44,
    1440,
  );

  boxes.forEach((box, boxIndex) => {
    const width = Math.max(1, box.right - box.left);
    const height = Math.max(1, box.bottom - box.top);
    const share = Math.max(12, Math.round(total * (areas[boxIndex] / area)));
    for (let index = 0; index < share; index += 1) {
      const edge = 1.5;
      grains.push({
        x: box.left + edge + random() * Math.max(1, width - edge * 2),
        y: box.top + edge + random() * Math.max(1, height - edge * 2),
        vx: (random() - 0.5) * 10,
        vy: (random() - 0.5) * 10,
        phase: random() * Math.PI * 2,
        rate: 1.1 + random() * 3.4,
        size: random() > 0.9 ? 1.8 : 1.2,
        alpha: 0.42 + random() * 0.58,
        box: boxIndex,
        offsetX: 0,
        offsetY: 0,
        offsetVX: 0,
        offsetVY: 0,
        release: 0,
      });
    }
  });

  return grains;
}

function VenueIllustration() {
  return (
    <svg
      className={styles.photoArt}
      viewBox="0 0 292 219"
      role="img"
      aria-label="A warm bar with a cobalt counter and amber pendant lights"
    >
      <rect width="292" height="219" fill="var(--surface-muted)" />
      <rect x="18" y="22" width="144" height="108" rx="6" fill="var(--tone-amber)" opacity="0.18" />
      <rect x="162" y="12" width="112" height="126" rx="56" fill="var(--tone-amber)" opacity="0.12" />
      <path
        d="M26 84h126M26 105h126M146 24v104"
        stroke="var(--foreground)"
        strokeWidth="2"
        opacity="0.24"
      />
      <g fill="var(--tone-amber)" opacity="0.56">
        <rect x="40" y="45" width="10" height="34" rx="3" />
        <rect x="57" y="39" width="8" height="40" rx="3" />
        <rect x="72" y="50" width="12" height="29" rx="3" />
        <rect x="94" y="43" width="7" height="36" rx="3" />
        <rect x="108" y="47" width="11" height="32" rx="3" />
        <rect x="126" y="41" width="8" height="38" rx="3" />
      </g>
      <g fill="var(--tone-amber)">
        <circle cx="78" cy="46" r="18" opacity="0.92" />
        <circle cx="132" cy="35" r="13" opacity="0.8" />
        <circle cx="191" cy="52" r="11" opacity="0.7" />
      </g>
      <g stroke="var(--foreground)" strokeWidth="1.5" opacity="0.36">
        <path d="M78 20v8M132 12v10M191 33v8" />
      </g>
      <path d="M14 132h264v87H14z" fill="var(--tone-violet)" opacity="0.82" />
      <path d="M14 132h264v16H14z" fill="var(--surface)" opacity="0.52" />
      <path
        d="M27 148v71M68 148v71M110 148v71M151 148v71M193 148v71M235 148v71"
        stroke="var(--background)"
        strokeWidth="1.5"
        opacity="0.3"
      />
      <g fill="var(--foreground)" opacity="0.46">
        <circle cx="56" cy="179" r="11" />
        <circle cx="102" cy="190" r="9" />
        <circle cx="176" cy="181" r="10" />
      </g>
      <g stroke="var(--foreground)" strokeWidth="3" strokeLinecap="round" opacity="0.48">
        <path d="M56 190v23M46 213h20M102 199v13M94 212h16M176 191v22M166 213h20" />
      </g>
      <circle cx="225" cy="171" r="15" fill="var(--tone-rose)" opacity="0.6" />
      <path d="M225 186v33" stroke="var(--foreground)" strokeWidth="3" opacity="0.4" />
      <path
        d="M214 219c0-14 5-24 11-29 6 5 11 15 11 29z"
        fill="var(--surface)"
        opacity="0.36"
      />
    </svg>
  );
}

function SampleConversation({ accent }: { accent?: string }) {
  const ids = ["photo", "code", "gift", "time"] as const;
  const [revealed, setRevealed] = React.useState<Record<string, boolean>>({});
  const count = Object.values(revealed).filter(Boolean).length;
  const set = (id: string, next: boolean) =>
    setRevealed((current) => ({ ...current, [id]: next }));
  const messageStyle = accent
    ? ({ "--message-accent": accent } as React.CSSProperties)
    : undefined;

  return (
    <section className={styles.sample} aria-label="Conversation with Chloe Nguyen">
      <header className={styles.sampleHeader}>
        <span className={styles.sampleAvatar} aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className={styles.sampleIdentity}>
          <strong>Chloe Nguyen</strong>
          <small>Planning Sam’s birthday</small>
        </span>
      </header>

      <div className={styles.messages}>
        <div className={styles.group}>
          <p className={styles.message}>Found a spot for Sam’s party.</p>
          <figure className={cx(styles.message, styles.photo)}>
            <Spoiler
              media
              label="venue photo"
              revealed={revealed.photo}
              onRevealedChange={(next) => set("photo", next)}
              className={styles.sampleMedia}
            >
              <VenueIllustration />
            </Spoiler>
            <figcaption className={styles.caption}>Room for twenty.</figcaption>
          </figure>
        </div>

        <div className={styles.group}>
          <p className={cx(styles.message, styles.outgoing)} style={messageStyle}>
            How do we get in?
          </p>
        </div>

        <div className={styles.group}>
          <p className={styles.message}>
            Side door code{" "}
            <Spoiler
              label="door code"
              revealed={revealed.code}
              onRevealedChange={(next) => set("code", next)}
            >
              4815
            </Spoiler>
            .
          </p>
        </div>

        <div className={styles.group}>
          <p className={cx(styles.message, styles.outgoing)} style={messageStyle}>
            I got him{" "}
            <Spoiler
              label="gift"
              revealed={revealed.gift}
              onRevealedChange={(next) => set("gift", next)}
            >
              a black Leica M6
            </Spoiler>
            .
          </p>
        </div>

        <div className={styles.group}>
          <p className={styles.message}>
            See you{" "}
            <Spoiler
              label="time"
              revealed={revealed.time}
              onRevealedChange={(next) => set("time", next)}
            >
              Saturday at 8
            </Spoiler>
            !
          </p>
        </div>
      </div>

      <footer className={styles.sampleFooter}>
        <p className={styles.count}>
          <span>{count}</span> of {ids.length} revealed
        </p>
        <button type="button" disabled={count === 0} onClick={() => setRevealed({})}>
          <EyeClosed size={16} strokeWidth={1.75} aria-hidden="true" />
          Hide all
        </button>
      </footer>
    </section>
  );
}

export const SpoilerDust = React.forwardRef<HTMLDivElement, SpoilerDustProps>(
  function SpoilerDust(
    {
      children,
      density = 1,
      speed = 1,
      paused = false,
      accent,
      className,
      onPointerMove,
      onPointerLeave,
      ...props
    },
    forwardedRef,
  ) {
    const rootRef = React.useRef<HTMLDivElement>(null);
    const canvasRef = React.useRef<HTMLCanvasElement>(null);
    const nodesRef = React.useRef(new Map<string, HTMLElement>());
    const wavesRef = React.useRef(new Map<string, Wave>());
    const wakeRef = React.useRef<() => void>(() => undefined);
    const waveSeqRef = React.useRef(0);
    const pointerRef = React.useRef({
      x: -9999,
      y: -9999,
      vx: 0,
      vy: 0,
      active: false,
    });
    const [version, setVersion] = React.useState(0);
    const [announcement, setAnnouncement] = React.useState("");
    const pendingAnnouncements = React.useRef<
      Array<{ label: string; revealed: boolean }>
    >([]);
    const announcementQueued = React.useRef(false);

    React.useImperativeHandle(forwardedRef, () => rootRef.current as HTMLDivElement);

    const announce = React.useCallback((label: string, revealed: boolean) => {
      pendingAnnouncements.current.push({ label, revealed });
      if (announcementQueued.current) return;
      announcementQueued.current = true;
      queueMicrotask(() => {
        const changes = pendingAnnouncements.current.splice(0);
        announcementQueued.current = false;
        if (!changes.length) return;
        const last = changes[changes.length - 1];
        if (changes.length === 1) {
          setAnnouncement(
            `${last.label.charAt(0).toUpperCase()}${last.label.slice(1)} ${
              last.revealed ? "revealed" : "hidden"
            }`,
          );
        } else {
          const revealed = changes.filter((change) => change.revealed).length;
          setAnnouncement(
            revealed === changes.length
              ? `${changes.length} spoilers revealed`
              : revealed === 0
                ? `${changes.length} spoilers hidden`
                : `${changes.length} spoilers changed`,
          );
        }
      });
    }, []);

    const register = React.useCallback((id: string, node: HTMLElement) => {
      nodesRef.current.set(id, node);
      setVersion((value) => value + 1);
      return () => {
        nodesRef.current.delete(id);
        wavesRef.current.delete(id);
        setVersion((value) => value + 1);
      };
    }, []);

    const burst = React.useCallback(
      (id: string, node: HTMLElement, revealing: boolean, point?: Point) => {
        const root = rootRef.current;
        if (!root) return;
        const scope = root.getBoundingClientRect();
        const boxes = boxesFor(node, scope);
        if (!boxes.length) return;
        const nodeRect = node.getBoundingClientRect();
        const origin = point
          ? {
              x: nodeRect.left - scope.left + point.x,
              y: nodeRect.top - scope.top + point.y,
            }
          : {
              x:
                boxes.reduce(
                  (total, box) => total + (box.left + box.right) / 2,
                  0,
                ) / boxes.length,
              y:
                boxes.reduce(
                  (total, box) => total + (box.top + box.bottom) / 2,
                  0,
                ) / boxes.length,
            };
        waveSeqRef.current += 1;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduced) {
          wavesRef.current.delete(id);
        } else {
          wavesRef.current.set(id, {
            id,
            point: origin,
            start: performance.now(),
            revealing,
            grains: revealing
              ? makeGrains(
                  boxes,
                  `${id}-${waveSeqRef.current}`,
                  density,
                  node.hasAttribute("data-media"),
                )
              : [],
            color: getComputedStyle(node).color,
          });
        }
        setVersion((value) => value + 1);
      },
      [density],
    );

    const api = React.useMemo(
      () => ({ register, burst, announce }),
      [announce, burst, register],
    );

    React.useEffect(() => {
      const root = rootRef.current;
      const canvas = canvasRef.current;
      const context = canvas?.getContext("2d");
      if (!root || !canvas || !context) return;
      const ctx: CanvasRenderingContext2D = context;
      const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
      let reduced = motionPreference.matches;
      let frame = 0;
      let previous = 0;
      let visible = true;
      let documentVisible = !document.hidden;
      let sets: DustSet[] = [];
      let width = 0;
      let height = 0;
      let interactingUntil = 0;

      function request() {
        if (!frame) frame = requestAnimationFrame(draw);
      }

      function layout() {
        if (!root || !canvas) return;
        const rect = root.getBoundingClientRect();
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = rect.width;
        height = rect.height;
        canvas.width = Math.max(1, Math.round(width * ratio));
        canvas.height = Math.max(1, Math.round(height * ratio));
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        sets = Array.from(nodesRef.current.entries()).map(([id, node]) => {
          const boxes = boxesFor(node, rect);
          return {
            id,
            node,
            boxes,
            grains: makeGrains(
              boxes,
              id,
              density,
              node.hasAttribute("data-media"),
            ),
            revealed: node.dataset.revealed === "true",
            color: getComputedStyle(node).color,
          };
        });
      }

      function stir(grains: Grain[], step: number) {
        const pointer = pointerRef.current;
        for (const grain of grains) {
          if (pointer.active) {
            const x = grain.x + grain.offsetX;
            const y = grain.y + grain.offsetY;
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const distance = Math.hypot(dx, dy);
            if (distance > 0 && distance < POINTER_REACH) {
              const force = (1 - distance / POINTER_REACH) * 1.8;
              grain.offsetVX += (dx / distance) * force + pointer.vx * 0.045;
              grain.offsetVY += (dy / distance) * force + pointer.vy * 0.045;
            }
          }
          grain.offsetVX +=
            (-grain.offsetX * 0.2 - grain.offsetVX * 0.18) * step;
          grain.offsetVY +=
            (-grain.offsetY * 0.2 - grain.offsetVY * 0.18) * step;
          grain.offsetX += grain.offsetVX * step;
          grain.offsetY += grain.offsetVY * step;
        }
      }

      function draw(now: number) {
        frame = 0;
        const dt = previous ? Math.min(0.05, (now - previous) / 1000) : 0;
        const step = dt * 60;
        previous = now;
        ctx.clearRect(0, 0, width, height);

        for (const set of sets) {
          const wave = wavesRef.current.get(set.id);
          const hidingFront =
            wave && !wave.revealing
              ? Math.max(width, height) *
                (1 - (1 - clamp((now - wave.start) / WAVE_MS, 0, 1)) ** 3)
              : null;

          if (!set.revealed) {
            ctx.fillStyle = set.color;
            if (!reduced) stir(set.grains, step);
            for (const grain of set.grains) {
              const distance = wave
                ? Math.hypot(grain.x - wave.point.x, grain.y - wave.point.y)
                : 0;
              if (hidingFront !== null && distance > hidingFront) continue;
              if (!paused && !reduced && dt > 0) {
                const box = set.boxes[grain.box];
                if (!box) continue;
                grain.x += grain.vx * dt * speed;
                grain.y += grain.vy * dt * speed;
                if (grain.x < box.left || grain.x > box.right) {
                  grain.vx *= -1;
                  grain.x = clamp(grain.x, box.left, box.right);
                }
                if (grain.y < box.top || grain.y > box.bottom) {
                  grain.vy *= -1;
                  grain.y = clamp(grain.y, box.top, box.bottom);
                }
                grain.phase =
                  (grain.phase + grain.rate * dt * speed) % (Math.PI * 2);
              }
              const twinkle = 0.54 + Math.abs(Math.sin(grain.phase)) * 0.46;
              const settle =
                hidingFront === null
                  ? 1
                  : 0.16 + clamp((hidingFront - distance) / 36, 0, 1) * 0.84;
              ctx.globalAlpha = grain.alpha * twinkle * settle;
              const size = grain.size;
              ctx.fillRect(
                grain.x + grain.offsetX - size / 2,
                grain.y + grain.offsetY - size / 2,
                size,
                size,
              );
            }
          }

          if (wave?.revealing) {
            const progress = clamp((now - wave.start) / WAVE_MS, 0, 1);
            const front =
              Math.max(width, height) * (1 - (1 - progress) ** 3);
            ctx.fillStyle = wave.color;
            for (const grain of wave.grains) {
              const distance = Math.hypot(
                grain.x - wave.point.x,
                grain.y - wave.point.y,
              );
              if (!grain.release && distance <= front) grain.release = now;
              if (!grain.release) {
                ctx.globalAlpha = grain.alpha * 0.82;
                ctx.fillRect(
                  grain.x - grain.size / 2,
                  grain.y - grain.size / 2,
                  grain.size,
                  grain.size,
                );
                continue;
              }
              const age = (now - grain.release) / FLY_MS;
              if (age >= 1) continue;
              const dx = grain.x - wave.point.x;
              const dy = grain.y - wave.point.y;
              const length = Math.hypot(dx, dy) || 1;
              const travel = 88 * (1 - (1 - age) ** 3);
              ctx.globalAlpha = grain.alpha * (1 - age) ** 0.72;
              ctx.fillRect(
                grain.x + (dx / length) * travel - grain.size / 2,
                grain.y + (dy / length) * travel - grain.size / 2,
                grain.size,
                grain.size,
              );
            }
          }
        }

        for (const [id, wave] of wavesRef.current) {
          if (wave.revealing) {
            if (now - wave.start > WAVE_MS + FLY_MS + 80) {
              wavesRef.current.delete(id);
            }
          } else if (now - wave.start > WAVE_MS + 80) {
            wavesRef.current.delete(id);
          }
        }

        ctx.globalAlpha = 1;
        pointerRef.current.vx *= 0.76;
        pointerRef.current.vy *= 0.76;
        const hasHidden = sets.some((set) => !set.revealed);
        const moving =
          wavesRef.current.size > 0 ||
          now < interactingUntil ||
          (hasHidden && !paused && !reduced);
        if (visible && documentVisible && moving) request();
      }

      wakeRef.current = () => {
        interactingUntil = performance.now() + 420;
        request();
      };

      layout();
      request();

      const resize =
        typeof ResizeObserver === "undefined"
          ? null
          : new ResizeObserver(() => {
              layout();
              request();
            });
      resize?.observe(root);

      const theme = new MutationObserver(() => {
        layout();
        request();
      });
      theme.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "data-accent", "class"],
      });

      const intersection =
        typeof IntersectionObserver === "undefined"
          ? null
          : new IntersectionObserver(([entry]) => {
              visible = entry?.isIntersecting ?? true;
              if (visible) request();
            });
      intersection?.observe(root);

      const onMotionChange = (event: MediaQueryListEvent) => {
        reduced = event.matches;
        layout();
        request();
      };
      motionPreference.addEventListener("change", onMotionChange);

      const onFonts = () => {
        layout();
        request();
      };
      document.fonts?.addEventListener("loadingdone", onFonts);

      const onVisibility = () => {
        documentVisible = !document.hidden;
        if (documentVisible) request();
      };
      document.addEventListener("visibilitychange", onVisibility);

      return () => {
        cancelAnimationFrame(frame);
        resize?.disconnect();
        theme.disconnect();
        intersection?.disconnect();
        motionPreference.removeEventListener("change", onMotionChange);
        document.fonts?.removeEventListener("loadingdone", onFonts);
        document.removeEventListener("visibilitychange", onVisibility);
      };
    }, [density, paused, speed, version]);

    return (
      <ScopeContext.Provider value={api}>
        <div
          {...props}
          ref={rootRef}
          className={cx(styles.scope, className)}
          onPointerMove={(event) => {
            onPointerMove?.(event);
            if (event.pointerType === "touch") return;
            const rect = event.currentTarget.getBoundingClientRect();
            const nextX = event.clientX - rect.left;
            const nextY = event.clientY - rect.top;
            const pointer = pointerRef.current;
            pointer.vx = pointer.active ? nextX - pointer.x : 0;
            pointer.vy = pointer.active ? nextY - pointer.y : 0;
            pointer.x = nextX;
            pointer.y = nextY;
            pointer.active = true;
            wakeRef.current();
          }}
          onPointerLeave={(event) => {
            onPointerLeave?.(event);
            pointerRef.current.active = false;
            wakeRef.current();
          }}
        >
          {children ?? <SampleConversation accent={accent} />}
          <span className={styles.canvasHost} aria-hidden="true">
            <canvas ref={canvasRef} className={styles.canvas} />
          </span>
          <p
            className={styles.status}
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {announcement}
          </p>
        </div>
      </ScopeContext.Provider>
    );
  },
);

function setMediaOrigin(node: HTMLElement, point?: Point) {
  const rect = node.getBoundingClientRect();
  const x = point ? clamp(point.x, 0, rect.width) : rect.width / 2;
  const y = point ? clamp(point.y, 0, rect.height) : rect.height / 2;
  node.style.setProperty("--veil-x", `${x}px`);
  node.style.setProperty("--veil-y", `${y}px`);
}

export const Spoiler = React.forwardRef<HTMLSpanElement, SpoilerProps>(
  function Spoiler(
    {
      children,
      revealed: revealedProp,
      defaultRevealed = false,
      onRevealedChange,
      media = false,
      label = "spoiler",
      className,
      ...props
    },
    forwardedRef,
  ) {
    const scope = React.useContext(ScopeContext);
    const rootRef = React.useRef<HTMLSpanElement>(null);
    const id = React.useId();
    const [internalRevealed, setInternalRevealed] = React.useState(defaultRevealed);
    const revealed = revealedProp ?? internalRevealed;
    const previousRevealed = React.useRef(revealed);
    const pointRef = React.useRef<Point | undefined>(undefined);

    React.useImperativeHandle(forwardedRef, () => rootRef.current as HTMLSpanElement);

    React.useEffect(() => {
      const node = rootRef.current;
      if (!node || !scope) return;
      return scope.register(id, node);
    }, [id, scope]);

    React.useEffect(() => {
      if (previousRevealed.current === revealed) return;
      previousRevealed.current = revealed;
      const node = rootRef.current;
      if (node && media) setMediaOrigin(node, pointRef.current);
      if (node && scope) scope.burst(id, node, revealed, pointRef.current);
      scope?.announce(label, revealed);
      pointRef.current = undefined;
    }, [id, label, media, revealed, scope]);

    const toggle = (point?: Point) => {
      const next = !revealed;
      pointRef.current = point;
      if (revealedProp === undefined) setInternalRevealed(next);
      onRevealedChange?.(next);
    };

    return (
      <span
        {...props}
        ref={rootRef}
        className={cx(styles.spoiler, media && styles.media, className)}
        role="button"
        tabIndex={0}
        aria-pressed={revealed}
        aria-label={revealed ? undefined : `Reveal ${label}`}
        data-revealed={String(revealed)}
        data-media={media || undefined}
        onClick={(event) => {
          const root = rootRef.current;
          if (!root) return;
          const rect = root.getBoundingClientRect();
          const point = {
            x: event.clientX - rect.left,
            y: event.clientY - rect.top,
          };
          if (media) setMediaOrigin(root, point);
          toggle(point);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          const root = rootRef.current;
          if (root && media) setMediaOrigin(root);
          toggle();
        }}
      >
        <span className={styles.content} aria-hidden={!revealed ? true : undefined}>
          {children}
        </span>
        {media ? <span className={styles.veil} aria-hidden="true" /> : null}
      </span>
    );
  },
);

SpoilerDust.displayName = "SpoilerDust";
Spoiler.displayName = "Spoiler";
