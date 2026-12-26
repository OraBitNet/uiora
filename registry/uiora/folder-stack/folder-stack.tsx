"use client";

import * as React from "react";
import { X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { motionTokens } from "../lib/motion-tokens";
import { cx } from "../lib/cx";
import styles from "./folder-stack.module.css";

export interface FolderStackItem {
  id: string;
  src: string;
  alt: string;
  title?: string;
}

export interface FolderStackProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> {
  /** Files in the folder. The first maxVisible are fanned; the label counts all of them. */
  items: FolderStackItem[];
  /** Folder name, shown under the folder and used for its accessible name. */
  label: string;
  /** Controlled open state. */
  open?: boolean;
  /** Initial open state when uncontrolled. */
  defaultOpen?: boolean;
  /** Called when hover, click, or Escape asks to open or close. */
  onOpenChange?: (open: boolean) => void;
  /** Opens while a mouse rests on the folder and closes when it leaves, unless clicked open. */
  openOnHover?: boolean;
  /** Called with the file that opened as a preview, and with null when the preview closes. */
  onPreview?: (item: FolderStackItem | null) => void;
  /** Most files fanned at once. */
  maxVisible?: number;
  className?: string;
}

type PreviewState = {
  item: FolderStackItem;
  from: { x: number; y: number; width: number; height: number };
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const FolderStack = React.forwardRef<HTMLDivElement, FolderStackProps>(
  function FolderStack(
    {
      items,
      label,
      open: controlledOpen,
      defaultOpen = false,
      onOpenChange,
      openOnHover = true,
      onPreview,
      maxVisible = 5,
      className,
      style,
      ...props
    },
    ref,
  ) {
    const reduced = useReducedMotion() ?? false;
    const rootRef = React.useRef<HTMLDivElement>(null);
    const folderRef = React.useRef<HTMLButtonElement>(null);
    const closeRef = React.useRef<HTMLButtonElement>(null);
    const fileRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
    const [ownOpen, setOwnOpen] = React.useState(defaultOpen);
    const [stageWidth, setStageWidth] = React.useState(520);
    const [preview, setPreview] = React.useState<PreviewState | null>(null);
    const [focusedIndex, setFocusedIndex] = React.useState(0);
    const clickedOpen = React.useRef(false);
    const shouldRestoreFocus = React.useRef(false);
    const uid = React.useId();
    const open = controlledOpen ?? ownOpen;

    React.useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);

    const requestOpen = React.useCallback((next: boolean, fromClick = false) => {
      if (fromClick) clickedOpen.current = next;
      if (controlledOpen === undefined) setOwnOpen(next);
      onOpenChange?.(next);
    }, [controlledOpen, onOpenChange]);

    React.useLayoutEffect(() => {
      const node = rootRef.current;
      if (!node) return;
      const measure = () => {
        const width = node.getBoundingClientRect().width;
        if (width > 0) setStageWidth(width);
      };
      measure();
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(measure);
      observer.observe(node);
      return () => observer.disconnect();
    }, []);

    React.useEffect(() => {
      if (!open) {
        clickedOpen.current = false;
        setFocusedIndex(0);
      }
    }, [open]);

    const closePreview = React.useCallback((restoreFocus = true) => {
      shouldRestoreFocus.current = restoreFocus;
      setPreview(null);
      onPreview?.(null);
    }, [onPreview]);

    React.useLayoutEffect(() => {
      if (!preview) {
        if (shouldRestoreFocus.current) {
          shouldRestoreFocus.current = false;
          const target = fileRefs.current[focusedIndex] ?? fileRefs.current.find(Boolean);
          target?.focus({ preventScroll: true });
        }
        return;
      }
      closeRef.current?.focus({ preventScroll: true });
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault();
          closePreview();
        }
      };
      document.addEventListener("keydown", onKeyDown);
      return () => {
        document.removeEventListener("keydown", onKeyDown);
      };
    }, [closePreview, focusedIndex, preview]);

    const folderWidth = clamp(stageWidth * 0.31, 200, 270);
    const folderHeight = folderWidth * 0.56;
    const cardWidth = clamp(stageWidth * 0.17, 82, 118);
    const visible = items.slice(0, Math.max(1, maxVisible));
    const center = (visible.length - 1) / 2;

    const openPreview = (item: FolderStackItem, index: number, event: React.MouseEvent<HTMLButtonElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      shouldRestoreFocus.current = false;
      setFocusedIndex(index);
      setPreview({
        item,
        from: {
          x: rect.left,
          y: rect.top,
          width: rect.width,
          height: rect.height,
        },
      });
      onPreview?.(item);
    };

    const onFileKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        const next = (index + 1) % visible.length;
        setFocusedIndex(next);
        fileRefs.current[next]?.focus();
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        const next = (index - 1 + visible.length) % visible.length;
        setFocusedIndex(next);
        fileRefs.current[next]?.focus();
      } else if (event.key === "Home") {
        event.preventDefault();
        setFocusedIndex(0);
        fileRefs.current[0]?.focus();
      } else if (event.key === "End") {
        event.preventDefault();
        setFocusedIndex(visible.length - 1);
        fileRefs.current[visible.length - 1]?.focus();
      }
    };

    return (
      <div
        ref={rootRef}
        className={cx(styles.stage, className)}
        data-open={open || undefined}
        data-reduced={reduced || undefined}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse" && openOnHover && open && !clickedOpen.current && !preview) {
            requestOpen(false);
          }
        }}
        style={{
          ...style,
          "--folder-width": `${folderWidth}px`,
          "--folder-height": `${folderHeight}px`,
          "--file-width": `${cardWidth}px`,
        } as React.CSSProperties}
        {...props}
      >
        <ul id={`${uid}-files`} className={styles.files} aria-label={`${label} files`} role="list" inert={!open ? true : undefined}>
          {visible.map((item, index) => {
            const offset = index - center;
            const distance = Math.abs(offset);
            const fanX = offset * cardWidth * 0.43;
            const fanY = distance * cardWidth * 0.11;
            const rotation = offset * 10.5;
            const closedRotation = offset * 1.6;
            const zIndex = 20 - Math.round(distance * 2);
            return (
              <li
                key={item.id}
                className={styles.fileSlot}
                style={{
                  zIndex,
                  "--fan-x": `${fanX}px`,
                  "--fan-y": `${fanY}px`,
                  "--rotation": `${rotation}deg`,
                  "--closed-rotation": `${closedRotation}deg`,
                  "--stack-shift": `${(index % 3) * 2}px`,
                  transitionDelay: reduced ? "0ms" : `${distance * 24}ms`,
                } as React.CSSProperties}
              >
                <button
                  ref={(node) => {
                    fileRefs.current[index] = node;
                  }}
                  type="button"
                  className={styles.file}
                  data-focused={focusedIndex === index || undefined}
                  tabIndex={open ? 0 : -1}
                  aria-label={`Preview ${item.title ?? item.alt}`}
                  onClick={(event) => openPreview(item, index, event)}
                  onFocus={() => setFocusedIndex(index)}
                  onKeyDown={(event) => onFileKeyDown(event, index)}
                >
                  <img src={item.src} alt={item.alt} draggable={false} loading="lazy" decoding="async" />
                </button>
              </li>
            );
          })}
        </ul>

        <button
          ref={folderRef}
          type="button"
          className={styles.folder}
          aria-expanded={open}
          aria-controls={`${uid}-files`}
          aria-label={`${label}, ${items.length} ${items.length === 1 ? "file" : "files"}`}
          onClick={() => requestOpen(!open, true)}
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse" && openOnHover && !open) requestOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && open) {
              event.preventDefault();
              requestOpen(false);
            }
          }}
        >
          <span className={styles.folderTab} aria-hidden="true" />
          <span className={styles.folderBody} aria-hidden="true" />
          <span className={styles.folderFlap} aria-hidden="true">
            <span className={styles.folderGlow} />
          </span>
        </button>

        <div className={styles.caption} aria-hidden="true">
          <span className={styles.label}>{label}</span>
          <span className={styles.count}>{items.length} {items.length === 1 ? "file" : "files"}</span>
        </div>

        {preview ? (
          <PreviewLayer
            preview={preview}
            stageWidth={stageWidth}
            reduced={reduced}
            closeRef={closeRef}
            onClose={() => closePreview()}
          />
        ) : null}
      </div>
    );
  },
);

