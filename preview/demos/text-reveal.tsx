/**
 * TextReveal 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { RotateCcw } from "lucide-react";
import { TextReveal } from "../../registry/uiora/text-reveal/text-reveal";

export function RevealHeadline() {
  const [run, setRun] = React.useState(0);

  return (
    <div className="s-text-demo s-text-demo-reveal">
      <div className="s-text-demo-reveal-copy">
        <TextReveal
          key={`title-${run}`}
          as="h3"
          className="s-text-demo-reveal-title"
          text="Small details make every interaction feel considered"
        />
        <TextReveal
          key={`lead-${run}`}
          as="p"
          className="s-text-demo-reveal-lead"
          delay={0.32}
          text="Each word rises out of its line and sharpens as it lands, once, when the title appears."
        />
      </div>
      <button type="button" className="s-text-demo-action" onClick={() => setRun(value => value + 1)}>
        <RotateCcw aria-hidden />
        Replay
      </button>
    </div>
  );
}
