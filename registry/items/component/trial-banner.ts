import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Trial Banner",
  description:
    "A persistent trial banner, sidebar card, or header pill with a ring countdown, billing actions, snooze menu, and active, warning, expired, and upgraded states.",
  descriptionZh:
    "持续显示的试用横幅、侧栏卡片或顶部胶囊，带环形倒计时、账单操作、稍后提醒，以及有效、预警、过期和已升级状态。",
  dependencies: [
    "@radix-ui/react-dropdown-menu",
    "@radix-ui/react-popover",
    "lucide-react",
  ],
  registryDependencies: ["@uiora/cx"],
  whenToUse:
    "A persistent reminder while a time-limited product trial is active or about to expire. Use `announcement-bar` for general product news; use `upgrade-prompt` when a specific action must be blocked or explained.",
  whenToUseZh:
    "限时产品试用仍有效或即将到期时的持续提醒。普通产品消息用 announcement-bar；特定操作被阻止且需要解释时用 upgrade-prompt。",
} satisfies ComponentDefinition;
