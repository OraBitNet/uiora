/**
 * InViewTitle 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { RotateCcw } from "lucide-react";
import { InViewTitle } from "../../registry/uiora/in-view-title/in-view-title";
import type { InViewTitleVariant } from "../../registry/uiora/in-view-title/in-view-title";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const inViewVariants: { value: InViewTitleVariant; label: string }[] = [
  { value: "blur", label: "Blur" },
  { value: "word", label: "Words" },
  { value: "line", label: "Lines" },
  { value: "tracking", label: "Tracking" },
  { value: "wipe", label: "Wipe" },
];

const inViewNotes: Record<InViewTitleVariant, string> = {
  blur: "Words sharpen into place one after another.",
  word: "Each word rises out of its own line.",
  line: "Whole lines lift into view from top to bottom.",
  tracking: "Letters open from tight spacing to their resting rhythm.",
  wipe: "The title is uncovered from left to right.",
};

export function ProgressHeading() {
  const [variant, setVariant] = React.useState<InViewTitleVariant>("blur");
  const [run, setRun] = React.useState(0);

  return (
    <div className="s-text-demo s-text-demo-inview">
      <div className="s-text-demo-inview-stage">
        <InViewTitle key={`${variant}-${run}`} as="h3" variant={variant} text="Make progress visible" />
      </div>

      <p className="s-text-demo-inview-note">
        {inViewVariants.map(item => (
          <span key={item.value} className="s-text-demo-inview-reserve" aria-hidden="true">
            {inViewNotes[item.value]}
          </span>
        ))}
        <span key={variant} className="s-text-demo-inview-noteText">
          {inViewNotes[variant]}
        </span>
      </p>

      <div className="s-text-demo-controls s-text-demo-inview-controls">
        <SegmentedControl
          className="s-text-demo-inview-choices"
          label="Title animation"
          options={inViewVariants}
          value={variant}
          onValueChange={value => setVariant(value as InViewTitleVariant)}
        />
        <button type="button" className="s-text-demo-action" onClick={() => setRun(value => value + 1)}>
          <RotateCcw aria-hidden />
          Replay
        </button>
      </div>
    </div>
  );
}
