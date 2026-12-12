"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import type { CSSProperties, PointerEvent } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import styles from "./wave-text.module.css";

export type WaveTextVariant = "wave" | "bounce" | "scatter";

export interface WaveTextHandle {
  /** Sends a wave through the line, starting at a letter index (0 by default). */
  play: (from?: number) => void;
}

export interface WaveTextProps {
  /** The label to animate. Keep it to a heading or one short line. */
  children: string;
  /** The shape the letters ride. Switching it settles the letters instead of replaying. Defaults to "wave". */
  variant?: WaveTextVariant;
  /** Ripple on pointer move: entering sends a wave through the line, moving along it pushes a short swell. Defaults to true. */
  hover?: boolean;
  /** Play once when the text scrolls into view. Defaults to true. */
  playOnView?: boolean;
  /** Element rendered as the outer wrapper. Defaults to "span". */
  as?: "span" | "p" | "h1" | "h2" | "h3";
  className?: string;
  style?: CSSProperties;
  id?: string;
}

/** Where a letter sits and where it is heading: offsets in em, rotation in degrees, velocities per second. */
interface Body {
  y: number;
  vy: number;
  x: number;
  vx: number;
  r: number;
  vr: number;
  s: number;
  vs: number;
  active: boolean;
}

/** An impulse waiting for its turn, so a kick travels along the line instead of hitting every letter at once. */
interface Kick {
  at: number;
  i: number;
  strength: number;
  dir: number;
}

const REST: Body = { y: 0, vy: 0, x: 0, r: 0, vr: 0, s: 0, vs: 0, active: false, vx: 0 };
/** Peak lift as a fraction of the font size, and the seconds between two neighbouring letters. */
const AMPLITUDE = .4;
const STAGGER = .032;

/** Splits into user perceived characters, so an emoji or an accented pair is never torn in two. */
function graphemes(text: string) {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), part => part.segment);
  }
  return Array.from(text);
}

/** Stable pseudo random per letter, so a scatter looks lively without being different on every replay. */
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * A line of text whose letters each ride their own damped spring: a pointer sends an impulse out from the letter under it, and the
 * impulses overlap instead of replaying one curve, so sliding along the line feels like pushing through water. Entering the text
 * sweeps the whole line, moving along it pushes a short swell, and the text sweeps once when it scrolls into view. `wave` rises and
 * settles, `bounce` hops and squashes where it lands, `scatter` knocks letters loose and pulls them home.
 * The letters are decorative: assistive technology reads the plain text.
 */
