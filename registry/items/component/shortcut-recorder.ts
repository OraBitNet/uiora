import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Shortcut Recorder",
  description:
    "Records key combos as keycaps, with conflict hints, key display, and a searchable cheat sheet.",
  descriptionZh:
    "把按键组合录制为键帽，带冲突提示、按键展示与可搜索速查表。",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Remapping shortcuts in settings, or using ShortcutList for a cheat sheet and ShortcutKbd to show keys in menus and hints. Use ShortcutKbd directly when only showing fixed combos; do not use it for touch-only products.",
  whenToUseZh:
    "设置页重映射快捷键，或用 ShortcutList 做速查表、ShortcutKbd 在菜单与提示里展示按键。只展示固定组合时直接用 ShortcutKbd；纯触屏产品不要用它。",
} satisfies ComponentDefinition;
