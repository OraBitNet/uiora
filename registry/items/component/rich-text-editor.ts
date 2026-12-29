import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Rich Text Editor",
  description:
    "Lightweight rich text editor with Markdown shortcuts, a format popover that follows the selection, a slash insert menu, and clean HTML and Markdown output.",
  descriptionZh:
    "轻量富文本编辑器：Markdown 快捷键、跟随选区的格式浮层、斜杠插入菜单，输出干净的 HTML 与 Markdown。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "Body text for comments, notes, or articles that needs headings, lists, quotes, and links. Use `textarea` for plain text; use `mention-input` when the only structure is @ mentions; use code-block to display code.",
  whenToUseZh:
    "评论、笔记、文章这类需要标题、列表、引用与链接的正文。纯文本用 textarea；唯一的结构是 @ 提及时用 mention-input；展示代码用 code-block。",
} satisfies ComponentDefinition;
