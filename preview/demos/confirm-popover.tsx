/**
 * ConfirmPopover 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Trash2, UserMinus } from "lucide-react";
import { ConfirmPopover } from "../../registry/uiora/confirm-popover/confirm-popover";
import { Switch } from "../../registry/uiora/switch/switch";

export function AtlasSettings() {
  const [failNext, setFailNext] = React.useState(false);
  const [log, setLog] = React.useState("Nothing has changed yet");

  async function run(step: (value: number) => void) {
    for (let index = 1; index <= 3; index += 1) {
      await new Promise((resolve) => setTimeout(resolve, 240));
      step(index / 3);
    }
  }

  return (
    <div className="s-settings-demo">
      <section className="s-settings-card">
        <h3 className="s-settings-title">Atlas settings</h3>
        <div className="s-settings-row">
          <img className="s-avatar s-avatar-lg" src="/avatars/jordan.svg" alt="" />
          <div className="s-settings-text">
            <span className="s-settings-name">Jordan Reyes</span>
            <span className="s-settings-meta">Editor · jordan@atlas.dev</span>
          </div>
          <ConfirmPopover
            align="end"
            side="bottom"
            icon={<UserMinus size={16} />}
            title="Remove Jordan from Atlas?"
            description="Jordan loses access to the project and its three environments right away. You can invite them again later."
            cancelLabel="Cancel"
            confirmLabel="Remove"
            pendingLabel="Removing…"
            successLabel="Removed"
            errorTitle="Could not remove Jordan"
            onConfirm={async ({ setProgress }) => {
              const shouldFail = failNext;
              setFailNext(false);
              await run(setProgress);
              if (shouldFail) throw new Error("Network connection lost. Try again.");
              setLog("Removed Jordan from Atlas");
            }}
          >
            Remove
          </ConfirmPopover>
        </div>
        <div className="s-settings-row">
          <div className="s-settings-text">
            <span className="s-settings-name">Delete project</span>
            <span className="s-settings-meta">
              14 deployments, 3 environments and all logs
            </span>
          </div>
          <ConfirmPopover
            align="end"
            side="bottom"
            icon={<Trash2 size={16} />}
            title="Delete Atlas?"
            description="All 14 deployments, 3 environments and every log will be removed. This can't be undone."
            cancelLabel="Cancel"
            confirmText="Atlas"
            confirmLabel="Delete project"
            pendingLabel="Deleting…"
            successLabel="Deleted"
            errorTitle="Could not delete Atlas"
            onConfirm={async ({ setProgress }) => {
              const shouldFail = failNext;
              setFailNext(false);
              await run(setProgress);
              if (shouldFail) throw new Error("Network connection lost. Try again.");
              setLog("Deleted Atlas and all its deployments");
            }}
          >
            Delete
          </ConfirmPopover>
        </div>
      </section>
      <div className="s-settings-footer">
        <Switch
          label="Fail the next attempt"
          checked={failNext}
          onCheckedChange={setFailNext}
        />
        <p className="s-settings-log" role="status" aria-live="polite">
          {log}
        </p>
      </div>
    </div>
  );
}
