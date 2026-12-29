import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Button Group",
  description:
    "Related actions merged into a single surface, with shared highlight, separators, and an optional menu.",
  descriptionZh:
    "相关动作合并在一个表面内，带共享高亮、分隔线与可选菜单。",
  dependencies: ["motion", "lucide-react", "@radix-ui/react-dropdown-menu"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "A few related actions on the same object, such as reply, reply all, and forward. Use `toggle-group` when options need to stay selected; use `split-button` when there is one primary action.",
  whenToUseZh:
    "同一对象的少量相关动作，例如回复、全部回复与转发。选项需要保持选中时用 toggle-group；只有一个主操作时用 split-button。",
} satisfies ComponentDefinition;
