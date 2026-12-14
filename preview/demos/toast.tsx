/**
 * Toast 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Button } from "../../registry/uiora/button/button";
import { Toast } from "../../registry/uiora/toast/toast";

export function DraftToast() {
  const [saved, setSaved] = React.useState(false);

  return (
    <div className="s-msg-canvas">
      <div className="s-msg-toast-demo">
        <Button size="sm" onClick={() => setSaved(true)}>
          Save a draft
        </Button>
        <div className="s-msg-toast-slot">
          <Toast
            title="Draft saved"
            description="Your work is ready to continue later."
            open={saved}
            onOpenChange={setSaved}
          />
        </div>
      </div>
    </div>
  );
}
