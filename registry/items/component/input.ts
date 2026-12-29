import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Input",
  description:
    "Single-line text input with label, description, and error messaging, where numbers in helper text scroll to update.",
  descriptionZh:
    "单行文本输入，标签、描述与错误提示齐全，辅助文案中的数字会滚动更新。",
  status: "stable",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Single-line values such as name, email, or title in forms that need errors and hints nearby. Use `textarea` for multiline content; use `inline-edit` for fields that are read often and renamed in place.",
  whenToUseZh:
    "表单里的姓名、邮箱、标题等单行取值，需要错误与说明就近呈现。多行内容用 textarea；读多写少、就地重命名的字段用 inline-edit。",
} satisfies ComponentDefinition;
