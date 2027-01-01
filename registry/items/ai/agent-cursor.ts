import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Agent Cursor",
  description:
    "A collaborative document card where an AI agent selects, rewrites, inserts, and fixes content beside a human cursor, then hands the edits over for review.",
  descriptionZh:
    "协作文档卡片：AI 代理在人类光标旁选择、改写、插入和修正内容，再把变更交给用户审阅。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  sharedFiles: ["ai-marks.tsx"],
  whenToUse:
    "Showing an AI writing assistant editing a shared document in place with labeled cursors and an accept or undo review step. Use `chat-thread` for conversational answers and a real editor integration when the document itself must be editable.",
  whenToUseZh:
    "展示 AI 写作助手在共享文档中原地编辑、带标记光标，并提供接受或撤销的审阅步骤。对话回答用 chat-thread；文档本身需要可编辑时应接入真实编辑器。",
} satisfies ComponentDefinition;

