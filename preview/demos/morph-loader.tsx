/**
 * MorphLoader 演示（预览专用，不进 registry files）。
 */
import { useState } from "react";
import {
  MorphLoader,
  type MorphLoaderStatus,
  type MorphLoaderVariant,
} from "../../registry/uiora/morph-loader/morph-loader";
import "./morph-loader.demo.css";

const variants: Array<{ value: MorphLoaderVariant; label: string }> = [
  { value: "dots", label: "Dots" },
  { value: "bars", label: "Bars" },
  { value: "ring", label: "Ring" },
  { value: "square", label: "Square" },
];

export function MorphLoaderDemo() {
  const [variant, setVariant] = useState<MorphLoaderVariant>("dots");
  const [status, setStatus] = useState<MorphLoaderStatus>("loading");

  return (
    <div className="ml-demo">
      <div className="ml-demo-stage" aria-live="off">
        <MorphLoader
          variant={variant}
          status={status}
          size={72}
          strokeWidth={variant === "dots" ? 4 : variant === "bars" ? 3 : 2.5}
          label="Preparing your workspace"
          successLabel="Workspace ready"
          errorLabel="Could not finish"
        />
      </div>
      <div className="ml-demo-controls">
        <fieldset className="ml-demo-group" aria-label="Loader shape">
          {variants.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={variant === item.value}
              onClick={() => {
                setVariant(item.value);
                setStatus("loading");
              }}
            >
              {item.label}
            </button>
          ))}
        </fieldset>
        <fieldset className="ml-demo-group ml-demo-results" aria-label="Loader result">
          <button className="ml-demo-primary" type="button" onClick={() => setStatus("success")}>
            Succeed
          </button>
          <button type="button" onClick={() => setStatus("error")}>
            Fail
          </button>
        </fieldset>
      </div>
    </div>
  );
}
