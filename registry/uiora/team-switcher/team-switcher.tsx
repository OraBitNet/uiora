"use client";

import * as React from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronsUpDown,
  Link2,
  LoaderCircle,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { cx } from "../lib/cx";
import { motionTokens } from "../lib/motion-tokens";
import styles from "./team-switcher.module.css";

const ROW_HEIGHT = 48;

export interface WorkspaceTileStyle {
  /** Brand background for the workspace mark. */
  background?: string;
  /** Foreground color for the workspace mark. */
  color?: string;
}

/** A tenant, organization, or workspace available to the current account. */
export interface Workspace {
  /** Stable identifier used by `value` and the switch callbacks. */
  id: string;
  /** Display name shown in the trigger and menu. */
  name: string;
  /** Plan label shown beside the member count. */
  plan?: string;
  /** Member count; one member uses the singular form. */
  members?: number;
  /** Current user's role in this workspace. */
  role?: string;
  /** Optional custom brand mark. Size it in `em`; the tile sets its font size. */
  logo?: React.ReactNode;
  /** Brand tile colors. The fallback is a neutral initial tile. */
  tile?: WorkspaceTileStyle;
}

/** Backwards-compatible shape used by the first public draft. */
export interface TeamSwitcherTeam extends Workspace {
  description?: React.ReactNode;
  initials?: string;
  avatarSrc?: string;
  searchText?: string;
  disabled?: boolean;
}

export interface TeamSwitcherProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    "children" | "defaultValue" | "onChange" | "onSelect" | "value"
  > {
  /** Workspaces available to the current account. Defaults to six samples. */
  workspaces?: Workspace[];
  /** Backwards-compatible alias for `workspaces`. */
  teams?: TeamSwitcherTeam[];
  /** Backwards-compatible alias for `workspaces`. */
  items?: TeamSwitcherTeam[];
  /** Controlled active workspace id. */
  value?: string | null;
  /** Initial active workspace id when uncontrolled. */
  defaultValue?: string | null;
  /** Called after a workspace finishes loading. */
  onValueChange?: (value: string, workspace: Workspace) => void | Promise<unknown>;
  /** Backwards-compatible alias for `onValueChange`. */
  onChange?: (value: string, team: TeamSwitcherTeam) => void | Promise<unknown>;
  /** Backwards-compatible alias for `onValueChange`. */
  onSelect?: (value: string, team: TeamSwitcherTeam) => void | Promise<unknown>;
  /** Loads the tenant session. The trigger shows a loading state until it settles. */
  onSwitch?: (workspace: Workspace, signal: AbortSignal) => Promise<void>;
  /** Creates a workspace from the inline form. Return a workspace to select it. */
  onCreateWorkspace?: (name: string, signal: AbortSignal) => Promise<Workspace | void>;
  /** Accepts an invite from the inline form. Return a workspace to select it. */
  onJoinWorkspace?: (invite: string, signal: AbortSignal) => Promise<Workspace | void>;
  /** Controlled menu state. */
  open?: boolean;
  /** Starts with the menu open without moving focus. */
  defaultOpen?: boolean;
  /** Called when the menu opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Listens for Cmd/Ctrl+1 to 9 outside the switcher. */
  globalShortcuts?: boolean;
  /** Duration of the built-in sample switch, in milliseconds. */
  simulatedDelay?: number;
  /** Disables the trigger and all switching. */
  disabled?: boolean;
  /** Kept for compatibility; the Arc-aligned panel is always flush with the trigger. */
  align?: "start" | "end";
  /** Accessible name for the trigger and menu. */
  label?: string;
  /** Additional class on the root wrapper. */
  className?: string;
  /** @deprecated The component now owns the inline create flow. */
  onCreate?: () => void;
  /** @deprecated Manage placement belongs to the surrounding app shell. */
  onManage?: () => void;
}

type MenuView = "list" | "create" | "join";
type ViewDirection = 1 | -1;

