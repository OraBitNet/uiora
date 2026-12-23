/**
 * MultiStepForm 演示
 * ---------------------------------------------------------------------------
 * 预览专用：只随 public/preview 发布，不进 registry 的 files。
 */
import { MultiStepForm } from "../../registry/uiora/blocks/multi-step-form/multi-step-form";
import type { FormStep } from "../../registry/uiora/blocks/multi-step-form/multi-step-form";

const steps: FormStep[] = [
  {
    id: "details",
    title: "Project details",
    description: "A little context helps.",
    content: (
      <label>
        Project name
        <input defaultValue="Northwind rebrand" />
      </label>
    ),
  },
  {
    id: "owner",
    title: "Assign owner",
    description: "Who should receive updates?",
    content: (
      <label>
        Owner email
        <input type="email" defaultValue="maya@northwind.studio" />
      </label>
    ),
  },
];

export function Default() {
  return (
    <div style={{ display: "grid", width: "100%", gridTemplateColumns: "minmax(0, 1fr)", minHeight: "var(--preview-min-height, 100vh)", placeItems: "center", padding: "var(--preview-padding, 24px)", boxSizing: "border-box" }}>
      <div style={{ width: "100%", maxWidth: 440 }}>
        <MultiStepForm steps={steps} />
      </div>
    </div>
  );
}
