/**
 * FeedbackMorph 演示（预览专用，不进 registry files）。
 */
import { useState } from "react";
import { FeedbackMorph } from "../../registry/uiora/feedback-morph/feedback-morph";
import "./feedback-morph.demo.css";

export function PageFeedback() {
  const [side, setSide] = useState<"bottom" | "top">("bottom");
  const [outcome, setOutcome] = useState<"success" | "failure">("success");
  return (
    <div className="fm-demo">
      <div className="fm-stage" data-side={side}>
        <FeedbackMorph
          key={`${side}-${outcome}`}
          side={side}
          align="center"
          title="How was your visit?"
          onSubmit={async () => {
            await new Promise((resolve) => setTimeout(resolve, 720));
            if (outcome === "failure") throw new Error("offline");
          }}
        />
      </div>
      <div className="fm-controls">
        <fieldset className="fm-switch" aria-label="Panel direction">
          <button type="button" aria-pressed={side === "bottom"} onClick={() => setSide("bottom")}>Opens down</button>
          <button type="button" aria-pressed={side === "top"} onClick={() => setSide("top")}>Opens up</button>
        </fieldset>
        <fieldset className="fm-switch" aria-label="Submit result">
          <button type="button" aria-pressed={outcome === "success"} onClick={() => setOutcome("success")}>Success</button>
          <button type="button" aria-pressed={outcome === "failure"} onClick={() => setOutcome("failure")}>Failure</button>
        </fieldset>
      </div>
    </div>
  );
}