const sampleWorkspaces: Workspace[] = [
  {
    id: "linear",
    name: "Linear",
    plan: "Enterprise",
    members: 214,
    role: "Admin",
    tile: { background: "#5E6AD2", color: "#fff" },
  },
  {
    id: "vercel",
    name: "Vercel",
    plan: "Pro",
    members: 38,
    role: "Owner",
    tile: { background: "#000", color: "#fff" },
  },
  {
    id: "stripe",
    name: "Stripe",
    plan: "Enterprise",
    members: 1240,
    role: "Member",
    tile: { background: "#635BFF", color: "#fff" },
  },
  {
    id: "figma",
    name: "Figma",
    plan: "Organization",
    members: 96,
    role: "Member",
    tile: { background: "#1E1E1E", color: "#fff" },
  },
  {
    id: "supabase",
    name: "Supabase",
    plan: "Team",
    members: 52,
    role: "Billing",
    tile: { background: "#1C1C1C", color: "#3ECF8E" },
  },
  {
    id: "raycast",
    name: "Raycast",
    plan: "Pro",
    members: 24,
    role: "Guest",
    tile: { background: "#FF6363", color: "#fff" },
  },
];

function initialsFor(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function metaFor(workspace: Workspace | null) {
  if (!workspace) return "Select a workspace";
  return (
    [
      workspace.plan,
      workspace.members !== undefined
        ? `${workspace.members.toLocaleString()} ${
            workspace.members === 1 ? "member" : "members"
          }`
        : null,
    ]
      .filter(Boolean)
      .join(" · ") || "Workspace"
  );
}

function SampleLogo({ id }: { id: string }) {
  if (id === "linear") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
        style={{ width: "0.52em", height: "0.52em" }}
      >
        <path d="M2.886 4.18A11.982 11.982 0 0 1 11.99 0C18.624 0 24 5.376 24 12.009c0 3.64-1.62 6.903-4.18 9.105L2.887 4.18ZM1.817 5.626l16.556 16.556c-.524.33-1.075.62-1.65.866L.951 7.277c.247-.575.537-1.126.866-1.65ZM.322 9.163l14.515 14.515c-.71.172-1.443.282-2.195.322L0 11.358a12 12 0 0 1 .322-2.195Zm-.17 4.862 9.823 9.824a12.02 12.02 0 0 1-9.824-9.824Z" />
      </svg>
    );
  }
  if (id === "vercel") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
        style={{ width: "0.5em", height: "0.5em", transform: "translateY(-0.02em)" }}
      >
        <path d="m12 1.608 12 20.784H0Z" />
      </svg>
    );
  }
  if (id === "stripe") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
        style={{ width: "0.48em", height: "0.48em" }}
      >
        <path d="M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.594-7.305h.003Z" />
      </svg>
    );
  }
  if (id === "figma") {
    return (
      <svg
        viewBox="0 0 38 57"
        aria-hidden="true"
        focusable="false"
        style={{ height: "0.56em", width: "0.373em" }}
      >
        <path fill="#1ABCFE" d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0z" />
        <path fill="#0ACF83" d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0z" />
        <path fill="#FF7262" d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19z" />
        <path fill="#F24E1E" d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5z" />
        <path fill="#A259FF" d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5z" />
      </svg>
    );
  }
  if (id === "supabase") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
        style={{ width: "0.5em", height: "0.5em" }}
      >
        <path d="M11.9 1.036c-.015-.986-1.26-1.41-1.874-.637L.764 12.05C-.33 13.427.65 15.455 2.409 15.455h9.579l.113 7.51c.014.985 1.259 1.408 1.873.636l9.262-11.653c1.093-1.375.113-3.403-1.645-3.403h-9.642Z" />
      </svg>
    );
  }
  if (id === "raycast") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
        style={{ width: "0.5em", height: "0.5em" }}
      >
        <path d="M6.004 15.492v2.504L0 11.992l1.258-1.249Zm2.504 2.504H6.004L12.008 24l1.253-1.253zm14.24-4.747L24 11.997 12.003 0 10.75 1.251 15.491 6h-2.865L9.317 2.692 8.065 3.944l2.06 2.06H8.691v9.31H18v-1.432l2.06 2.06 1.252-1.252-3.312-3.32V8.506ZM6.63 5.372 5.38 6.625l1.342 1.343 1.251-1.253Zm10.655 10.655-1.247 1.251 1.342 1.343 1.253-1.251zM3.944 8.059 2.692 9.31l3.312 3.314v-2.506zm9.936 9.937h-2.504l3.314 3.312 1.25-1.252z" />
      </svg>
    );
  }
  if (id === "resend") {
    return <span className={styles.sampleInitial}>R</span>;
  }
  if (id === "notion") {
    return <span className={styles.sampleInitial}>N</span>;
  }
  return null;
}

