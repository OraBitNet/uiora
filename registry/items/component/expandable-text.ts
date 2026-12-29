import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Expandable Text",
  description:
    "Long text truncated by line count with a soft fade on the last line, an expand and collapse toggle whose label changes with state and appears only when content truly overflows.",
  descriptionZh:
    "长文本按行数截断，末行柔化淡出，提供展开与收起，按钮文案随状态切换且只在真正溢出时出现。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Potentially long paragraphs such as comments, bios, or terms that occupy a few lines and expand on demand. Lay out directly when the full text should show; use expandable cards for multi-section structured content.",
  whenToUseZh:
    "评论、简介、条款这类可能很长的段落，只占几行、按需展开。整段都要展示时直接排版；多段结构化内容用可展开卡片。",
} satisfies ComponentDefinition;
