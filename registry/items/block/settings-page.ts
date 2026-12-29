import type { BlockDefinition } from "../../core.ts";

export const item = {
  title: "Settings Page",
  description:
    "An account settings page with a gliding section nav, inline profile fields, notification switches, security rules, billing details, and a save bar that morphs in as you edit.",
  descriptionZh:
    "账户设置页：分区导航滑动高亮、资料字段、通知开关、安全规则与账单信息，编辑时保存条平滑出现。",
  status: "stable",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: [
    "@uiora/avatar",
    "@uiora/button",
    "@uiora/input",
    "@uiora/segmented-control",
    "@uiora/select",
    "@uiora/switch",
    "@uiora/motion-tokens",
  ],
  whenToUse:
    "A personal or workspace settings area that combines profile, notifications, security, and billing in one page with a persistent save bar. Use `settings-command` when people need to search across many settings; use `notification-preferences` for a dedicated routing matrix.",
  whenToUseZh:
    "把资料、通知、安全与账单合并在一个页面，并带常驻保存条的账户或工作区设置。设置项很多需要搜索时用 settings-command；专门的路由矩阵用 notification-preferences。",
} satisfies BlockDefinition;
