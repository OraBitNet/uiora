"use client";

import {
  Check,
  ChevronRight,
  CircleDollarSign,
  CircleCheck,
  CircleDashed,
  Cpu,
  CreditCard,
  GitBranch,
  Handshake,
  Menu,
  Minus,
  Music2,
  Newspaper,
  Play,
  Star,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Avatar } from "../../avatar/avatar";
import type { CrmBrand, CrmTag } from "./crm-contacts";
import { useCrm } from "./crm-context";
import styles from "./crm-contacts.module.css";

export interface CrmMenuItem {
  id: string;
  label: string;
  description?: string;
  content?: ReactNode;
  checked?: boolean;
  role?: "menuitem" | "menuitemcheckbox" | "menuitemradio";
  icon?: ReactNode;
  trailing?: ReactNode;
  danger?: boolean;
  keepOpen?: boolean;
  onSelect?: () => void;
}

export interface CrmMenuProps {
  label: string;
  items: CrmMenuItem[];
  children: ReactNode;
  align?: "start" | "end";
  side?: "bottom" | "top";
  checkSide?: "start" | "end";
  menuHeader?: ReactNode;
  menuWidth?: number;
  buttonClassName?: string;
  menuClassName?: string;
  disabled?: boolean;
}

export function CrmMenu({
  label,
  items,
  children,
  align = "start",
  side = "bottom",
  checkSide = "start",
  menuHeader,
  menuWidth,
  buttonClassName,
  menuClassName,
  disabled,
}: CrmMenuProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: 0, top: 0, minWidth: 0 });

  useLayoutEffect(() => {
    if (!open) return;
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.max(rect.width, menuWidth ?? 168);
    const left =
      align === "end"
        ? Math.max(8, rect.right - width)
        : Math.min(window.innerWidth - width - 8, rect.left);
    setPosition({
      left,
      top: side === "top" ? Math.max(8, rect.top - 8) : rect.bottom + 6,
      minWidth: width,
    });
  }, [align, menuWidth, open, side]);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      const first = menuRef.current?.querySelector<HTMLElement>(
        '[role^="menuitem"]',
      );
      first?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        !menuRef.current?.contains(target) &&
        !triggerRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointer);
    return () => document.removeEventListener("pointerdown", handlePointer);
  }, [open]);

  const focusItem = (index: number) => {
    const list = menuRef.current?.querySelectorAll<HTMLElement>(
      '[role^="menuitem"]',
    );
    if (!list?.length) return;
    const next = ((index % list.length) + list.length) % list.length;
    list[next]?.focus();
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    const list = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [],
    );
    const current = list.indexOf(document.activeElement as HTMLElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusItem(current + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      focusItem(current - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusItem(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusItem(list.length - 1);
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={[styles.menuTrigger, buttonClassName].filter(Boolean).join(" ")}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        {children}
      </button>
      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              aria-label={label}
              className={[styles.menuPopover, menuClassName]
                .filter(Boolean)
                .join(" ")}
              style={{
                left: position.left,
                top: position.top,
                minWidth: position.minWidth,
                transformOrigin: `${side === "top" ? "bottom" : "top"} ${
                  align === "end" ? "right" : "left"
                }`,
                ...(side === "top" ? { transform: "translateY(-100%)" } : {}),
              }}
              onKeyDown={handleMenuKeyDown}
            >
              {menuHeader ? (
                <>
                  <div className={styles.menuHeader}>{menuHeader}</div>
                  <div className={styles.menuDivider} />
                </>
              ) : null}
              {items.map((item, index) => {
                const role = item.role ?? "menuitem";
                const checkedProps =
                  role === "menuitemcheckbox" || role === "menuitemradio"
                    ? { "aria-checked": Boolean(item.checked) }
                    : {};
                return (
                  <button
                    key={item.id}
                    type="button"
                    role={role}
                    tabIndex={-1}
                    className={styles.menuItem}
                    data-danger={item.danger ? "true" : undefined}
                    data-description={item.description ? "true" : undefined}
                    data-content={item.content ? "true" : undefined}
                    {...checkedProps}
                    onClick={() => {
                      item.onSelect?.();
                      if (!item.keepOpen) {
                        setOpen(false);
                        triggerRef.current?.focus();
                      } else {
                        window.requestAnimationFrame(() => focusItem(index));
                      }
                    }}
                  >
                    {item.icon ||
                    (checkSide === "start" &&
                      (role === "menuitemcheckbox" ||
                        role === "menuitemradio")) ? (
                      <span className={styles.menuItemIcon} aria-hidden="true">
                        {item.icon ? (
                          item.icon
                        ) : item.checked ? (
                          <Check size={14} />
                        ) : (
                          <span className={styles.menuCheckPlaceholder} />
                        )}
                      </span>
                    ) : null}
                    <span className={styles.menuItemText}>
                      {item.content ?? (
                        <>
                          <span className={styles.menuItemLabel}>{item.label}</span>
                          {item.description ? (
                            <span className={styles.menuItemDescription}>
                              {item.description}
                            </span>
                          ) : null}
                        </>
                      )}
                    </span>
                    {checkSide === "end" &&
                    (role === "menuitemcheckbox" || role === "menuitemradio") ? (
                      <span className={styles.menuItemCheck} aria-hidden="true">
                        {item.checked ? <Check size={14} /> : null}
                      </span>
                    ) : null}
                    {item.trailing ? (
                      <span className={styles.menuItemTrailing}>{item.trailing}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

export interface CrmSegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
}

export interface CrmSegmentedProps<T extends string> {
  label: string;
  value: T;
  options: CrmSegmentedOption<T>[];
  onChange: (value: T) => void;
  className?: string;
}

export function CrmSegmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: CrmSegmentedProps<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const trackRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });
  const index = options.findIndex((option) => option.value === value);

  const updateIndicator = useCallback(() => {
    const track = trackRef.current;
    const active = refs.current[index];
    if (!track || !active) return;
    const trackRect = track.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    setIndicator({
      left: activeRect.left - trackRect.left,
      width: activeRect.width,
    });
  }, [index]);

  useLayoutEffect(() => {
    updateIndicator();
  }, [updateIndicator]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateIndicator);
    observer.observe(track);
    return () => observer.disconnect();
  }, [updateIndicator]);

  const move = (next: number) => {
    const wrapped = (next + options.length) % options.length;
    const option = options[wrapped];
    if (!option) return;
    onChange(option.value);
    refs.current[wrapped]?.focus();
  };

  return (
    <div
      className={[styles.segmented, className].filter(Boolean).join(" ")}
      role="group"
      aria-label={label}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          event.preventDefault();
          move(index + 1);
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          event.preventDefault();
          move(index - 1);
        } else if (event.key === "Home") {
          event.preventDefault();
          move(0);
        } else if (event.key === "End") {
          event.preventDefault();
          move(options.length - 1);
        }
      }}
    >
      <div className={styles.segmentTrack} ref={trackRef}>
        <span
          className={styles.segmentIndicator}
          aria-hidden="true"
          style={{
            width: indicator.width,
            transform: `translateX(${indicator.left}px)`,
          }}
        />
        {options.map((option, optionIndex) => (
          <button
            key={option.value}
            ref={(node) => {
              refs.current[optionIndex] = node;
            }}
            type="button"
            aria-pressed={option.value === value}
            tabIndex={option.value === value ? 0 : -1}
            className={styles.segmentedButton}
            data-active={option.value === value ? "true" : undefined}
            onClick={() => onChange(option.value)}
          >
            {option.icon ? (
              <span className={styles.segmentedIcon} aria-hidden="true">
                {option.icon}
              </span>
            ) : null}
            <span className={styles.segmentedLabel}>{option.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export interface CrmCheckboxProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> {
  checked: boolean;
  mixed?: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}

export function CrmCheckbox({
  checked,
  mixed = false,
  label,
  onChange,
  className,
  ...props
}: CrmCheckboxProps) {
  return (
    <button
      {...props}
      type="button"
      role="checkbox"
      aria-checked={mixed ? "mixed" : checked}
      aria-label={label}
      className={[styles.checkbox, className].filter(Boolean).join(" ")}
      data-checked={checked || mixed ? "true" : undefined}
      onClick={(event) => {
        event.stopPropagation();
        onChange(!checked);
      }}
    >
      {mixed ? <Minus size={12} /> : checked ? <Check size={12} /> : null}
    </button>
  );
}

export function CrmStatusTag({
  tag,
  compact = false,
  showIcon = false,
}: {
  tag: CrmTag;
  compact?: boolean;
  showIcon?: boolean;
}) {
  const Icon =
    tag === "Customer"
      ? CircleCheck
      : tag === "Lead"
        ? CircleDashed
        : tag === "Partner"
          ? Handshake
          : TriangleAlert;
  return (
    <span
      className={styles.statusTag}
      data-tag={tag}
      data-compact={compact ? "true" : undefined}
    >
      {showIcon ? <Icon size={14} strokeWidth={1.8} aria-hidden="true" /> : null}
      {tag}
    </span>
  );
}

const BRAND_ICONS: Record<CrmBrand, LucideIcon> = {
  stripe: CreditCard,
  spotify: Music2,
  github: GitBranch,
  netflix: Play,
  coinbase: CircleDollarSign,
  nvidia: Cpu,
  substack: Newspaper,
};

export function CrmBrandMark({
  company,
  brand,
  size = 20,
}: {
  company: string;
  brand?: CrmBrand;
  size?: number;
}) {
  const Icon = brand ? BRAND_ICONS[brand] : null;
  const initials = company
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span
      className={styles.brandMark}
      data-brand={brand}
      style={{ width: size, height: size }}
    >
      {Icon ? (
        <Icon size={Math.round(size * 0.7)} strokeWidth={1.8} aria-hidden="true" />
      ) : (
        <span aria-hidden="true">{initials || "?"}</span>
      )}
    </span>
  );
}

export function CrmPersonAvatar({
  name,
  src,
  size = 28,
}: {
  name: string;
  src?: string;
  size?: number | "sm" | "md" | "lg";
}) {
  const pixels =
    typeof size === "number"
      ? size
      : size === "lg"
        ? 44
        : size === "md"
          ? 36
          : 28;
  return (
    <Avatar
      name={name}
      src={src}
      size="md"
      className={styles.face}
      style={{
        width: pixels,
        height: pixels,
        fontSize: Math.max(8, Math.round(pixels * 0.34)),
      }}
    />
  );
}

export function CrmStarButton({
  starred,
  name,
  onToggle,
  className,
}: {
  starred: boolean;
  name: string;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={[styles.starButton, className].filter(Boolean).join(" ")}
      aria-label={starred ? `Remove ${name} from favorites` : `Add ${name} to favorites`}
      aria-pressed={starred}
      data-active={starred ? "true" : undefined}
      onClick={(event) => {
        event.stopPropagation();
        onToggle();
      }}
    >
      <Star size={18} fill={starred ? "currentColor" : "none"} aria-hidden="true" />
    </button>
  );
}

export function CrmPageHeader({
  title,
  meta,
  actions,
  onOpenNav,
}: {
  title: string;
  meta?: string;
  actions?: ReactNode;
  onOpenNav?: () => void;
}) {
  const { workspace } = useCrm();

  return (
    <header className={styles.header}>
      <div className={styles.headerRow}>
        {onOpenNav ? (
          <button
            type="button"
            className={styles.menuButton}
            aria-label="Open navigation"
            onClick={onOpenNav}
          >
            <Menu size={16} aria-hidden="true" />
          </button>
        ) : null}
        <nav className={styles.crumbs} aria-label="Breadcrumb">
          <span className={styles.crumb}>
            <span className={styles.crumbText}>{workspace}</span>
            <ChevronRight size={14} className={styles.crumbSep} aria-hidden="true" />
          </span>
          <span className={styles.title} aria-current="page">
            {title}
          </span>
          {meta ? <span className={styles.meta}>{meta}</span> : null}
        </nav>
        {actions ? <div className={styles.headerActions}>{actions}</div> : null}
      </div>
    </header>
  );
}

export function CrmEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className={styles.emptyState}>
      <p className={styles.emptyTitle}>{title}</p>
      <p className={styles.emptyDescription}>{description}</p>
      {action ? <div className={styles.emptyAction}>{action}</div> : null}
    </div>
  );
}

export function useStableId(prefix: string): string {
  const id = useId();
  return useMemo(() => `${prefix}-${id.replaceAll(":", "")}`, [id, prefix]);
}
