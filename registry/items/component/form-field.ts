import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Form Field",
  description:
    "Wraps any control with a label, a required or optional marker, a hint and a character count, swapping errors onto a reserved line so the form never shifts.",
  descriptionZh:
    "把任意控件包裹成带标签、必填/可选标记、提示与字数统计的字段，错误在预留行就地切换，表单不位移。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Every labelled control in a form that needs a consistent label, hint, character count and validation messaging, wrapping a native input, textarea, select or a composed control. Use `input` for a single standalone field with a fixed label; use `inline-edit` for in-place value editing; use a fieldset and legend to describe grouped choices such as radio groups.",
  whenToUseZh:
    "表单里需要统一标签、提示、字数与校验消息的带标签控件，可包裹原生 input、textarea、select 或组合控件。单个固定标签的独立字段用 input；就地编辑取值用 inline-edit；单选组等分组选择用 fieldset/legend 描述整组。",
} satisfies ComponentDefinition;
