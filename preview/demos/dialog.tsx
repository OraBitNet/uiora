/**
 * Dialog 演示（预览专用，不进 registry files）。
 */
import { Button } from "../../registry/uiora/button/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
} from "../../registry/uiora/dialog/dialog";

export function PublishDialog() {
  return (
    <div className="s-overlay-demo">
      <div className="s-anchor-row">
        <Dialog>
          <DialogTrigger asChild>
            <Button>Review changes</Button>
          </DialogTrigger>
          <DialogContent
            title="Publish workspace"
            description="Your team will see these changes immediately."
          >
            <div className="s-stack-tight">
              <p className="s-demo-copy">
                Three files are ready to publish. You can still revise them later.
              </p>
              <div className="s-inline-actions">
                <DialogClose asChild>
                  <Button variant="secondary">Keep editing</Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button>Publish now</Button>
                </DialogClose>
              </div>
            </div>
          </DialogContent>
        </Dialog>
        <p className="s-demo-caption">Opens a focused decision surface</p>
      </div>
    </div>
  );
}
