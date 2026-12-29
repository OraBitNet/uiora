import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Checkbox",
  description:
    "Binary choice whose check mark morphs into a dash when indeterminate.",
  descriptionZh:
    "二元选择，勾选标记在半选时形变为横线。",
  dependencies: ["@radix-ui/react-checkbox", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Form items that can be checked independently, or indeterminate states such as select all. Use `switch` for settings that apply immediately; use `radio-group` for a few mutually exclusive options.",
  whenToUseZh:
    "表单里可独立勾选的多项，或「全选」这类半选状态。立即生效的设置用 switch；少量互斥选项用 radio-group。",
} satisfies ComponentDefinition;
