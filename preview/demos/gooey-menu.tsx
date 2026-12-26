/**
 * GooeyMenu 演示（预览专用，不进 registry files）。
 */
import { useState } from "react";
import { Camera, CheckSquare, FileText, Mic } from "lucide-react";
import { GooeyMenu } from "../../registry/uiora/gooey-menu/gooey-menu";
import "./gooey-menu.demo.css";

export function TodayActions() {
  const [open, setOpen] = useState(false);
  return (
    <div className="gm-demo">
      <div className="gm-demo-card" data-menu-open={open || undefined}>
        <p className="gm-demo-heading">Today</p>
        <div className="gm-demo-row">
          <span className="gm-demo-check" aria-hidden="true">✓</span>
          <span>Review launch</span>
          <span className="gm-demo-time">9:40</span>
        </div>
        <div className="gm-demo-row">
          <span className="gm-demo-note" aria-hidden="true">▤</span>
          <span>Standup notes</span>
          <span className="gm-demo-time">9:05</span>
        </div>
      </div>
      <div className="gm-demo-fab">
        <GooeyMenu
          open={open}
          onOpenChange={setOpen}
          direction="up"
          label="Create"
          items={[
            { label: "Note", icon: <FileText />, onSelect: () => undefined },
            { label: "Task", icon: <CheckSquare />, onSelect: () => undefined },
            { label: "Photo", icon: <Camera />, onSelect: () => undefined },
            { label: "Voice memo", icon: <Mic />, onSelect: () => undefined },
          ]}
        />
      </div>
    </div>
  );
}
