"use client";

import * as React from "react";
import { Check, Copy, RotateCcw } from "lucide-react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import { useCopyFeedback } from "../lib/use-copy-feedback";
import styles from "./prize-wheel.module.css";

export interface PrizeSegment {
  id?: string;
  label: string;
  detail?: string;
  code?: string;
  weight?: number;
  featured?: boolean;
}
export interface PrizeWheelProps {
  segments?: PrizeSegment[];
  title?: string;
  description?: string;
  labels?: Partial<typeof words>;
  pickWinner?: (segments: PrizeSegment[]) => number;
  onResult?: (segment: PrizeSegment, index: number) => void;
  once?: boolean;
  sizing?: "equal" | "weight";
  showOdds?: boolean;
  speed?: number;
  paused?: boolean;
  accent?: string;
  label?: string;
  className?: string;
  style?: React.CSSProperties;
}
const words = {
  spin: "Spin",
  again: "Spin again",
  done: "Claimed",
  copy: "Copy code",
  copied: "Copied",
  copyFailed: "Copy failed",
  odds: "Your chances",
  hint: "Flick the wheel, or hold Spin to wind it up.",
  weak: "Give it a faster flick, or press Spin.",
};
const rewards: PrizeSegment[] = [
  { label: "10% off", detail: "Off your first year of Pro", code: "SPIN-10OFF", weight: 30 },
  { label: "Free month", detail: "One month on us", code: "SPIN-MONTH", weight: 20 },
  { label: "20% off", detail: "Off your first year of Pro", code: "SPIN-20OFF", weight: 8 },
  {
    label: "Lifetime Pro",
    detail: "Lifetime access for one person",
    code: "SPIN-LIFE",
    weight: 1,
    featured: true,
  },
  { label: "15% off", detail: "Off your first year of Pro", code: "SPIN-15OFF", weight: 16 },
  { label: "Extra seat", detail: "One more teammate for a year", code: "SPIN-SEAT", weight: 10 },
  { label: "2x credits", detail: "Double credits this month", code: "SPIN-DOUBLE", weight: 10 },
  { label: "Priority help", detail: "Priority support for a year", code: "SPIN-HELP", weight: 5 },
];

const radians = Math.PI / 180;
const wrap = (angle: number) => ((angle % 360) + 360) % 360;
const shortest = (angle: number) => wrap(angle + 180) - 180;
const point = (angle: number, radius: number) => [
  240 + Math.sin(angle * radians) * radius,
  240 - Math.cos(angle * radians) * radius,
];

function slices(segments: PrizeSegment[], weighted: boolean) {
  const weights = segments.map(({ weight = 1 }) => (Number.isFinite(weight) ? Math.max(0, weight) : 0));
  const sum = weights.reduce((a, b) => a + b, 0);
  let start = 0;
  let cumulative = 0;
  return segments.map((item, index) => {
    const chance = sum ? weights[index] / sum : 1 / segments.length;
    const span = 360 * (weighted ? chance : 1 / segments.length);
    const end = start + span;
    cumulative += chance;
    const path =
      span >= 360
        ? "M240 46a194 194 0 1 1 0 388a194 194 0 1 1 0 -388"
        : [
            "M240 240L",
            ...point(start, 194),
            "A194 194 0",
            span > 180 ? 1 : 0,
            1,
            ...point(end, 194),
            "Z",
          ].join(" ");
    const slice = {
      item,
      start,
      span,
      path,
      middle: start + span / 2,
      cumulative,
      odds: `${+(chance * 100).toFixed(2)}%`,
    };
    start = end;
    return slice;
  });
}

type Throw = {
  from: number;
  travel: number;
  start: number;
  duration: number;
  index: number;
  prize: PrizeSegment;
};
type Pull = { start: number; base: number; pointer?: number };
type Drag = { id: number; base: number; last: number; samples: { at: number; angle: number }[] };