export const WaveText = forwardRef<WaveTextHandle, WaveTextProps>(function WaveText(
  { children, variant = "wave", hover = true, playOnView = true, as = "span", className, style, id },
  ref,
) {
  const Tag = as;
  const reduced = Boolean(useReducedMotion());
  const root = useRef<HTMLElement>(null);
  const inView = useInView(root, { once: true, amount: .6 });
  const letters = useRef<(HTMLSpanElement | null)[]>([]);
  const bodies = useRef<Body[]>([]);
  const queue = useRef<Kick[]>([]);
  // One loop for the whole line: its frame handle, the previous frame time, the letter under the pointer, and a scatter counter.
  const frame = useRef({ raf: 0, last: 0, hovered: -1, kicks: 0 });
  const loop = useRef<FrameRequestCallback>(() => {});
  // The loop reads the shape and the motion preference from here, so changing either never restarts it mid flight.
  const config = useRef({ variant, reduced });
  useEffect(() => {
    config.current = { variant, reduced };
  }, [variant, reduced]);

  // Words stay whole, so a line only breaks between them and never inside a wave.
  const words = useMemo(() => {
    let index = 0;
    return children
      .split(/(\s+)/)
      .filter(Boolean)
      .map(part =>
        /^\s+$/.test(part)
          ? { space: true as const, text: part, chars: [] }
          : { space: false as const, text: part, chars: graphemes(part).map(char => ({ char, index: index++ })) },
      );
  }, [children]);
  const total = words.reduce((count, word) => count + word.chars.length, 0);

  const paint = useCallback((i: number, body: Body) => {
    const element = letters.current[i];
    if (!element) return;
    let sx = 1;
    let sy = 1;
    if (config.current.variant === "bounce") {
      // Stretch while flying, squash where it lands.
      const stretch = Math.min(.18, Math.abs(body.vy) * .012);
      sx = 1 + body.s * .55 - stretch * .5;
      sy = 1 - body.s + stretch;
    }
    element.style.transform = `translate3d(${body.x.toFixed(4)}em, ${body.y.toFixed(4)}em, 0) rotate(${body.r.toFixed(2)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    // The farther a letter travels from home, the more of the tint it takes.
    const lift = Math.min(1, Math.hypot(body.x, body.y) / Math.max(.05, AMPLITUDE * .7));
    element.style.setProperty("--wave-lift", lift < .01 ? "0" : lift.toFixed(3));
  }, []);

  const tick = useCallback((now: number) => {
    const state = frame.current;
    // Cap the step, so a dropped frame never throws a letter across the line.
    const dt = Math.min(.032, (now - (state.last || now)) / 1000) || 1 / 60;
    state.last = now;
    const kind = config.current.variant;

    // Deliver the impulses that are due; whatever is still waiting keeps the loop alive.
    const due = queue.current.filter(kick => kick.at <= now);
    if (due.length) queue.current = queue.current.filter(kick => kick.at > now);
    for (const kick of due) {
      const body = bodies.current[kick.i];
      if (!body) continue;
      const strength = kick.strength;
      body.active = true;
      if (kind === "wave") {
        // Velocity is set rather than added, so a pointer lingering on a letter cannot pump it higher and higher.
        body.vy = Math.min(body.vy, -AMPLITUDE * 19 * strength);
        body.vr = Math.abs(body.vr) > Math.abs(kick.dir * 90 * strength) ? body.vr : kick.dir * 90 * strength;
      } else if (kind === "bounce") {
        if (body.y > -.04 && body.vy > -1) {
          body.vy = -Math.sqrt(2 * 70 * AMPLITUDE * 1.5) * Math.max(.45, strength);
          body.vs -= 4 * strength;
        }
      } else {
        // Scatter picks an angle by chance, so the letters leave in different directions instead of as one row.
        const angle = (hash(kick.i + (state.kicks++ % 7) * 13) - .5) * Math.PI * .9 - Math.PI / 2;
        const force = AMPLITUDE * 15 * strength;
        body.vx = Math.cos(angle) * force;
        body.vy = Math.min(body.vy, Math.sin(angle) * force);
        body.vr = (hash(kick.i * 3.1 + state.kicks) - .5) * 520 * strength;
      }
    }

    let busy = queue.current.length > 0;
    // Three substeps keep a stiff spring stable at animation frame rate.
    const steps = 3;
    const step = dt / steps;
    bodies.current.forEach((body, i) => {
      if (!body.active) return;
      for (let n = 0; n < steps; n++) {
        if (kind === "bounce") {
          body.vy += 70 * step;
          body.y += body.vy * step;
          if (body.y > 0) {
            const impact = body.vy;
            body.y = 0;
            body.vy = impact > 1.4 ? -impact * .34 : 0;
            body.vs += impact * .55;
          }
          body.vs += (-640 * body.s - 20 * body.vs) * step;
          body.s += body.vs * step;
          body.x = 0;
          body.r = 0;
        } else {
          const stiffness = kind === "wave" ? 230 : 150;
          const damping = kind === "wave" ? 13 : 10.5;
          body.vy += (-stiffness * body.y - damping * body.vy) * step;
          body.y += body.vy * step;
          body.vx += (-stiffness * body.x - damping * body.vx) * step;
          body.x += body.vx * step;
          body.vr += (-stiffness * body.r - damping * body.vr) * step;
          body.r += body.vr * step;
          body.s = 0;
          body.vs = 0;
        }
      }
      const settled =
        Math.abs(body.y) < .0008 && Math.abs(body.vy) < .01 &&
        Math.abs(body.x) < .0008 && Math.abs(body.vx) < .01 &&
        Math.abs(body.r) < .02 && Math.abs(body.vr) < .5 &&
        Math.abs(body.s) < .0008 && Math.abs(body.vs) < .01;
      // A letter that has come to rest drops out of the loop until the next kick.
      if (settled) Object.assign(body, REST);
      else busy = true;
      paint(i, body);
    });

    if (busy) state.raf = requestAnimationFrame(loop.current);
    else {
      state.raf = 0;
      state.last = 0;
    }
  }, [paint]);

  useEffect(() => {
    loop.current = tick;
  }, [tick]);

  const wake = useCallback(() => {
    const state = frame.current;
    if (state.raf) return;
    state.last = 0;
    state.raf = requestAnimationFrame(tick);
  }, [tick]);

  // Keep one body per letter and put them back on the baseline when the text or the shape changes.
  useEffect(() => {
    bodies.current = Array.from({ length: total }, () => ({ ...REST }));
    queue.current = [];
    letters.current.slice(0, total).forEach(element => {
      if (!element) return;
      element.style.transform = "";
      element.style.removeProperty("--wave-lift");
    });
  }, [total, children, variant]);

  useEffect(() => () => cancelAnimationFrame(frame.current.raf), []);

  const ripple = useCallback((from: number, reach: number, falloff: number) => {
    if (config.current.reduced || !bodies.current.length) return;
    const now = performance.now();
    const gap = STAGGER * 1000;
    for (let i = 0; i < bodies.current.length; i++) {
      const distance = Math.abs(i - from);
      if (distance > reach) continue;
      queue.current.push({
        at: now + distance * gap,
        i,
        strength: Math.max(.25, 1 - distance * falloff),
        dir: i === from ? 0 : Math.sign(i - from),
      });
    }
    wake();
  }, [wake]);

  const play = useCallback((from = 0) => {
    ripple(Math.max(0, Math.min(total - 1, from)), Number.POSITIVE_INFINITY, 0);
  }, [ripple, total]);

  useImperativeHandle(ref, () => ({ play }), [play]);

  useEffect(() => {
    if (!playOnView || !inView) return;
    play(0);
  }, [inView, playOnView, play]);

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>("[data-wave-index]");
    if (!target) return;
    const index = Number(target.dataset.waveIndex);
    const state = frame.current;
    if (index === state.hovered) return;
    const entering = state.hovered === -1;
    state.hovered = index;
    // Entering sends a ripple through the whole line; moving along it pushes a short swell that follows the pointer.
    ripple(index, entering ? Number.POSITIVE_INFINITY : 2, entering ? .06 : .38);
  };

  return (
    <Tag
      ref={root as never}
      id={id}
      className={cx(styles.root, className)}
      style={style}
      data-variant={variant}
      onPointerMove={hover ? onPointerMove : undefined}
      onPointerLeave={hover ? () => { frame.current.hovered = -1; } : undefined}
    >
      <span className={styles.srOnly}>{children}</span>
      <span className={styles.letters} aria-hidden="true">
        {words.map((word, wordIndex) =>
          word.space ? (
            <span key={wordIndex}>{word.text}</span>
          ) : (
            <span key={wordIndex} className={styles.word}>
              {word.chars.map(letter => (
                <span
                  key={letter.index}
                  ref={element => {
                    letters.current[letter.index] = element;
                  }}
                  className={styles.letter}
                  data-wave-index={letter.index}
                >
                  {letter.char}
                </span>
              ))}
            </span>
          ),
        )}
      </span>
    </Tag>
  );
});