/**
 * Progress 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Progress } from "../../registry/uiora/progress/progress";

export function WorkspaceProgress() {
  const [value, setValue] = React.useState(68);
  const done = value >= 100;

  return (
    <div className="s-progress-canvas">
      <div className="s-progress-progress">
        <Progress value={value} label="Preparing your workspace" showValue />
        <div className="s-progress-row">
          <button
            type="button"
            className="s-progress-quiet"
            onClick={() => setValue(done ? 0 : Math.min(100, value + 8))}
          >
            <span className="s-progress-swap">
              <span className="s-progress-swap-reserve" aria-hidden="true">
                Advance
              </span>
              <span className="s-progress-swap-reserve" aria-hidden="true">
                Restart
              </span>
              <span className="s-progress-swap-actual">{done ? "Restart" : "Advance"}</span>
            </span>
          </button>
          <span className="s-progress-result" aria-live="polite">
            {done ? "Workspace ready" : "Processing securely"}
          </span>
        </div>
      </div>
    </div>
  );
}
