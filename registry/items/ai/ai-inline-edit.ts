import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "AI Inline Edit",
  description:
    "A plain-text document with selection rewriting, streamed word diffs, per-change review, AI undo and redo, paragraph completion and native caret and IME behavior.",
  descriptionZh:
    "纯文本文档内 AI 编辑，包含选区改写、流式词级差异、逐项审阅、AI 撤销重做、段落补全以及原生光标和输入法行为。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  sharedFiles: ["ai-stream.tsx"],
  whenToUse:
    "Use in notes, documents or long-form writing where people select text, ask for a rewrite, compare the proposal as a diff and keep control of every accepted change.",
  whenToUseZh:
    "笔记、文档或长文编辑中，需要选择文本请求改写、以差异形式比较建议并逐项决定是否接受时使用。",
} satisfies ComponentDefinition;
