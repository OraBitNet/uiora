/**
 * Kbd 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Copy, File, Send, Trash2 } from "lucide-react";
import { Badge } from "../../registry/uiora/badge/badge";
import type { BadgeTone } from "../../registry/uiora/badge/badge";
import { Kbd } from "../../registry/uiora/kbd/kbd";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const kbdActions = [
  { id: "save", label: "Save draft", keys: "mod+s", icon: File },
  { id: "duplicate", label: "Duplicate", keys: "mod+d", icon: Copy },
  { id: "send", label: "Send to team", keys: "mod+enter", icon: Send },
  { id: "discard", label: "Discard changes", keys: "mod+backspace", icon: Trash2 },
] as const;

type KbdActionId = (typeof kbdActions)[number]["id"];

const kbdResult: Record<KbdActionId, { badge: string; tone: BadgeTone }> = {
  save: { badge: "Saved", tone: "success" },
  duplicate: { badge: "Copy created", tone: "neutral" },
  send: { badge: "Sent to 4 people", tone: "info" },
  discard: { badge: "Changes discarded", tone: "warning" },
};

export function ShortcutPanel() {
  const [mode, setMode] = React.useState<"mac" | "pc">("mac");
  const [done, setDone] = React.useState<KbdActionId | null>(null);
  const [flash, setFlash] = React.useState<{ id: KbdActionId; at: number } | null>(null);
  const [pressed, setPressed] = React.useState<KbdActionId | null>(null);
  const flashTimer = React.useRef(0);

  React.useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  React.useEffect(() => {
    if (!/mac/i.test(navigator.userAgent)) setMode("pc");
  }, []);

  const trigger = (id: KbdActionId, source: "click" | "key") => {
    setDone(id);
    setFlash((current) => ({ id, at: (current?.at ?? 0) + 1 }));
    if (source === "click") {
      setPressed(id);
      window.clearTimeout(flashTimer.current);
      flashTimer.current = window.setTimeout(() => setPressed(null), 150);
    }
  };

  const result = done ? kbdResult[done] : { badge: "Draft", tone: "neutral" as const };

  return (
    <div className="s-kbd-demo">
      <div className="s-kbd-bar">
        <span className="s-kbd-bar-label">Show keys for</span>
        <SegmentedControl
          label="Keyboard"
          value={mode}
          onValueChange={(value) => setMode(value === "pc" ? "pc" : "mac")}
          options={[
            { value: "mac", label: "macOS" },
            { value: "pc", label: "Windows" },
          ]}
        />
      </div>

      <section className="s-kbd-panel" aria-label="Draft actions">
        <header className="s-kbd-head">
          <div className="s-kbd-title">
            <span className="s-kbd-name">Quarterly update</span>
            <span className="s-kbd-meta">To design, research and product</span>
          </div>
          <Badge tone={result.tone} size="sm" aria-live="polite">
            {result.badge}
          </Badge>
        </header>

        <ul className="s-kbd-list">
          {kbdActions.map((action) => {
            const Icon = action.icon;
            return (
              <li key={action.id}>
                <button
                  type="button"
                  className="s-kbd-row"
                  data-danger={action.id === "discard" || undefined}
                  onClick={() => trigger(action.id, "click")}
                >
                  {flash?.id === action.id ? (
                    <span className="s-kbd-flash" aria-hidden="true" key={flash.at} />
                  ) : null}
                  <Icon className="s-kbd-icon" size={16} strokeWidth={1.75} aria-hidden="true" />
                  <span className="s-kbd-label">{action.label}</span>
                  <Kbd
                    keys={action.keys}
                    platform={mode}
                    listen
                    pressed={pressed === action.id}
                    onTrigger={() => trigger(action.id, "key")}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <p className="s-kbd-hint">
        Try <Kbd keys="mod+s" size="sm" platform={mode} listen /> or{" "}
        <Kbd keys="mod+enter" size="sm" platform={mode} listen /> anywhere on this
        page. Each cap presses while its key is held.
      </p>
    </div>
  );
}
