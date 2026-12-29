import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Confirm Popover",
  description:
    "Destructive button that grows in place into a confirmation card showing consequences, an optional confirm word input, confirmation progress, and success or failure feedback, then folds back into the button.",
  descriptionZh:
    "破坏性按钮就地长成确认卡片，展示后果、可选的输入确认词、确认进度与成功或失败反馈，随后折回按钮。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Operations in a danger zone such as delete, transfer ownership, or revoke member that need one line of consequence without losing row context. Use undo toasts for reversible removal; use `confirm-morph` for one-word toolbar confirmation; use `dialog` for multi-step decisions.",
  whenToUseZh:
    "危险区里的删除、转移所有权、撤销成员等需要一句后果说明又不能丢掉行上下文的操作。可撤销的移除用撤销提示；工具栏的一词确认用 confirm-morph；多步决策用 dialog。",
} satisfies ComponentDefinition;
