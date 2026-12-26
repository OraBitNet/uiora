"use client";

import * as React from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./infinite-moodboard.module.css";

export interface MoodboardPhoto {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface InfiniteMoodboardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> {
  /** Photos to scatter. They repeat in a pattern that never places a photo beside a copy of itself with 20 or more photos. */
  photos: MoodboardPhoto[];
  /** Grid cell size in px. Each cell holds one photo. Defaults to about a quarter of the frame width, between 130 and 240. */
  cellSize?: number;
  /** Called when a photo opens or closes. */
  onFocusChange?: (photo: MoodboardPhoto | null) => void;
  /** Accessible name for the board. */
  label?: string;
  /** CSS aspect ratio of the frame. */
  aspectRatio?: string;
  className?: string;
  style?: React.CSSProperties;
}

type Rect = { x: number; y: number; w: number; h: number };

type BoardCell = {
  key: string;
  col: number;
  row: number;
  photo: number;
  x: number;
  y: number;
  w: number;
  h: number;
  plane: number;
};

type FocusState = {
  cell: BoardCell;
  from: Rect;
  to: Rect;
};

type Camera = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  lagX: number;
  lagY: number;
  prevX: number;
  prevY: number;
  glideX: number;
  glideY: number;
  gliding: boolean;
  scale: number;
  scaleTarget: number;
  anchorX: number;
  anchorY: number;
  zooming: boolean;
};

const PLANE_DEPTHS = [0.5, 0.8, 1.1];
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const mod = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;

function hash(col: number, row: number, salt: number) {
  let value = Math.imul(col, 0x165667b1) ^ Math.imul(row, 0x27d4eb2f) ^ Math.imul(salt, 0x85ebca77);
  value = Math.imul(value ^ (value >>> 13), 0x4bf19f61);
  return ((value ^ (value >>> 16)) >>> 0) / 0xffffffff;
}

function createCell(
  col: number,
  row: number,
  cell: number,
  photos: MoodboardPhoto[],
): BoardCell | null {
  const count = photos.length;
  if (!count) return null;
  const photoIndex = mod(7 * col + row * (count === 18 ? 5 : 12), count);
  const photo = photos[photoIndex];
  if (!photo) return null;
  const sizeFactor = 0.66 + 0.26 * hash(col, row, 1);
  const fit = Math.min((cell * sizeFactor) / photo.width, (cell * sizeFactor) / photo.height);
  const width = photo.width * fit;
  const height = photo.height * fit;
  const gap = 0.06 * cell;
  return {
    key: `${col}:${row}`,
    col,
    row,
    photo: photoIndex,
    x: col * cell + gap + (cell - width - gap * 2) * hash(col, row, 2),
    y: row * cell + gap + (cell - height - gap * 2) * hash(col, row, 3),
    w: width,
    h: height,
    plane: Math.min(PLANE_DEPTHS.length - 1, Math.floor(hash(col, row, 4) * PLANE_DEPTHS.length)),
  };
}

