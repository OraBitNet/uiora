import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Swipe Actions",
  description:
    "List rows reveal actions on horizontal swipe and also offer a menu of the same actions.",
  descriptionZh:
    "用横向滑动手势显示列表行操作，也可从更多菜单执行相同操作。",
  dependencies: ["@radix-ui/react-dropdown-menu", "lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Touch-first three-part lists such as inbox, notifications, or tasks, with one or two quick actions per row. Use inline menus for desktop tables; use `hold-to-confirm` for a single destructive action outside a list.",
  whenToUseZh:
    "触屏优先的三件式列表：收件箱、通知、任务，每行一到两个快速操作。桌面表格用行内菜单；单条破坏性操作且不在列表里时用 hold-to-confirm。",
} satisfies ComponentDefinition;
