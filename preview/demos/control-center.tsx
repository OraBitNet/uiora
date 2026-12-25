/**
 * ControlCenter 演示（预览专用，不进 registry files）。
 */
import { useState } from "react";
import { Briefcase, Moon, Video } from "lucide-react";
import { ControlCenter } from "../../registry/uiora/control-center/control-center";
import type { ControlCenterState } from "../../registry/uiora/control-center/control-center";
import "./control-center.demo.css";

const modes = [
  { id: "work", label: "Work", icon: Briefcase, description: "Team mentions only", defaultMinutes: 50 },
  { id: "meet", label: "Meet", icon: Video, description: "Calls and calendar alerts only", defaultMinutes: 30 },
  { id: "rest", label: "Rest", icon: Moon, description: "Everything waits until you return", defaultMinutes: 60 },
];

const channels = [
  { id: "mentions", label: "Mentions", description: "Only when someone writes your name", defaultOn: true },
  { id: "deploys", label: "Deploys", description: "Build and release failures", defaultOn: true },
  { id: "digest", label: "Weekly digest", description: "A Monday summary of activity", defaultOn: false },
];

export function WorkspaceQuickSettings() {
  const [state, setState] = useState<ControlCenterState | null>(null);
  const summary = state
    ? `${state.focus ? `${state.focus.mode} focus · ` : ""}${Math.round(state.volume * 100)}% sound · ${Math.round(state.textSize * 100)}% text`
    : "Change a tile and the saved state appears here.";
  return (
    <div className="cc-demo">
      <ControlCenter
        focusModes={modes}
        channels={channels}
        defaultVolume={0.64}
        defaultTextSize={0.5}
        onStateChange={setState}
      />
      <p className="cc-demo-status" role="status">{summary}</p>
    </div>
  );
}
