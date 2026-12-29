import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Tag Input",
  description:
    "Turns short text into removable tags, with keyboard selection and duplicate warnings.",
  descriptionZh:
    "把短文本变成可删除的标签，支持键盘挑选与去重提示。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "User-added short value lists such as tags, keywords, or emails. Use multi-select or `chip-group` when values come from fixed options; use `input` when there is only one value.",
  whenToUseZh:
    "标签、关键词、邮箱等由用户自由添加的短值列表。取值来自固定选项时用多选或 chip-group；只有一个值时用 input。",
} satisfies ComponentDefinition;
