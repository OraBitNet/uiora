/**
 * TextMorph 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Check, Plus } from "lucide-react";
import { TextMorph } from "../../registry/uiora/text-morph/text-morph";

const morphStatuses = ["Publish", "Publishing", "Published"];

export function StatusMorph() {
  const [status, setStatus] = React.useState(0);
  const [following, setFollowing] = React.useState(false);

  return (
    <div className="s-text-demo s-text-demo-morph">
      <TextMorph as="p" className="s-text-demo-morph-display">
        {morphStatuses[status]}
      </TextMorph>

      <div className="s-text-demo-morph-controls">
        <button
          type="button"
          className="s-text-demo-action"
          onClick={() => setStatus(value => (value + 1) % morphStatuses.length)}
        >
          Next status
        </button>
        <button
          type="button"
          className="s-text-demo-chip"
          data-following={following}
          onClick={() => setFollowing(value => !value)}
        >
          <span className="s-text-demo-chip-icon" aria-hidden="true">
            {following ? <Check size={15} /> : <Plus size={15} />}
          </span>
          <TextMorph>{following ? "Following" : "Follow"}</TextMorph>
        </button>
      </div>
    </div>
  );
}
