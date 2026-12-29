import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Floating Button Group",
  description:
    "Lightweight floating toolbar where a shared highlight moves between buttons and settles after a press.",
  descriptionZh:
    "轻量浮动工具条，一个共享高亮在按钮之间移动，按压后稳定落位。",
  dependencies: ["motion", "@radix-ui/react-tooltip"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/tooltip"],
  whenToUse:
    "Editor, canvas, or selection toolbars. Use `toggle-group` when options need to stay selected; use a dropdown menu when there are too many actions.",
  whenToUseZh:
    "编辑器、画布或选区工具条。选项需要保持选中时用 toggle-group；动作过多时改用下拉菜单。",
} satisfies ComponentDefinition;
