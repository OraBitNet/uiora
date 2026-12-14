/**
 * SegmentedControl 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";

const options = [
  { value: "Review", label: "Review" },
  { value: "Activity", label: "Activity" },
  { value: "Files", label: "Files" },
];

export function ProjectView() {
  const [view, setView] = React.useState("Review");

  return (
    <div className="s-segmented-preview">
      <SegmentedControl
        label="Project view"
        value={view}
        onValueChange={setView}
        options={options}
      />
    </div>
  );
}