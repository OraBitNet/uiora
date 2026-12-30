import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Spoiler Dust",
  description:
    "Inline spoiler text and photos under shimmering dust that parts around the pointer and clears from the tap point.",
  descriptionZh:
    "用闪烁尘埃遮住嵌入式剧透文本与照片，尘埃会随指针分开，并在激活时从触点向外清除。",
  preview: { strategy: "isolated" },
  dependencies: ["lucide-react"],
  registryDependencies: ["@uiora/cx"],
  whenToUse:
    "Hide a plot point, answer, sensitive phrase, or photo inside a conversation or review until the reader chooses to reveal it. Use `expandable-text` when the full passage can remain visible and only its height needs collapsing.",
  whenToUseZh:
    "在会话或评论中隐藏剧情、答案、敏感短语或照片，等读者主动揭示。整段内容可以保持可见、只需要收起高度时使用 expandable-text。",
} satisfies ComponentDefinition;
