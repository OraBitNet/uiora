import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Slide to Confirm",
  description:
    "A deliberate slide gesture with a liquid trail, spring return and asynchronous confirmation states.",
  descriptionZh:
    "带液体拖尾的滑动确认控件，支持弹性复位、异步等待、成功和失败重试。",
  status: "stable",
  preview: { strategy: "inline" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Prevent accidental taps on a routine action. Use hold-to-confirm when remaining still is preferable.",
  whenToUseZh:
    "适合需要避免误触的日常确认操作。更适合在原位长按时用 hold-to-confirm。",
} satisfies ComponentDefinition;
