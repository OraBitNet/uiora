import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Reactions",
  description:
    "Reaction bar with counts that toggles on tap, with a plus button opening the reaction panel.",
  descriptionZh:
    "带计数的回应条，点按即切换，加号打开回应面板。",
  dependencies: ["@radix-ui/react-popover", "lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Lightweight sentiment on comments, posts, or release notes that needs counts and stacked people. Use `action-swap` to express a single long-term state; plain text is enough when only showing counts.",
  whenToUseZh:
    "评论、动态或发布说明上的轻量表态，需要计数与多人叠加。只想表达单一长期状态时用 action-swap；只展示计数时用纯文本即可。",
} satisfies ComponentDefinition;
