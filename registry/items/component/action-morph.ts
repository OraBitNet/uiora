import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Action Morph",
  description:
    "Floating button that morphs into a quick-action menu, then an inline form, and back with a check.",
  descriptionZh:
    "悬浮按钮依次形变为快捷操作菜单、内联表单，并以勾选结束返回。",
  preview: { strategy: "isolated" },
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/cx"],
  whenToUse:
    "Quick capture of tasks, notes, or comments without leaving the page, with a few frequent create actions behind one persistent button. Use `feedback-morph` for a feedback form and `split-button` when the actions never need a form.",
  whenToUseZh:
    "不离开页面即可快速记录任务、笔记或评论，并把少量常用创建动作收在一个常驻按钮后。反馈表单用 feedback-morph；动作不需要表单时用 split-button。",
} satisfies ComponentDefinition;
