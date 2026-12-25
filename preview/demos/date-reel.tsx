/**
 * DateReel 演示（预览专用，不进 registry files）。
 */
import { useState } from "react";
import { DateReel } from "../../registry/uiora/date-reel/date-reel";
import "./date-reel.demo.css";

const today = new Date(2026, 8, 24);

export function SendLaterScheduler() {
  const [scheduled, setScheduled] = useState<string | null>(null);
  return (
    <div className="dr-demo">
      <DateReel
        title="Send later"
        mode="datetime"
        today={today}
        defaultValue={new Date(2026, 8, 25, 9, 0)}
        label="Choose when to send the message"
        labels={{ confirm: "Schedule" }}
        presets={[
          { label: "This evening", value: new Date(2026, 8, 24, 18, 30) },
          { label: "Tomorrow", value: new Date(2026, 8, 25, 9, 0) },
          { label: "Monday", value: new Date(2026, 8, 28, 8, 30) },
        ]}
        onConfirm={async (value) => {
          await new Promise((resolve) => setTimeout(resolve, 650));
          setScheduled(value.toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }));
        }}
      />
      <p className="dr-demo-note" role="status">{scheduled ? `Queued for ${scheduled}.` : ""}</p>
    </div>
  );
}
