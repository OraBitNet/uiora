"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { Eraser, MousePointer2, Pencil, Sparkles, Undo2 } from "lucide-react";
import { cx } from "../lib/cx";
import styles from "./cursor-trail-draw.module.css";

export type WhiteboardTool = "pen" | "laser";
export type WhiteboardShape = "freehand" | "line" | "circle" | "ellipse" | "rect" | "triangle" | "polygon";

export interface WhiteboardPoint {
  /** Board units, 0 to 1000 across the width. */
  x: number;
  y: number;
  /** 0 to 1; the pen thins below half pressure and swells above it. */
  pressure?: number;
}

export interface WhiteboardItem {
  id: string;
  shape: WhiteboardShape;
  color: string;
  width: number;
  points: WhiteboardPoint[];
}

export interface WhiteboardColor {
  id: string;
  label: string;
  value: string;
}

export interface CursorTrailDrawProps {
  /** Heading and accessible name of the board. */
  label?: string;
  /** Ink colors in the toolbar. */
  colors?: WhiteboardColor[];
  defaultTool?: WhiteboardTool;
  defaultSnap?: boolean;
  /** Pen size in CSS pixels at half pressure. */
  size?: number;
  /** 0 leaves the ink raw, 1 makes it trail the pointer heavily. */
  smoothing?: number;
  /** Milliseconds a laser trail takes to fade. */
  laserFade?: number;
  /** Plays a short sketch the first time the board rests empty. */
  intro?: boolean;
  /** Multiplies snap, laser and intro speed. */
  speed?: number;
  paused?: boolean;
  /** Any CSS color for the selected tool, laser and accent ink. */
  accent?: string;
  hint?: string;
  onChange?: (items: WhiteboardItem[]) => void;
  className?: string;
  style?: CSSProperties;
}

interface LiveStroke {
  points: WhiteboardPoint[];
  color: string;
  width: number;
}

interface LaserPoint {
  x: number;
  y: number;
  at: number;
}

interface SnapRun {
  itemId: string;
  from: WhiteboardPoint[];
  to: WhiteboardPoint[];
  shape: WhiteboardShape;
  width: number;
  color: string;
  started: number;
}

const BOARD_WIDTH = 1000;
const DEFAULT_COLORS: WhiteboardColor[] = [
  { id: "ink", label: "Ink", value: "var(--foreground)" },
  { id: "accent", label: "Accent", value: "var(--accent)" },
  { id: "red", label: "Red", value: "var(--danger)" },
];

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function distance(a: WhiteboardPoint, b: WhiteboardPoint) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function straightPath(points: WhiteboardPoint[], close = false) {
  if (!points.length) return "";
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 1; index < points.length; index++) path += ` L ${points[index].x} ${points[index].y}`;
  return close ? `${path} Z` : path;
}

/** Build a filled outline whose half-width follows pressure and tapers at both ends. */
function inkOutline(points: WhiteboardPoint[], width: number) {
  if (points.length < 2) return "";
  const left: WhiteboardPoint[] = [];
  const right: WhiteboardPoint[] = [];
  for (let index = 0; index < points.length; index++) {
    const point = points[index];
    const previous = points[Math.max(0, index - 1)];
    const next = points[Math.min(points.length - 1, index + 1)];
    const angle = Math.atan2(next.y - previous.y, next.x - previous.x);
    const t = index / (points.length - 1);
    const taper = Math.sin(Math.PI * clamp(t * 1.08, 0, 1)) ** 0.28;
    const pressure = 0.42 + (point.pressure ?? 0.5) * 1.05;
    const half = Math.max(0.4, width * pressure * taper) / 2;
    const nx = Math.cos(angle + Math.PI / 2) * half;
    const ny = Math.sin(angle + Math.PI / 2) * half;
    left.push({ x: point.x + nx, y: point.y + ny });
    right.push({ x: point.x - nx, y: point.y - ny });
  }
  return straightPath([...left, ...right.reverse()], true);
}

