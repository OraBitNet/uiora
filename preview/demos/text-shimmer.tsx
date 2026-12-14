/**
 * TextShimmer 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Check, FolderSync, Sparkles } from "lucide-react";
import { TextShimmer } from "../../registry/uiora/text-shimmer/text-shimmer";

export function ShimmerProgress() {
  const [busy, setBusy] = React.useState(true);

  return (
    <div className="s-text-demo s-text-demo-shimmer">
      <div className="s-text-demo-shimmer-panel">
        <div className="s-text-demo-shimmer-summary">
          <span
            className={busy ? "s-text-demo-shimmer-icon" : "s-text-demo-shimmer-icon s-text-demo-shimmer-iconDone"}
            aria-hidden="true"
          >
            {busy ? <Sparkles size={18} /> : <Check size={18} />}
          </span>
          <div className="s-text-demo-shimmer-copy">
            <TextShimmer className="s-text-demo-shimmer-title" as="p" active={busy}>
              {busy ? "Generating summary" : "Summary ready"}
            </TextShimmer>
            <p className="s-text-demo-shimmer-meta">Q3 planning notes · 18 pages</p>
          </div>
        </div>

        <div className="s-text-demo-shimmer-row">
          <span
            className={busy ? "s-text-demo-shimmer-rowIcon" : "s-text-demo-shimmer-rowIcon s-text-demo-shimmer-iconDone"}
            aria-hidden="true"
          >
            {busy ? <FolderSync size={16} /> : <Check size={16} />}
          </span>
          <span className="s-text-demo-shimmer-rowLabel">{busy ? "Syncing 24 files" : "24 files synced"}</span>
          <span className="s-text-demo-shimmer-rowMeta">Brand assets</span>
        </div>
      </div>

      <button
        type="button"
        className="s-text-demo-action s-text-demo-shimmer-action"
        onClick={() => setBusy(value => !value)}
      >
        {busy ? "Finish" : "Start again"}
      </button>
      <p className="s-text-demo-sr" aria-live="polite">
        {busy ? "" : "Summary ready. 24 files synced."}
      </p>
    </div>
  );
}
