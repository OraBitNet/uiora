import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Reorderable List",
  description:
    "Reorderable list: drag the handle to move a row, the lifted row tilts with a shadow while others make space, position numbers roll, and arrow keys reorder without a pointer.",
  descriptionZh:
    "可排序列表：拖动把手移动行，抬起的行带阴影倾斜，其他行让位，位置数字滚动，方向键也能完成重排。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "A short list whose order the user sets, such as playlist tracks, steps, or priorities. Use `sortable-data-table` when the order comes from a sortable column; use `stepper` when the sequence is fixed.",
  whenToUseZh:
    "顺序由用户决定的短列表，例如播放列表、步骤或优先级。顺序来自可排序列时用 sortable-data-table；顺序固定时用 stepper。",
} satisfies ComponentDefinition;
