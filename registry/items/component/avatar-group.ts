import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Avatar Group",
  description:
    "Avatar group: members stack at 68% overlap, overflow folds into a +N count, and avatars lift slightly with their names on hover or focus.",
  descriptionZh:
    "头像组：按 68% 重叠叠放成员，超出上限折叠成 +N 计数，悬停或聚焦时头像轻轻抬升并浮出姓名。",
  dependencies: ["motion"],
  registryDependencies: ["@uiora/motion-tokens", "@uiora/avatar"],
  whenToUse:
    "Showing a group of members in limited width, such as project collaborators or participants. Use `avatar` for a single identity; use `presence-stack` when members join, leave, or show typing in real time; use `multi-select` to select members one by one.",
  whenToUseZh:
    "在有限宽度里展示一组成员，例如项目协作者或参与者。只需要一个身份时用 avatar；成员会实时加入、离开或显示正在输入时用 presence-stack；需要逐个选择成员时用 multi-select。",
} satisfies ComponentDefinition;
