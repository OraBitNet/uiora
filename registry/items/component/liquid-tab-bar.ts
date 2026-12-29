import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Liquid Tab Bar",
  description:
    "Tabs with a draggable liquid lens that slides between sections, fills icons as it passes, and rolls badge counts.",
  descriptionZh:
    "带可拖动液体透镜的标签栏；选中态滑动时会填实图标，并让徽标数字逐位滚动。",
  status: "stable",
  preview: { strategy: "isolated" },
  dependencies: ["motion"],
  registryDependencies: ["@uiora/cx", "@uiora/motion-tokens", "@uiora/animated-counter"],
  whenToUse:
    "A handful of peer app sections with icons, optional counts, and a physical selection control. Use `tabs` for text-only panels and `segmented-control` for compact filters.",
  whenToUseZh:
    "少量同级应用分区，带图标、可选计数且需要实体感选中态时使用。纯文本面板用 tabs；紧凑筛选或视图切换用 segmented-control。",
} satisfies ComponentDefinition;