/** The workspace mark on its own, sized and colored by the workspace definition. */
export function WorkspaceTile({
  workspace,
  size = 28,
  className,
}: {
  workspace: Workspace;
  size?: number;
  className?: string;
}) {
  const legacy = workspace as TeamSwitcherTeam;
  const background = workspace.tile?.background ?? "var(--surface-muted)";
  const color = workspace.tile?.color ?? "var(--foreground)";

  return (
    <span
      className={cx(styles.tile, className)}
      style={
        {
          "--tile": `${size}px`,
          width: size,
          height: size,
          borderRadius: Math.max(8, Math.round(size * 0.28)),
          background,
          color,
          fontSize: size,
        } as React.CSSProperties
      }
      aria-hidden="true"
    >
      {["linear", "vercel", "stripe", "figma", "supabase", "raycast", "resend", "notion"].includes(
        workspace.id,
      ) ? (
        workspace.logo ?? <SampleLogo id={workspace.id} />
      ) : legacy.avatarSrc ? (
        <img src={legacy.avatarSrc} alt="" />
      ) : workspace.logo ? (
        workspace.logo
      ) : (
        <span className={styles.tileInitials}>{legacy.initials ?? initialsFor(workspace.name)}</span>
      )}
    </span>
  );
}

function wait(milliseconds: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(resolve, milliseconds);
    signal.addEventListener(
      "abort",
      () => {
        window.clearTimeout(timer);
        reject(new DOMException("The request was cancelled.", "AbortError"));
      },
      { once: true },
    );
  });
}

