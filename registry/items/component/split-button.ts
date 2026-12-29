import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Split Button",
  description:
    "Combines a primary action with a dropdown menu of a few related actions.",
  descriptionZh:
    "主操作与一个下拉菜单合并，提供少量相近动作。",
  dependencies: ["motion", "lucide-react", "@radix-ui/react-dropdown-menu"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "One default action plus two to five variants, such as merge strategy or export format. Use `button-group` or a dropdown menu when there is no default action.",
  whenToUseZh:
    "一个默认动作加两到五个变体，例如合并方式或导出格式。没有默认动作时用 button-group 或下拉菜单。",
} satisfies ComponentDefinition;