export const PrizeWheel = React.forwardRef<HTMLDivElement, PrizeWheelProps>(function PrizeWheel(
  {
    segments = rewards,
    title = "Spin for a reward",
    description = "Every spin wins something. Your code works at checkout.",
    labels,
    pickWinner,
    onResult,
    once = false,
    sizing = "equal",
    showOdds = true,
    speed = 1,
    paused = false,
    accent,
    label = "Prize wheel",
    className,
    style,
  },
  ref,
) {
  const copy = useCopyFeedback();
  const text = { ...words, ...labels };
  const face = React.useRef<HTMLDivElement>(null);
  const pointer = React.useRef<SVGGElement>(null);
  const ring = React.useRef<SVGCircleElement>(null);
  const card = React.useRef<HTMLDivElement>(null);
  const hub = React.useRef<HTMLButtonElement>(null);
  const spin = React.useRef<Throw | null>(null);
  const hold = React.useRef<Pull | null>(null);
  const drag = React.useRef<Drag | null>(null);
  const rotation = React.useRef(4);
  const [phase, setPhase] = React.useState<"idle" | "charging" | "dragging" | "spinning" | "won">("idle");
  const [winner, setWinner] = React.useState<Throw | null>(null);
  const [hint, setHint] = React.useState("");
  const visible = useInView(face);
  const reduced = useReducedMotion();
  const items = React.useMemo(() => segments.slice(0, 12), [segments]);
  const parts = React.useMemo(() => slices(items, sizing === "weight"), [items, sizing]);
  const locked = phase === "spinning" || (once && phase === "won") || items.length < 2;
  const uid = React.useId();
  const finish = React.useEffectEvent((result: Throw) => {
    spin.current = null;
    setPhase("won");
    setWinner(result);
    onResult?.(result.prize, result.index);
  });
  React.useLayoutEffect(() => {
    if (!winner || reduced || !card.current || !face.current) return;
    const from = face.current.parentElement!.getBoundingClientRect();
    const to = card.current.getBoundingClientRect();
    const dx = from.x + from.width / 2 - to.x - to.width / 2;
    const dy = from.y + from.height * 0.24 - to.y - to.height / 2;
    const flight = card.current.animate?.(
      [
        { transform: `translate(${dx}px,${dy}px) scale(.18)`, opacity: 0 },
        { transform: "translate(0,0) scale(1)", opacity: 1 },
      ],
      { duration: motionTokens.spring.morph.visualDuration * 1800, easing: "cubic-bezier(.2,.86,.32,1.08)" },
    );
    return () => flight?.cancel();
  }, [winner, reduced]);

  React.useEffect(() => {
    let frame = 0;
    let last = performance.now();
    let previous = rotation.current;
    let bend = 0;
    let velocity = 0;
    function tick(now: number) {
      const dt = Math.min(48, Math.max(0, now - last));
      last = now;
      const shot = spin.current;
      let charge = 0;
      let moving = Boolean(shot);
      if (shot) {
        const t = reduced ? 1 : Math.min(1, Math.max(0, (now - shot.start) / shot.duration));
        rotation.current = shot.from + shot.travel * (1 - (1 - t) ** 3);
        if (t === 1) finish(shot);
      } else if (hold.current) {
        charge = Math.min(1, (now - hold.current.start) / 1100);
        if (!reduced) rotation.current = hold.current.base - 28 * charge ** 2;
        moving = charge < 1;
      } else if (drag.current) moving = true;
      else if (phase === "idle" && visible && !paused && !reduced && speed) {
        rotation.current += dt * speed * 0.0035;
        moving = true;
      }
      if (ring.current) ring.current.style.strokeDashoffset = String(1 - charge);
      if (face.current) face.current.style.transform = `rotate(${rotation.current}deg)`;
      // Subdivide fast motion so pegs cannot jump across the pointer between frames.
      const distance = rotation.current - previous;
      const steps = Math.min(48, Math.max(1, Math.ceil(Math.abs(distance) / 2), Math.ceil(dt / 6)));
      if (!reduced)
        for (let i = 1; i <= steps; i++) {
          const angle = previous + (distance * i) / steps;
          const h = dt / (steps * 1000);
          velocity += (-2000 * bend - 36 * velocity) * h;
          bend += velocity * h;
          for (const part of parts) {
            const gap = shortest(angle + part.start);
            if (Math.abs(gap) > 4 || !distance) continue;
            const sign = Math.sign(distance);
            const push = (gap * sign + 4) * 3.6;
            if (bend * sign < push) {
              bend = sign * push;
              velocity = 0;
            }
          }
        }
      previous = rotation.current;
      pointer.current?.setAttribute("transform", `rotate(${reduced ? 0 : -bend} 240 10)`);
      if (moving || Math.abs(bend) > 0.02 || Math.abs(velocity) > 0.2) frame = requestAnimationFrame(tick);
    }
    tick(last);
    return () => cancelAnimationFrame(frame);
  }, [parts, phase, visible, paused, speed, reduced]);

  function launch(velocity: number) {
    if (locked || spin.current) return;
    const draw = Math.random();
    let index: number;
    try {
      index = pickWinner ? pickWinner(items) : parts.findIndex((p) => p.cumulative > draw);
    } catch {
      index = -1;
    }
    const part = parts[index];
    if (!part || part.span <= 0) {
      setPhase(winner ? "won" : "idle");
      setHint("Reward unavailable. Try again.");
      return;
    }
    const direction = Math.sign(velocity) || 1;
    const speed = Math.max(0.55, Math.min(2.3, Math.abs(velocity)));
    const distance = wrap((-part.middle - rotation.current) * direction);
    const turns = Math.max(1, Math.round((speed * 1450 - distance) / 360));
    const travel = direction * (turns * 360 + distance);
    spin.current = {
      from: rotation.current,
      travel,
      start: performance.now(),
      duration: Math.abs((3 * travel) / speed),
      index,
      prize: part.item,
    };
    setHint("");
    copy.reset();
    setWinner(null);
    setPhase("spinning");
  }
  function wind(id?: number) {
    if (locked || drag.current || hold.current) return;
    hold.current = { start: performance.now(), base: rotation.current, pointer: id };
    setPhase("charging");
  }
  function release(id?: number) {
    const pull = hold.current;
    if (!pull || pull.pointer !== id) return;
    hold.current = null;
    launch(1.04 + Math.min(1, (performance.now() - pull.start) / 1100));
  }
  function cancel() {
    if (hold.current) rotation.current = hold.current.base;
    if (drag.current) rotation.current = drag.current.base;
    hold.current = null;
    drag.current = null;
    if (!spin.current) setPhase(winner ? "won" : "idle");
  }
  function angle(e: React.PointerEvent) {
    const box = e.currentTarget.parentElement!.getBoundingClientRect();
    return Math.atan2(e.clientY - box.y - box.height / 2, e.clientX - box.x - box.width / 2) / radians;
  }
  const copyText =
    copy.state === "copied" ? text.copied : copy.state === "error" ? text.copyFailed : text.copy;
  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      className={cx(styles.root, className)}
      style={{ ...style, "--prize": accent } as React.CSSProperties}
    >
      <div className={styles.layout}>
        <div className={styles.stage}>
          <div
            className={styles.face}
            ref={face}
            role="img"
            aria-label={parts.map((p) => `${p.item.label} ${p.odds}`).join(", ")}
            data-won={Boolean(winner) || undefined}
            onPointerCancel={cancel}
            onPointerDown={(e) => {
              if (locked || hold.current || drag.current || e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = {
                id: e.pointerId,
                base: rotation.current,
                last: angle(e),
                samples: [{ at: e.timeStamp, angle: rotation.current }],
              };
              setPhase("dragging");
            }}
            onPointerMove={(e) => {
              const pull = drag.current;
              if (pull?.id !== e.pointerId) return;
              const next = angle(e);
              rotation.current += shortest(next - pull.last);
              pull.last = next;
              pull.samples = pull.samples.filter((s) => e.timeStamp - s.at <= 100);
              pull.samples.push({ at: e.timeStamp, angle: rotation.current });
            }}
            onPointerUp={(e) => {
              const pull = drag.current;
              if (pull?.id !== e.pointerId) return;
              drag.current = null;
              const sample = pull.samples.find((s) => e.timeStamp - s.at <= 130);
              const velocity = sample
                ? (rotation.current - sample.angle) / Math.max(8, e.timeStamp - sample.at)
                : 0;
              if (Math.abs(velocity) > 0.12) launch(velocity);
              else {
                setHint(text.weak);
                rotation.current = pull.base;
                cancel();
              }
            }}
          >
            <svg viewBox="0 0 480 480" aria-hidden="true">
              <circle cx="240" cy="240" r="213" className={styles.rim} />
              {parts.map(({ item, start, span, middle, path }, i) => (
                <g key={item.id ?? i} data-featured={item.featured} data-selected={i === winner?.index}>
                  <path d={path} className={styles.slice} />
                  {span > 10 && (
                    <text x="376" y="245" transform={`rotate(${middle - 90} 240 240)`} textAnchor="middle">
                      {item.label.length > 15 ? `${item.label.slice(0, 14)}…` : item.label}
                    </text>
                  )}
                  <circle className={styles.peg} cx={point(start, 204)[0]} cy={point(start, 204)[1]} r="4" />
                </g>
              ))}
            </svg>
          </div>
          <svg className={styles.pointer} viewBox="0 0 480 480" aria-hidden="true">
            <g ref={pointer}>
              <path d="M232 11a8 8 0 1 1 16 0l-6 26q-2 4-4 0Z" />
              <circle cx="240" cy="11" r="3" />
            </g>
            <circle
              ref={ring}
              cx="240"
              cy="240"
              r="62"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              pathLength="1"
              strokeDasharray="1"
              strokeDashoffset="1"
              transform="rotate(-90 240 240)"
            />
          </svg>
          <motion.button
            ref={hub}
            aria-label={once && winner ? text.done : `${text.spin} the wheel`}
            aria-disabled={locked}
            className={styles.hub}
            type="button"
            aria-describedby={uid}
            whileTap={reduced || locked ? undefined : { scale: 0.96 }}
            transition={motionTokens.spring.snappy}
            onPointerDown={(e) => {
              if (e.button === 0) {
                e.currentTarget.setPointerCapture(e.pointerId);
                wind(e.pointerId);
              }
            }}
            onPointerUp={(e) => release(e.pointerId)}
            onPointerCancel={cancel}
            onBlur={() => {
              if (hold.current) cancel();
            }}
            onKeyDown={(e) => {
              if ([" ", "Enter"].includes(e.key)) {
                e.preventDefault();
                if (!e.repeat) wind();
              }
            }}
            onKeyUp={(e) => {
              if ([" ", "Enter"].includes(e.key)) {
                e.preventDefault();
                release();
              }
            }}
            onClick={(e) => {
              if (!e.detail && !hold.current) launch(1.35);
            }}
          >
            {once && winner ? text.done : text.spin}
          </motion.button>
        </div>
        <div className={styles.panel}>
          <div className={styles.slot}>
            {winner ? (
              <div ref={card} className={styles.reward}>
                <strong>{winner.prize.label}</strong>
                <p>{winner.prize.detail}</p>
                {winner.prize.code && (
                  <div className={styles.code}>
                    <code>{winner.prize.code}</code>
                    <button
                      type="button"
                      aria-label={`${copyText} ${winner.prize.code}`}
                      onClick={() => copy.copy(winner.prize.code ?? "")}
                    >
                      {copy.state === "copied" ? <Check size={14} /> : <Copy size={14} />}
                      {copyText}
                    </button>
                  </div>
                )}
                {!once && (
                  <button
                    type="button"
                    onClick={() => {
                      hub.current?.focus();
                      launch(1.4);
                    }}
                  >
                    <RotateCcw size={15} />
                    {text.again}
                  </button>
                )}
              </div>
            ) : (
              <div className={styles.intro}>
                <strong>{title}</strong>
                <p>{description}</p>
                <span>{hint || text.hint}</span>
              </div>
            )}
          </div>
          {showOdds && (
            <div className={styles.odds}>
              <strong>{text.odds}</strong>
              <ul>
                {parts.map(({ item, odds }, i) => (
                  <li key={item.id ?? i} data-selected={winner?.index === i}>
                    {winner?.index === i && <Check size={14} />}
                    {item.label}
                    <span>{odds}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      <span id={uid} className={styles.hidden} role="status">
        {phase === "spinning"
          ? "Spinning"
          : winner
            ? `You won ${winner.prize.label}. ${winner.prize.code?.split("").join(" ") ?? ""}`
            : hint || text.hint}
        {copy.state !== "idle" && copyText}
      </span>
    </div>
  );
});
