import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Share Access",
  description:
    "Share and permission panel: email chips and suggestions, in-place role switching, undoable removals, link access and copy link, with every change settling in place.",
  descriptionZh:
    "分享与权限面板：邮箱芯片与建议、就地切换角色、移除可撤销、链接访问与复制链接，所有变化都在原位落定。",
  dependencies: ["@radix-ui/react-dropdown-menu", "lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Share buttons on documents, boards, or projects that invite members and manage who can view or edit. Use `copy-button` when there is only one public link; use a dedicated page for whole-workspace invites that involve seats and plans.",
  whenToUseZh:
    "文档、看板或项目的分享按钮，用于邀请成员并管理谁可以查看或编辑。只有一条公开链接时用 copy-button；需要席位与套餐的整工作区邀请用独立页面。",
} satisfies ComponentDefinition;
