/**
 * CelebrateButton demo (preview only, not part of registry files).
 */
import { useState } from "react";
import { CelebrateButton } from "../../registry/uiora/celebrate-button/celebrate-button";
import "./celebrate-button.demo.css";

export function PublishArticle() {
  const [published, setPublished] = useState(false);

  return (
    <div className="uiora-cb-demo-stage">
      <CelebrateButton
        successLabel="Published"
        pendingLabel="Publishing"
        errorLabel="Try again"
        onAction={async () => {
          await new Promise((resolve) => setTimeout(resolve, 900));
          setPublished(true);
        }}
      >
        Publish site
      </CelebrateButton>
      <span className="uiora-cb-demo-note" aria-live="polite">
        {published ? "Live for 2,480 subscribers" : ""}
      </span>
    </div>
  );
}
