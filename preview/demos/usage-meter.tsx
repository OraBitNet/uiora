/**
 * UsageMeter 演示（预览专用，不进 registry files）。
 */
import * as React from "react";
import { RotateCcw, Upload } from "lucide-react";
import { SegmentedControl } from "../../registry/uiora/segmented-control/segmented-control";
import { UsageMeter } from "../../registry/uiora/usage-meter/usage-meter";

const usageSegments = [
  { id: "documents", label: "Documents", value: 4.2 },
  { id: "photos", label: "Photos", value: 5.1 },
  { id: "backups", label: "Backups", value: 3.1 },
];

const usageQueue = [
  { name: "Brand shoot RAWs", size: 2.4, to: "photos" },
  { name: "Nightly backup", size: 1.6, to: "backups" },
  { name: "Q3 supplier contracts", size: 0.9, to: "documents" },
  { name: "Launch film edit", size: 3.2, to: "photos" },
];

export function StorageUsage() {
  const [segments, setSegments] = React.useState(usageSegments);
  const [next, setNext] = React.useState(0);
  const [plan, setPlan] = React.useState("15");
  const [message, setMessage] = React.useState("");
  const file = usageQueue[next];
  const pristine = next === 0 && plan === "15";

  const addFiles = () => {
    if (!file) return;
    setSegments((previous) =>
      previous.map((segment) =>
        segment.id === file.to
          ? { ...segment, value: Math.round((segment.value + file.size) * 10) / 10 }
          : segment,
      ),
    );
    setNext(next + 1);
    const label = usageSegments.find((segment) => segment.id === file.to)?.label ?? "the workspace";
    setMessage(
      `Added ${file.name}, ${file.size} GB, to ${label}.${next + 1 === usageQueue.length ? " Queue empty." : ""}`,
    );
  };

  const reset = () => {
    if (pristine) return;
    setSegments(usageSegments);
    setNext(0);
    setPlan("15");
    setMessage("Back to this morning, on the 15 GB plan.");
  };

  return (
    <div className="s-progress-canvas">
      <section className="s-progress-usage-card">
        <UsageMeter label="Storage" limit={Number(plan)} unit="GB" segments={segments} />
        <div className="s-progress-usage-controls">
          <div className="s-progress-usage-actions">
            <button
              type="button"
              className="s-progress-usage-btn s-progress-usage-primary"
              onClick={addFiles}
              aria-disabled={!file || undefined}
            >
              <Upload size={16} strokeWidth={1.75} aria-hidden="true" />
              Add files
            </button>
            <button
              type="button"
              className="s-progress-usage-btn"
              onClick={reset}
              aria-disabled={pristine || undefined}
            >
              <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
              Reset
            </button>
          </div>
          <SegmentedControl
            label="Plan"
            options={[
              { value: "15", label: "15 GB" },
              { value: "50", label: "50 GB" },
            ]}
            value={plan}
            onValueChange={(value) => {
              setPlan(value);
              setMessage(value === "50" ? "Switched to the 50 GB plan." : "Back on the 15 GB plan.");
            }}
          />
        </div>
        <p className="s-progress-sr-only" aria-live="polite">
          {message}
        </p>
      </section>
    </div>
  );
}