/** Ramer-Douglas-Peucker keeps the corners that matter for recognition. */
function simplify(points: WhiteboardPoint[], tolerance: number): WhiteboardPoint[] {
  if (points.length < 3) return points;
  const start = points[0];
  const end = points[points.length - 1];
  let index = -1;
  let max = 0;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy) || 1;
  for (let i = 1; i < points.length - 1; i++) {
    const point = points[i];
    const distanceToLine = Math.abs(dy * point.x - dx * point.y + end.x * start.y - end.y * start.x) / length;
    if (distanceToLine > max) {
      max = distanceToLine;
      index = i;
    }
  }
  if (max <= tolerance) return [start, end];
  const first = simplify(points.slice(0, index + 1), tolerance);
  const second = simplify(points.slice(index), tolerance);
  return [...first.slice(0, -1), ...second];
}

function resample(points: WhiteboardPoint[], count: number): WhiteboardPoint[] {
  if (points.length === 1) return Array.from({ length: count }, () => ({ ...points[0] }));
  const total = points.reduce((sum, point, index) => (index ? sum + distance(points[index - 1], point) : 0), 0);
  if (!total) return Array.from({ length: count }, () => ({ ...points[0] }));
  const output: WhiteboardPoint[] = [];
  let target = 0;
  let walked = 0;
  for (let index = 1; index < points.length; index++) {
    const segment = distance(points[index - 1], points[index]);
    while (output.length < count && target <= walked + segment) {
      const t = segment ? (target - walked) / segment : 0;
      output.push({
        x: points[index - 1].x + (points[index].x - points[index - 1].x) * t,
        y: points[index - 1].y + (points[index].y - points[index - 1].y) * t,
        pressure: points[index - 1].pressure,
      });
      target = (output.length / (count - 1)) * total;
    }
    walked += segment;
  }
  while (output.length < count) output.push({ ...points[points.length - 1] });
  return output;
}

function circlePoints(center: WhiteboardPoint, rx: number, ry: number, count = 48) {
  return Array.from({ length: count + 1 }, (_, index) => {
    const angle = (index / count) * Math.PI * 2;
    return { x: center.x + Math.cos(angle) * rx, y: center.y + Math.sin(angle) * ry, pressure: 0.5 };
  });
}

interface Recognition {
  shape: WhiteboardShape;
  points: WhiteboardPoint[];
}

