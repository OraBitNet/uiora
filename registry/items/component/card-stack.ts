import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Card Stack",
  description:
    "Card deck that decides one card at a time through drag and flick, arrow keys, or buttons, with swipe-out animation, undo, and a shallow peek of the cards behind.",
  descriptionZh:
    "一次决策一张的卡堆：拖拽甩出、方向键或按钮决策，带动画甩出与撤销，后层卡片露出浅浅边缘。",
  dependencies: ["motion", "lucide-react"],
  registryDependencies: ["@uiora/motion-tokens"],
  whenToUse:
    "Sorting a queue of candidates such as shortlisting photos or triaging places, where each card needs a quick left or right call. Use `carousel` when the user only browses.",
  whenToUseZh:
    "筛选一批候选，例如挑选照片或初步筛选地点，每张只需要快速左或右的决定。只浏览时用 carousel。",
} satisfies ComponentDefinition;
