import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Signature Pad",
  description:
    "Handwritten signature pad with stroke width varying by speed, undo, clear, replay, and PNG / SVG export.",
  descriptionZh:
    "手写签名板：笔迹随速度变粗细，支持撤销、清除、回放与 PNG / SVG 导出。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "Scenarios that need handwritten strokes, such as contracts, receipts, or authorizations. Use `input` to just confirm a name; use `file-dropzone` for existing scans; use `hold-to-confirm` for a simple guard against accidental taps.",
  whenToUseZh:
    "合同、签收、授权这类需要手写笔迹的场景。只是确认姓名用 input；已有扫描件时用 file-dropzone；单纯防误触的确认用 hold-to-confirm。",
} satisfies ComponentDefinition;
