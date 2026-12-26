/**
 * DotMatrixLoader 演示（预览专用，不进 registry files）。
 */
import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  DotMatrixLoader,
  type DotMatrixState,
  type DotMatrixVariant,
} from "../../registry/uiora/dot-matrix-loader/dot-matrix-loader";
import "./dot-matrix-loader.demo.css";

type DemoMode = "loading" | "progress" | "success" | "error";

const variants: Array<{ id: DotMatrixVariant; label: string }> = [
  { id: "wave", label: "Wave" },
  { id: "spiral", label: "Spiral" },
  { id: "rain", label: "Rain" },
  { id: "ripple", label: "Ripple" },
  { id: "snake", label: "Snake" },
  { id: "scan", label: "Scan" },
];

const progressSteps: Array<[number, number]> = [
  [900, 0.06],
  [1300, 0.17],
  [1750, 0.29],
  [2500, 0.36],
  [2900, 0.52],
  [3300, 0.64],
  [3900, 0.78],
  [4300, 0.9],
  [4800, 1],
];

const errorSteps: Array<[number, number]> = [
  [800, 0.08],
  [1200, 0.22],
  [1700, 0.37],
  [2300, 0.44],
];

function useLoaderSequence(mode: DemoMode, replay: number) {
  const [state, setState] = useState<DotMatrixState>(
    mode === "success" || mode === "error" ? mode : "loading",
  );
  const [progress, setProgress] = useState<number | undefined>(undefined);

  useEffect(() => {
    const timers: number[] = [];
    const later = (delay: number, callback: () => void) => {
      timers.push(window.setTimeout(callback, delay));
    };
    const replaying = replay > 0;

    if (mode === "loading") {
      later(0, () => {
        setState("loading");
        setProgress(undefined);
      });
    } else if (mode === "progress") {
      later(0, () => {
        setState("loading");
        setProgress(undefined);
      });
      for (const [delay, value] of progressSteps) {
        later(delay, () => setProgress(value));
      }
      later(5300, () => setState("success"));
    } else if (mode === "success") {
      if (replaying) {
        later(0, () => {
          setState("loading");
          setProgress(undefined);
        });
        later(1500, () => setState("success"));
      } else {
        later(0, () => {
          setState("success");
          setProgress(undefined);
        });
      }
    } else if (replaying) {
      later(0, () => {
        setState("loading");
        setProgress(undefined);
      });
      for (const [delay, value] of errorSteps) {
        later(delay, () => setProgress(value));
      }
      later(3000, () => setState("error"));
    } else {
      later(0, () => {
        setState("error");
        setProgress(undefined);
      });
    }

    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [mode, replay]);

  return { state, progress };
}

export function DotMatrixGallery() {
  const [mode, setMode] = useState<DemoMode>("loading");
  const [replay, setReplay] = useState(0);
  const { state, progress } = useLoaderSequence(mode, replay);
  const status =
    state === "success"
      ? "Uploaded"
      : state === "error"
        ? "Upload failed"
        : progress === undefined
          ? "Uploading"
          : `${Math.round(progress * 100)}%`;

  return (
    <div className="dml-demo">
      <div className="dml-toolbar">
        <fieldset className="dml-tabs" aria-label="Loader state">
          {(
            [
              { id: "loading", label: "Loading" },
              { id: "progress", label: "Progress" },
              { id: "success", label: "Success" },
              { id: "error", label: "Error" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={mode === item.id}
              className="dml-tab"
              onClick={() => {
                setMode(item.id);
                setReplay(0);
              }}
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
              key={`${item.id}-${mode}-${replay}`}
              variant={item.id}
              state={state}
              progress={progress}
              size={56}
              label={`Uploading, ${item.label.toLowerCase()} pattern`}
              successLabel="Upload complete"
              errorLabel="Upload failed"
              decorative
            />
            <span className="dml-label">{item.label}</span>
          </div>
        ))}
      </div>
      <p className="dml-caption" aria-hidden="true">
        {status}
      </p>
    </div>
  );
}
