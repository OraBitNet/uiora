/**
 * Tooltip 演示（预览专用，不进 registry files）。
 */
import { CircleHelp } from "lucide-react";
import { Tooltip } from "../../registry/uiora/tooltip/tooltip";

export function Visibility() {
  return (
    <div className="s-overlay-demo">
      <Tooltip content="Only workspace members can see this project">
        <button type="button" className="s-icon-button" aria-label="Project visibility">
          <CircleHelp size={16} />
        </button>
      </Tooltip>
      <p className="s-demo-caption">Hover or focus the icon.</p>
    </div>
  );
}
