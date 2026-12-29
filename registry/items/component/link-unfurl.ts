import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Link Unfurl",
  description:
    "A message composer where pasted links resolve into expandable preview cards with loading, retry, collapse, and remove states.",
  descriptionZh:
    "消息输入框会把粘贴的链接解析成可展开预览卡，并完整显示加载、重试、折叠与移除状态。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "A chat, comment, or notes composer where a pasted URL should explain what it points to before sending. Use `hover-card` when reading an existing link and `rich-text-editor` for long formatted documents.",
  whenToUseZh:
    "聊天、评论或笔记输入框需要在发送前预览粘贴链接时使用。阅读已有链接用 hover-card；长格式文档用 rich-text-editor。",
} satisfies ComponentDefinition;
