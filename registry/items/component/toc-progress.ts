import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Toc Progress",
  description:
    "Table of contents that advances with reading: a polyline crossing nested headings, stroke filled by scroll, and remaining reading time.",
  descriptionZh:
    "随阅读推进的目录：折线穿过嵌套标题、按滚动填充描边，并显示剩余阅读时间。",
  dependencies: ["lucide-react", "motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "Tables of contents for long documents, guides, or changelogs. Use `tabs` for peer alternative views; use a plain anchor list when there are fewer than four headings.",
  whenToUseZh:
    "文档、指南、变更日志这类长文的目录。同级替代视图用 tabs；不足四个标题时用普通锚点列表。",
} satisfies ComponentDefinition;
