import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Scrub Input",
  description:
    "Design-tool-style numeric input that adjusts by dragging the label and accepts expressions and units.",
  descriptionZh:
    "设计工具式数字输入：拖动标签微调，可输入算式与单位。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Values in property panels such as position, size, rotation, or opacity that need both scrub adjustment and precise entry. Use `number-field` for plain form numbers with plus and minus buttons; use a slider when the range is the focus.",
  whenToUseZh:
    "属性面板里的位置、尺寸、旋转、透明度等既要拖动微调又要精确输入的值。普通表单的加减按钮数字用 number-field；关注范围用滑块。",
} satisfies ComponentDefinition;
