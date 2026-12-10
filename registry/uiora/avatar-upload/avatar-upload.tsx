"use client";

import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState } from "react";
import type { ChangeEvent, CSSProperties, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { Camera, CircleAlert, Minus, Plus } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./avatar-upload.module.css";

export interface AvatarUploadError {
  code: "type" | "size" | "decode" | "upload";
  message: string;
}

export interface AvatarUploadUploadContext {
  /** Report 0 to 1 as bytes go out; until the first call the ring turns without a value. */
  report: (progress: number) => void;
  signal: AbortSignal;
  original: File;
}

export interface AvatarUploadHandle {
  open: () => void;
  selectFile: (file: File) => void;
}

export interface AvatarUploadProps {
  /** Person's name, used for the initials fallback. */
  name: string;
  /** Current photo URL. */
  src?: string;
  /** Receives the cropped square image. Resolve with the stored URL, or with nothing to keep the local crop. */
  onUpload: (image: Blob, context: AvatarUploadUploadContext) => Promise<string | void>;
  onRemove?: () => void;
  onError?: (error: AvatarUploadError) => void;
  /** Accepted MIME types. */
  accept?: string[];
  /** Largest file in bytes, checked before the image is decoded. */
  maxSize?: number;
  /** Avatar diameter in px while not cropping. */
  size?: number;
  /** Side of the square image passed to onUpload. */
  outputSize?: number;
  /** Heading beside the avatar and the group's accessible name. */
  label?: string;
  /** Helper copy under the heading. */
  hint?: ReactNode;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

const CROP = 184;
const STAGE = 248;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const RING_CIRCUMFERENCE = 295;

const MIME_LABEL: Record<string, string> = {
  "image/png": "PNG",
  "image/jpeg": "JPG",
  "image/webp": "WebP",
  "image/avif": "AVIF",
  "image/gif": "GIF",
};

function formatSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${Math.round(bytes / (1024 * 1024))} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

function initialsOf(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/);
  if (parts.length > 1) return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
  if (/^[\u3400-\u9fff]/.test(trimmed)) return trimmed.slice(-2);
  return trimmed.slice(0, 2).toUpperCase();
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("decode"));
    image.src = url;
  });
}

