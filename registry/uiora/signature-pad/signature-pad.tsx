"use client";

import { forwardRef, useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import type { Transition } from "motion/react";
import { Check, Download, Eraser, Play, Redo2, Square, Undo2, X } from "lucide-react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./signature-pad.module.css";

/** A sampled point: position in pad units, pen pressure between 0 and 1 (or -1 when the device has none), and ms since the stroke began. */
export interface InkPoint {
  x: number;
  y: number;
  p: number;
  t: number;
}

export type InkColor = "black" | "blue" | "violet";
export type InkWidth = "fine" | "medium" | "bold";

export interface InkStroke {
  id: string;
  color: InkColor;
  width: InkWidth;
  /** Milliseconds when the stroke started, used to replay strokes in their original rhythm. */
  at: number;
  points: InkPoint[];
}

export interface OutlineOptions {
  size: number;
  thinning?: number;
  streamline?: number;
  simulatePressure?: boolean;
  taperStart?: number;
  taperEnd?: number;
  last?: boolean;
}

export const PAD_WIDTH = 600;
export const PAD_HEIGHT = 260;

const INK: Record<InkColor, { label: string; export: string }> = {
  black: { label: "Black ink", export: "#17171a" },
  blue: { label: "Blue ink", export: "#1d3fae" },
  violet: { label: "Violet ink", export: "#5b35c8" },
};
const WIDTHS: Record<InkWidth, { label: string; size: number }> = {
  fine: { label: "Fine tip", size: 3.4 },
  medium: { label: "Medium tip", size: 5.6 },
  bold: { label: "Bold tip", size: 8.4 },
};
const COLORS = Object.keys(INK) as InkColor[];
const SIZES = Object.keys(WIDTHS) as InkWidth[];

type Vec = [number, number];
const add = (a: Vec, b: Vec): Vec => [a[0] + b[0], a[1] + b[1]];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1]];
const mul = (a: Vec, n: number): Vec => [a[0] * n, a[1] * n];
const lerp = (a: Vec, b: Vec, t: number): Vec => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const dist = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const norm = (a: Vec): Vec => {
  const length = Math.hypot(a[0], a[1]);
  return length ? [a[0] / length, a[1] / length] : [0, 0];
};
const perp = (a: Vec): Vec => [a[1], -a[0]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1];
const rotAround = (point: Vec, center: Vec, angle: number): Vec => {
  const s = Math.sin(angle);
  const c = Math.cos(angle);
  const px = point[0] - center[0];
  const py = point[1] - center[1];
  return [px * c - py * s + center[0], px * s + py * c + center[1]];
};
const easeOut = (t: number) => t * (2 - t);

/**
 * Turns sampled points into the outline of a variable width stroke. Points are streamlined toward the pointer,
 * width follows pen pressure or, for a mouse or finger, speed, both ends taper, and sharp turns get round joins.
 */
