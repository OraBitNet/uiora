import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Inline Edit",
  description:
    "Text turns into an input in place, saves optimistically, and rolls back with a retry on failure.",
  descriptionZh:
    "文本原位变成输入框，乐观保存，失败时回滚并提供重试。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "A single title or description that is read often and edited rarely, such as a project name. Use a regular form with input / textarea when multiple fields must submit together; use input when the field should always look editable.",
  whenToUseZh:
    "读多写少的单个标题或描述，例如项目名称。多个字段需要一起提交时用普通表单与 input / textarea；字段应始终看起来可编辑时也用 input。",
} satisfies ComponentDefinition;
