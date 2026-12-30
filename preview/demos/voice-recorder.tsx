/**
 * VoiceRecorder demo (preview only, not part of registry files).
 */
import { useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  VoiceRecorder,
  voicePeaks,
  type VoiceMessage,
} from "../../registry/uiora/voice-recorder/voice-recorder";
import "./voice-recorder.demo.css";

const avatar = "/preview/media/people/tyler-hayes.svg";

const messages: VoiceMessage[] = [
  {
    id: "m1",
    duration: 14,
    peaks: voicePeaks(11, 14),
    from: "Megan Brooks",
    avatar,
    meta: "9:38 AM",
  },
  {
    id: "m2",
    duration: 6,
    peaks: voicePeaks(23, 6),
    meta: "9:40 AM",
  },
  {
    id: "m3",
    duration: 9,
    peaks: voicePeaks(37, 9),
    from: "Megan Brooks",
    avatar,
    meta: "9:41 AM",
  },
];

export function VoiceRecorderDemo() {
  const [round, setRound] = useState(0);

  return (
    <div className="demoFrame">
      <header className="demoHeader">
        <img src={avatar} alt="" width={36} height={36} />
        <div className="demoHeaderCopy">
          <strong>Megan Brooks</strong>
          <span>Porch renovation</span>
        </div>
        <button
          type="button"
          className="demoReset"
          aria-label="Reset thread"
          onClick={() => setRound((value) => value + 1)}
        >
          <RotateCcw size={16} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </header>
      <VoiceRecorder
        key={round}
        className="demoRecorder"
        defaultMessages={messages}
        maxDuration={30}
        label="Voice messages with Megan Brooks"
        sentMeta="Just now"
      />
    </div>
  );
}
