import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Dropdown Menu",
  description:
    "Action list anchored to a trigger, with a highlight sliding between options.",
  descriptionZh:
    "锚定在触发器上的动作列表，一个高亮在选项之间滑动。",
  dependencies: ["@radix-ui/react-dropdown-menu", "lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "A set of commands on a row or card whose trigger should stay visible, such as rename, copy, and delete. Use `split-button` when one action is the default; use `context-menu` for right-click actions on a content object; use `user-menu` for the account entry.",
  whenToUseZh:
    "行或卡片上的一组命令，触发器应当常驻可见，例如重命名、复制与删除。某个动作是默认操作时用 split-button；对内容对象做右键操作时用 context-menu；账户入口用 user-menu。",
} satisfies ComponentDefinition;
