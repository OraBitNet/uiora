import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "AI Chat",
  description:
    "A complete assistant thread with history, model selection, streaming Markdown, reasoning, tools, citations, editable branches, retries, feedback and stop controls.",
  descriptionZh:
    "完整 AI 会话界面，包含历史记录、模型选择、流式 Markdown、推理、工具、引用、可编辑分支、重试、反馈和停止控制。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/hover-card", "@uiora/motion-tokens"],
  sharedFiles: ["ai-stream.tsx"],
  whenToUse:
    "Use when the conversation is the product surface and people need to keep several turns on screen, switch models, review sources, edit earlier messages and manage reply versions.",
  whenToUseZh:
    "会话本身是产品界面，需要同时保留多轮消息、切换模型、查看来源、编辑早期消息并管理回答版本时使用。",
} satisfies ComponentDefinition;