function PreviewLayer({
  preview,
  stageWidth,
  reduced,
  closeRef,
  onClose,
}: {
  preview: PreviewState;
  stageWidth: number;
  reduced: boolean;
  closeRef: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}) {
  const wrapper = React.useRef<HTMLDivElement>(null);
  const [from, setFrom] = React.useState({ x: 0, y: 0, scaleX: 1, scaleY: 1 });

  React.useLayoutEffect(() => {
    const target = wrapper.current?.getBoundingClientRect();
    if (!target) return;
    const fromCenterX = preview.from.x + preview.from.width / 2;
    const fromCenterY = preview.from.y + preview.from.height / 2;
    setFrom({
      x: fromCenterX - (target.left + target.width / 2),
      y: fromCenterY - (target.top + target.height / 2),
      scaleX: preview.from.width / Math.max(1, target.width),
      scaleY: preview.from.height / Math.max(1, target.height),
    });
  }, [preview.from]);

  const width = Math.min(stageWidth * 0.62, 360);

  return (
    <motion.div
      className={styles.previewScrim}
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={reduced ? { duration: 0 } : { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.standard] }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <div
        className={styles.previewDialog}
        role="dialog"
        aria-modal="true"
        aria-label={preview.item.title ?? preview.item.alt}
      >
        <button ref={closeRef} type="button" className={styles.previewClose} aria-label="Close preview" onClick={onClose}>
          <X size={16} strokeWidth={1.8} aria-hidden="true" />
        </button>
        <motion.div
          ref={wrapper}
          className={styles.previewFrame}
          style={{ width }}
          initial={reduced ? { opacity: 0 } : { x: from.x, y: from.y, scaleX: from.scaleX, scaleY: from.scaleY, opacity: 1 }}
          animate={{ x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1 }}
          transition={reduced ? { duration: 0 } : motionTokens.spring.morph}
        >
          <img src={preview.item.src} alt={preview.item.alt} draggable={false} />
        </motion.div>
        <span className={styles.previewCaption}>{preview.item.title ?? preview.item.alt}</span>
      </div>
    </motion.div>
  );
}

export default FolderStack;
