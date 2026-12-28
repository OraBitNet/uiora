/**
 * LiquidTabBar 演示（预览专用，不进 registry files）。
 */
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  LiquidTabBar,
  liquidPanelId,
  liquidTabId,
} from "../../registry/uiora/liquid-tab-bar/liquid-tab-bar";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";
import "./liquid-tab-bar.demo.css";

function TabIcon({ children, solid = false }: { children: ReactNode; solid?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill={solid ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

function SavedIcon({ solid = false }: { solid?: boolean }) {
  return (
    <TabIcon solid={solid}>
      <path d="M4.5 9c0-5.6.8-6.5 6.5-6.5h2c5.7 0 6.5.9 6.5 6.5v11c0 1.4-.8 1.9-2 1l-3.8-2.6q-1.7-1.2-3.4 0L6.5 21c-1.2.9-2 .4-2-1Z" />
      <path d="M10 7.5h4" stroke={solid ? "var(--accent)" : "currentColor"} />
    </TabIcon>
  );
}

function MessageIcon({ solid = false }: { solid?: boolean }) {
  return (
    <TabIcon solid={solid}>
      <path d="M3.2 15.6a9.5 9.5 0 1 1 4.1 4.7q-2.3 1.2-4.8.2 1.8-2.3.7-4.9Z" />
      <path d="M7.5 12h.8m3.3 0h.8m3.3 0h.8" stroke={solid ? "var(--accent)" : "currentColor"} strokeWidth="2.2" />
    </TabIcon>
  );
}

const tabs = [
  {
    value: "home",
    label: "Home",
    caption: "Your feed",
    icon: (
      <TabIcon>
        <path d="M3 11q0-2.8 2.3-4.5l4.2-3q2.5-2 5 0l4.2 3Q21 8.2 21 11v4.5c0 5-1 6-6 6H9c-5 0-6-1-6-6Z" />
      </TabIcon>
    ),
  },
  {
    value: "saved",
    label: "Saved",
    caption: "3 saved places",
    icon: <SavedIcon />,
    activeIcon: <SavedIcon solid />,
  },
  {
    value: "inbox",
    label: "Inbox",
    caption: "2 unread messages",
    icon: <MessageIcon />,
    activeIcon: <MessageIcon solid />,
    badge: 2,
    badgeLabel: "2 unread",
  },
  {
    value: "you",
    label: "Profile",
    caption: "Your profile",
    icon: (
      <TabIcon>
        <circle cx="12" cy="7" r="4" />
        <path d="M4 21c.3-4.1 3.5-7 8-7s7.7 2.9 8 7" />
      </TabIcon>
    ),
  },
];

const labelModes = [
  { value: "active", label: "Active label" },
  { value: "always", label: "All labels" },
  { value: "none", label: "Icons only" },
];
const compactModes = labelModes.filter((mode) => mode.value !== "always");

export function IslandTabs() {
  const id = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState("home");
  const [labels, setLabels] = useState<"active" | "always" | "none">("active");
  const [compact, setCompact] = useState(false);
  const mode = compact && labels === "always" ? "active" : labels;

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = (width: number) => {
      const narrow = width < 384;
      const controls = stage.nextElementSibling;
      if (narrow && controls?.querySelector('[data-value="always"]:focus')) {
        controls.querySelector<HTMLButtonElement>('[data-value="active"]')?.focus({ preventScroll: true });
      }
      setCompact(narrow);
    };
    measure(stage.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) measure(entry.contentRect.width);
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="lt-demo">
      <div ref={stageRef} className="lt-demo-stage">
        <LiquidTabBar id={id} tabs={tabs} value={value} onValueChange={setValue} labels={mode} />
        <div className="lt-demo-panels">
          {tabs.map((tab) => (
            <p
              key={tab.value}
              id={liquidPanelId(id, tab.value)}
              role="tabpanel"
              aria-labelledby={liquidTabId(id, tab.value)}
              aria-hidden={value !== tab.value}
              tabIndex={value === tab.value ? 0 : -1}
            >
              {tab.caption}
            </p>
          ))}
        </div>
      </div>
      <SegmentedControl
        className="lt-demo-options"
        label="Tab labels"
        options={compact ? compactModes : labelModes}
        value={mode}
        onValueChange={(next) => setLabels(next as typeof labels)}
      />
    </div>
  );
}