export function getStrokeOutline(input: InkPoint[], options: OutlineOptions): Vec[] {
  const { size, thinning = 0.62, streamline = 0.42, simulatePressure = true, taperStart = 0, taperEnd = 0, last = true } = options;
  const head = input[0];
  if (!head) return [];
  const usePen = !simulatePressure && input.some((point) => point.p > 0);

  const points: { at: Vec; pressure: number; length: number; vector: Vec }[] = [];
  let previous: Vec = [head.x, head.y];
  let length = 0;
  const start = { at: previous, pressure: usePen ? head.p : 0.5, length: 0, vector: [1, 0] as Vec };
  points.push(start);
  for (let index = 1; index < input.length; index++) {
    const sample = input[index] as InkPoint;
    const raw: Vec = [sample.x, sample.y];
    const at = index === input.length - 1 && last ? raw : lerp(previous, raw, 1 - streamline);
    const step = dist(at, previous);
    if (step < 0.4) continue;
    length += step;
    points.push({ at, pressure: usePen ? sample.p : 0.5, length, vector: norm(sub(previous, at)) });
    previous = at;
  }
  const second = points[1];
  if (second) start.vector = second.vector;
  const total = length;

  if (points.length === 1) {
    const radius = Math.max(0.6, size * (0.5 - thinning * (0.5 - start.pressure)) * 0.9);
    return Array.from({ length: 18 }, (_, index) =>
      add(start.at, mul([Math.cos((index / 18) * Math.PI * 2), Math.sin((index / 18) * Math.PI * 2)], radius)),
    );
  }

  const left: Vec[] = [];
  const right: Vec[] = [];
  let pressure = start.pressure;
  let previousVector = start.vector;
  for (let index = 0; index < points.length; index++) {
    const point = points[index] as { at: Vec; pressure: number; length: number; vector: Vec };
    if (!usePen) {
      const step = index === 0 ? 0 : dist(point.at, (points[index - 1] as { at: Vec }).at);
      const speed = Math.min(1, step / size);
      const target = Math.min(1, 1 - speed);
      pressure = Math.min(1, pressure + (target - pressure) * speed * 0.3);
    } else {
      pressure = point.pressure;
    }
    let radius = Math.max(0.25, size * (0.5 - thinning * (0.5 - pressure)));
    const ts = taperStart ? easeOut(Math.min(1, point.length / taperStart)) : 1;
    const te = taperEnd && last ? easeOut(Math.min(1, (total - point.length) / taperEnd)) : 1;
    radius = Math.max(0.12 * size, radius * Math.min(ts, te));

    const next = points[index + 1]?.vector ?? point.vector;
    const offset = mul(perp(lerp(next, point.vector, 0.5)), radius);
    if (index > 0 && index < points.length - 1 && dot(point.vector, next) < -0.2) {
      const corner = mul(perp(previousVector), radius);
      for (let t = 0; t <= 1; t += 1 / 12) {
        left.push(rotAround(sub(point.at, corner), point.at, Math.PI * t));
        right.push(rotAround(add(point.at, corner), point.at, -Math.PI * t));
      }
    } else {
      left.push(sub(point.at, offset));
      right.push(add(point.at, offset));
    }
    previousVector = point.vector;
  }

  const cap = (center: Vec, from: Vec, to: Vec, away: Vec) => {
    const out: Vec[] = [];
    const radius = dist(center, from);
    const startAngle = Math.atan2(from[1] - center[1], from[0] - center[0]);
    const mid = startAngle + Math.PI / 2;
    const sign = dot([Math.cos(mid), Math.sin(mid)], away) >= 0 ? 1 : -1;
    for (let k = 1; k < 12; k++) {
      const angle = startAngle + (sign * Math.PI * k) / 12;
      out.push([center[0] + Math.cos(angle) * radius, center[1] + Math.sin(angle) * radius]);
    }
    out.push(to);
    return out;
  };
  const end = points[points.length - 1] as { at: Vec; vector: Vec };
  const endCap = cap(end.at, left[left.length - 1] as Vec, right[right.length - 1] as Vec, mul(end.vector, -1));
  const startCap = cap(start.at, right[0] as Vec, left[0] as Vec, start.vector);
  return [...left, ...endCap, ...right.reverse(), ...startCap];
}

const round = (value: number) => Math.round(value * 100) / 100;

export function outlineToPath(points: Vec[]) {
  return `${points.map(([x, y], index) => `${index ? "L" : "M"}${round(x)},${round(y)}`).join("")}Z`;
}

function strokeOptions(stroke: Pick<InkStroke, "width" | "points">, last: boolean): OutlineOptions {
  const nib = WIDTHS[stroke.width].size;
  return { size: nib, thinning: 0.62, streamline: 0.42, simulatePressure: true, taperStart: nib * 1.6, taperEnd: nib * 2.2, last };
}

