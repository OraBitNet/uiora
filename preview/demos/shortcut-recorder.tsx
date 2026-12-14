/**
 * ShortcutRecorder 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";
import {
  ShortcutList,
  ShortcutRecorder,
} from "../../registry/uiora/shortcut-recorder/shortcut-recorder";

const shortcutGroups = [
  {
    label: "Workspace",
    items: [
      { label: "Open command menu", shortcut: "mod+k" },
      { label: "Create issue", shortcut: "alt+n" },
      { label: "Toggle sidebar", shortcut: "mod+." },
    ],
  },
  {
    label: "Navigation",
    items: [
      { label: "Go to inbox", shortcut: "alt+1" },
      { label: "Go to projects", shortcut: "alt+2" },
      { label: "Search everything", shortcut: "mod+shift+f" },
    ],
  },
  {
    label: "Editing",
    items: [
      { label: "Bold", shortcut: "mod+b" },
      { label: "Insert link", shortcut: "mod+shift+l" },
      { label: "Save draft", shortcut: "mod+s" },
    ],
  },
];

export function Settings() {
  const [platform, setPlatform] = React.useState<"mac" | "other">("mac");
  const [commandMenu, setCommandMenu] = React.useState<string | null>("mod+k");
  const [createIssue, setCreateIssue] = React.useState<string | null>("alt+n");
  const [toggleSidebar, setToggleSidebar] = React.useState<string | null>("mod+.");
  const [ran, setRan] = React.useState("");

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setRan("Opened the command menu");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="s-shortcut-demo">
      <div className="s-shortcut-panel">
        <section className="s-shortcut-settings" aria-label="Workspace shortcuts">
          <header className="s-shortcut-header">
            <h3 className="s-shortcut-title">Shortcuts</h3>
            <SegmentedControl
              label="Key style"
              value={platform}
              onValueChange={(next) => setPlatform(next === "other" ? "other" : "mac")}
              options={[
                { value: "mac", label: "Mac" },
                { value: "other", label: "Windows" },
              ]}
            />
          </header>
          <ShortcutRecorder
            label="Open command menu"
            platform={platform}
            value={commandMenu}
            onValueChange={setCommandMenu}
          />
          <ShortcutRecorder
            label="Create issue"
            platform={platform}
            value={createIssue}
            onValueChange={setCreateIssue}
          />
          <ShortcutRecorder
            label="Toggle sidebar"
            platform={platform}
            value={toggleSidebar}
            onValueChange={setToggleSidebar}
          />
          <p className="s-shortcut-ran" aria-live="polite">
            <span className="s-shortcut-ran-text" data-idle={ran ? undefined : ""}>
              {ran ? (
                ran
              ) : (
                <>
                  Press <kbd>⌘</kbd>
                  <kbd>K</kbd> here to open the command menu
                </>
              )}
            </span>
          </p>
        </section>
        <div className="s-shortcut-sheet">
          <ShortcutList groups={shortcutGroups} platform={platform} />
        </div>
      </div>
    </div>
  );
}
