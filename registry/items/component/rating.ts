import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Rating",
  description:
    "Star rating with half stars, clearing, and copy that scrolls with the value.",
  descriptionZh:
    "星级评分，支持半星、清除与随数值滚动的文案。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Collecting one-to-five-point reviews. Use `number-field` when precise values are needed; use static icons plus text when only showing results.",
  whenToUseZh:
    "收集一到五分的评价。需要精确数值时用 number-field；只展示结果时用静态图标加文字。",
} satisfies ComponentDefinition;
