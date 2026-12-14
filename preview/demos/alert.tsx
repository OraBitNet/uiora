/**
 * Alert 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { Alert } from "../../registry/uiora/alert/alert";
import { Button } from "../../registry/uiora/button/button";

export function SyncStatus() {
  const [synced, setSynced] = React.useState(false);

  return (
    <div className="s-msg-canvas">
      <div className="s-msg-alert-demo">
        <Alert
          tone={synced ? "success" : "warning"}
          title={synced ? "All changes synced" : "Sync paused"}
        >
          {synced
            ? "3 changes uploaded to the shared workspace just now."
            : "3 changes are saved on this device. Reconnect to upload them."}
        </Alert>
        <div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSynced(value => !value)}
          >
            {synced ? "Pause sync" : "Reconnect"}
          </Button>
        </div>
      </div>
    </div>
  );
}