/** Recognise lines, circles, ellipses, rectangles, triangles and rough quadrilaterals. */
function recognise(points: WhiteboardPoint[]): Recognition | null {
  if (points.length < 4) return null;
  const start = points[0];
  const end = points[points.length - 1];
  const box = points.reduce(
    (acc, point) => ({
      left: Math.min(acc.left, point.x),
      top: Math.min(acc.top, point.y),
      right: Math.max(acc.right, point.x),
      bottom: Math.max(acc.bottom, point.y),
    }),
    { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity },
  );
  const width = box.right - box.left;
  const height = box.bottom - box.top;
  if (width < 24 || height < 24) return null;
  const centre = { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
  const closed = distance(start, end) < Math.max(26, Math.hypot(width, height) * 0.28);
  const corners = simplify([...points], Math.max(6, Math.hypot(width, height) * 0.035));

  if (closed) {
    const radii = points.map(point => Math.hypot(point.x - centre.x, point.y - centre.y));
    const average = radii.reduce((sum, value) => sum + value, 0) / radii.length;
    const variance = radii.reduce((sum, value) => sum + (value - average) ** 2, 0) / radii.length;
    const round = average > 0 && Math.sqrt(variance) / average < 0.16;
    if (round) {
      const ratio = width / height;
      if (ratio > 0.82 && ratio < 1.22) {
        const radius = (width + height) / 4;
        return { shape: "circle", points: circlePoints(centre, radius, radius) };
      }
      return { shape: "ellipse", points: circlePoints(centre, width / 2, height / 2) };
    }
    if (corners.length === 4 || corners.length === 5) {
      const cornerPoints = corners.length === 5 ? corners.slice(0, 4) : corners;
      const aligned = cornerPoints.every(point => Math.abs(point.x - box.left) < width * 0.12 || Math.abs(point.x - box.right) < width * 0.12 || Math.abs(point.y - box.top) < height * 0.12 || Math.abs(point.y - box.bottom) < height * 0.12);
      if (aligned) {
        return {
          shape: "rect",
          points: [
            { x: box.left, y: box.top, pressure: 0.5 },
            { x: box.right, y: box.top, pressure: 0.5 },
            { x: box.right, y: box.bottom, pressure: 0.5 },
            { x: box.left, y: box.bottom, pressure: 0.5 },
            { x: box.left, y: box.top, pressure: 0.5 },
          ],
        };
      }
      return { shape: "polygon", points: [...cornerPoints, cornerPoints[0]] };
    }
    if (corners.length === 3) return { shape: "triangle", points: [...corners, corners[0]] };
    return null;
  }

  // An open stroke that never wanders far from its chord is a line.
  const chord = distance(start, end);
  if (chord > 40) {
    let deviation = 0;
    for (const point of points) {
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const length = Math.hypot(dx, dy) || 1;
      deviation = Math.max(deviation, Math.abs(dy * point.x - dx * point.y + end.x * start.y - end.y * start.x) / length);
    }
    if (deviation < Math.max(12, chord * 0.06)) {
      const angle = Math.atan2(end.y - start.y, end.x - start.x);
      const snapped = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
      const delta = Math.abs(angle - snapped);
      const finalAngle = delta < 0.14 ? snapped : angle;
      return {
        shape: "line",
        points: [
          { ...start, pressure: 0.5 },
          { x: start.x + Math.cos(finalAngle) * chord, y: start.y + Math.sin(finalAngle) * chord, pressure: 0.5 },
        ],
      };
    }
  }
  return null;
}

function pathForItem(item: WhiteboardItem) {
  if (item.shape === "freehand") return inkOutline(item.points, item.width);
  if (item.shape === "line") return straightPath(item.points);
  return straightPath(item.points, true);
}

export function CursorTrailDraw({
  label = "Whiteboard",
  colors = DEFAULT_COLORS,
  defaultTool = "pen",
  defaultSnap = true,
  size = 4,
  smoothing = 0.5,
  laserFade = 700,
  intro = true,
  speed = 1,
  paused = false,
  accent,
  hint = "Draw a rough circle, box or line. It snaps clean.",
  onChange,
  className,
  style,
}: CursorTrailDrawProps) {
  const uid = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const livePathRef = useRef<SVGPathElement>(null);
  const snapPathRef = useRef<SVGPathElement>(null);
  const laserPathRef = useRef<SVGPathElement>(null);
  const live = useRef<LiveStroke | null>(null);
  const laser = useRef<LaserPoint[]>([]);
  const frame = useRef(0);
  const laserFrame = useRef(0);
  const snap = useRef<SnapRun | null>(null);
  const penDownKeyboard = useRef(false);
  const introStarted = useRef(false);
  const reduced = useRef(false);
  const [items, setItems] = useState<WhiteboardItem[]>([]);
  const [tool, setTool] = useState<WhiteboardTool>(defaultTool);
  const [snapEnabled, setSnapEnabled] = useState(defaultSnap);
  const [colorId, setColorId] = useState(colors[0]?.id ?? "ink");
  const [introPreview, setIntroPreview] = useState<WhiteboardPoint[] | null>(null);
  const [cursor, setCursor] = useState<WhiteboardPoint>({ x: 500, y: 300 });
  const [surfaceFocused, setSurfaceFocused] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [snapNotice, setSnapNotice] = useState<{
    itemId: string;
    label: string;
    original: WhiteboardItem;
  } | null>(null);
  const [boardHeight, setBoardHeight] = useState(600);
  const selectedColor = colors.find(color => color.id === colorId) ?? colors[0] ?? DEFAULT_COLORS[0];
  const inkColor = selectedColor.value;

  useEffect(() => {
    if (!announcement) return;
    const timer = window.setTimeout(() => setAnnouncement(""), 1800);
    return () => window.clearTimeout(timer);
  }, [announcement]);

  useEffect(() => {
    if (!snapNotice) return;
    const timer = window.setTimeout(() => setSnapNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [snapNotice]);
  const toolAccent = accent ?? "var(--accent)";

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === "undefined") return;
    const measure = () => setBoardHeight(stage.clientWidth ? (stage.clientHeight / stage.clientWidth) * BOARD_WIDTH : 625);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const emit = useCallback((next: WhiteboardItem[]) => {
    setItems(next);
    onChange?.(next);
  }, [onChange]);

  const drawLaser = useCallback(() => {
    const path = laserPathRef.current;
    if (!path) return;
    const now = performance.now();
    laser.current = laser.current.filter(point => now - point.at < laserFade);
    if (!laser.current.length) {
      path.setAttribute("d", "");
      laserFrame.current = 0;
      return;
    }
    const segments: string[] = [];
    for (let index = 1; index < laser.current.length; index++) {
      const a = laser.current[index - 1];
      const b = laser.current[index];
      const age = (now - b.at) / laserFade;
      const thickness = Math.max(0.4, (1 - age) * 9);
      const nx = -(b.y - a.y);
      const ny = b.x - a.x;
      const length = Math.hypot(nx, ny) || 1;
      const ox = (nx / length) * thickness * 0.5;
      const oy = (ny / length) * thickness * 0.5;
      segments.push(`${a.x + ox} ${a.y + oy} L ${b.x + ox} ${b.y + oy} L ${b.x - ox} ${b.y - oy} L ${a.x - ox} ${a.y - oy} Z`);
    }
    path.setAttribute("d", segments.length ? `M ${segments.join(" M ")}` : "");
    path.setAttribute("fill", toolAccent);
    const head = laser.current[laser.current.length - 1];
    path.setAttribute("opacity", String(clamp(1 - (now - head.at) / laserFade)));
    laserFrame.current = laser.current.length > 1 ? requestAnimationFrame(drawLaser) : 0;
  }, [laserFade, toolAccent]);

  const pushLaser = useCallback((point: WhiteboardPoint) => {
    laser.current.push({ x: point.x, y: point.y, at: performance.now() });
    if (laser.current.length > 140) laser.current.shift();
    if (!laserFrame.current) laserFrame.current = requestAnimationFrame(drawLaser);
  }, [drawLaser]);

  const drawLive = useCallback(() => {
    frame.current = 0;
    const path = livePathRef.current;
    const stroke = live.current;
    if (!path) return;
    if (!stroke) {
      path.setAttribute("d", "");
      return;
    }
    path.setAttribute("d", inkOutline(stroke.points, stroke.width));
    path.setAttribute("fill", stroke.color);
  }, []);

  const queueLive = useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(drawLive);
  }, [drawLive]);

  const toBoard = useCallback((clientX: number, clientY: number): WhiteboardPoint => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: ((clientX - rect.left) / rect.width) * BOARD_WIDTH, y: ((clientY - rect.top) / rect.width) * BOARD_WIDTH };
  }, []);

  const finishStroke = useCallback(() => {
    const stroke = live.current;
    live.current = null;
    drawLive();
    if (!stroke || stroke.points.length < 2) return;
    const width = Math.max(0.7, size * (BOARD_WIDTH / (svgRef.current?.getBoundingClientRect().width || 800)));
    const points = stroke.points.map(point => ({ ...point }));
    const id = `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const plain: WhiteboardItem = { id, shape: "freehand", color: stroke.color, width, points };
    setSnapNotice(null);
    const recognition = snapEnabled && !paused ? recognise(points) : null;
    if (!recognition) {
      emit([...items, plain]);
      setAnnouncement("Stroke added");
      return;
    }
    const to = resample(recognition.points, Math.max(24, points.length));
    if (reduced.current || paused) {
      emit([...items, { ...plain, shape: recognition.shape, points: to }]);
      setAnnouncement(`${recognition.shape} snapped clean`);
      setSnapNotice({ itemId: id, label: recognition.shape, original: plain });
      return;
    }
    snap.current = { itemId: id, from: points, to, shape: recognition.shape, width, color: stroke.color, started: performance.now() };
    setAnnouncement("Shape recognised. It snaps clean on release.");
    const animate = () => {
      const run = snap.current;
      if (!run) return;
      const t = clamp((performance.now() - run.started) / Math.max(120, 340 / Math.max(0.2, speed)));
      const eased = clamp(1 - Math.exp(-7 * t) * Math.cos(8 * t));
      const path = snapPathRef.current;
      if (path) {
        const pointsNow = run.from.map((point, index) => ({
          x: point.x + (run.to[Math.min(index, run.to.length - 1)].x - point.x) * eased,
          y: point.y + (run.to[Math.min(index, run.to.length - 1)].y - point.y) * eased,
          pressure: 0.5,
        }));
        path.setAttribute("d", inkOutline(pointsNow, run.width));
        path.setAttribute("fill", run.color);
      }
      if (t < 1) {
        requestAnimationFrame(animate);
        return;
      }
      snap.current = null;
      if (path) {
        path.setAttribute("d", "");
        path.setAttribute("fill", "none");
      }
      emit([...items, { id: run.itemId, shape: run.shape, color: run.color, width: run.width, points: run.to }]);
      setAnnouncement(`${run.shape} snapped clean`);
      setSnapNotice({ itemId: run.itemId, label: run.shape, original: plain });
    };
    requestAnimationFrame(animate);
  }, [drawLive, emit, items, paused, size, snapEnabled, speed]);

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const point = toBoard(event.clientX, event.clientY);
    if (tool === "laser") {
      pushLaser(point);
      return;
    }
    live.current = {
      points: [{ ...point, pressure: event.pressure || 0.5 }],
      color: inkColor,
      width: Math.max(0.7, size * (BOARD_WIDTH / (event.currentTarget.getBoundingClientRect().width || 800))),
    };
    queueLive();
  };

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const raw = toBoard(event.clientX, event.clientY);
    if (tool === "laser") {
      pushLaser(raw);
      return;
    }
    const stroke = live.current;
    if (!stroke) return;
    const previous = stroke.points[stroke.points.length - 1];
    const follow = 0.24 + (1 - clamp(smoothing, 0, 1)) * 0.66;
    const point = {
      x: previous.x + (raw.x - previous.x) * follow,
      y: previous.y + (raw.y - previous.y) * follow,
      pressure: event.pressure || (event.pointerType === "pen" ? 0.5 : 0.42),
    };
    if (distance(previous, point) < 0.35) return;
    stroke.points.push(point);
    queueLive();
  };

  const onPointerUp = () => {
    if (tool === "laser") return;
    finishStroke();
  };

  const undo = useCallback(() => {
    if (!items.length) return;
    emit(items.slice(0, -1));
    setAnnouncement("Last stroke undone");
  }, [emit, items]);

  const keepAsDrawn = useCallback(() => {
    if (!snapNotice) return;
    const next = items.map(item => item.id === snapNotice.itemId ? snapNotice.original : item);
    emit(next);
    setSnapNotice(null);
    setAnnouncement("Kept as drawn");
  }, [emit, items, snapNotice]);

  const clear = useCallback(() => {
    if (!items.length) return;
    emit([]);
    setAnnouncement("Board cleared");
  }, [emit, items.length]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        if (!event.target || !(event.target as HTMLElement).closest("[data-whiteboard]")) return;
        event.preventDefault();
        undo();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [undo]);

  // A short opening sketch draws on the empty board without becoming a committed item.
  useEffect(() => {
    if (!intro || paused || reduced.current || introStarted.current) return;
    introStarted.current = true;
    const timers: number[] = [];
    timers.push(window.setTimeout(() => {
      const circle = circlePoints({ x: 230, y: 300 }, 92, 88);
      const unique = circle.slice(0, 48);
      setIntroPreview(Array.from({ length: 41 }, (_, index) => unique[(24 - index + 48) % 48]));
    }, 120));
    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [intro, paused]);

  useEffect(() => () => {
    cancelAnimationFrame(frame.current);
    cancelAnimationFrame(laserFrame.current);
  }, []);

  const summary = items.length
    ? `Board has ${items.length} ${items.length === 1 ? "item" : "items"}: ${items.map(item => item.shape).join(", ")}.`
    : "Board is empty.";

  const moveCursor = (dx: number, dy: number) => {
    setCursor(current => {
      const next = { x: clamp(current.x + dx, 0, BOARD_WIDTH), y: clamp(current.y + dy, 0, boardHeight) };
      if (penDownKeyboard.current && live.current) {
        live.current.points.push({ ...next, pressure: 0.5 });
        queueLive();
      }
      return next;
    });
  };

  const onSurfaceKeyDown = (event: ReactKeyboardEvent<SVGSVGElement>) => {
    const step = event.shiftKey ? 4 : 16;
    switch (event.key) {
      case "ArrowLeft": event.preventDefault(); moveCursor(-step, 0); break;
      case "ArrowRight": event.preventDefault(); moveCursor(step, 0); break;
      case "ArrowUp": event.preventDefault(); moveCursor(0, -step); break;
      case "ArrowDown": event.preventDefault(); moveCursor(0, step); break;
      case " ":
      case "Enter":
        event.preventDefault();
        if (tool === "laser") {
          pushLaser(cursor);
          return;
        }
        if (penDownKeyboard.current) {
          penDownKeyboard.current = false;
          finishStroke();
        } else {
          penDownKeyboard.current = true;
          live.current = { points: [{ ...cursor, pressure: 0.5 }], color: inkColor, width: Math.max(0.7, size) };
          setAnnouncement("Pen down");
          queueLive();
        }
        break;
      case "Escape":
        if (live.current) {
          event.preventDefault();
          live.current = null;
          drawLive();
          setAnnouncement("Stroke cancelled");
        }
        break;
      case "p": setTool("pen"); setAnnouncement("Pen selected"); break;
      case "l": setTool("laser"); setAnnouncement("Laser selected"); break;
      case "s": setSnapEnabled(value => !value); setAnnouncement(snapEnabled ? "Snapping off" : "Snapping on"); break;
      case "z":
        if (event.metaKey || event.ctrlKey) {
          event.preventDefault();
          undo();
        }
        break;
      default: break;
    }
  };

  const toolbarKeys = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"));
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    let next = current;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = buttons.length - 1;
    else next = (current + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next]?.focus();
  };
  const dotId = `${uid.replace(/[^a-zA-Z0-9]/g, "")}-dots`;

  return (
    <section className={cx(styles.root, className)} style={style} aria-label={label} data-whiteboard="">
      <header className={styles.header}>
        <h3 className={styles.title}>{label}</h3>
        <p className={styles.count}>{items.length} {items.length === 1 ? "item" : "items"}</p>
      </header>
      <div className={styles.board}>
        <div ref={stageRef} className={styles.stage} data-tool={tool} data-focused={surfaceFocused || undefined}>
          <svg className={styles.dots} aria-hidden="true">
            <defs>
              <pattern id={dotId} width="16" height="16" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="1" fill="var(--border-strong)" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${dotId})`} />
          </svg>
          <svg
            ref={svgRef}
            className={styles.surface}
            viewBox={`0 0 ${BOARD_WIDTH} ${boardHeight}`}
            role="application"
            aria-label={`${label} drawing surface`}
            aria-describedby={`${uid}-keys ${uid}-summary`}
            tabIndex={0}
            onFocus={() => setSurfaceFocused(true)}
            onBlur={() => setSurfaceFocused(false)}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onKeyDown={onSurfaceKeyDown}
          >
            <g>
              {introPreview && !items.length && (
                <>
                  <path
                    d={straightPath(introPreview)}
                    fill="none"
                    stroke={colors[0]?.value ?? "var(--foreground)"}
                    strokeWidth={5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <g className={styles.introCursor} transform={`translate(${introPreview[0]?.x ?? 0} ${introPreview[0]?.y ?? 0})`}>
                    <circle r="9" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" />
                    <circle r="2" fill="var(--text-muted)" />
                  </g>
                </>
              )}
              {items.map(item => (
                <path key={item.id} d={pathForItem(item)} fill={item.shape === "freehand" ? item.color : "none"}
                  stroke={item.shape === "freehand" ? "none" : item.color} strokeWidth={item.width} strokeLinecap="round" strokeLinejoin="round" />
              ))}
              <path ref={livePathRef} className={styles.live} />
              <path ref={snapPathRef} className={styles.live} />
              <path ref={laserPathRef} className={styles.laser} />
              {surfaceFocused && (
                <g className={styles.keyCursor} transform={`translate(${cursor.x} ${cursor.y})`}>
                  <circle r={9} fill="none" stroke={toolAccent} strokeWidth={2} />
                  <circle r={2.4} fill={toolAccent} />
                </g>
              )}
            </g>
          </svg>
          {!items.length && !introPreview && hint && <p className={styles.hint}>{hint}</p>}
        </div>
        <div className={styles.toolbar} role="toolbar" aria-label={`${label} tools`} onKeyDown={toolbarKeys}>
          <div className={styles.group} role="group" aria-label="Tool">
            <button type="button" className={styles.tool} aria-pressed={tool === "pen"} aria-label="Pen" onClick={() => setTool("pen")} style={tool === "pen" ? { color: toolAccent } : undefined}>
              <Pencil size={15} strokeWidth={1.8} aria-hidden="true" />
            </button>
            <button type="button" className={styles.tool} aria-pressed={tool === "laser"} aria-label="Laser pointer" onClick={() => setTool("laser")} style={tool === "laser" ? { color: toolAccent } : undefined}>
              <MousePointer2 size={15} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
          <span className={styles.divider} aria-hidden="true" />
          <div className={styles.swatches} role="group" aria-label="Ink color">
            {colors.map(color => (
              <button key={color.id} type="button" className={styles.swatch} aria-label={color.label} aria-pressed={colorId === color.id}
                style={{ "--swatch": color.value } as CSSProperties} onClick={() => setColorId(color.id)} />
            ))}
          </div>
          <span className={styles.divider} aria-hidden="true" />
          <button type="button" className={styles.tool} aria-pressed={snapEnabled} aria-label="Snap to shapes" onClick={() => setSnapEnabled(value => !value)} style={snapEnabled ? { color: toolAccent } : undefined}>
            <Sparkles size={15} strokeWidth={1.8} aria-hidden="true" />
          </button>
          <button type="button" className={styles.tool} aria-label="Undo" onClick={undo} disabled={!items.length}>
            <Undo2 size={15} strokeWidth={1.8} aria-hidden="true" />
          </button>
          <button type="button" className={styles.tool} aria-label="Clear board" onClick={clear} disabled={!items.length}>
            <Eraser size={15} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
      </div>
      {snapNotice ? (
        <div className={styles.toast} role="status" aria-live="polite">
          <span>{snapNotice.label === "rect" ? "Rectangle" : snapNotice.label === "circle" ? "Circle" : snapNotice.label === "ellipse" ? "Ellipse" : snapNotice.label === "triangle" ? "Triangle" : snapNotice.label === "line" ? "Line" : "Shape"} cleaned up</span>
          <button type="button" onClick={keepAsDrawn}>Keep as drawn</button>
        </div>
      ) : null}
      <p id={`${uid}-keys`} className={styles.srOnly}>
        Arrow keys move the cursor, Space or Enter puts the pen down and lifts it, Escape cancels a stroke. P picks the pen, L the laser,
        S toggles snapping, Control or Command Z undoes.
      </p>
      <p id={`${uid}-summary`} className={styles.srOnly}>{summary}</p>
      <p className={styles.srOnly} role="status" aria-live="polite">{announcement}</p>
    </section>
  );
}
