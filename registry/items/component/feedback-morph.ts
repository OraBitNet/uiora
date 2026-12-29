import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Feedback Morph",
  description:
    "A feedback button that becomes a form, then a thank-you, in one shape.",
  descriptionZh:
    "一个反馈按钮在同一外形中变成表单，再变成感谢状态。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens"],
  whenToUse:
    "Quick in-context feedback on a page or feature where a mood and a short note are enough. Use `dialog` when contact details or attachments are required and `rating` for a standalone score.",
  whenToUseZh:
    "页面或功能上的快速反馈，只需要情绪与一句短评时使用。需要联系方式或附件时用 dialog；单独评分用 rating。",
} satisfies ComponentDefinition;
