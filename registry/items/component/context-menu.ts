import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Context Menu",
  description:
    "Right-click menu close to the content object that also opens from the keyboard.",
  descriptionZh:
    "贴近内容对象的右键菜单，同时支持键盘打开。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Secondary actions on files, cards, or rows where no menu button appears on screen, and where a Shift+F10 keyboard entry is needed. Use `dropdown-menu` when the actions deserve a persistent trigger; use `swipe-actions` for touch lists; do not use it when the target needs its own click behavior.",
  whenToUseZh:
    "文件、卡片或行上的次要操作，屏幕上不出现菜单按钮时更安静，并且需要 Shift+F10 键盘入口。动作值得常驻触发器时用 dropdown-menu；触屏列表用 swipe-actions；目标自己需要点击行为时不要用它。",
} satisfies ComponentDefinition;
