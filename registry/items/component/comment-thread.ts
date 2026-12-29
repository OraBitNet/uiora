import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Comment Thread",
  description:
    "Nested comments with collapsible replies, reactions and rolling counts, in-place edit and delete, `@` mention suggestions, a composer, and a Resolve state that folds the thread into a chip.",
  descriptionZh:
    "嵌套评论：回复可折叠，表情反应计数滚动更新，就地编辑与删除，输入 `@` 出现人物候选，带 composer，Resolve 后整帖折叠为 chip。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Discussion attached to a document, design, or issue, where threads are resolved rather than endless. Use `chat-thread` for realtime messaging; use `timeline` for system activity.",
  whenToUseZh:
    "附在文档、设计稿或 issue 上的讨论，需要把线程标记为已解决。实时聊天用 chat-thread；系统动态用 timeline。",
} satisfies ComponentDefinition;
