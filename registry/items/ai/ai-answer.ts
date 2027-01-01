import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "AI Answer",
  description:
    "A complete cited answer view with reasoning, source cards, streaming Markdown, sentence-level citations, tables, code, versions, feedback, sharing, and follow-up questions.",
  descriptionZh:
    "完整的带引用 AI 回答视图：思考摘要、来源卡片、流式 Markdown、句子级引用、表格、代码、版本、反馈、分享与追问。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: [
    "@uiora/cx",
    "@uiora/hover-card",
    "@uiora/motion-tokens",
    "@uiora/popover",
    "@uiora/text-shimmer",
    "@uiora/tooltip",
  ],
  sharedFiles: ["agent-runtime.ts", "ai-marks.tsx"],
  whenToUse:
    "An answer page or knowledge assistant where one question needs a formatted, sourced answer that people can read, compare across versions, copy, and share. Use `ai-chat` for many turns kept on screen.",
  whenToUseZh:
    "问答页面或知识助手需要围绕一个问题展示可阅读、带来源、可比较版本、复制和分享的完整回答时使用。屏幕上保留多轮对话用 ai-chat。",
} satisfies ComponentDefinition;
