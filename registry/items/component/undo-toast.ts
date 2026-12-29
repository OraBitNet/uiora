import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Undo Toast",
  description:
    "Reversible archive and delete: the row collapses in place while rows below fill in, a countdown toast batches consecutive operations, and Undo or a shortcut puts every row back.",
  descriptionZh:
    "可撤销的归档与删除：行在原位收起让下方补位，倒计时提示合并连续操作，Undo 或快捷键把每一行放回原处。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Reversible archive and delete in inbox, notification, task, or file lists, and batch cleanup that summarizes multiple row operations at once. Explain consequences with `confirm-popover` first for irreversible destructive actions; use `toast-stack` for general notifications unrelated to deletion.",
  whenToUseZh:
    "收件箱、通知、任务或文件列表里可逆的归档与删除，以及需要一次摘要多行操作的批量整理。不可逆的破坏性操作先用 confirm-popover 说明后果；与删除无关的通用通知用 toast-stack。",
} satisfies ComponentDefinition;
