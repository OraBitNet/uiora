/**
 * AnimatedCounter 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { ArrowRight } from "lucide-react";
import { AnimatedCounter } from "../../registry/uiora/animated-counter/animated-counter";

export function TotalResponses() {
  const [value, setValue] = React.useState(12840);

  return (
    <button
      type="button"
      className="s-demo-counter"
      onClick={() => setValue((current) => current + 240)}
      aria-label="Increase total"
    >
      <AnimatedCounter
        value={value}
        label="Total responses"
        prefix=""
        suffix=""
      />
      <span className="s-demo-counter-hint">
        Click to simulate new responses{" "}
        <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
      </span>
    </button>
  );
}
