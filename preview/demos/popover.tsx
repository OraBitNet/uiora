/**
 * Popover 演示（预览专用，不进 registry files）。
 */
import { CircleHelp } from "lucide-react";
import { Button } from "../../registry/uiora/button/button";
import {
  Popover as PopoverPanel,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "../../registry/uiora/popover/popover";

export function StatusPopover() {
  return (
    <div className="s-overlay-demo">
      <div className="s-anchor-row">
        <PopoverPanel>
          <PopoverTrigger asChild>
            <button type="button" className="s-anchor">
              <CircleHelp size={15} aria-hidden="true" />
              Why this status?
            </button>
          </PopoverTrigger>
          <PopoverContent side="bottom" avoidCollisions={false}>
            <div className="s-popover-body">
              <p className="s-demo-strong">Ready for review</p>
              <p className="s-demo-copy">
                All required checks passed. Invite a teammate when you want a second pair of eyes.
              </p>
              <PopoverClose asChild>
                <Button variant="secondary" size="sm">
                  Got it
                </Button>
              </PopoverClose>
            </div>
          </PopoverContent>
        </PopoverPanel>
        <p className="s-demo-caption">Anchored context stays close to its trigger</p>
      </div>
    </div>
  );
}