function slugify(value: string) {
  return value
    .trim()
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function sampleWorkspaceForInvite(invite: string): Workspace | null {
  const normalized = invite.toLocaleLowerCase();
  if (normalized.includes("resend")) {
    return {
      id: "resend",
      name: "Resend",
      plan: "Pro",
      members: 18,
      role: "Member",
      tile: { background: "#000", color: "#fff" },
    };
  }
  if (normalized.includes("notion")) {
    return {
      id: "notion",
      name: "Notion",
      plan: "Team",
      members: 42,
      role: "Member",
      tile: { background: "#fff", color: "#111" },
    };
  }
  return null;
}

export const TeamSwitcher = React.forwardRef<HTMLButtonElement, TeamSwitcherProps>(
  function TeamSwitcher(
    {
      workspaces,
      teams,
      items,
      value: valueProp,
      defaultValue,
      onValueChange,
      onChange,
      onSelect,
      onSwitch,
      onCreateWorkspace,
      onJoinWorkspace,
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      globalShortcuts = false,
      simulatedDelay = 650,
      disabled = false,
      align = "start",
      label = "Workspace switcher",
      className,
      onCreate,
      onManage,
      type = "button",
      onClick,
      onKeyDown,
      ...buttonProps
    },
    forwardedRef,
  ) {
    const sourceOptions = workspaces ?? teams ?? items ?? sampleWorkspaces;
    const [addedWorkspaces, setAddedWorkspaces] = React.useState<Workspace[]>([]);
    const options = React.useMemo(() => {
      const seen = new Set(sourceOptions.map((workspace) => workspace.id));
      return [
        ...sourceOptions,
        ...addedWorkspaces.filter((workspace) => {
          if (seen.has(workspace.id)) return false;
          seen.add(workspace.id);
          return true;
        }),
      ];
    }, [addedWorkspaces, sourceOptions]);

    const [internalValue, setInternalValue] = React.useState(
      defaultValue ?? sourceOptions[0]?.id ?? null,
    );
    const [internalOpen, setInternalOpen] = React.useState(defaultOpen);
    const [query, setQuery] = React.useState("");
    const [activeIndex, setActiveIndex] = React.useState(0);
    const [view, setView] = React.useState<MenuView>("list");
    const [viewDirection, setViewDirection] = React.useState<ViewDirection>(1);
    const [draft, setDraft] = React.useState("");
    const [submitting, setSubmitting] = React.useState(false);
    const [switching, setSwitching] = React.useState<Workspace | null>(null);
    const [formError, setFormError] = React.useState<string | null>(null);
    const [switchError, setSwitchError] = React.useState<string | null>(null);
    const [announcement, setAnnouncement] = React.useState("");
    const [shortcutModifier, setShortcutModifier] = React.useState("Ctrl");
    const rootRef = React.useRef<HTMLDivElement>(null);
    const triggerRef = React.useRef<HTMLButtonElement>(null);
    const searchRef = React.useRef<HTMLInputElement>(null);
    const requestRef = React.useRef<AbortController | null>(null);
    const focusSearchRef = React.useRef(false);
    const id = React.useId();
    const panelId = `${id}-panel`;
    const searchId = `${id}-search`;
    const listboxId = `${id}-listbox`;
    const reduced = Boolean(useReducedMotion());

    const value = valueProp ?? internalValue;
    const selected = options.find((workspace) => workspace.id === value) ?? options[0] ?? null;
    const open = openProp ?? internalOpen;
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const filtered = normalizedQuery
      ? options.filter((workspace) => {
          const legacy = workspace as TeamSwitcherTeam;
          return `${workspace.name} ${workspace.plan ?? ""} ${workspace.role ?? ""} ${
            legacy.searchText ?? ""
          }`
            .toLocaleLowerCase()
            .includes(normalizedQuery);
        })
      : options;
    const itemCount = filtered.length + 2;
    const safeIndex = Math.min(Math.max(0, activeIndex), Math.max(0, itemCount - 1));
    const activeDescendant =
      safeIndex < filtered.length
        ? `${id}-workspace-${safeIndex}`
        : safeIndex === filtered.length
          ? `${id}-create`
          : `${id}-join`;
    const invitationPreview = view === "join" ? sampleWorkspaceForInvite(draft) : null;

    const highlightY = useMotionValue(0);
    const highlightOpacity = useMotionValue(0);

    function setTriggerRef(node: HTMLButtonElement | null) {
      triggerRef.current = node;
      if (typeof forwardedRef === "function") forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    }

    function focusSearch() {
      window.requestAnimationFrame(() => searchRef.current?.focus({ preventScroll: true }));
    }

    function backToList() {
      setViewDirection(-1);
      setView("list");
      setFormError(null);
      focusSearch();
    }

    function changeOpen(next: boolean, restoreFocus = false) {
      if (disabled) return;
      if (openProp === undefined) setInternalOpen(next);
      onOpenChange?.(next);
      if (next) {
        focusSearchRef.current = true;
        setView("list");
        setQuery("");
        setFormError(null);
        setSwitchError(null);
        setActiveIndex(
          Math.max(0, options.findIndex((workspace) => workspace.id === selected?.id)),
        );
      } else if (restoreFocus) {
        window.requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
      }
    }

    function openForm(next: Exclude<MenuView, "list">) {
      setViewDirection(1);
      setView(next);
      setFormError(null);
      setDraft(next === "create" && !filtered.length ? query : "");
    }

    async function switchTo(workspace: Workspace) {
      if (disabled || (workspace as TeamSwitcherTeam).disabled) return;
      if (workspace.id === selected?.id) {
        changeOpen(false, true);
        return;
      }

      requestRef.current?.abort();
      const controller = new AbortController();
      requestRef.current = controller;
      setSwitchError(null);
      setSwitching(workspace);
      setAnnouncement(`Switching to ${workspace.name}`);
      changeOpen(false, true);

      try {
        if (onSwitch) await onSwitch(workspace, controller.signal);
        else await wait(simulatedDelay, controller.signal);
        if (controller.signal.aborted) return;

        const compatibility = (onValueChange ?? onChange ?? onSelect) as
          | ((next: string, workspace: Workspace) => void | Promise<unknown>)
          | undefined;
        await compatibility?.(workspace.id, workspace);
        if (controller.signal.aborted) return;

        if (valueProp === undefined) setInternalValue(workspace.id);
        setAnnouncement(`${workspace.name} is active`);
      } catch (reason) {
        if (controller.signal.aborted) return;
        const message =
          reason instanceof Error ? reason.message : "The workspace could not be opened.";
        setSwitchError(message);
        setAnnouncement(`Could not switch to ${workspace.name}. ${message}`);
      } finally {
        if (!controller.signal.aborted) setSwitching(null);
      }
    }

    async function submitInline() {
      if (submitting || view === "list") return;
      const clean = draft.trim() || (view === "create" ? "Untitled workspace" : "");
      if (!clean) {
        const message = "Paste an invite link or code.";
        setFormError(message);
        setAnnouncement(message);
        return;
      }

      requestRef.current?.abort();
      const controller = new AbortController();
      requestRef.current = controller;
      setSubmitting(true);
      setFormError(null);

      try {
        const callback = view === "create" ? onCreateWorkspace : onJoinWorkspace;
        let result: Workspace | void;
        if (callback) {
          result = await callback(clean, controller.signal);
        } else {
          await wait(simulatedDelay, controller.signal);
          result =
            view === "create"
              ? {
                  id: `workspace-${slugify(clean) || "new"}`,
                  name: clean,
                  plan: "Free",
                  members: 1,
                  role: "Owner",
                  tile: {
                    background: "var(--foreground)",
                    color: "var(--background)",
                  },
                }
              : sampleWorkspaceForInvite(clean) ?? {
                  id: `workspace-${slugify(clean) || "invite"}`,
                  name: "Joined workspace",
                  plan: "Team",
                  members: 1,
                  role: "Member",
                  tile: {
                    background: "var(--foreground)",
                    color: "var(--background)",
                  },
                };
        }
        if (controller.signal.aborted) return;

        if (result && typeof result === "object") {
          const workspace = result;
          setAddedWorkspaces((current) =>
            current.some((item) => item.id === workspace.id) ? current : [...current, workspace],
          );
          const compatibility = (onValueChange ?? onChange ?? onSelect) as
            | ((next: string, workspace: Workspace) => void | Promise<unknown>)
            | undefined;
          await compatibility?.(workspace.id, workspace);
          if (controller.signal.aborted) return;
          if (valueProp === undefined) setInternalValue(workspace.id);
          setAnnouncement(`${workspace.name} is ready`);
          setDraft("");
          changeOpen(false, true);
          return;
        }

        setAnnouncement(view === "create" ? "Workspace created" : "Invite accepted");
        setDraft("");
        backToList();
      } catch (reason) {
        if (controller.signal.aborted) return;
        const message =
          reason instanceof Error ? reason.message : "That action did not go through.";
        setFormError(message);
        setAnnouncement(message);
      } finally {
        if (!controller.signal.aborted) setSubmitting(false);
      }
    }

    function activateIndex(index: number) {
      if (index < filtered.length) {
        const workspace = filtered[index];
        if (workspace) void switchTo(workspace);
      } else if (index === filtered.length) {
        openForm("create");
      } else {
        openForm("join");
      }
    }

    function handleSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
      if (event.nativeEvent.isComposing) return;
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((current) => (Math.max(0, current) + 1) % itemCount);
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((current) => (Math.max(0, current) - 1 + itemCount) % itemCount);
        return;
      }
      if (event.key === "Home" && !query) {
        event.preventDefault();
        setActiveIndex(0);
        return;
      }
      if (event.key === "End" && !query) {
        event.preventDefault();
        setActiveIndex(itemCount - 1);
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        if (!filtered.length) {
          setDraft(query);
          openForm("create");
        } else {
          activateIndex(safeIndex);
        }
      }
    }

    function handleRootKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
      if (
        (event.metaKey || event.ctrlKey) &&
        /^[1-9]$/.test(event.key) &&
        options[Number(event.key) - 1]
      ) {
        event.preventDefault();
        void switchTo(options[Number(event.key) - 1] as Workspace);
        return;
      }
      if (event.key !== "Escape" || !open) return;
      event.preventDefault();
      if (view !== "list") {
        backToList();
      } else if (query) {
        setQuery("");
        setActiveIndex(
          Math.max(0, options.findIndex((workspace) => workspace.id === selected?.id)),
        );
        focusSearch();
      } else {
        changeOpen(false, true);
      }
    }

    React.useEffect(() => {
      setShortcutModifier(/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl");
    }, []);

    React.useEffect(() => {
      return () => requestRef.current?.abort();
    }, []);

    React.useEffect(() => {
      if (!open) return;
      const onPointerDown = (event: PointerEvent) => {
        if (!rootRef.current?.contains(event.target as Node)) changeOpen(false);
      };
      const onTab = (event: KeyboardEvent) => {
        if (event.key !== "Tab") return;
        window.requestAnimationFrame(() => {
          if (!rootRef.current?.contains(document.activeElement)) changeOpen(false);
        });
      };
      document.addEventListener("pointerdown", onPointerDown, true);
      document.addEventListener("keydown", onTab, true);
      return () => {
        document.removeEventListener("pointerdown", onPointerDown, true);
        document.removeEventListener("keydown", onTab, true);
      };
    });

    React.useEffect(() => {
      if (!open || !focusSearchRef.current) return;
      focusSearchRef.current = false;
      const frame = window.requestAnimationFrame(() =>
        searchRef.current?.focus({ preventScroll: true }),
      );
      return () => window.cancelAnimationFrame(frame);
    }, [open, view]);

    React.useEffect(() => {
      if (!open || view !== "list" || !filtered.length || safeIndex >= filtered.length) {
        highlightOpacity.set(0);
        return;
      }
      const nextY = safeIndex * ROW_HEIGHT;
      if (reduced || highlightOpacity.get() === 0) highlightY.jump(nextY);
      else animate(highlightY, nextY, motionTokens.spring.smooth);
      highlightOpacity.set(1);
    }, [filtered.length, highlightOpacity, highlightY, open, reduced, safeIndex, view]);

    React.useEffect(() => {
      if (!globalShortcuts || disabled) return;
      const onKey = (event: KeyboardEvent) => {
        if (!(event.metaKey || event.ctrlKey) || !/^[1-9]$/.test(event.key)) return;
        const workspace = options[Number(event.key) - 1];
        if (!workspace) return;
        event.preventDefault();
        void switchTo(workspace);
      };
      document.addEventListener("keydown", onKey);
      return () => document.removeEventListener("keydown", onKey);
    }, [
      disabled,
      globalShortcuts,
      onChange,
      onSelect,
      onSwitch,
      onValueChange,
      options,
      selected?.id,
      simulatedDelay,
      valueProp,
    ]);

    const planLine = metaFor(selected);
    const shownWorkspace = switching ?? selected;
    const triggerText = switching ? "Switching workspace" : shownWorkspace?.name ?? "Select workspace";
    const triggerKey = switching ? "switching" : shownWorkspace?.id ?? "empty";

    const panel = (
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key="panel"
            id={panelId}
            className={styles.panel}
            role="dialog"
            aria-label={label}
            initial={reduced ? false : { opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduced
                ? { opacity: 0, transition: { duration: 0 } }
                : {
                    opacity: 0,
                    y: -2,
                    scale: 0.99,
                    transition: {
                      duration: motionTokens.duration.exit,
                      ease: [...motionTokens.ease.standard] as [
                        number,
                        number,
                        number,
                        number,
                      ],
                    },
                  }
            }
            transition={
              reduced
                ? { duration: 0 }
                : {
                    duration: motionTokens.duration.standard,
                    ease: [...motionTokens.ease.enter] as [
                      number,
                      number,
                      number,
                      number,
                    ],
                  }
            }
          >
            <AnimatePresence initial={false} custom={viewDirection}>
              {view === "list" ? (
                <motion.div
                  key="list"
                  className={styles.listView}
                  custom={viewDirection}
                  initial={reduced ? false : { opacity: 0, x: viewDirection * 6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={
                    reduced
                      ? { opacity: 0, transition: { duration: 0 } }
                      : {
                          opacity: 0,
                          x: viewDirection * -6,
                          transition: {
                            duration: motionTokens.duration.instant,
                          },
                        }
                  }
                  transition={{
                    duration: reduced ? 0 : motionTokens.duration.fast,
                  }}
                >
                  <div className={styles.searchRow}>
                    <Search
                      className={styles.searchIcon}
                      size={16}
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                    <input
                      ref={searchRef}
                      id={searchId}
                      type="text"
                      role="combobox"
                      aria-label="Find a workspace"
                      aria-autocomplete="list"
                      aria-expanded="true"
                      aria-controls={listboxId}
                      aria-activedescendant={activeDescendant}
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="Find a workspace"
                      value={query}
                      onChange={(event) => {
                        setQuery(event.target.value);
                        setActiveIndex(0);
                      }}
                      onKeyDown={handleSearchKeyDown}
                    />
                  </div>

                  <div
                    id={listboxId}
                    className={styles.listbox}
                    role="listbox"
                    aria-label="Workspaces and actions"
                  >
                    <div
                      className={styles.body}
                      role="group"
                      aria-label="Workspaces"
                    >
                      {filtered.length ? (
                        <>
                          <motion.div
                            className={styles.highlight}
                            style={{ y: highlightY, opacity: highlightOpacity }}
                            aria-hidden="true"
                          />
                          {filtered.map((workspace, index) => {
                            const current = workspace.id === selected?.id;
                            const workspaceDisabled = Boolean(
                              (workspace as TeamSwitcherTeam).disabled,
                            );
                            return (
                              <div
                                key={workspace.id}
                                id={`${id}-workspace-${index}`}
                                role="option"
                                aria-selected={current}
                                aria-disabled={workspaceDisabled || undefined}
                                data-active={index === safeIndex || undefined}
                                data-current={current || undefined}
                                data-disabled={workspaceDisabled || undefined}
                                className={styles.row}
                                onPointerDown={(event) => event.preventDefault()}
                                onPointerMove={() => setActiveIndex(index)}
                                onClick={() => {
                                  if (!workspaceDisabled) void switchTo(workspace);
                                }}
                                onKeyDown={(event) => {
                                  if (event.key !== "Enter" && event.key !== " ") return;
                                  event.preventDefault();
                                  if (!workspaceDisabled) void switchTo(workspace);
                                }}
                              >
                                <WorkspaceTile workspace={workspace} />
                                <span className={styles.rowText}>
                                  <span className={styles.rowName}>{workspace.name}</span>
                                  <span className={styles.rowMeta}>{metaFor(workspace)}</span>
                                </span>
                                <span className={styles.role}>{workspace.role ?? "Member"}</span>
                                <span className={styles.slot}>
                                  {current ? (
                                    <Check
                                      className={styles.check}
                                      size={16}
                                      strokeWidth={1.6}
                                      aria-hidden="true"
                                    />
                                  ) : index < 9 ? (
                                    <span className={styles.shortcut} aria-hidden="true">
                                      <kbd>{shortcutModifier}</kbd>
                                      <kbd>{index + 1}</kbd>
                                    </span>
                                  ) : null}
                                </span>
                              </div>
                            );
                          })}
                        </>
                      ) : (
                        <div className={styles.empty}>
                          <span className={styles.emptyTitle}>No workspace matches “{query}”</span>
                          <span className={styles.emptyHint}>Press Enter to create it</span>
                        </div>
                      )}
                    </div>

                    <div className={styles.footer} role="group" aria-label="Actions">
                      <div
                        id={`${id}-create`}
                        role="option"
                        aria-selected="false"
                        data-active={safeIndex === filtered.length || undefined}
                        className={styles.action}
                        onPointerDown={(event) => event.preventDefault()}
                        onPointerMove={() => setActiveIndex(filtered.length)}
                        onClick={() => openForm("create")}
                        onKeyDown={(event) => {
                          if (event.key !== "Enter" && event.key !== " ") return;
                          event.preventDefault();
                          openForm("create");
                        }}
                      >
                        <span className={styles.actionIcon}>
                          <Plus size={16} strokeWidth={1.6} aria-hidden="true" />
                        </span>
                        <span className={styles.actionLabel}>Create workspace</span>
                      </div>
                      <div
                        id={`${id}-join`}
                        role="option"
                        aria-selected="false"
                        data-active={safeIndex === filtered.length + 1 || undefined}
                        className={styles.action}
                        onPointerDown={(event) => event.preventDefault()}
                        onPointerMove={() => setActiveIndex(filtered.length + 1)}
                        onClick={() => openForm("join")}
                        onKeyDown={(event) => {
                          if (event.key !== "Enter" && event.key !== " ") return;
                          event.preventDefault();
                          openForm("join");
                        }}
                      >
                        <span className={styles.actionIcon}>
                          <Link2 size={16} strokeWidth={1.6} aria-hidden="true" />
                        </span>
                        <span className={styles.actionLabel}>Join with invite</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.form
                  key={view}
                  className={styles.formView}
                  custom={viewDirection}
                  noValidate
                  aria-busy={submitting || undefined}
                  initial={reduced ? false : { opacity: 0, x: viewDirection * 6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={
                    reduced
                      ? { opacity: 0, transition: { duration: 0 } }
                      : {
                          opacity: 0,
                          x: viewDirection * -6,
                          transition: {
                            duration: motionTokens.duration.instant,
                          },
                        }
                  }
                  transition={{
                    duration: reduced ? 0 : motionTokens.duration.fast,
                  }}
                  onSubmit={(event) => {
                    event.preventDefault();
                    void submitInline();
                  }}
                >
                  <div className={styles.formHead}>
                    <button
                      type="button"
                      className={styles.back}
                      aria-label="Back to workspaces"
                      onClick={backToList}
                    >
                      <ArrowLeft size={16} strokeWidth={1.6} aria-hidden="true" />
                    </button>
                    <span className={styles.formTitle}>
                      {view === "create" ? "Create workspace" : "Join with invite"}
                    </span>
                  </div>

                  <div className={styles.formBody}>
                    <div className={styles.formPreview}>
                      {view === "create" ? (
                        <span className={styles.previewTile} aria-hidden="true">
                          <Users size={18} strokeWidth={1.6} />
                        </span>
                      ) : invitationPreview ? (
                        <WorkspaceTile workspace={invitationPreview} size={40} />
                      ) : (
                        <span className={styles.emptyTile} aria-hidden="true" />
                      )}
                      <span className={styles.rowText}>
                        <span
                          className={cx(
                            styles.rowName,
                            !draft.trim() && styles.placeholderName,
                          )}
                        >
                          {view === "create"
                            ? draft.trim() || "Untitled workspace"
                            : invitationPreview?.name ?? "No invite yet"}
                        </span>
                        <span className={styles.rowMeta}>
                          {view === "create"
                            ? "Free plan · You are the owner"
                            : invitationPreview
                              ? metaFor(invitationPreview)
                              : "Paste a link to preview the workspace"}
                        </span>
                      </span>
                    </div>

                    <label className={styles.field}>
                      <span>{view === "create" ? "Workspace name" : "Invite link or code"}</span>
                      <input
                        value={draft}
                        maxLength={view === "create" ? 48 : 256}
                        autoComplete="off"
                        spellCheck={false}
                        placeholder={
                          view === "create"
                            ? "Northwind Labs"
                            : "https://resend.com/invite/…"
                        }
                        onChange={(event) => {
                          setDraft(event.target.value);
                          setFormError(null);
                        }}
                      />
                    </label>

                    {view === "join" ? (
                      <button
                        type="button"
                        className={cx(styles.button, styles.ghost, styles.sample)}
                        onClick={() => {
                          setDraft("https://resend.com/invite/acme");
                          setFormError(null);
                        }}
                      >
                        Use a sample invite
                      </button>
                    ) : null}

                    {formError ? (
                      <p className={styles.formError} role="alert">
                        <AlertCircle size={14} strokeWidth={1.8} aria-hidden="true" />
                        {formError}
                      </p>
                    ) : null}
                  </div>

                  <div className={styles.formFoot}>
                    <button
                      type="button"
                      className={cx(styles.button, styles.ghost)}
                      onClick={backToList}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className={cx(styles.button, styles.primary)}
                      aria-busy={submitting || undefined}
                      disabled={submitting}
                    >
                      {submitting ? (
                        <LoaderCircle
                          className={styles.spinner}
                          size={14}
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                      ) : null}
                      {view === "create" ? "Create workspace" : "Join workspace"}
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </motion.div>
        ) : null}
      </AnimatePresence>
    );

    return (
      <div
        ref={rootRef}
        className={cx(styles.root, className)}
        data-align={align}
        onKeyDown={handleRootKeyDown}
      >
        <button
          {...buttonProps}
          ref={setTriggerRef}
          type={type}
          className={styles.trigger}
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={panelId}
          aria-busy={switching ? true : undefined}
          aria-label={
            switching
              ? `${label}: switching to ${switching.name}`
              : shownWorkspace
                ? `${label}: ${shownWorkspace.name}. ${planLine}`
                : `${label}: Select workspace`
          }
          data-open={open || undefined}
          onClick={(event) => {
            onClick?.(event);
            if (!event.defaultPrevented) changeOpen(!open, true);
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (
              !event.defaultPrevented &&
              (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ")
            ) {
              event.preventDefault();
              changeOpen(true);
            }
          }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={triggerKey}
              className={styles.triggerTile}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.1 } }}
              transition={{ duration: reduced ? 0 : 0.16 }}
            >
              {shownWorkspace ? (
                <WorkspaceTile workspace={shownWorkspace} size={32} />
              ) : (
                <span className={styles.tileFallback}>?</span>
              )}
            </motion.span>
          </AnimatePresence>

          <span className={styles.triggerText}>
            {switching ? (
              <>
                <span className={cx(styles.skeleton, styles.skeletonName)} aria-hidden="true" />
                <span className={cx(styles.skeleton, styles.skeletonMeta)} aria-hidden="true" />
              </>
            ) : (
              <>
                <span className={styles.triggerName}>{triggerText}</span>
                {switchError ? (
                  <span className={styles.errorLine}>
                    <AlertCircle size={12} strokeWidth={1.8} aria-hidden="true" />
                    <span>{switchError}</span>
                  </span>
                ) : (
                  <span className={styles.triggerMeta}>{planLine}</span>
                )}
              </>
            )}
          </span>

          <span className={styles.triggerEnd}>
            {switching ? (
              <LoaderCircle
                className={styles.spinner}
                size={16}
                strokeWidth={1.6}
                aria-hidden="true"
              />
            ) : (
              <ChevronsUpDown
                className={styles.chevrons}
                size={16}
                strokeWidth={1.6}
                aria-hidden="true"
              />
            )}
          </span>
        </button>
        {panel}
        <span className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </span>
      </div>
    );
  },
);

export default TeamSwitcher;
