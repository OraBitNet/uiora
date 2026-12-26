/**
 * DotMatrixLoader 演示（预览专用，不进 registry files）。
 */
import { useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  DotMatrixLoader,
  type DotMatrixState,
  type DotMatrixVariant,
} from "../../registry/uiora/dot-matrix-loader/dot-matrix-loader";
import "./dot-matrix-loader.demo.css";

const variants: Array<{ id: DotMatrixVariant; label: string }> = [
  { id: "wave", label: "Wave" },
  { id: "spiral", label: "Spiral" },
  { id: "rain", label: "Rain" },
  { id: "ripple", label: "Ripple" },
  { id: "snake", label: "Snake" },
  { id: "scan", label: "Scan" },
];

export function DotMatrixGallery() {
  const [state, setState] = useState<DotMatrixState>("loading");
  const [progressMode, setProgressMode] = useState(false);
  const [replay, setReplay] = useState(0);
  const [phase, setPhase] = useState<"loading" | "progress" | "success" | "error">("loading");

  const apply = (next: "loading" | "progress" | "success" | "error") => {
    setPhase(next);
    if (next === "success" || next === "error") setState(next);
    else {
      setState("loading");
      setProgressMode(next === "progress");
    }
    setReplay((value) => value + 1);
  };

  return (
    <div className="dml-demo">
      <div className="dml-toolbar">
        <fieldset className="dml-tabs" aria-label="Loader state">
          {[
            { id: "loading", label: "Loading" },
            { id: "progress", label: "Progress" },
            { id: "success", label: "Success" },
            { id: "error", label: "Error" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={phase === item.id}
              className="dml-tab"
              onClick={() => apply(item.id as "loading" | "progress" | "success" | "error")}
            >
              {item.label}
            </button>
          ))}
        </fieldset>
        <button type="button" className="dml-replay" onClick={() => setReplay((value) => value + 1)}>
          <RotateCcw size={14} strokeWidth={1.8} aria-hidden="true" />
          Replay
        </button>
      </div>
      <div className="dml-grid">
        {variants.map((item) => (
          <div className="dml-cell" key={item.id}>
            <DotMatrixLoader
              key={`${item.id}-${state}-${progressMode}-${replay}`}
              variant={item.id}
              state={state}
              progress={progressMode ? 0.62 : undefined}
              size={46}
              label={`${item.label} loading`}
              decorative
            />
            <span className="dml-label">{item.label}</span>
          </div>
        ))}
      </div>
      <p className="dml-caption">Uploading</p>
    </div>
  );
}
