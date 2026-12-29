import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Confirm Morph",
  description:
    "Destructive button that morphs in place into a confirmation question, a spinner, and a result with Undo.",
  descriptionZh:
    "破坏性按钮在原位变成确认问题、spinner 与带 Undo 的结果。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Actions such as delete, revoke access, or discard draft that need in-place confirmation. Do not use it when the consequence needs multiple lines of explanation; use `hold-to-confirm` when accidental activation is nearly impossible.",
  whenToUseZh:
    "删除、撤销访问或丢弃草稿等需要就地确认的动作。后果需要多行说明时不要用它；误触几乎不可能时用 hold-to-confirm。",
} satisfies ComponentDefinition;
