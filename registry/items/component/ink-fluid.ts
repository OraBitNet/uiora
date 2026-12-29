import type { ComponentDefinition } from "../../core.ts";

export const item = {
  title: "Ink Fluid",
  description:
    "A real time fluid simulation behind your hero: the pointer stirs soft ink that swirls, settles, and fades.",
  descriptionZh:
    "首屏背后的实时流体模拟：指针搅动柔和墨迹，墨色旋转、沉降并淡出。",
  preview: { strategy: "isolated" },
  dependencies: ["motion"],
  registryDependencies: ["@uiora/cx"],
  whenToUse:
    "A landing hero, sign in screen, or empty state that should feel alive without video. Avoid it behind dense data or forms, and keep one instance per page.",
  whenToUseZh:
    "不靠视频也应有生命力的落地页首屏、登录页或空状态。不要放在密集数据或表单背后；每页只保留一个实例。",
} satisfies ComponentDefinition;