export function strokePath(stroke: Pick<InkStroke, "width" | "points">, upTo = Number.POSITIVE_INFINITY) {
  const points = upTo === Number.POSITIVE_INFINITY ? stroke.points : stroke.points.filter((point) => point.t <= upTo);
  return outlineToPath(getStrokeOutline(points, strokeOptions(stroke, upTo === Number.POSITIVE_INFINITY)));
}

function inkBounds(strokes: InkStroke[]) {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const stroke of strokes) {
    const outline = getStrokeOutline(stroke.points, strokeOptions(stroke, true));
    for (const [x, y] of outline) {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null;
  const pad = 8;
  return { x: Math.floor(minX - pad), y: Math.floor(minY - pad), width: Math.ceil(maxX - minX + pad * 2), height: Math.ceil(maxY - minY + pad * 2) };
}

/** Standalone SVG cropped to the ink, with print colors that do not depend on the theme. */
export function signatureToSvg(strokes: InkStroke[]) {
  const bounds = inkBounds(strokes);
  if (!bounds) return "";
  const paths = strokes
    .map((stroke) => `<path d="${strokePath(stroke)}" fill="${INK[stroke.color].export}"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${bounds.width}" height="${bounds.height}" viewBox="${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}">${paths}</svg>`;
}

/** Transparent PNG cropped to the ink. Rejects when there is nothing to export. */
export function signatureToPng(strokes: InkStroke[], scale = 3): Promise<Blob> {
  const svg = signatureToSvg(strokes);
  const bounds = inkBounds(strokes);
  if (!svg || !bounds) return Promise.reject(new Error("The signature pad is empty"));
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  return new Promise<Blob>((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement("canvas");
      canvas.width = bounds.width * scale;
      canvas.height = bounds.height * scale;
      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("Could not export the image"));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not export the image"))), "image/png");
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not export the image"));
    };
    image.src = url;
  });
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface SignaturePadProps {
  /** Printed under the baseline, such as the signer's name. */
  signer?: string;
  /** Resting hint on the baseline before the first stroke. */
  hint?: string;
  defaultColor?: InkColor;
  defaultWidth?: InkWidth;
  /** Receives the strokes after every change. */
  onChange?: (strokes: InkStroke[]) => void;
  /** File name for exports, without extension. */
  fileName?: string;
  /** Accessible name of the drawing surface. */
  label?: string;
  className?: string;
}

interface History {
  past: InkStroke[][];
  present: InkStroke[];
  future: InkStroke[][];
  fresh: string | null;
}

type Saved = null | "png" | "svg" | "failed";

const { spring, duration, ease, blur } = motionTokens;
const subscribe = () => () => {};
function useReducedFlag() {
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  return Boolean(useReducedMotion()) && hydrated;
}

export const SignaturePad = forwardRef<HTMLDivElement, SignaturePadProps>(function SignaturePad(
  { signer, hint = "Sign here", defaultColor = "black", defaultWidth = "medium", onChange, fileName = "signature", label = "Signature pad", className },
  ref,
) {
  const uid = useId().replace(/[^a-zA-Z0-9-]/g, "");
  const reduced = useReducedFlag();
  const [history, setHistory] = useState<History>({ past: [], present: [], future: [], fresh: null });
  const [color, setColor] = useState<InkColor>(defaultColor);
  const [width, setWidth] = useState<InkWidth>(defaultWidth);
  const [drawing, setDrawing] = useState(false);
  const [wiping, setWiping] = useState(false);
  const [replay, setReplay] = useState<{ at: number; offsets: number[] } | null>(null);
  const [saved, setSaved] = useState<Saved>(null);
  const [status, setStatus] = useState("");

  const padRef = useRef<HTMLDivElement>(null);
  const inkRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<SVGPathElement>(null);
  const live = useRef<{ id: number; stroke: InkStroke; stamp: number } | null>(null);
  const replayFrame = useRef(0);
  const savedTimer = useRef(0);
  const wipeAnimation = useRef<{ stop: () => void; complete: () => void } | null>(null);
  const counter = useRef(0);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  const strokes = history.present;
  const empty = strokes.length === 0;
  const replaying = replay !== null;

  useEffect(() => {
    onChangeRef.current?.(strokes);
  }, [strokes]);
  useEffect(() => () => {
    cancelAnimationFrame(replayFrame.current);
    window.clearTimeout(savedTimer.current);
  }, []);

  const commit = useCallback((next: InkStroke[], fresh: string | null = null) => {
    setHistory((current) => ({ past: [...current.past, current.present].slice(-60), present: next, future: [], fresh }));
  }, []);

  const stopReplay = useCallback(() => {
    cancelAnimationFrame(replayFrame.current);
    setReplay(null);
  }, []);
  const settleWipe = useCallback(() => {
    wipeAnimation.current?.complete();
  }, []);

  function toPad(event: { clientX: number; clientY: number }) {
    const box = padRef.current?.getBoundingClientRect();
    if (!box) return { x: 0, y: 0 };
    return { x: ((event.clientX - box.left) / box.width) * PAD_WIDTH, y: ((event.clientY - box.top) / box.height) * PAD_HEIGHT };
  }

  function paintLive() {
    const current = live.current;
    if (!current || !liveRef.current) return;
    liveRef.current.setAttribute("d", outlineToPath(getStrokeOutline(current.stroke.points, strokeOptions(current.stroke, false))));
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (live.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.preventDefault();
    settleWipe();
    if (replaying) stopReplay();
    padRef.current?.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    const { x, y } = toPad(event);
    const now = event.nativeEvent.timeStamp;
    counter.current += 1;
    const pen = event.pointerType === "pen" && event.pressure > 0;
    live.current = {
      id: event.pointerId,
      stamp: event.nativeEvent.timeStamp,
      stroke: { id: `${uid}-${counter.current}`, color, width, at: now, points: [{ x, y, p: pen ? event.pressure : -1, t: 0 }] },
    };
    setDrawing(true);
    paintLive();
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const current = live.current;
    if (!current || current.id !== event.pointerId) return;
    const samples = typeof event.nativeEvent.getCoalescedEvents === "function" ? event.nativeEvent.getCoalescedEvents() : [];
    const list = samples.length ? samples : [event.nativeEvent];
    for (const sample of list) {
      const { x, y } = toPad(sample);
      const pen = sample.pointerType === "pen" && sample.pressure > 0;
      const last = current.stroke.points[current.stroke.points.length - 1] as InkPoint;
      current.stroke.points.push({ x, y, p: pen ? sample.pressure : -1, t: Math.max(last.t, sample.timeStamp - current.stamp) });
    }
    paintLive();
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const current = live.current;
    if (!current || current.id !== event.pointerId) return;
    live.current = null;
    commit([...strokes, current.stroke], current.stroke.id);
    liveRef.current?.setAttribute("d", "");
    setDrawing(false);
    setStatus(`Stroke added, ${strokes.length + 1} total`);
  }

  function undo() {
    if (!history.past.length || live.current) return;
    settleWipe();
    stopReplay();
    setHistory((current) =>
      current.past.length
        ? { past: current.past.slice(0, -1), present: current.past[current.past.length - 1] as InkStroke[], future: [current.present, ...current.future], fresh: null }
        : current,
    );
    setStatus("Undone");
  }

  function redo() {
    if (!history.future.length || live.current) return;
    settleWipe();
    stopReplay();
    setHistory((current) =>
      current.future.length
        ? { past: [...current.past, current.present], present: current.future[0] as InkStroke[], future: current.future.slice(1), fresh: null }
        : current,
    );
    setStatus("Redone");
  }

  function clear() {
    if (empty || wiping || live.current) return;
    stopReplay();
    const node = inkRef.current;
    const finish = () => {
      wipeAnimation.current = null;
      commit([]);
      setWiping(false);
      setStatus("Signature cleared; undo to restore");
      if (node) requestAnimationFrame(() => requestAnimationFrame(() => { node.style.clipPath = ""; }));
    };
    if (!node || reduced) {
      finish();
      return;
    }
    setWiping(true);
    const controls = animate(node, { clipPath: ["inset(0% 0% 0% 0%)", "inset(0% 0% 0% 100%)"] }, { duration: 0.56, ease: [...ease.inOut] });
    wipeAnimation.current = { stop: () => controls.stop(), complete: () => { controls.complete(); } };
    controls.then(finish, finish);
  }

  function toggleReplay() {
    if (replaying) {
      stopReplay();
      setStatus("Replay stopped");
      return;
    }
    if (empty) return;
    const gaps = strokes.slice(1).map((stroke, index) => {
      const previous = strokes[index] as InkStroke;
      const previousEnd = previous.at + ((previous.points[previous.points.length - 1] as InkPoint).t);
      return Math.min(600, Math.max(0, stroke.at - previousEnd));
    });
    const offsets: number[] = [];
    let total = 0;
    for (const stroke of strokes) {
      offsets.push(total);
      const lastPoint = stroke.points[stroke.points.length - 1] as InkPoint;
      total += lastPoint.t + (gaps[offsets.length - 1] ?? 0);
    }
    const scale = Math.min(1, 3200 / Math.max(1, total));
    const at = (index: number) => { const offset = offsets[index]; return offset === undefined ? 0 : offset * scale; };
    const finalOffsets = offsets.map((_, index) => at(index));
    const start = performance.now();
    setStatus("Replaying signature");
    const tick = (now: number) => {
      const elapsed = (now - start) / scale;
      if (elapsed >= total) {
        setReplay(null);
        setStatus("Replay finished");
        return;
      }
      setReplay({ at: elapsed, offsets: finalOffsets });
      replayFrame.current = requestAnimationFrame(tick);
    };
    setReplay({ at: 0, offsets: finalOffsets });
    replayFrame.current = requestAnimationFrame(tick);
  }

  async function save(kind: "png" | "svg") {
    if (empty) return;
    window.clearTimeout(savedTimer.current);
    try {
      const blob = kind === "svg" ? new Blob([signatureToSvg(strokes)], { type: "image/svg+xml" }) : await signatureToPng(strokes);
      download(blob, `${fileName}.${kind}`);
      setSaved(kind);
      setStatus(`Saved ${fileName}.${kind}`);
    } catch {
      setSaved("failed");
      setStatus("Export failed, please try again");
    }
    savedTimer.current = window.setTimeout(() => setSaved(null), 1800);
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const mod = event.metaKey || event.ctrlKey;
    const key = event.key.toLowerCase();
    if (mod && key === "z") {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    } else if (mod && key === "y") {
      event.preventDefault();
      redo();
    } else if (!mod && (event.key === "Delete" || event.key === "Backspace") && event.currentTarget === event.target) {
      event.preventDefault();
      clear();
    } else if (event.key === "Escape" && replaying) {
      stopReplay();
      setStatus("Replay stopped");
    }
  }

  // During replay each stroke shows only the part drawn so far, and the nib rides its newest point.
  let nib: InkPoint | null = null;
  let nibColor: InkColor = color;
  const visible: { stroke: InkStroke; d: string | null }[] = [];
  for (let index = 0; index < strokes.length; index++) {
    const stroke = strokes[index] as InkStroke;
    if (replay === null) {
      visible.push({ stroke, d: null });
      continue;
    }
    const local = replay.at - (replay.offsets[index] ?? 0);
    const lastT = (stroke.points[stroke.points.length - 1] as InkPoint).t;
    if (local < 0) {
      visible.push({ stroke, d: "" });
      continue;
    }
    if (local >= lastT) {
      visible.push({ stroke, d: null });
      continue;
    }
    nib = stroke.points.findLast((point) => point.t <= local) ?? (stroke.points[0] as InkPoint);
    nibColor = stroke.color;
    visible.push({ stroke, d: strokePath(stroke, local) });
  }
  const showHint = empty && !drawing && !wiping;
  const hintHidden = reduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.97, filter: `blur(${blur.soft}px)` };
  const t: Transition = reduced ? { duration: duration.instant } : spring.snappy;

  return (
    <div ref={ref} className={cx(styles.root, className)} data-ink={color}>
      <div
        ref={padRef}
        className={styles.pad}
        tabIndex={0}
        role="img"
        aria-roledescription="Signature pad"
        aria-label={`${label}. ${empty ? "Empty. " : `${strokes.length} strokes. `}Draw with a pointer, stylus, or finger.`}
        aria-describedby={`${uid}-keys`}
        data-drawing={drawing ? "" : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <div className={styles.guide} aria-hidden="true">
          <X className={styles.mark} size={14} strokeWidth={1.75} />
          <span className={styles.baseline} />
          {signer && <span className={styles.signer}>{signer}</span>}
          <AnimatePresence initial={false}>
            {showHint && (
              <motion.span
                key="hint"
                className={styles.hint}
                initial={hintHidden}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={{ ...hintHidden, transition: { duration: duration.fast, ease: [...ease.standard] } }}
                transition={reduced ? { duration: duration.instant } : { duration: duration.standard, ease: [...ease.enter] }}
              >
                {hint}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div ref={inkRef} className={styles.ink}>
          <svg viewBox={`0 0 ${PAD_WIDTH} ${PAD_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
            <AnimatePresence initial={false}>
              {visible.map(({ stroke, d }) => (
                <motion.path
                  key={stroke.id}
                  className={styles.stroke}
                  data-color={stroke.color}
                  d={d ?? strokePath(stroke)}
                  initial={history.fresh === stroke.id ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: wiping ? 0 : duration.standard, ease: [...ease.standard] } }}
                  transition={{ duration: duration.standard, ease: [...ease.standard] }}
                />
              ))}
            </AnimatePresence>
            <path ref={liveRef} className={styles.stroke} data-color={color} />
            {nib && <circle className={styles.nib} data-color={nibColor} cx={nib.x} cy={nib.y} r={WIDTHS[width].size * 0.9} />}
          </svg>
        </div>
        {wiping && (
          <motion.span
            className={styles.sweep}
            aria-hidden="true"
            initial={{ x: "0%", opacity: 0 }}
            animate={{ x: "100%", opacity: [0, 1, 1, 0] }}
            transition={{ duration: 0.56, ease: [...ease.inOut], opacity: { duration: 0.56, times: [0, 0.12, 0.85, 1] } }}
          />
        )}
      </div>

      <div className={styles.toolbar}>
        <div className={styles.group}>
          <Choice
            label="Ink color"
            options={COLORS}
            value={color}
            onChange={(next) => { setColor(next); setStatus(`Selected ${INK[next].label}`); }}
            layoutId={`${uid}-color`}
            reduced={reduced}
            render={(option) => <span className={styles.swatch} data-color={option} />}
            name={(option) => INK[option].label}
          />
          <span className={styles.divider} aria-hidden="true" />
          <Choice
            label="Stroke width"
            options={SIZES}
            value={width}
            onChange={(next) => { setWidth(next); setStatus(`Selected ${WIDTHS[next].label}`); }}
            layoutId={`${uid}-width`}
            reduced={reduced}
            render={(option) => <span className={styles.weight} style={{ width: WIDTHS[option].size + 2, height: WIDTHS[option].size + 2 }} />}
            name={(option) => WIDTHS[option].label}
          />
        </div>
        <div className={styles.group}>
          <IconButton label="Undo" onClick={undo} disabled={!history.past.length || wiping}><Undo2 size={18} strokeWidth={1.75} aria-hidden="true" /></IconButton>
          <IconButton label="Redo" onClick={redo} disabled={!history.future.length || wiping}><Redo2 size={18} strokeWidth={1.75} aria-hidden="true" /></IconButton>
          <IconButton label={replaying ? "Stop replay" : "Replay signature"} onClick={toggleReplay} disabled={empty || wiping} pressed={replaying}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={replaying ? "stop" : "play"} className={styles.swap} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={t}>
                {replaying ? <Square size={15} strokeWidth={1.75} aria-hidden="true" /> : <Play size={17} strokeWidth={1.75} aria-hidden="true" />}
              </motion.span>
            </AnimatePresence>
          </IconButton>
          <IconButton label="Clear signature" onClick={clear} disabled={empty || wiping}><Eraser size={18} strokeWidth={1.75} aria-hidden="true" /></IconButton>
        </div>
      </div>

      <div className={styles.exports}>
        <span className={styles.exportLabel}>Save as</span>
        {(["png", "svg"] as const).map((kind) => (
          <button key={kind} type="button" className={styles.export} onClick={() => void save(kind)} disabled={empty} aria-label={`Download ${kind.toUpperCase()}`}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={saved === kind ? "done" : saved === "failed" ? "failed" : "idle"}
                className={styles.exportContent}
                initial={{ opacity: 0, y: reduced ? 0 : 4, filter: reduced ? "blur(0px)" : `blur(${blur.subtle}px)` }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: reduced ? 0 : -4, transition: { duration: duration.instant } }}
                transition={reduced ? { duration: duration.instant } : { duration: duration.fast, ease: [...ease.enter] }}
              >
                {saved === kind ? (
                  <>
                    <Check size={15} strokeWidth={1.75} aria-hidden="true" />
                    Saved
                  </>
                ) : (
                  <>
                    <Download size={15} strokeWidth={1.75} aria-hidden="true" />
                    {kind.toUpperCase()}
                  </>
                )}
              </motion.span>
            </AnimatePresence>
          </button>
        ))}
      </div>
      <p id={`${uid}-keys`} className={styles.srOnly}>Press Control or Command + Z to undo, add Shift to redo, and Delete to clear.</p>
      <p className={styles.srOnly} role="status" aria-live="polite">{status}</p>
    </div>
  );
});

function IconButton({ label, onClick, disabled, pressed, children }: { label: string; onClick: () => void; disabled?: boolean; pressed?: boolean; children: ReactNode }) {
  return <button type="button" className={styles.iconButton} aria-label={label} title={label} onClick={onClick} disabled={disabled} aria-pressed={pressed}>{children}</button>;
}

/** A compact radio group whose highlight glides to the chosen option. Arrow keys move the choice. */
function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  render,
  name,
  layoutId,
  reduced,
}: {
  label: string;
  options: T[];
  value: T;
  onChange: (value: T) => void;
  render: (option: T) => ReactNode;
  name: (option: T) => string;
  layoutId: string;
  reduced: boolean;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
    const move = moves[event.key];
    if (move === undefined) return;
    event.preventDefault();
    const index = options.indexOf(value);
    const next = (index + move + options.length) % options.length;
    onChange(options[next] as T);
    refs.current[next]?.focus();
  }
  return (
    <div className={styles.choice} role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
      {options.map((option, index) => (
        <button
          key={option}
          ref={(node) => { refs.current[index] = node; }}
          type="button"
          role="radio"
          aria-checked={value === option}
          aria-label={name(option)}
          title={name(option)}
          tabIndex={value === option ? 0 : -1}
          className={styles.option}
          onClick={() => onChange(option)}
        >
          {value === option && (
            <motion.span
              layoutId={reduced ? undefined : layoutId}
              className={styles.selected}
              transition={reduced ? { duration: 0 } : spring.snappy}
            />
          )}
          {render(option)}
        </button>
      ))}
    </div>
  );
}