export const InfiniteMoodboard = React.forwardRef<HTMLDivElement, InfiniteMoodboardProps>(
  function InfiniteMoodboard(
    {
      photos,
      cellSize,
      onFocusChange,
      label = "Moodboard",
      aspectRatio = "16 / 11",
      className,
      style,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onKeyDown,
      ...props
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const rootRef = React.useRef<HTMLDivElement>(null);
    const planeRefs = React.useRef<Array<HTMLDivElement | null>>([]);
    const planeTransforms = React.useRef<string[]>([]);
    const drag = React.useRef({
      id: -1,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      moved: false,
      samples: [] as Array<{ x: number; y: number; t: number }>,
    });
    const pointerPositions = React.useRef(new Map<number, { x: number; y: number }>());
    const pinch = React.useRef<{
      distance: number;
      scale: number;
      midX: number;
      midY: number;
    } | null>(null);
    const dragging = React.useRef(false);
    const frame = React.useRef(0);
    const zoomTimer = React.useRef(0);
    const pendingZoom = React.useRef(1);
    const cellCache = React.useRef<{
      cell: number;
      photos: MoodboardPhoto[];
      map: Map<string, BoardCell>;
    }>({ cell: 0, photos: [], map: new Map() });
    const rangeKey = React.useRef("");
    const camera = React.useRef<Camera>({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      lagX: 0,
      lagY: 0,
      prevX: 0,
      prevY: 0,
      glideX: 0,
      glideY: 0,
      gliding: false,
      scale: 1,
      scaleTarget: 1,
      anchorX: 0,
      anchorY: 0,
      zooming: false,
    });

    const [size, setSize] = React.useState({
      width: Math.max(640, (cellSize ?? 160) * 4),
      height: Math.max(480, (cellSize ?? 160) * 3),
    });
    const [zoom, setZoom] = React.useState(1);
    const [board, setBoard] = React.useState<{ cells: BoardCell[]; center: string }>({
      cells: [],
      center: "",
    });
    const [selectedKey, setSelectedKey] = React.useState<string | null>(null);
    const [focus, setFocus] = React.useState<FocusState | null>(null);
    const [fullscreen, setFullscreen] = React.useState(false);
    const [canFullscreen, setCanFullscreen] = React.useState(false);

    const cell =
      (cellSize ??
        Math.round(
          size.width < 560
            ? Math.max(150, size.width / 2.3)
            : Math.min(240, Math.max(130, size.width / 3.6)),
        )) * zoom;

    const config = React.useRef({
      cell,
      width: size.width,
      height: size.height,
      photos,
      reduced,
      focused: false,
    });
    config.current = {
      cell,
      width: size.width,
      height: size.height,
      photos,
      reduced,
      focused: Boolean(focus),
    };

    React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);

    React.useLayoutEffect(() => {
      const element = rootRef.current;
      if (!element) return;
      const measure = () => {
        const rect = element.getBoundingClientRect();
        const width = element.clientWidth || rect.width;
        const height = element.clientHeight || rect.height;
        if (!width || !height) return;
        setSize((current) =>
          current.width === width && current.height === height ? current : { width, height },
        );
      };
      measure();
      const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
      observer?.observe(element);
      return () => observer?.disconnect();
    }, []);

    React.useEffect(() => {
      if (typeof document === "undefined") return;
      const update = () => setFullscreen(document.fullscreenElement === rootRef.current);
      setCanFullscreen(Boolean(document.documentElement.requestFullscreen));
      document.addEventListener("fullscreenchange", update);
      return () => document.removeEventListener("fullscreenchange", update);
    }, []);

    const refresh = React.useCallback(() => {
      const current = config.current;
      const { width, height, photos: items, cell: gridCell } = current;
      if (!width || !height || !items.length || !gridCell) return;
      const cam = camera.current;
      const minCol = Math.floor(cam.x / gridCell) - 1;
      const maxCol = Math.floor((cam.x + width / cam.scale) / gridCell) + 1;
      const minRow = Math.floor(cam.y / gridCell) - 1;
      const maxRow = Math.floor((cam.y + height / cam.scale) / gridCell) + 1;
      const nextRangeKey = `${minCol},${maxCol},${minRow},${maxRow},${gridCell},${items.length}`;
      if (rangeKey.current === nextRangeKey) return;
      rangeKey.current = nextRangeKey;

      const cache = cellCache.current;
      if (cache.cell !== gridCell || cache.photos !== items) {
        cache.cell = gridCell;
        cache.photos = items;
        cache.map.clear();
      }

      const nextCells: BoardCell[] = [];
      const nextMap = new Map<string, BoardCell>();
      for (let row = minRow; row <= maxRow; row += 1) {
        for (let col = minCol; col <= maxCol; col += 1) {
          const key = `${col}:${row}`;
          let next = cache.map.get(key);
          if (!next) {
            next = createCell(col, row, gridCell, items) ?? undefined;
            if (next) cache.map.set(key, next);
          }
          if (next) {
            nextCells.push(next);
            nextMap.set(next.key, next);
          }
        }
      }
      cache.map = nextMap;
      setBoard({
        cells: nextCells,
        center: `${Math.floor((cam.x + width / 2 / cam.scale) / gridCell)}:${Math.floor(
          (cam.y + height / 2 / cam.scale) / gridCell,
        )}`,
      });
    }, []);

    const applyPlanes = React.useCallback(() => {
      const cam = camera.current;
      const motionScale = reduced ? 0 : 1;
      PLANE_DEPTHS.forEach((depth, index) => {
        const node = planeRefs.current[index];
        if (!node) return;
        const lagX = clamp(-cam.lagX * depth * 1.6, -16, 16) * motionScale;
        const lagY = clamp(-cam.lagY * depth * 1.6, -16, 16) * motionScale;
        const transform = `translate3d(${(-cam.x * cam.scale + lagX).toFixed(2)}px, ${(
          -cam.y * cam.scale +
          lagY
        ).toFixed(2)}px, 0) scale(${cam.scale.toFixed(4)})`;
        if (planeTransforms.current[index] !== transform) {
          planeTransforms.current[index] = transform;
          node.style.transform = transform;
        }
      });
    }, [reduced]);

    const commitZoom = React.useCallback(() => {
      window.clearTimeout(zoomTimer.current);
      zoomTimer.current = window.setTimeout(() => {
        const cam = camera.current;
        if (cam.zooming || pinch.current || Math.abs(cam.scale - 1) < 0.001) return;
        pendingZoom.current = cam.scale;
        setZoom((current) => clamp(current * cam.scale, 0.6, 1.6));
      }, 160);
    }, []);

    const scaleAround = React.useCallback((targetScale: number, anchorX: number, anchorY: number) => {
      const cam = camera.current;
      const nextScale = clamp(targetScale, 0.6 / zoom, 1.6 / zoom);
      const worldX = cam.x + anchorX / cam.scale;
      const worldY = cam.y + anchorY / cam.scale;
      cam.scale = nextScale;
      cam.x = worldX - anchorX / nextScale;
      cam.y = worldY - anchorY / nextScale;
      cam.prevX = cam.x;
      cam.prevY = cam.y;
    }, [zoom]);

    const ensureTick = React.useCallback(() => {
      if (frame.current) return;
      let last = 0;
      const tick = (now: number) => {
        frame.current = 0;
        const delta = last ? Math.min(48, now - last) : 16;
        last = now;
        const cam = camera.current;
        let active = false;

        if (cam.zooming) {
          const factor = 1 - Math.exp(-delta / 70);
          const next = cam.scale + (cam.scaleTarget - cam.scale) * factor;
          if (Math.abs(cam.scaleTarget - next) < 0.002) {
            scaleAround(cam.scaleTarget, cam.anchorX, cam.anchorY);
            cam.zooming = false;
            commitZoom();
          } else {
            scaleAround(next, cam.anchorX, cam.anchorY);
            active = true;
          }
        }

        if (cam.gliding) {
          const factor = 1 - Math.exp(-delta / 80);
          cam.x += (cam.glideX - cam.x) * factor;
          cam.y += (cam.glideY - cam.y) * factor;
          if (Math.hypot(cam.glideX - cam.x, cam.glideY - cam.y) < 0.3) {
            cam.x = cam.glideX;
            cam.y = cam.glideY;
            cam.gliding = false;
          } else {
            active = true;
          }
        } else if (!dragging.current && (Math.abs(cam.vx) > 0.005 || Math.abs(cam.vy) > 0.005)) {
          cam.x += cam.vx * delta;
          cam.y += cam.vy * delta;
          const damping = 0.9965 ** delta;
          cam.vx *= damping;
          cam.vy *= damping;
          active = true;
        } else if (!dragging.current) {
          cam.vx = 0;
          cam.vy = 0;
        }

        const velocityX = ((cam.x - cam.prevX) * cam.scale * 16) / delta;
        const velocityY = ((cam.y - cam.prevY) * cam.scale * 16) / delta;
        cam.prevX = cam.x;
        cam.prevY = cam.y;
        const lagFactor = 1 - Math.exp(-delta / 90);
        cam.lagX += (velocityX - cam.lagX) * lagFactor;
        cam.lagY += (velocityY - cam.lagY) * lagFactor;
        if (Math.abs(cam.lagX) > 0.02 || Math.abs(cam.lagY) > 0.02) {
          active = true;
        } else {
          cam.lagX = 0;
          cam.lagY = 0;
        }

        refresh();
        applyPlanes();
        if (active || dragging.current) {
          frame.current = requestAnimationFrame(tick);
        }
      };
      frame.current = requestAnimationFrame(tick);
    }, [applyPlanes, commitZoom, refresh, scaleAround]);

    React.useEffect(() => {
      refresh();
      applyPlanes();
    }, [applyPlanes, cell, refresh, size.height, size.width]);

    React.useLayoutEffect(() => {
      const previousZoom = pendingZoom.current;
      pendingZoom.current = 1;
      const cam = camera.current;
      if (previousZoom !== 1) {
        cam.x *= previousZoom;
        cam.y *= previousZoom;
        cam.prevX *= previousZoom;
        cam.prevY *= previousZoom;
        cam.glideX *= previousZoom;
        cam.glideY *= previousZoom;
        cam.scale /= previousZoom;
        cam.scaleTarget /= previousZoom;
        if (Math.abs(cam.scale - 1) < 0.001) cam.scale = 1;
      }
      rangeKey.current = "";
      refresh();
      applyPlanes();
    }, [applyPlanes, cell, refresh, size.height, size.width]);

    React.useEffect(
      () => () => {
        cancelAnimationFrame(frame.current);
        window.clearTimeout(zoomTimer.current);
      },
      [],
    );

    React.useEffect(() => {
      const element = rootRef.current;
      if (!element) return;
      const onWheel = (event: WheelEvent) => {
        if (config.current.focused) return;
        event.preventDefault();
        const multiplier =
          event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1;
        const cam = camera.current;
        const rect = element.getBoundingClientRect();
        if (event.ctrlKey || event.metaKey) {
          cam.zooming = false;
          scaleAround(cam.scale * Math.exp(-0.01 * clamp(event.deltaY * multiplier, -60, 60)), event.clientX - rect.left, event.clientY - rect.top);
          cam.scaleTarget = cam.scale;
          commitZoom();
          ensureTick();
          return;
        }
        cam.vx = 0;
        cam.vy = 0;
        const deltaX = ((event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX) * multiplier) / cam.scale;
        const deltaY = ((event.shiftKey && !event.deltaX ? 0 : event.deltaY) * multiplier) / cam.scale;
        if (
          (event.deltaMode !== 0 || Math.abs(event.deltaX) >= 60 || Math.abs(event.deltaY) >= 60) &&
          !config.current.reduced
        ) {
          const origin = cam.gliding ? { x: cam.glideX, y: cam.glideY } : cam;
          cam.glideX = origin.x + deltaX;
          cam.glideY = origin.y + deltaY;
          cam.gliding = true;
        } else {
          cam.gliding = false;
          cam.x += deltaX;
          cam.y += deltaY;
        }
        ensureTick();
      };
      element.addEventListener("wheel", onWheel, { passive: false });
      return () => element.removeEventListener("wheel", onWheel);
    }, [commitZoom, ensureTick, scaleAround]);

    const finishPointer = React.useCallback(
      (event: React.PointerEvent<HTMLDivElement>) => {
        pointerPositions.current.delete(event.pointerId);
        if (pinch.current && pointerPositions.current.size < 2) {
          pinch.current = null;
          drag.current.id = -2;
          dragging.current = false;
          rootRef.current?.removeAttribute("data-dragging");
          commitZoom();
        }
        if (drag.current.id === -2) {
          if (pointerPositions.current.size === 0) {
            drag.current.id = -1;
            window.setTimeout(() => {
              drag.current.moved = false;
            }, 0);
          }
          return;
        }
        if (event.pointerId !== drag.current.id) return;
        drag.current.id = -1;
        if (!drag.current.moved) return;
        dragging.current = false;
        rootRef.current?.removeAttribute("data-dragging");
        const cam = camera.current;
        const lastSample = drag.current.samples.at(-1);
        if ((event.timeStamp - (lastSample?.t ?? 0) > 80 || reduced)) {
          cam.vx = 0;
          cam.vy = 0;
        }
        const speed = Math.hypot(cam.vx, cam.vy);
        const limit = 4 / cam.scale;
        if (speed > limit) {
          cam.vx *= limit / speed;
          cam.vy *= limit / speed;
        }
        ensureTick();
        window.setTimeout(() => {
          drag.current.moved = false;
        }, 0);
      },
      [commitZoom, ensureTick, reduced],
    );

    const openPhoto = React.useCallback(
      (boardCell: BoardCell, element: HTMLButtonElement) => {
        if (drag.current.moved || !rootRef.current) return;
        const root = rootRef.current;
        const rootRect = root.getBoundingClientRect();
        const tileRect = element.getBoundingClientRect();
        const rootWidth = root.clientWidth || config.current.width;
        const rootHeight = root.clientHeight || config.current.height;
        const left = rootRect.left + root.clientLeft;
        const top = rootRect.top + root.clientTop;
        const cam = camera.current;
        cam.vx = 0;
        cam.vy = 0;
        cam.gliding = false;
        const photo = photos[boardCell.photo];
        if (!photo) return;
        const margin = Math.max(16, Math.min(40, 0.05 * rootWidth));
        const fit = Math.min(
          (rootWidth - margin * 2) / photo.width,
          (rootHeight - margin * 2) / photo.height,
        );
        const width = photo.width * fit;
        const height = photo.height * fit;
        setSelectedKey(boardCell.key);
        setFocus({
          cell: boardCell,
          from: {
            x: tileRect.left - left,
            y: tileRect.top - top,
            w: tileRect.width,
            h: tileRect.height,
          },
          to: {
            x: (rootWidth - width) / 2,
            y: (rootHeight - height) / 2,
            w: width,
            h: height,
          },
        });
        onFocusChange?.(photo);
      },
      [onFocusChange, photos],
    );

    const closePhoto = React.useCallback(() => {
      const current = focus;
      if (!current) return;
      setFocus(null);
      window.requestAnimationFrame(() => {
        rootRef.current
          ?.querySelector<HTMLButtonElement>(`[data-key="${current.cell.key}"]`)
          ?.focus({ preventScroll: true });
      });
      onFocusChange?.(null);
    }, [focus, onFocusChange]);

    const reveal = React.useCallback(
      (boardCell: BoardCell) => {
        if (dragging.current || config.current.focused) return;
        const width = config.current.width;
        const height = config.current.height;
        const cam = camera.current;
        const x = (boardCell.x - cam.x) * cam.scale;
        const y = (boardCell.y - cam.y) * cam.scale;
        if (x >= 0 && y >= 0 && x + boardCell.w * cam.scale <= width && y + boardCell.h * cam.scale <= height) {
          return;
        }
        const targetX = boardCell.x + boardCell.w / 2 - width / 2 / cam.scale;
        const targetY = boardCell.y + boardCell.h / 2 - height / 2 / cam.scale;
        if (reduced) {
          cam.x = targetX;
          cam.y = targetY;
          cam.prevX = targetX;
          cam.prevY = targetY;
          refresh();
          applyPlanes();
          return;
        }
        cam.glideX = targetX;
        cam.glideY = targetY;
        cam.gliding = true;
        cam.vx = 0;
        cam.vy = 0;
        ensureTick();
      },
      [applyPlanes, ensureTick, reduced, refresh],
    );

    const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerDown?.(event);
      if (focus || (event.pointerType === "mouse" && event.button !== 0)) return;
      pointerPositions.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointerPositions.current.size === 2 && event.pointerType === "touch") {
        rootRef.current?.setPointerCapture(event.pointerId);
        const [first, second] = [...pointerPositions.current.values()];
        if (first && second) {
          const cam = camera.current;
          pinch.current = {
            distance: Math.max(1, Math.hypot(first.x - second.x, first.y - second.y)),
            scale: cam.scale,
            midX: (first.x + second.x) / 2,
            midY: (first.y + second.y) / 2,
          };
          cam.vx = 0;
          cam.vy = 0;
          cam.gliding = false;
          cam.zooming = false;
          drag.current.moved = true;
        }
        return;
      }
      if (drag.current.id !== -1) return;
      const cam = camera.current;
      cam.vx = 0;
      cam.vy = 0;
      cam.gliding = false;
      drag.current = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        moved: false,
        samples: [],
      };
    };

    const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
      onPointerMove?.(event);
      if (pointerPositions.current.has(event.pointerId)) {
        pointerPositions.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      }
      const pinchState = pinch.current;
      if (pinchState && pointerPositions.current.size >= 2) {
        const [first, second] = [...pointerPositions.current.values()];
        if (!first || !second || !rootRef.current) return;
        const rect = rootRef.current.getBoundingClientRect();
        const midX = (first.x + second.x) / 2;
        const midY = (first.y + second.y) / 2;
        const cam = camera.current;
        cam.x -= (midX - pinchState.midX) / cam.scale;
        cam.y -= (midY - pinchState.midY) / cam.scale;
        pinchState.midX = midX;
        pinchState.midY = midY;
        scaleAround(
          (pinchState.scale * Math.hypot(first.x - second.x, first.y - second.y)) /
            pinchState.distance,
          midX - rect.left,
          midY - rect.top,
        );
        cam.scaleTarget = cam.scale;
        ensureTick();
        return;
      }
      const state = drag.current;
      if (
        event.pointerId !== state.id ||
        pinch.current ||
        (!state.moved && Math.hypot(event.clientX - state.startX, event.clientY - state.startY) < 6)
      ) {
        return;
      }
      if (!state.moved) {
        state.moved = true;
        dragging.current = true;
        rootRef.current?.setPointerCapture(event.pointerId);
        rootRef.current?.setAttribute("data-dragging", "");
        state.lastX = event.clientX;
        state.lastY = event.clientY;
      }
      const cam = camera.current;
      cam.x -= (event.clientX - state.lastX) / cam.scale;
      cam.y -= (event.clientY - state.lastY) / cam.scale;
      state.lastX = event.clientX;
      state.lastY = event.clientY;
      state.samples.push({ x: event.clientX, y: event.clientY, t: event.timeStamp });
      while (state.samples.length > 2 && event.timeStamp - (state.samples[0]?.t ?? 0) > 90) {
        state.samples.shift();
      }
      const first = state.samples[0];
      if (first) {
        const elapsed = Math.max(1, event.timeStamp - first.t);
        cam.vx = -(event.clientX - first.x) / elapsed / cam.scale;
        cam.vy = -(event.clientY - first.y) / elapsed / cam.scale;
      }
      ensureTick();
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (focus) {
        if (event.key === "Escape") {
          event.preventDefault();
          closePhoto();
        }
        return;
      }
      const target = (event.target as HTMLElement).closest<HTMLElement>("[data-key]");
      const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
        event.key
      ] as [number, number] | undefined;
      if (target && direction) {
        event.preventDefault();
        const [col, row] = (target.dataset.key ?? "").split(":").map(Number);
        rootRef.current
          ?.querySelector<HTMLButtonElement>(`[data-key="${(col ?? 0) + direction[0]}:${(row ?? 0) + direction[1]}"]`)
          ?.focus({ preventScroll: true });
        return;
      }
      if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        zoomBy(1.25);
        return;
      }
      if (event.key === "-" || event.key === "_") {
        event.preventDefault();
        zoomBy(0.8);
        return;
      }
      if (!direction) return;
      event.preventDefault();
      const cam = camera.current;
      const origin = cam.gliding ? { x: cam.glideX, y: cam.glideY } : cam;
      const nextX = origin.x + direction[0] * cell;
      const nextY = origin.y + direction[1] * cell;
      if (reduced) {
        cam.x = nextX;
        cam.y = nextY;
        cam.prevX = nextX;
        cam.prevY = nextY;
        cam.vx = 0;
        cam.vy = 0;
        refresh();
        applyPlanes();
        return;
      }
      cam.glideX = nextX;
      cam.glideY = nextY;
      cam.gliding = true;
      cam.vx = 0;
      cam.vy = 0;
      ensureTick();
    };

    const zoomBy = (factor: number) => {
      const root = rootRef.current;
      if (!root) return;
      const cam = camera.current;
      const next = clamp((cam.zooming ? cam.scaleTarget : cam.scale) * factor, 0.6 / zoom, 1.6 / zoom);
      cam.anchorX = root.clientWidth / 2 || config.current.width / 2;
      cam.anchorY = root.clientHeight / 2 || config.current.height / 2;
      if (reduced) {
        scaleAround(next, cam.anchorX, cam.anchorY);
        cam.scaleTarget = next;
        refresh();
        applyPlanes();
        commitZoom();
        return;
      }
      cam.scaleTarget = next;
      cam.zooming = true;
      ensureTick();
    };

    React.useEffect(() => {
      if (!focus) return;
      const onEscape = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault();
          closePhoto();
        }
      };
      document.addEventListener("keydown", onEscape);
      return () => document.removeEventListener("keydown", onEscape);
    }, [closePhoto, focus]);

    const focusPhoto = focus ? photos[focus.cell.photo] : null;
    const resolvedActiveKey =
      selectedKey && board.cells.some((entry) => entry.key === selectedKey)
        ? selectedKey
        : board.center;

    const focusTransition = reduced
      ? { duration: 0 }
      : motionTokens.spring.morph;
    const closeTransition = reduced ? { duration: 0 } : motionTokens.spring.snappy;

    return (
      <div
        ref={rootRef}
        className={cx(styles.root, className)}
        role="region"
        aria-roledescription="pannable board"
        aria-label={label}
        tabIndex={0}
        data-fullscreen={fullscreen ? "" : undefined}
        style={{
          ...style,
          ...(fullscreen || aspectRatio === "none" ? {} : { aspectRatio }),
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(event) => {
          onPointerUp?.(event);
          finishPointer(event);
        }}
        onPointerCancel={(event) => {
          onPointerCancel?.(event);
          finishPointer(event);
        }}
        onLostPointerCapture={finishPointer}
        onKeyDown={handleKeyDown}
        {...props}
      >
        <div className={styles.board} data-dimmed={focus ? "" : undefined}>
          {PLANE_DEPTHS.map((_, plane) => (
            <div
              key={plane}
              className={styles.plane}
              ref={(node) => {
                planeRefs.current[plane] = node;
                if (node && planeTransforms.current[plane]) {
                  node.style.transform = planeTransforms.current[plane];
                }
              }}
            >
              {board.cells.map((entry) =>
                entry.plane === plane ? (
                  <button
                    key={entry.key}
                    type="button"
                    className={styles.tile}
                    data-key={entry.key}
                    data-hidden={selectedKey === entry.key ? "" : undefined}
                    tabIndex={focus || entry.key !== resolvedActiveKey ? -1 : 0}
                    aria-label={photos[entry.photo]?.alt}
                    style={{
                      left: entry.x,
                      top: entry.y,
                      width: entry.w,
                      height: entry.h,
                    }}
                    onClick={(event) => openPhoto(entry, event.currentTarget)}
                    onFocus={() => reveal(entry)}
                  >
                    <img
                      className={styles.image}
                      src={photos[entry.photo]?.src}
                      alt=""
                      draggable={false}
                      decoding="async"
                      onLoad={(event) => event.currentTarget.dataset.loaded = "true"}
                      ref={(node) => {
                        if (node?.complete && node.naturalWidth) node.dataset.loaded = "true";
                      }}
                    />
                  </button>
                ) : null,
              )}
            </div>
          ))}
        </div>
        {canFullscreen ? (
          <button
            type="button"
            className={styles.fullscreen}
            aria-label={fullscreen ? "Exit full screen" : "Full screen"}
            aria-pressed={fullscreen}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => {
              if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => undefined);
              } else {
                rootRef.current?.requestFullscreen().catch(() => undefined);
              }
            }}
          >
            {fullscreen ? (
              <Minimize2 size={16} strokeWidth={1.6} aria-hidden="true" />
            ) : (
              <Maximize2 size={16} strokeWidth={1.6} aria-hidden="true" />
            )}
          </button>
        ) : null}
        <AnimatePresence onExitComplete={() => setSelectedKey(null)}>
          {focus && focusPhoto ? (
            <motion.div
              key="scrim"
              className={styles.scrim}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.standard] }
              }
              onClick={closePhoto}
            />
          ) : null}
          {focus && focusPhoto ? (
            <motion.div
              key="focus-dialog"
              className={styles.focusLayer}
              role="dialog"
              aria-modal="true"
              aria-label={focusPhoto.alt}
            >
              <motion.button
                type="button"
                className={styles.focus}
                aria-label={`Close ${focusPhoto.alt}`}
                autoFocus
                style={{
                  left: focus.to.x,
                  top: focus.to.y,
                  width: focus.to.w,
                  height: focus.to.h,
                  transformOrigin: "0 0",
                }}
                initial={
                  reduced
                    ? { opacity: 0 }
                    : {
                        x: focus.from.x - focus.to.x,
                        y: focus.from.y - focus.to.y,
                        scale: focus.from.w / focus.to.w,
                        borderRadius: (10 * focus.to.w) / focus.from.w,
                        opacity: 1,
                      }
                }
                animate={
                  reduced
                    ? { opacity: 1 }
                    : { x: 0, y: 0, scale: 1, borderRadius: 18, opacity: 1 }
                }
                exit={
                  reduced
                    ? { opacity: 0 }
                    : {
                        x: focus.from.x - focus.to.x,
                        y: focus.from.y - focus.to.y,
                        scale: focus.from.w / focus.to.w,
                        borderRadius: (10 * focus.to.w) / focus.from.w,
                        transition: closeTransition,
                      }
                }
                transition={focusTransition}
                onClick={closePhoto}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.stopPropagation();
                    closePhoto();
                  }
                }}
              >
                <img className={styles.focusImage} src={focusPhoto.src} alt={focusPhoto.alt} draggable={false} />
              </motion.button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    );
  },
);

export default InfiniteMoodboard;
