import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Multi Select",
  description:
    "Multi-select from a fixed list with selected items shown as chips and overflow folded into a +N count.",
  descriptionZh:
    "从固定列表里多选，选中项以 chip 呈现，超出部分收进 +N 计数。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Compact fields that select multiple values from fixed options, such as tags, assignees, or visibility. Use `chip-group` when there are few options that should stay visible; use `tag-input` when users type values freely.",
  whenToUseZh:
    "标签、负责人、可见范围等从固定选项中多选的紧凑字段。选项很少且应常驻可见时用 chip-group；值由用户自由输入时用 tag-input。",
} satisfies ComponentDefinition;