export const AvatarUpload = forwardRef<AvatarUploadHandle, AvatarUploadProps>(function AvatarUpload(
  {
    name,
    src,
    onUpload,
    onRemove,
    onError,
    accept = ["image/png", "image/jpeg", "image/webp"],
    maxSize = 5 * 1024 * 1024,
    size = 88,
    outputSize = 512,
    label = "Avatar",
    hint,
    disabled = false,
    className,
    style,
  },
  ref,
) {
  const cropHintId = useId();
  const reduced = useReducedMotion() ?? false;
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<HTMLButtonElement>(null);
  const cropperRef = useRef<HTMLDivElement>(null);
  const imageEl = useRef<HTMLImageElement | null>(null);
  const ownUrl = useRef<string | null>(null);
  const pendingUrl = useRef<string | null>(null);
  const previewUrl = useRef<string | null>(null);
  const natural = useRef({ width: 1, height: 1 });
  const base = useRef(1);
  const file = useRef<File | null>(null);
  const blob = useRef<Blob | null>(null);
  const controller = useRef<AbortController | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const dragStart = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const pinch = useRef<number | null>(null);

  const [photo, setPhoto] = useState<string | undefined>(src);
  const [phase, setPhase] = useState<"rest" | "crop" | "saving" | "failed">("rest");
  const [crop, setCrop] = useState({ zoom: 1, x: 0, y: 0 });
  const [settling, setSettling] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [settle, setSettle] = useState(false);
  const [pendingPreview, setPendingPreview] = useState<string | null>(null);
  const [error, setError] = useState<AvatarUploadError | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (src === undefined) return;
    setPhoto(src);
  }, [src]);

  useEffect(() => () => {
    for (const timer of timers.current) clearTimeout(timer);
    controller.current?.abort();
    if (ownUrl.current) URL.revokeObjectURL(ownUrl.current);
    if (pendingUrl.current) URL.revokeObjectURL(pendingUrl.current);
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
  }, []);

  const later = (run: () => void, ms: number) => {
    timers.current.push(setTimeout(run, ms));
  };

  function fail(code: AvatarUploadError["code"], text: string) {
    const next = { code, message: text };
    setError(next);
    setMessage("");
    onError?.(next);
  }

  /* ------------------------------------------------------------------ */
  /* Picking and validating                                              */
  /* ------------------------------------------------------------------ */

  function open() {
    if (disabled) return;
    inputRef.current?.click();
  }

  function onPick(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (picked) void selectFile(picked);
  }

  async function selectFile(picked: File) {
    if (disabled) return;
    setError(null);
    setMessage("");
    if (accept.length && !accept.includes(picked.type)) {
      fail("type", `Choose an image in ${accept.map((type) => MIME_LABEL[type] ?? type).join(", ")} format`);
      return;
    }
    if (picked.size > maxSize) {
      fail("size", `Image must be under ${formatSize(maxSize)}`);
      return;
    }
    const url = URL.createObjectURL(picked);
    try {
      const image = await loadImage(url);
      imageEl.current = image;
      natural.current = { width: image.naturalWidth, height: image.naturalHeight };
      base.current = Math.max(CROP / image.naturalWidth, CROP / image.naturalHeight);
      file.current = picked;
      blob.current = null;
      if (pendingUrl.current) URL.revokeObjectURL(pendingUrl.current);
      pendingUrl.current = url;
      setCrop({ zoom: 1, x: 0, y: 0 });
      setSettling(false);
      setPhase("crop");
      setMessage("Drag to reposition, scroll or pinch to zoom");
      requestAnimationFrame(() => cropperRef.current?.focus({ preventScroll: true }));
    } catch {
      URL.revokeObjectURL(url);
      fail("decode", "This image could not be read, try another");
    }
  }

  /* ------------------------------------------------------------------ */
  /* Crop geometry                                                       */
  /* ------------------------------------------------------------------ */

  function clampOffset(x: number, y: number, zoom: number) {
    const width = natural.current.width * base.current * zoom;
    const height = natural.current.height * base.current * zoom;
    const maxX = Math.max(0, (width - CROP) / 2);
    const maxY = Math.max(0, (height - CROP) / 2);
    return { x: Math.min(maxX, Math.max(-maxX, x)), y: Math.min(maxY, Math.max(-maxY, y)) };
  }

  /** Past an edge the photo keeps following at a falling rate, capped at a quarter circle, then springs back. */
  function rubberOffset(x: number, y: number, zoom: number) {
    const width = natural.current.width * base.current * zoom;
    const height = natural.current.height * base.current * zoom;
    const maxX = Math.max(0, (width - CROP) / 2);
    const maxY = Math.max(0, (height - CROP) / 2);
    const limit = CROP / 4;
    const soften = (value: number, bound: number) => {
      const overflow = Math.abs(value) - bound;
      if (overflow <= 0) return value;
      return Math.sign(value) * (bound + Math.min(limit, overflow * 0.25));
    };
    return { x: soften(x, maxX), y: soften(y, maxY) };
  }

  function zoomAt(factor: number, anchorX = 0, anchorY = 0) {
    setCrop((current) => {
      const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, current.zoom * factor));
      const ratio = zoom / current.zoom;
      const x = (current.x - anchorX) * ratio + anchorX;
      const y = (current.y - anchorY) * ratio + anchorY;
      return { zoom, ...clampOffset(x, y, zoom) };
    });
    setSettling(false);
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (phase !== "crop" || event.button > 0) return;
    const node = cropperRef.current;
    if (!node) return;
    node.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 1) {
      dragStart.current = { x: crop.x, y: crop.y, px: event.clientX, py: event.clientY };
      setSettling(false);
    }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (phase !== "crop" || !pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size >= 2) {
      const [first, second] = Array.from(pointers.current.values());
      const distance = Math.hypot(first.x - second.x, first.y - second.y);
      const node = cropperRef.current;
      if (node && pinch.current) {
        const rect = node.getBoundingClientRect();
        const middleX = (first.x + second.x) / 2 - rect.left - CROP / 2;
        const middleY = (first.y + second.y) / 2 - rect.top - CROP / 2;
        zoomAt(distance / pinch.current, middleX, middleY);
      }
      pinch.current = distance;
      return;
    }
    const start = dragStart.current;
    if (!start) return;
    const next = rubberOffset(start.x + (event.clientX - start.px), start.y + (event.clientY - start.py), crop.zoom);
    setCrop((current) => ({ ...current, x: next.x, y: next.y }));
  }

  function endPointer(event: ReactPointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    pinch.current = null;
    if (pointers.current.size > 0) return;
    dragStart.current = null;
    setSettling(true);
    setCrop((current) => ({ ...current, ...clampOffset(current.x, current.y, current.zoom) }));
  }

  function onCropKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const step = CROP * (event.shiftKey ? 0.1 : 0.02);
    const move = (dx: number, dy: number) => {
      event.preventDefault();
      setSettling(false);
      setCrop((current) => ({ ...current, ...clampOffset(current.x + dx, current.y + dy, current.zoom) }));
    };
    if (event.key === "ArrowLeft") return move(-step, 0);
    if (event.key === "ArrowRight") return move(step, 0);
    if (event.key === "ArrowUp") return move(0, -step);
    if (event.key === "ArrowDown") return move(0, step);
    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      zoomAt(1.15);
      return;
    }
    if (event.key === "-") {
      event.preventDefault();
      zoomAt(1 / 1.15);
      return;
    }
    if (event.key === "0") {
      event.preventDefault();
      setCrop({ zoom: 1, x: 0, y: 0 });
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      void saveCrop();
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      cancelCrop();
    }
  }

  useEffect(() => {
    const node = cropperRef.current;
    if (!node || phase !== "crop") return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = node.getBoundingClientRect();
      zoomAt(Math.exp(-event.deltaY * 0.0015), event.clientX - rect.left - CROP / 2, event.clientY - rect.top - CROP / 2);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [phase]);

  /* ------------------------------------------------------------------ */
  /* Save and upload                                                     */
  /* ------------------------------------------------------------------ */

  async function saveCrop() {
    const picked = file.current;
    if (!picked) return;
    const canvas = document.createElement("canvas");
    canvas.width = outputSize;
    canvas.height = outputSize;
    const context = canvas.getContext("2d");
    if (!context) {
      fail("decode", "Could not create the image");
      return;
    }
    const scale = base.current * crop.zoom;
    const sourceSize = CROP / scale;
    const sx = natural.current.width / 2 - sourceSize / 2 - crop.x / scale;
    const sy = natural.current.height / 2 - sourceSize / 2 - crop.y / scale;
    const image = imageEl.current;
    if (!image) {
      fail("decode", "Could not create the image");
      return;
    }
    context.drawImage(image, sx, sy, sourceSize, sourceSize, 0, 0, outputSize, outputSize);
    const result = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, picked.type === "image/png" ? "image/png" : "image/jpeg", picked.type === "image/png" ? undefined : 0.92);
    });
    if (!result) {
      fail("decode", "Could not create the image");
      return;
    }
    blob.current = result;
    if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    previewUrl.current = URL.createObjectURL(result);
    setPendingPreview(previewUrl.current);
    await upload(result, picked);
  }

  async function upload(image: Blob, original: File) {
    setPhase("saving");
    setProgress(null);
    setError(null);
    setMessage("Uploading photo");
    const nextController = new AbortController();
    controller.current = nextController;
    try {
      const url = await onUpload(image, {
        report: (value) => setProgress(Math.round(Math.min(1, Math.max(0, value)) * 100)),
        signal: nextController.signal,
        original,
      });
      if (nextController.signal.aborted) return;
      let nextPhoto: string;
      if (url) {
        nextPhoto = url;
        if (ownUrl.current) {
          URL.revokeObjectURL(ownUrl.current);
          ownUrl.current = null;
        }
      } else {
        nextPhoto = URL.createObjectURL(image);
        if (ownUrl.current) URL.revokeObjectURL(ownUrl.current);
        ownUrl.current = nextPhoto;
      }
      // The ring closes, then a second full ring widens and fades while the photo springs back to full size under a lifting scrim.
      setPhoto(nextPhoto);
      setProgress(100);
      setMessage("Photo updated");
      setSettle(true);
      later(() => {
        setPhase("rest");
        setSettle(false);
        setProgress(null);
        setPendingPreview(null);
        if (pendingUrl.current) {
          URL.revokeObjectURL(pendingUrl.current);
          pendingUrl.current = null;
        }
        if (previewUrl.current) {
          URL.revokeObjectURL(previewUrl.current);
          previewUrl.current = null;
        }
      }, 520);
    } catch (uploadError) {
      if (nextController.signal.aborted) return;
      setPhase("failed");
      setProgress(null);
      fail("upload", uploadError instanceof Error ? uploadError.message : "Upload failed, please try again");
    } finally {
      controller.current = null;
    }
  }

  function retry() {
    if (!blob.current || !file.current) return;
    void upload(blob.current, file.current);
  }

  function cancelCrop() {
    if (pendingUrl.current) {
      URL.revokeObjectURL(pendingUrl.current);
      pendingUrl.current = null;
    }
    if (previewUrl.current) {
      URL.revokeObjectURL(previewUrl.current);
      previewUrl.current = null;
    }
    setPendingPreview(null);
    file.current = null;
    blob.current = null;
    setPhase("rest");
    setError(null);
    setMessage("");
    requestAnimationFrame(() => uploadRef.current?.focus({ preventScroll: true }));
  }

  function discardFailed() {
    cancelCrop();
  }

  function remove() {
    if (disabled) return;
    onRemove?.();
    if (ownUrl.current) {
      URL.revokeObjectURL(ownUrl.current);
      ownUrl.current = null;
    }
    setPhoto(undefined);
    setMessage("Photo removed");
  }

  useImperativeHandle(ref, () => ({
    open,
    selectFile: (picked: File) => { void selectFile(picked); },
  }));

  const acceptance = accept.map((type) => MIME_LABEL[type] ?? type).join(", ");
  const hintText = hint ?? `${acceptance}, up to ${formatSize(maxSize)}`;
  const cropping = phase === "crop";
  const busy = phase === "saving" || phase === "failed";
  const zoomPercent = Math.round(crop.zoom * 100);

  return (
    <div
      ref={rootRef}
      className={cx(styles.root, className)}
      style={style}
      data-phase={phase}
      data-indeterminate={(busy && progress === null) || undefined}
      data-settle={settle || undefined}
    >
      <div className={styles.row}>
        <div className={styles.avatarArea}>
          <motion.div
            className={styles.stage}
            initial={false}
            animate={{ width: cropping ? STAGE : size, height: cropping ? STAGE : size }}
            transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
          >
            <motion.div
              ref={cropperRef}
              className={styles.cropper}
              initial={false}
              animate={{ width: cropping ? CROP : size, height: cropping ? CROP : size }}
              transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
              role={cropping ? "group" : undefined}
              aria-label={cropping ? `Crop avatar, ${zoomPercent}% zoom` : undefined}
              aria-describedby={cropping ? cropHintId : undefined}
              tabIndex={cropping ? 0 : -1}
              data-settling={settling || undefined}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endPointer}
              onPointerCancel={endPointer}
              onKeyDown={onCropKeyDown}
            >
              {cropping ? (
                <>
                  <img
                    className={styles.cropImage}
                    src={pendingUrl.current ?? ""}
                    alt=""
                    draggable={false}
                    style={{
                      width: natural.current.width,
                      height: natural.current.height,
                      left: CROP / 2 - natural.current.width / 2 + crop.x,
                      top: CROP / 2 - natural.current.height / 2 + crop.y,
                      transform: `scale(${base.current * crop.zoom})`,
                    }}
                  />
                  <span className={styles.cropShade} aria-hidden="true" />
                </>
              ) : busy && pendingPreview ? (
                <>
                  <span className={styles.scrim} aria-hidden="true" />
                  <span className={styles.pending}><img src={pendingPreview} alt="" /></span>
                </>
              ) : photo ? (
                <img className={styles.avatarImg} src={photo} alt="" />
              ) : (
                <span className={styles.initials} aria-hidden="true">{initialsOf(name)}</span>
              )}
            </motion.div>

            {!cropping && !busy ? (
              <button
                type="button"
                className={styles.avatarButton}
                aria-label={photo ? "Change avatar" : "Upload avatar"}
                disabled={disabled}
                onClick={open}
              >
                <span className={styles.camera} aria-hidden="true"><Camera size={18} strokeWidth={1.8} /></span>
              </button>
            ) : null}

            {busy ? (
              <svg className={styles.ring} viewBox="0 0 100 100" aria-hidden="true">
                <circle className={styles.ringTrack} cx="50" cy="50" r="47" />
                <circle
                  className={styles.ringValue}
                  cx="50"
                  cy="50"
                  r="47"
                  style={progress === null ? undefined : { strokeDasharray: `${Math.max(2, progress) * (RING_CIRCUMFERENCE / 100)} ${RING_CIRCUMFERENCE}` }}
                />
              </svg>
            ) : null}
          </motion.div>
        </div>

        <div className={styles.body}>
          <div>
            <div className={styles.title}>{label}</div>
            <div className={styles.hint}>{cropping ? "Drag to reposition, arrow keys to nudge, scroll to zoom" : hintText}</div>
          </div>

          {cropping ? (
            <div className={styles.cropControls}>
              <button type="button" className={styles.zoomButton} aria-label="Zoom out" onClick={() => zoomAt(1 / 1.15)}><Minus size={14} strokeWidth={2} aria-hidden="true" /></button>
              <input
                className={styles.slider}
                type="range"
                min={MIN_ZOOM * 100}
                max={MAX_ZOOM * 100}
                step={1}
                value={zoomPercent}
                aria-label="Zoom"
                aria-valuetext={`${zoomPercent}%`}
                onChange={(event) => {
                  const next = Number(event.target.value) / 100;
                  setCrop((current) => ({ zoom: next, ...clampOffset(current.x, current.y, next) }));
                }}
              />
              <button type="button" className={styles.zoomButton} aria-label="Zoom in" onClick={() => zoomAt(1.15)}><Plus size={14} strokeWidth={2} aria-hidden="true" /></button>
              <button type="button" className={styles.primary} onClick={() => void saveCrop()}>Save photo</button>
              <button type="button" className={styles.secondary} onClick={cancelCrop}>Cancel</button>
            </div>
          ) : busy ? (
            <div className={styles.actions}>
              {phase === "failed" ? (
                <>
                  <button type="button" className={styles.primary} onClick={retry}>Retry</button>
                  <button type="button" className={styles.secondary} onClick={discardFailed}>Discard</button>
                </>
              ) : (
                <button type="button" className={styles.secondary} disabled>Uploading</button>
              )}
            </div>
          ) : (
            <div className={styles.actions}>
              <button ref={uploadRef} type="button" className={styles.secondary} disabled={disabled} onClick={open}>
                {photo ? "Change photo" : "Upload photo"}
              </button>
              {photo && onRemove ? (
                <button type="button" className={styles.ghost} disabled={disabled} onClick={remove}>Remove</button>
              ) : null}
            </div>
          )}

          <div className={styles.message} role="status">{busy && progress !== null && !settle ? `Uploading ${progress}%` : message}</div>

          {error ? (
            <p className={styles.error} role="alert">
              <CircleAlert className={styles.errorIcon} size={14} strokeWidth={2} aria-hidden="true" />
              <span>
                {error.message}
                {error.code === "upload" ? <button type="button" className={styles.retry} onClick={retry}>Retry</button> : null}
              </span>
            </p>
          ) : null}
        </div>
      </div>

      <span id={cropHintId} className={styles.srOnly}>Arrow keys move the photo, plus and minus zoom, 0 resets, Enter saves, Escape cancels.</span>
      <input
        ref={inputRef}
        className={styles.input}
        type="file"
        tabIndex={-1}
        aria-hidden="true"
        accept={accept.join(",")}
        onChange={onPick}
      />
    </div>
  );
});
