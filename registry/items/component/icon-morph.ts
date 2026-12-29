import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Icon Morph",
  description:
    "Eight two-state icons that morph instead of switching instantly.",
  descriptionZh:
    "八个双状态图标，用形变代替直接切换。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Icon toggles such as menu and close, play and pause, copy and check. Use `copy-button` for a full copy control; use `theme-switcher` for a labeled theme toggle.",
  whenToUseZh:
    "菜单与关闭、播放与暂停、复制与勾选等图标切换。完整复制控件用 copy-button；带文字的主题切换用 theme-switcher。",
} satisfies ComponentDefinition;
