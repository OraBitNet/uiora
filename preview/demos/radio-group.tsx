/**
 * RadioGroup 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { RadioGroup } from "../../registry/uiora/radio-group/radio-group";

const options = [
  {
    value: "focused",
    label: "Focused review",
    description: "One reviewer at a time.",
  },
  {
    value: "open",
    label: "Open review",
    description: "Everyone can comment together.",
  },
  {
    value: "async",
    label: "Async review",
    description: "Reviewers leave notes when they can.",
  },
];

export function ReviewMode() {
  const [mode, setMode] = React.useState("focused");

  return (
    <div className="s-radio-preview">
      <RadioGroup
        label="Review mode"
        value={mode}
        onValueChange={setMode}
        options={options}
      />
    </div>
  );
}